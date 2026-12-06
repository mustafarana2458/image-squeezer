import { useCallback, useRef, useState } from 'react';
import { PixelCanvas } from './ui.jsx';

/**
 * Before/after viewer: the compressed image sits underneath, the original is
 * clipped on top. Drag anywhere (mouse, touch, or keyboard arrows on the handle).
 */
export default function CompareSlider({ original, compressed, width, height, k, compressedRef, boxStyle, large = false }) {
  const label = large ? 'px-5 py-2 text-[24px]' : 'px-3 py-1 text-xs';
  const [pos, setPos] = useState(50);
  const boxRef = useRef(null);
  const dragging = useRef(false);

  const moveTo = useCallback((clientX) => {
    const rect = boxRef.current.getBoundingClientRect();
    setPos(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
  }, []);

  const onPointerDown = (e) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(e.clientX);
  };
  const onPointerMove = (e) => dragging.current && moveTo(e.clientX);
  const onPointerUp = () => { dragging.current = false; };

  return (
    <div
      ref={boxRef}
      className="relative mx-auto w-full touch-none select-none overflow-hidden rounded-2xl bg-ink-950 ring-1 ring-white/10"
      style={{ aspectRatio: `${width} / ${height}`, maxHeight: '70vh', maxWidth: `calc(70vh * ${width / height})`, ...boxStyle }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <PixelCanvas canvasRef={compressedRef} rgba={compressed} width={width} height={height} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <PixelCanvas rgba={original} width={width} height={height} className="absolute inset-0 h-full w-full" />
      </div>

      <span className={`pointer-events-none absolute left-3 top-3 rounded-full bg-black/55 ${label} font-medium text-white backdrop-blur`}>
        Original
      </span>
      <span className={`pointer-events-none absolute right-3 top-3 rounded-full bg-gradient-to-r from-violet-500/80 to-cyan-500/80 ${label} font-semibold text-white backdrop-blur`}>
        Rank k = {k}
      </span>

      <div className="pointer-events-none absolute inset-y-0" style={{ left: `${pos}%` }}>
        <div className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-white/90 shadow-[0_0_12px_rgb(255_255_255/0.6)]" />
        <button
          type="button"
          aria-label="Comparison position"
          role="slider"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 4));
            if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 4));
          }}
          className="pointer-events-auto absolute top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-full bg-white text-ink-900 shadow-xl ring-4 ring-violet-500/40 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-cyan-400"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
