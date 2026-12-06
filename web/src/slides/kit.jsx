/* Reusable animation building blocks for the deck. */
import { animate, motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

export const EASE = [0.16, 1, 0.3, 1]; // expo-out: fast start, long cinematic settle

/** Container that staggers its <Item> children. */
export function Stagger({ children, delay = 0, gap = 0.12, className = '', as = 'div', ...rest }) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }}
      {...rest}
    >
      {children}
    </Comp>
  );
}

const ITEM_VARIANTS = {
  up: { hidden: { opacity: 0, y: 50, filter: 'blur(8px)' }, show: { opacity: 1, y: 0, filter: 'blur(0px)' } },
  left: { hidden: { opacity: 0, x: -70, filter: 'blur(8px)' }, show: { opacity: 1, x: 0, filter: 'blur(0px)' } },
  right: { hidden: { opacity: 0, x: 70, filter: 'blur(8px)' }, show: { opacity: 1, x: 0, filter: 'blur(0px)' } },
  pop: { hidden: { opacity: 0, scale: 0.6 }, show: { opacity: 1, scale: 1 } },
  fade: { hidden: { opacity: 0 }, show: { opacity: 1 } },
};

export function Item({ children, from = 'up', className = '', as = 'div', duration = 0.9, ...rest }) {
  const Comp = motion[as];
  return (
    <Comp className={className} variants={ITEM_VARIANTS[from]} transition={{ duration, ease: EASE }} {...rest}>
      {children}
    </Comp>
  );
}

/** Splits text into words that rise in one after another. */
export function WordReveal({ text, className = '', delay = 0, gap = 0.06 }) {
  return (
    <Stagger as="span" delay={delay} gap={gap} className={className}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className="inline-block"
            variants={{ hidden: { y: '110%', rotate: 6 }, show: { y: 0, rotate: 0 } }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </Stagger>
  );
}

/** Number that counts up from 0 (or its previous value) when shown. */
export function Counter({ value, format = (v) => Math.round(v).toLocaleString(), duration = 1.8, delay = 0, className = '' }) {
  const ref = useRef(null);
  const current = useRef(0);
  const fmt = useRef(format);
  fmt.current = format; // inline format functions must not restart the animation
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!Number.isFinite(value)) { node.textContent = '∞'; return; }
    const controls = animate(current.current, value, {
      duration,
      delay,
      ease: EASE,
      onUpdate: (v) => { current.current = v; node.textContent = fmt.current(v); },
    });
    return () => controls.stop();
  }, [value, duration, delay]);
  return <span ref={ref} className={`tabular-nums ${className}`}>{format(0)}</span>;
}

/** Slide heading with an eyebrow label. */
export function Heading({ eyebrow, children, className = '' }) {
  return (
    <div className={className}>
      <motion.div
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="mb-4 flex items-center gap-4 text-[26px] font-semibold uppercase tracking-[0.3em] text-cyan-300"
      >
        <motion.span
          className="h-[3px] bg-gradient-to-r from-violet-400 to-cyan-300"
          initial={{ width: 0 }}
          animate={{ width: 64 }}
          transition={{ duration: 0.8, ease: EASE }}
        />
        {eyebrow}
      </motion.div>
      <h2 className="text-[76px] font-extrabold leading-[1.05] tracking-tight text-white">
        <WordReveal text={children} delay={0.1} />
      </h2>
    </div>
  );
}

/** Draws RGBA pixel data to a canvas. */
export function Pixels({ rgba, width, height, className = '', style }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !rgba) return;
    c.width = width;
    c.height = height;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  }, [rgba, width, height]);
  return <canvas ref={ref} className={className} style={style} />;
}

/** Glass card that pops in. */
export function Card({ children, className = '', from = 'up', ...rest }) {
  return (
    <Item from={from} className={`rounded-[28px] border border-white/10 bg-white/[0.05] backdrop-blur-xl ${className}`} {...rest}>
      {children}
    </Item>
  );
}

/** Loading shimmer for content that depends on the worker. */
export function Shimmer({ className = '', label = 'Computing SVD…' }) {
  return (
    <div className={`grid place-items-center rounded-3xl bg-white/[0.04] ring-1 ring-white/10 ${className}`}>
      <div className="flex items-center gap-4 text-[28px] text-slate-400">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-white/10 border-t-cyan-400" />
        {label}
      </div>
    </div>
  );
}

/** Runs `onStep` through a sequence once when mounted (used for build-up animations). */
export function useSequence(length, interval, { delay = 0, enabled = true } = {}) {
  const [i, setI] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!enabled || length === 0) return;
    setI(0);
    let step = 0;
    let timer;
    const tick = () => {
      step += 1;
      if (step < length) { setI(step); timer = setTimeout(tick, interval); }
    };
    timer = setTimeout(tick, delay);
    return () => clearTimeout(timer);
  }, [length, interval, delay, enabled, run]);
  return [i, () => setRun((r) => r + 1)];
}

export { useInView };
