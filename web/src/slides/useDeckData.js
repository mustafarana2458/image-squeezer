import { useEffect, useState } from 'react';
import { loadImageData } from '../lib/useSvd.js';

export const BUILD_KS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 65, 80, 100];

/**
 * Runs one SVD of the sample image (color, 256 px) in a dedicated worker and
 * returns everything the deck animates: rank-one layers, partial sums, a
 * sequence of rank-k frames, singular values, a pixel patch and a mosaic.
 */
export function useDeckData(src = '/samples/astronaut.jpg') {
  const [state, setState] = useState({ ready: false });

  useEffect(() => {
    let alive = true;
    const worker = new Worker(new URL('../lib/svd.worker.js', import.meta.url), { type: 'module' });
    const id = 1;
    let decomp = null;

    (async () => {
      const { imageData } = await loadImageData(src, 256);
      const { width, height, data } = imageData;

      // 8×8 grayscale patch around the eye, as integers, for the "image is a matrix" slide
      const px = Math.round(width * 0.46), py = Math.round(height * 0.3);
      const patch = [];
      for (let i = 0; i < 8; i++) {
        const row = [];
        for (let j = 0; j < 8; j++) {
          const o = ((py + i * 2) * width + (px + j * 2)) * 4;
          row.push(Math.round(0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]));
        }
        patch.push(row);
      }
      // 16×16 mosaic of average colors for the title animation
      const G = 16, mosaic = [];
      for (let i = 0; i < G; i++)
        for (let j = 0; j < G; j++) {
          const o = ((Math.floor((i + 0.5) * height / G)) * width + Math.floor((j + 0.5) * width / G)) * 4;
          mosaic.push(`rgb(${data[o]},${data[o + 1]},${data[o + 2]})`);
        }
      if (!alive) return;
      setState((s) => ({ ...s, patch, mosaic, patchPos: { x: px / width, y: py / height, w: 16 / width, h: 16 / height } }));

      worker.onmessage = (e) => {
        const msg = e.data;
        if (!alive) return;
        if (msg.type === 'decomposed') {
          decomp = msg;
          worker.postMessage({ type: 'frames', id, ks: BUILD_KS });
        } else if (msg.type === 'frames') {
          setState((s) => ({ ...s, ready: true, decomp, frames: msg.frames }));
        }
      };
      worker.postMessage({ type: 'decompose', id, mode: 'color', width, height, rgba: data });
    })();

    return () => { alive = false; worker.terminate(); };
  }, [src]);

  return state;
}
