import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * React wrapper around the SVD Web Worker.
 * - decompose(imageData, mode): runs the (expensive) SVD once per image/mode.
 * - requestRank(k): cheap rank-k reconstruction. While one is in flight only the
 *   latest requested k is kept, so dragging the slider never builds a backlog.
 */
export function useSvd() {
  const workerRef = useRef(null);
  const idRef = useRef(0);
  const busyRef = useRef(false);
  const pendingKRef = useRef(null);

  const [status, setStatus] = useState('idle'); // idle | decomposing | ready | error
  const [progress, setProgress] = useState({ value: 0, label: '' });
  const [decomp, setDecomp] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const send = useCallback((k) => {
    busyRef.current = true;
    workerRef.current.postMessage({ type: 'reconstruct', id: idRef.current, k });
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL('./svd.worker.js', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    worker.onmessage = (e) => {
      const msg = e.data;
      if (msg.type === 'reconstructed') {
        busyRef.current = false;
        if (!msg.skipped && msg.id === idRef.current) setResult(msg);
        const next = pendingKRef.current;
        pendingKRef.current = null;
        if (next != null) send(next);
        return;
      }
      if (msg.id !== idRef.current) return; // stale image
      if (msg.type === 'progress') setProgress({ value: msg.value, label: msg.label });
      else if (msg.type === 'decomposed') {
        setDecomp(msg);
        setStatus('ready');
      } else if (msg.type === 'error') {
        setError(msg.message);
        setStatus('error');
      }
    };
    return () => worker.terminate();
  }, [send]);

  const decompose = useCallback((imageData, mode) => {
    const id = ++idRef.current;
    setStatus('decomposing');
    setProgress({ value: 0, label: 'Preparing pixels' });
    setError(null);
    setResult(null);
    workerRef.current.postMessage({
      type: 'decompose',
      id,
      mode,
      width: imageData.width,
      height: imageData.height,
      rgba: imageData.data,
    });
  }, []);

  const requestRank = useCallback(
    (k) => {
      if (!workerRef.current) return;
      if (busyRef.current) pendingKRef.current = k;
      else send(k);
    },
    [send],
  );

  return { status, progress, decomp, result, error, decompose, requestRank };
}

/** Load an image URL/File, downscale so the longest side is ≤ maxSide, return ImageData. */
export async function loadImageData(src, maxSide = 512) {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#fff'; // flatten transparency onto white
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return {
      imageData: ctx.getImageData(0, 0, w, h),
      originalSize: { width: img.naturalWidth, height: img.naturalHeight },
    };
  } finally {
    if (typeof src !== 'string') URL.revokeObjectURL(url);
  }
}
