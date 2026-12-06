// Sanity tests for the custom SVD: full-rank reconstruction must match the input,
// singular values must be sorted, and rank-k error must equal the tail energy (Eckart–Young).
import { thinSVD, reconstruct } from '../src/lib/svd.js';

function check(m, n, seed = 1) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const A = new Float64Array(m * n);
  // smooth "image-like" matrix + noise
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++)
    A[i * n + j] = 128 + 60 * Math.sin(i / 9) * Math.cos(j / 13) + 40 * rand();
  const t0 = performance.now();
  const dec = thinSVD(A, m, n);
  const ms = performance.now() - t0;
  const full = reconstruct(dec, dec.r);
  let maxErr = 0;
  for (let i = 0; i < A.length; i++) maxErr = Math.max(maxErr, Math.abs(full[i] - A[i]));
  let sorted = true;
  for (let i = 1; i < dec.r; i++) if (dec.S[i] > dec.S[i - 1] + 1e-9) sorted = false;
  const k = Math.min(10, dec.r);
  const Ak = reconstruct(dec, k);
  let err2 = 0; for (let i = 0; i < A.length; i++) err2 += (Ak[i] - A[i]) ** 2;
  let tail = 0; for (let i = k; i < dec.r; i++) tail += dec.S[i] ** 2;
  const ey = tail > 0 ? Math.abs(err2 - tail) / tail : Math.sqrt(err2);
  const ok = maxErr < 1e-2 && sorted && ey < 1e-3;
  console.log(`${m}x${n}: ${ms.toFixed(0)} ms, max|A-USVᵀ|=${maxErr.toExponential(2)}, sorted=${sorted}, Eckart–Young rel.err=${ey.toExponential(2)} -> ${ok ? 'PASS' : 'FAIL'}`);
  return ok;
}
const results = [check(40, 30), check(30, 40), check(1, 7), check(7, 1), check(512, 512), check(341, 512)];
process.exit(results.every(Boolean) ? 0 : 1);
