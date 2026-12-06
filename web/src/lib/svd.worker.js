/* Web Worker: all heavy linear algebra happens here so the UI thread never blocks.
 *
 * Messages in:
 *   { type: 'decompose', id, width, height, rgba: Uint8ClampedArray, mode: 'gray' | 'color' }
 *   { type: 'reconstruct', id, k }
 * Messages out:
 *   { type: 'progress', id, value: 0..1, label }
 *   { type: 'decomposed', id, rank, singular: Float64Array[], original: Uint8ClampedArray,
 *     layers: Uint8ClampedArray[], partials: Uint8ClampedArray[] }
 *   { type: 'reconstructed', id, k, rgba, mse, psnr, energy }
 *   { type: 'error', id, message }
 */
import { thinSVD, reconstruct } from './svd.js';

const LAYER_COUNT = 5;
let state = null; // { id, width, height, mode, decs, channels, totalEnergy }

const LUMA = [0.299, 0.587, 0.114];

function splitChannels(rgba, width, height, mode) {
  const N = width * height;
  if (mode === 'gray') {
    const g = new Float64Array(N);
    for (let p = 0; p < N; p++) {
      const o = p * 4;
      g[p] = LUMA[0] * rgba[o] + LUMA[1] * rgba[o + 1] + LUMA[2] * rgba[o + 2];
    }
    return [g];
  }
  const ch = [new Float64Array(N), new Float64Array(N), new Float64Array(N)];
  for (let p = 0; p < N; p++) {
    const o = p * 4;
    ch[0][p] = rgba[o]; ch[1][p] = rgba[o + 1]; ch[2][p] = rgba[o + 2];
  }
  return ch;
}

/** Pack 1 (gray) or 3 (RGB) float channels into an RGBA byte buffer. */
function toRGBA(chs, N, map = (v) => v) {
  const out = new Uint8ClampedArray(N * 4);
  const gray = chs.length === 1;
  for (let p = 0; p < N; p++) {
    const o = p * 4;
    if (gray) {
      const v = map(chs[0][p], 0);
      out[o] = out[o + 1] = out[o + 2] = v;
    } else {
      out[o] = map(chs[0][p], 0); out[o + 1] = map(chs[1][p], 1); out[o + 2] = map(chs[2][p], 2);
    }
    out[o + 3] = 255;
  }
  return out;
}

function handleDecompose({ id, width, height, rgba, mode }) {
  const N = width * height;
  const channels = splitChannels(rgba, width, height, mode);
  const decs = [];
  const C = channels.length;
  const names = C === 1 ? ['luminance'] : ['red', 'green', 'blue'];
  channels.forEach((A, c) => {
    decs.push(
      thinSVD(A, height, width, (f) =>
        postMessage({ type: 'progress', id, value: (c + f) / C, label: `SVD of ${names[c]} channel` }),
      ),
    );
  });
  let totalEnergy = 0;
  for (const d of decs) for (let i = 0; i < d.r; i++) totalEnergy += d.S[i] * d.S[i];
  state = { id, width, height, mode, decs, channels, totalEnergy };

  // Rank-1 "layers" σᵢuᵢvᵢᵀ (signed → mapped around mid-gray) and their partial sums.
  const layers = [];
  const partials = [];
  const rank = decs[0].r;
  for (let t = 0; t < Math.min(LAYER_COUNT, rank); t++) {
    const lay = decs.map((d) => {
      const out = new Float32Array(N);
      for (let i = 0; i < d.m; i++) {
        const a = d.L[i * d.r + t];
        for (let j = 0; j < d.n; j++) out[i * d.n + j] = a * d.R[t * d.n + j];
      }
      return out;
    });
    let maxAbs = 1e-9;
    for (const l of lay) for (let p = 0; p < N; p++) maxAbs = Math.max(maxAbs, Math.abs(l[p]));
    layers.push(toRGBA(lay, N, (v) => 128 + (127 * v) / maxAbs));
    partials.push(toRGBA(decs.map((d) => reconstruct(d, t + 1)), N));
  }

  const singular = decs.map((d) => d.S);
  const original = toRGBA(channels, N);
  postMessage(
    { type: 'decomposed', id, rank, singular, original, layers, partials, width, height },
  );
}

function handleReconstruct({ id, k }) {
  if (!state || state.id !== id) {
    postMessage({ type: 'reconstructed', id, k, skipped: true }); // always reply, so the UI never waits forever
    return;
  }
  const { decs, channels, width, height, totalEnergy } = state;
  const N = width * height;
  const recon = decs.map((d) => reconstruct(d, k));

  // Error metrics are computed on the clipped 0..255 output, i.e. what the user sees.
  let se = 0;
  for (let c = 0; c < recon.length; c++) {
    const R = recon[c], A = channels[c];
    for (let p = 0; p < N; p++) {
      const v = Math.min(255, Math.max(0, Math.round(R[p])));
      R[p] = v;
      const diff = v - A[p];
      se += diff * diff;
    }
  }
  const mse = se / (N * recon.length);
  const psnr = mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
  let kept = 0;
  for (const d of decs) for (let i = 0; i < Math.min(k, d.r); i++) kept += d.S[i] * d.S[i];
  const rgba = toRGBA(recon, N);
  postMessage(
    { type: 'reconstructed', id, k, rgba, mse, psnr, energy: kept / totalEnergy },
    [rgba.buffer],
  );
}

/** Batch of reconstructions for animations: { type:'frames', id, ks:[...] } → { type:'frames', id, frames:[{k,rgba,psnr,energy}] } */
function handleFrames({ id, ks }) {
  if (!state || state.id !== id) return;
  const { decs, channels, width, height, totalEnergy } = state;
  const N = width * height;
  const frames = ks.map((k) => {
    const recon = decs.map((d) => reconstruct(d, k));
    let se = 0;
    recon.forEach((R, c) => {
      for (let p = 0; p < N; p++) {
        const v = Math.min(255, Math.max(0, Math.round(R[p])));
        R[p] = v;
        se += (v - channels[c][p]) ** 2;
      }
    });
    const mse = se / (N * recon.length);
    let kept = 0;
    for (const d of decs) for (let i = 0; i < Math.min(k, d.r); i++) kept += d.S[i] * d.S[i];
    return { k, rgba: toRGBA(recon, N), psnr: mse === 0 ? Infinity : 10 * Math.log10(65025 / mse), energy: kept / totalEnergy };
  });
  postMessage({ type: 'frames', id, frames }, frames.map((f) => f.rgba.buffer));
}

self.onmessage = (e) => {
  const msg = e.data;
  try {
    if (msg.type === 'decompose') handleDecompose(msg);
    else if (msg.type === 'reconstruct') handleReconstruct(msg);
    else if (msg.type === 'frames') handleFrames(msg);
  } catch (err) {
    postMessage({ type: 'error', id: msg.id, message: String(err?.message || err) });
  }
};
