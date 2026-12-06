import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { SLIDES } from './slides.jsx';
import { useDeckData } from './useDeckData.js';
import { EASE } from './kit.jsx';

const W = 1920, H = 1080;
const clamp = (i) => Math.max(0, Math.min(SLIDES.length - 1, i));
const fromHash = () => clamp((parseInt(window.location.hash.slice(1), 10) || 1) - 1);

// Cinematic slide transition: 3D swing + blur + scale, direction-aware.
const slideVariants = {
  enter: (dir) => ({ opacity: 0, x: dir >= 0 ? 260 : -260, rotateY: dir >= 0 ? -14 : 14, scale: 0.9, filter: 'blur(18px)' }),
  center: { opacity: 1, x: 0, rotateY: 0, scale: 1, filter: 'blur(0px)', transition: { duration: 1.0, ease: EASE } },
  exit: (dir) => ({ opacity: 0, x: dir >= 0 ? -260 : 260, rotateY: dir >= 0 ? 14 : -14, scale: 1.06, filter: 'blur(18px)', transition: { duration: 0.55, ease: [0.7, 0, 0.84, 0] } }),
};

export default function Deck() {
  const exportMode = new URLSearchParams(window.location.search).has('export');
  const [[index, dir], setPage] = useState(() => [fromHash(), 0]);
  const [scale, setScale] = useState(1);
  const [isFull, setIsFull] = useState(false);
  const data = useDeckData();

  const go = useCallback((target) => {
    setPage(([i]) => {
      const t = clamp(target);
      return t === i ? [i, 0] : [t, t > i ? 1 : -1];
    });
  }, []);
  const next = useCallback(() => setPage(([i]) => [clamp(i + 1), 1]), []);
  const prev = useCallback(() => setPage(([i]) => [clamp(i - 1), -1]), []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }, []);

  // Keep URL hash in sync (#1 … #14) so a slide can be linked or reloaded.
  useEffect(() => { history.replaceState(null, '', `#${index + 1}`); }, [index]);
  useEffect(() => {
    const onHash = () => go(fromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [go]);

  // Scale the 1920×1080 stage to fit any screen.
  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener('resize', fit);
    const onFs = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => { window.removeEventListener('resize', fit); document.removeEventListener('fullscreenchange', onFs); };
  }, []);

  useEffect(() => {
    document.title = `${SLIDES[index].title} · Image Squeezer slides`;
  }, [index]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement) return; // let the k slider use the arrow keys
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(SLIDES.length - 1);
      else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, go, toggleFullscreen]);

  // Click: left third = back, elsewhere = forward (ignored on interactive elements).
  const onStageClick = (e) => {
    if (e.target.closest('button, input, a, [data-interactive]')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width / 3) prev();
    else next();
  };

  const { C } = SLIDES[index];
  const progress = (index + 1) / SLIDES.length;

  return (
    <div className="fixed inset-0 overflow-hidden bg-ink-950 text-slate-200">
      <div
        className="absolute left-1/2 top-1/2 overflow-hidden bg-ink-900"
        style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${scale})`, perspective: 2200 }}
        onClick={onStageClick}
      >
        <Backdrop index={index} />

        <AnimatePresence initial={false} custom={dir}>
          <motion.section
            key={index}
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <C d={data} exportMode={exportMode} />
          </motion.section>
        </AnimatePresence>

        {/* progress bar */}
        <div className="absolute inset-x-0 bottom-0 h-[8px] bg-white/5">
          <motion.div
            className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 shadow-[0_0_20px_rgb(139_92_246/0.8)]"
            animate={{ width: `${progress * 100}%` }}
            transition={{ duration: 0.8, ease: EASE }}
          />
        </div>

        {/* footer: brand, slide title, number, controls */}
        <div className="pointer-events-none absolute inset-x-[120px] bottom-[30px] flex items-center justify-between text-[22px] text-slate-500">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="" className="h-8 w-8" />
            <span className="font-semibold text-slate-400">Image Squeezer</span>
            <span>·</span>
            <span>{SLIDES[index].title}</span>
          </div>
          <div className="pointer-events-auto flex items-center gap-4">
            {!exportMode && (
              <>
                <NavButton label="Previous slide" onClick={prev} disabled={index === 0}>‹</NavButton>
                <NavButton label="Next slide" onClick={next} disabled={index === SLIDES.length - 1}>›</NavButton>
                <NavButton label={isFull ? 'Exit fullscreen' : 'Fullscreen (F)'} onClick={toggleFullscreen}>{isFull ? '⤡' : '⤢'}</NavButton>
              </>
            )}
            <span className="ml-2 font-mono text-[26px] text-slate-300">
              <span className="text-white">{String(index + 1).padStart(2, '0')}</span>
              <span className="text-slate-600"> / {String(SLIDES.length).padStart(2, '0')}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function NavButton({ children, label, ...rest }) {
  return (
    <button
      aria-label={label}
      title={label}
      className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/5 text-[28px] leading-none text-slate-300 transition hover:bg-white/15 hover:text-white disabled:opacity-25"
      {...rest}
    >
      {children}
    </button>
  );
}

/** Slow-moving glow orbs and a faint grid that drift with every slide change. */
function Backdrop({ index }) {
  const a = index * 0.9;
  return (
    <div className="pointer-events-none absolute inset-0">
      <motion.div
        className="absolute h-[900px] w-[900px] rounded-full bg-violet-600/25 blur-[140px]"
        animate={{ x: 200 + Math.cos(a) * 500, y: -200 + Math.sin(a) * 250 }}
        transition={{ duration: 2.2, ease: EASE }}
      />
      <motion.div
        className="absolute h-[800px] w-[800px] rounded-full bg-cyan-500/15 blur-[140px]"
        animate={{ x: 1100 + Math.sin(a) * 400, y: 450 + Math.cos(a) * 200 }}
        transition={{ duration: 2.4, ease: EASE }}
      />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'linear-gradient(rgb(255 255 255) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255) 1px, transparent 1px)',
          backgroundSize: '80px 80px',
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
        }}
      />
    </div>
  );
}
