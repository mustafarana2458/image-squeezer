import { useEffect, useRef, useState } from 'react';

/** Draws an RGBA buffer into a canvas at native resolution (CSS scales it). */
export function PixelCanvas({ rgba, width, height, className = '', canvasRef, ...rest }) {
  const localRef = useRef(null);
  const ref = canvasRef || localRef;
  useEffect(() => {
    const c = ref.current;
    if (!c || !rgba || !width) return;
    c.width = width;
    c.height = height;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  }, [rgba, width, height, ref]);
  return <canvas ref={ref} className={className} {...rest} />;
}

/** Smoothly tweens a number toward its target (for live metrics). */
export function useTweened(target, duration = 350) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    if (!Number.isFinite(target)) { setValue(target); fromRef.current = target; return; }
    const from = Number.isFinite(fromRef.current) ? fromRef.current : target;
    const start = performance.now();
    let raf;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      const v = from + (target - from) * eased;
      setValue(v);
      fromRef.current = v;
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/** Fades children in when they scroll into view. */
export function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) { el.classList.add('in'); io.disconnect(); }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </Tag>
  );
}

export function SectionTitle({ eyebrow, title, children }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300/80">{eyebrow}</p>
      <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h2>
      {children && <p className="mt-4 text-slate-400">{children}</p>}
    </div>
  );
}
