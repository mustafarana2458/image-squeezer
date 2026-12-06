/* The 14 slides. Every slide is laid out on a fixed 1920×1080 stage (scaled to fit the screen),
 * with large type sized for a classroom projector. */
import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { META } from './meta.js';
import deck from './deckData.json';
import { BUILD_KS } from './useDeckData.js';
import { Card, Counter, EASE, Heading, Item, Pixels, Shimmer, Stagger, WordReveal, useSequence } from './kit.jsx';
import { loadImageData, useSvd } from '../lib/useSvd.js';
import CompareSlider from '../components/CompareSlider.jsx';

const PAD = 'px-[120px] pt-[90px] pb-[110px]';
const fmt1 = (v) => v.toFixed(1);
const fmt2 = (v) => v.toFixed(2);
const sub = (n) => String(n).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[c]).join('');

/* ───────────────────────── 1. Title ───────────────────────── */
function TitleSlide({ d }) {
  const words = META.title.split(' ');
  return (
    <div className="grid h-full grid-cols-[1.2fr_1fr] items-center gap-16 px-[120px]">
      <div>
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="mb-8 inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-[24px] font-medium text-slate-300"
        >
          <span className="h-3 w-3 animate-pulse rounded-full bg-cyan-400" />
          {META.course} · Semester Project
        </motion.div>
        <h1 className="text-[136px] font-black leading-[0.95] tracking-[-0.03em]">
          {words.map((word, w) => (
            <span key={w} className="mr-[0.25em] inline-block whitespace-nowrap">
              {word.split('').map((ch, i) => (
                <motion.span
                  key={i}
                  className={`inline-block ${w === 1 ? 'text-gradient' : 'text-white'}`}
                  initial={{ opacity: 0, y: 120, rotateX: -90, filter: 'blur(10px)' }}
                  animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
                  transition={{ delay: 0.15 + (w * 6 + i) * 0.05, duration: 1, ease: EASE }}
                >
                  {ch}
                </motion.span>
              ))}
            </span>
          ))}
        </h1>
        <p className="mt-6 text-[44px] font-semibold leading-tight text-slate-200">
          <WordReveal text={META.subtitle} delay={0.8} gap={0.05} />
        </p>
        <Stagger delay={1.4} gap={0.12} className="mt-12 space-y-3">
          {META.members.map((m, i) => (
            <Item key={i} from="left" className="flex items-baseline gap-5 text-[34px]">
              <span className="h-3 w-3 shrink-0 translate-y-[-6px] rounded-full bg-gradient-to-br from-violet-400 to-cyan-300" />
              <span className="font-semibold text-white">{m.name}</span>
              <span className="font-mono text-[28px] text-slate-400">{m.id}</span>
            </Item>
          ))}
        </Stagger>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.0, duration: 1 }}
          className="mt-10 border-t border-white/10 pt-6 text-[26px] leading-relaxed text-slate-400"
        >
          <div>
            Course: <span className="text-slate-200">{META.course}</span> · Instructor: <span className="text-slate-200">{META.teacher}</span>
          </div>
          <div>{META.department}, {META.university} · {META.date}</div>
        </motion.div>
      </div>
      <Mosaic colors={d.mosaic} />
    </div>
  );
}

function Mosaic({ colors, size = 640 }) {
  const G = 16;
  if (!colors) return <div style={{ width: size, height: size }} />;
  return (
    <div className="relative justify-self-center" style={{ width: size, height: size, perspective: 1200 }}>
      <div className="grid h-full w-full gap-[3px]" style={{ gridTemplateColumns: `repeat(${G}, 1fr)` }}>
        {colors.map((c, idx) => {
          const i = Math.floor(idx / G), j = idx % G;
          const dist = Math.hypot(i - G / 2, j - G / 2);
          return (
            <motion.div
              key={idx}
              className="rounded-[4px]"
              style={{ background: c }}
              initial={{ opacity: 0, scale: 0, rotateY: 180 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              transition={{ delay: 0.3 + dist * 0.07, duration: 0.8, ease: EASE }}
            />
          );
        })}
      </div>
      <motion.div
        initial={{ opacity: 0, scale: 0.7, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 1.8, duration: 0.9, ease: EASE }}
        className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-2xl border border-white/15 bg-ink-900/85 px-8 py-4 font-mono text-[44px] text-white shadow-2xl backdrop-blur-xl"
      >
        A = <span className="text-violet-300">U</span><span className="text-fuchsia-300">Σ</span><span className="text-cyan-300">V</span><sup className="text-cyan-300">T</sup>
      </motion.div>
    </div>
  );
}

/* ───────────────────────── 2. Problem ───────────────────────── */
function ProblemSlide() {
  const stats = [
    { label: 'One 12-megapixel photo', sub: '4000 × 3000 pixels × 3 colors', value: 36_000_000 },
    { label: 'One second of 4K video', sub: '3840 × 2160 × 3 × 30 frames', value: 746_496_000 },
    { label: 'Our 512 × 512 test image', sub: '512 × 512 pixels × 3 colors', value: 786_432 },
  ];
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="The problem">Images are huge grids of numbers</Heading>
      <Stagger delay={0.6} gap={0.2} className="mt-14 grid grid-cols-3 gap-8">
        {stats.map((s, i) => (
          <Card key={i} className="p-10">
            <div className="text-[30px] font-semibold text-slate-200">{s.label}</div>
            <div className="mt-6 font-mono text-[64px] font-bold leading-none text-white">
              <Counter value={s.value} delay={0.8 + i * 0.2} duration={2.2} />
            </div>
            <div className="mt-3 text-[26px] text-cyan-300">numbers to store</div>
            <div className="mt-6 text-[24px] text-slate-400">{s.sub}</div>
          </Card>
        ))}
      </Stagger>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.8, duration: 1, ease: EASE }}
        className="mt-auto flex items-center gap-10 rounded-[28px] border border-violet-400/30 bg-gradient-to-r from-violet-500/15 to-cyan-500/10 p-10"
      >
        <div className="text-[90px] leading-none">🤔</div>
        <div>
          <div className="text-[48px] font-bold leading-tight text-white">Can we keep what the eye sees and throw away the rest?</div>
          <div className="mt-3 text-[30px] text-slate-300">
            Neighbouring pixels are highly correlated, so most of those numbers are <span className="font-semibold text-cyan-300">redundant</span>.
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ───────────────────────── 3. Image as a matrix ───────────────────────── */
function MatrixSlide({ d }) {
  const { patch, patchPos, decomp } = d;
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="Representation">An image is a matrix</Heading>
      <div className="mt-8 grid grid-cols-[520px_120px_1fr] items-center gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 1, ease: EASE }}
          className="relative h-[520px] w-[520px] overflow-hidden rounded-3xl ring-1 ring-white/15"
        >
          <img src="/samples/astronaut.jpg" alt="" className="h-full w-full object-cover grayscale" />
          {patchPos && (
            <motion.div
              className="absolute rounded-md border-[5px] border-cyan-300 shadow-[0_0_40px_rgb(34_211_238/0.8)]"
              style={{ left: `${patchPos.x * 100}%`, top: `${patchPos.y * 100}%`, width: `${patchPos.w * 100}%`, height: `${patchPos.h * 100}%` }}
              initial={{ scale: 8, opacity: 0 }}
              animate={{ scale: [8, 1, 1.25, 1], opacity: 1 }}
              transition={{ delay: 0.8, duration: 1.4, ease: EASE }}
            />
          )}
        </motion.div>
        <motion.svg viewBox="0 0 120 60" className="w-[120px]" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.4 }}>
          <motion.path d="M5 30 H100 M85 15 L105 30 L85 45" fill="none" stroke="#22d3ee" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.4, duration: 0.8 }} />
        </motion.svg>
        <div>
          {patch ? (
            <div className="relative inline-block">
              <span className="absolute -left-6 inset-y-0 w-4 rounded-l-lg border-y-4 border-l-4 border-slate-300" />
              <span className="absolute -right-6 inset-y-0 w-4 rounded-r-lg border-y-4 border-r-4 border-slate-300" />
              <div className="grid grid-cols-8 gap-[6px]">
                {patch.flatMap((row, i) =>
                  row.map((v, j) => (
                    <motion.div
                      key={`${i}-${j}`}
                      className="grid h-[58px] w-[86px] place-items-center rounded-lg font-mono text-[28px] font-semibold"
                      style={{ background: `rgb(${v},${v},${v})`, color: v > 120 ? '#0b0b14' : '#f8fafc' }}
                      initial={{ opacity: 0, scale: 0.3, y: -30 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: 1.6 + (i + j) * 0.05, duration: 0.6, ease: EASE }}
                    >
                      {v}
                    </motion.div>
                  )),
                )}
              </div>
            </div>
          ) : (
            <Shimmer className="h-[580px] w-[750px]" label="Reading pixels…" />
          )}
        </div>
      </div>
      <Stagger delay={2.6} gap={0.2} className="mt-auto grid grid-cols-2 gap-8">
        <Card className="px-9 py-6 text-[32px] text-slate-200">
          <span className="whitespace-nowrap">Gray: <span className="font-mono text-white">A ∈ ℝ<sup>m×n</sup></span>, <span className="font-mono text-cyan-300">aᵢⱼ ∈ [0,255]</span></span>
        </Card>
        <Card className="flex items-center gap-6 px-9 py-6 text-[32px] text-slate-200">
          <span className="relative h-12 w-16">
            {['#ef4444', '#22c55e', '#3b82f6'].map((c, i) => (
              <span key={c} className="absolute h-10 w-12 rounded-md opacity-80" style={{ background: c, left: i * 8, top: i * 4 }} />
            ))}
          </span>
          Color = three matrices: <b className="text-white">R, G, B</b>
        </Card>
      </Stagger>
      {decomp && null}
    </div>
  );
}

/* ───────────────────────── 4. What is SVD ───────────────────────── */
function SvdSlide({ d }) {
  const block = (delay) => ({
    initial: { opacity: 0, y: 60, scale: 0.7 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { delay, duration: 0.9, ease: EASE },
  });
  const op = (delay) => ({ initial: { opacity: 0, scale: 0 }, animate: { opacity: 1, scale: 1 }, transition: { delay, duration: 0.5 } });
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="The key idea">Singular Value Decomposition</Heading>
      <div className="mt-14 flex items-start justify-center gap-8">
        <motion.figure {...block(0.5)} className="text-center">
          <div className="h-[300px] w-[300px] overflow-hidden rounded-2xl ring-4 ring-white/20">
            {d.decomp ? <Pixels rgba={d.decomp.original} width={d.decomp.width} height={d.decomp.height} className="h-full w-full" /> : <div className="h-full w-full bg-slate-700" />}
          </div>
          <figcaption className="mt-4 text-[44px] font-bold text-white">A</figcaption>
          <div className="text-[24px] text-slate-400">m × n image</div>
        </motion.figure>
        <motion.div {...op(1.0)} className="mt-[110px] text-[80px] font-light text-slate-400">=</motion.div>
        <motion.figure {...block(1.2)} className="text-center">
          <div className="grid h-[300px] w-[240px] grid-cols-6 gap-1 rounded-2xl bg-violet-500/25 p-3 ring-4 ring-violet-400/60">
            {Array.from({ length: 6 }, (_, j) => (
              <motion.div key={j} className="rounded-md bg-violet-400" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} style={{ opacity: 1 - j * 0.13, originY: 0 }} transition={{ delay: 1.5 + j * 0.08, duration: 0.6 }} />
            ))}
          </div>
          <figcaption className="mt-4 text-[44px] font-bold text-violet-300">U</figcaption>
          <div className="w-[240px] text-[24px] text-slate-400">columns uᵢ: orthonormal “patterns”</div>
        </motion.figure>
        <motion.figure {...block(1.8)} className="text-center">
          <div className="relative h-[300px] w-[300px] rounded-2xl bg-fuchsia-500/10 ring-4 ring-fuchsia-400/60">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-fuchsia-400"
                style={{ width: 70 - i * 10, height: 70 - i * 10, left: 22 + i * 44 - (70 - i * 10) / 2 + 13, top: 22 + i * 44 - (70 - i * 10) / 2 + 13 }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 2.1 + i * 0.12, type: 'spring', stiffness: 260, damping: 14 }}
              />
            ))}
          </div>
          <figcaption className="mt-4 text-[44px] font-bold text-fuchsia-300">Σ</figcaption>
          <div className="w-[300px] text-[24px] text-slate-400">diagonal: σ₁ ≥ σ₂ ≥ … ≥ 0 “importance”</div>
        </motion.figure>
        <motion.figure {...block(2.6)} className="text-center">
          <div className="h-[300px]"><div className="grid h-[240px] w-[300px] grid-rows-6 gap-1 rounded-2xl bg-cyan-500/20 p-3 ring-4 ring-cyan-400/60">
            {Array.from({ length: 6 }, (_, j) => (
              <motion.div key={j} className="rounded-md bg-cyan-400" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} style={{ opacity: 1 - j * 0.13, originX: 0 }} transition={{ delay: 2.9 + j * 0.08, duration: 0.6 }} />
            ))}
          </div></div>
          <figcaption className="mt-4 text-[44px] font-bold text-cyan-300">Vᵀ</figcaption>
          <div className="w-[300px] text-[24px] text-slate-400">rows vᵢᵀ: orthonormal “patterns”</div>
        </motion.figure>
      </div>
      <Stagger delay={3.4} gap={0.18} className="mt-auto grid grid-cols-3 gap-6">
        {[
          ['∀', 'Exists for every matrix', 'any shape, any rank'],
          ['λ', 'σᵢ = √λᵢ(AᵀA)', 'linked to eigenvalues'],
          ['↓', 'Sorted by importance', 'σ₁ carries the most'],
        ].map(([icon, t, s]) => (
          <Card key={t} className="flex items-center gap-6 px-8 py-6">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 text-[34px] font-bold text-white">{icon}</span>
            <div>
              <div className="text-[32px] font-semibold text-white">{t}</div>
              <div className="text-[24px] text-slate-400">{s}</div>
            </div>
          </Card>
        ))}
      </Stagger>
    </div>
  );
}

/* ───────────────────────── 5. Rank-one layers ───────────────────────── */
function LayersSlide({ d }) {
  const { decomp } = d;
  const N = 4, S = 215;
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="Rank-one layers">An image is a sum of simple layers</Heading>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-6 font-mono text-[40px] text-slate-200"
      >
        A = σ₁u₁v₁ᵀ + σ₂u₂v₂ᵀ + σ₃u₃v₃ᵀ + ⋯ + σᵣuᵣvᵣᵀ
      </motion.div>
      {decomp ? (
        <div className="mt-8 grid grid-cols-[170px_repeat(4,215px)] items-center gap-x-[80px] gap-y-4">
          <div className="text-[28px] font-semibold text-slate-400">layer</div>
          {decomp.layers.slice(0, N).map((rgba, i) => (
            <motion.figure
              key={`l${i}`}
              className="relative text-center"
              initial={{ opacity: 0, y: -60, rotate: -8 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: 1 + i * 0.5, duration: 0.8, ease: EASE }}
            >
              {i > 0 && <span className="absolute -left-[60px] top-[78px] text-[48px] font-bold text-violet-300">+</span>}
              <Pixels rgba={rgba} width={decomp.width} height={decomp.height} className="rounded-2xl ring-2 ring-white/15" style={{ width: S, height: S }} />
              <figcaption className="mt-2 font-mono text-[28px] text-violet-200">σ{sub(i + 1)}u{sub(i + 1)}v{sub(i + 1)}ᵀ</figcaption>
            </motion.figure>
          ))}
          <div className="text-[28px] font-semibold text-slate-400">running sum</div>
          {decomp.partials.slice(0, N).map((rgba, i) => (
            <motion.figure
              key={`p${i}`}
              className="text-center"
              initial={{ opacity: 0, y: 60, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 1.3 + i * 0.5, duration: 0.8, ease: EASE }}
            >
              <Pixels rgba={rgba} width={decomp.width} height={decomp.height} className="rounded-2xl ring-2 ring-cyan-300/40" style={{ width: S, height: S }} />
              <figcaption className="mt-2 text-[28px] font-semibold text-cyan-200">rank {i + 1}</figcaption>
            </motion.figure>
          ))}
        </div>
      ) : (
        <Shimmer className="mt-8 h-[600px]" />
      )}
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 3.4, duration: 0.8 }}
        className="mt-auto text-[30px] text-slate-300"
      >
        Each layer = <b className="text-white">column × row</b> (an outer product), so it looks like plaid. More layers → sharper picture.
      </motion.p>
    </div>
  );
}

/* ───────────────────────── 6. How compression works (build-up) ───────────────────────── */
function BuildSlide({ d, exportMode }) {
  const { frames, decomp } = d;
  const [step, replay] = useSequence(frames ? frames.length : 0, 420, { delay: 900, enabled: !!frames && !exportMode });
  const idx = exportMode && frames ? frames.length - 1 : step;
  const f = frames?.[idx];
  const k = f?.k ?? 1;
  const m = decomp?.height ?? 256, n = decomp?.width ?? 256;
  const keptFrac = (k * (m + n + 1)) / (m * n);
  const sigma = decomp?.singular[0] ?? [];
  const bars = 40;
  const logMax = Math.log10(sigma[0] || 1), logMin = Math.log10(sigma[bars - 1] || 1) - 0.3;

  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="How compression works">Keep only the top k layers</Heading>
      <div className="mt-8 grid grid-cols-[580px_1fr] gap-14">
        <div className="relative">
          {f ? (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: EASE }} className="relative">
              <Pixels rgba={f.rgba} width={decomp.width} height={decomp.height} className="rounded-3xl ring-2 ring-white/15" style={{ width: 580, height: 580, imageRendering: 'auto' }} />
              <div className="absolute left-5 top-5 rounded-2xl bg-black/60 px-6 py-3 font-mono text-[44px] font-bold text-white backdrop-blur">
                k = <motion.span key={k} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="inline-block">{k}</motion.span>
              </div>
              <button
                onClick={replay}
                className="absolute bottom-5 right-5 rounded-full bg-white/90 px-6 py-3 text-[24px] font-semibold text-ink-900 shadow-xl transition hover:scale-105"
              >
                ↻ Replay
              </button>
            </motion.div>
          ) : (
            <Shimmer className="h-[580px] w-[580px]" />
          )}
        </div>
        <div className="flex flex-col gap-8">
          <Stagger delay={0.5} gap={0.15} className="grid grid-cols-3 gap-6">
            <Card className="px-7 py-5">
              <div className="text-[24px] text-slate-400">rank k</div>
              <div className="font-mono text-[64px] font-bold text-white">{k}</div>
            </Card>
            <Card className="px-7 py-5">
              <div className="text-[24px] text-slate-400">PSNR</div>
              <div className="font-mono text-[64px] font-bold text-white">{f ? f.psnr.toFixed(1) : '…'}<span className="text-[30px] text-slate-400"> dB</span></div>
            </Card>
            <Card className="px-7 py-5">
              <div className="text-[24px] text-slate-400">energy kept</div>
              <div className="font-mono text-[64px] font-bold text-white">{f ? (f.energy * 100).toFixed(1) : '…'}<span className="text-[30px] text-slate-400">%</span></div>
            </Card>
          </Stagger>

          <Card className="px-8 py-6" from="right" initial="hidden" animate="show" transition={{ delay: 0.9, duration: 0.9, ease: EASE }}>
            <div className="mb-4 flex items-baseline justify-between text-[26px]">
              <span className="font-semibold text-white">Singular values σᵢ (first {bars}, log scale)</span>
              <span className="text-cyan-300">kept: {Math.min(k, bars)}{k > bars ? '+' : ''}</span>
            </div>
            <div className="flex h-[110px] items-end gap-[5px]">
              {Array.from({ length: bars }, (_, i) => {
                const h = sigma.length ? ((Math.log10(sigma[i]) - logMin) / (logMax - logMin)) * 100 : 10;
                const kept = i < k;
                return (
                  <motion.div
                    key={i}
                    className="flex-1 rounded-t-[4px]"
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(3, h)}%`, background: kept ? 'linear-gradient(#22d3ee,#8b5cf6)' : 'rgba(255,255,255,0.14)' }}
                    transition={{ height: { delay: 0.6 + i * 0.02, duration: 0.8, ease: EASE }, background: { duration: 0.3 } }}
                  />
                );
              })}
            </div>
          </Card>

          <Card className="px-8 py-6" from="right" initial="hidden" animate="show" transition={{ delay: 0.9, duration: 0.9, ease: EASE }}>
            <div className="text-[30px] text-slate-200">
              Store <span className="font-mono font-semibold text-cyan-300">k(m+n+1)</span> numbers instead of <span className="font-mono font-semibold text-white">m·n</span> <span className="text-slate-500">({m}×{n} here)</span>
            </div>
            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-4">
                <span className="w-[150px] text-[24px] text-slate-400">original</span>
                <div className="h-9 flex-1 rounded-lg bg-white/25" />
                <span className="w-[160px] text-right font-mono text-[26px] text-slate-300">{(m * n).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="w-[150px] text-[24px] text-slate-400">SVD, rank k</span>
                <div className="h-9 flex-1">
                  <motion.div className="h-full rounded-lg bg-gradient-to-r from-violet-500 to-cyan-400" animate={{ width: `${Math.min(100, keptFrac * 100)}%` }} transition={{ duration: 0.4 }} />
                </div>
                <span className="w-[160px] text-right font-mono text-[26px] text-cyan-300">{(k * (m + n + 1)).toLocaleString()}</span>
              </div>
            </div>
            <div className="mt-4 text-[24px] text-slate-400">
              Eckart–Young: A<sub>k</sub> is the <b className="text-slate-200">best</b> rank-k approximation of A.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── 7. Method ───────────────────────── */
function MethodSlide() {
  const steps = [
    ['🖼️', 'Load', 'downscale to ≤ 512 px'],
    ['🎨', 'Split', 'gray, or R · G · B'],
    ['🧮', 'Decompose', 'A = UΣVᵀ'],
    ['✂️', 'Truncate', 'keep top k'],
    ['🔁', 'Rebuild', 'Aₖ = UₖΣₖVₖᵀ'],
    ['📏', 'Measure', 'ratio · PSNR · energy'],
  ];
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="Method">From pixels to a squeezed image</Heading>
      <div className="relative mt-20">
        <motion.div
          className="absolute left-[110px] right-[110px] top-[100px] h-[6px] origin-left rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.6, duration: 2.2, ease: 'easeInOut' }}
        />
        <div className="relative grid grid-cols-6 gap-6">
          {steps.map(([icon, t, s], i) => (
            <motion.div
              key={t}
              className="flex flex-col items-center text-center"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 + i * 0.36, duration: 0.7, ease: EASE }}
            >
              <motion.div
                className="grid h-[200px] w-[200px] place-items-center rounded-full border-4 border-white/15 bg-ink-800 text-[84px] shadow-[0_0_60px_-10px_rgb(139_92_246/0.6)]"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.7 + i * 0.36, type: 'spring', stiffness: 200, damping: 14 }}
              >
                {icon}
              </motion.div>
              <div className="mt-6 font-mono text-[24px] text-cyan-300">0{i + 1}</div>
              <div className="text-[40px] font-bold text-white">{t}</div>
              <div className="mt-1 text-[26px] text-slate-400">{s}</div>
            </motion.div>
          ))}
        </div>
      </div>
      <Stagger delay={3.0} gap={0.2} className="mt-auto grid grid-cols-2 gap-8">
        <Card className="p-8">
          <div className="text-[30px] font-bold text-white">🐍 Jupyter notebook</div>
          <div className="mt-2 text-[26px] leading-snug text-slate-300">NumPy <span className="font-mono text-cyan-300">np.linalg.svd</span>, matplotlib, pandas, ipywidgets slider</div>
        </Card>
        <Card className="p-8">
          <div className="text-[30px] font-bold text-white">🌐 Web app</div>
          <div className="mt-2 text-[26px] leading-snug text-slate-300">React + our own JavaScript SVD (Householder + QL) in a Web Worker</div>
        </Card>
      </Stagger>
    </div>
  );
}

/* ───────────────────────── 8. Results ───────────────────────── */
function ResultsSlide() {
  const rows = deck.table.filter((r) => [5, 20, 50, 100].includes(r.k));
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="Results">Color compression at k = 5, 20, 50, 100</Heading>
      <motion.div
        className="mt-10 overflow-hidden rounded-3xl bg-white p-4 shadow-2xl"
        initial={{ clipPath: 'inset(0 100% 0 0 round 24px)' }}
        animate={{ clipPath: 'inset(0 0% 0 0 round 24px)' }}
        transition={{ delay: 0.5, duration: 1.8, ease: [0.65, 0, 0.35, 1] }}
      >
        <img src="/deck/04_color_ranks.png" alt="Color compression results" className="w-full" />
      </motion.div>
      <Stagger delay={2.2} gap={0.15} className="mt-auto grid grid-cols-4 gap-6">
        {rows.map((r) => (
          <Card key={r.k} className="p-6 text-center">
            <div className="font-mono text-[30px] text-cyan-300">k = {r.k}</div>
            <div className="mt-1 text-[48px] font-bold text-white">
              <Counter value={r['compression ratio']} format={fmt1} delay={2.4} />×<span className="text-[26px] font-medium text-slate-400"> smaller</span>
            </div>
            <div className="text-[26px] text-slate-300">
              PSNR <Counter value={r['PSNR color (dB)']} format={fmt1} delay={2.4} /> dB
            </div>
          </Card>
        ))}
      </Stagger>
    </div>
  );
}

/* ───────────────────────── 9. Metrics table ───────────────────────── */
function MetricsSlide() {
  const rows = deck.table.filter((r) => [5, 10, 20, 50, 100, 200].includes(r.k));
  const quality = (p) => (p >= 40 ? ['Excellent', 'text-emerald-300'] : p >= 30 ? ['Good', 'text-cyan-300'] : p >= 25 ? ['Fair', 'text-amber-300'] : ['Blurry', 'text-rose-300']);
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="Metrics">What each k costs and buys</Heading>
      <div className="mt-10 overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.04]">
        <div className="grid grid-cols-[130px_1fr_1.7fr_1.4fr_1fr] gap-12 border-b border-white/10 bg-white/[0.05] px-10 py-5 text-[26px] font-semibold uppercase tracking-wider text-slate-400">
          <div>k</div><div>Ratio</div><div>Storage saved</div><div>PSNR (gray)</div><div>Energy</div>
        </div>
        <Stagger delay={0.5} gap={0.14}>
          {rows.map((r, i) => {
            const [ql, qc] = quality(r['PSNR gray (dB)']);
            return (
              <Item key={r.k} from="left" className={`grid grid-cols-[130px_1fr_1.7fr_1.4fr_1fr] items-center gap-12 px-10 py-[18px] text-[38px] ${i % 2 ? 'bg-white/[0.02]' : ''}`}>
                <div className="font-mono font-bold text-cyan-300">{r.k}</div>
                <div className="font-mono font-semibold text-white"><Counter value={r['compression ratio']} format={fmt1} delay={0.6 + i * 0.14} />×</div>
                <div className="flex items-center gap-5">
                  <div className="h-5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <motion.div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" initial={{ width: 0 }} animate={{ width: `${r['storage saved (%)']}%` }} transition={{ delay: 0.7 + i * 0.14, duration: 1.4, ease: EASE }} />
                  </div>
                  <span className="w-[130px] text-right font-mono text-white"><Counter value={r['storage saved (%)']} format={fmt1} delay={0.6 + i * 0.14} />%</span>
                </div>
                <div className="font-mono text-white">
                  <Counter value={r['PSNR gray (dB)']} format={fmt1} delay={0.6 + i * 0.14} /> <span className={`ml-2 font-sans text-[26px] font-semibold ${qc}`}>{ql}</span>
                </div>
                <div className="font-mono text-slate-200"><Counter value={r['energy kept (%)']} format={fmt2} delay={0.6 + i * 0.14} />%</div>
              </Item>
            );
          })}
        </Stagger>
      </div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }} className="mt-auto text-[28px] text-slate-400">
        512 × 512 astronaut image · ratio = mn / k(m+n+1) · PSNR = 10·log₁₀(255² / MSE) · energy = Σᵢ≤ₖ σᵢ² / Σσᵢ²
      </motion.div>
    </div>
  );
}

/* ───────────────────────── 10. Trade-off chart ───────────────────────── */
function TradeoffSlide() {
  const W = 1060, H = 640, P = { l: 100, r: 30, t: 30, b: 90 };
  const pts = deck.curve;
  const xMax = 420, yMin = 10, yMax = 65;
  // log-scaled x axis so small k (where everything happens) gets room
  const x = (k) => P.l + (Math.log(k) / Math.log(xMax)) * (W - P.l - P.r);
  const y = (v) => P.t + (1 - (v - yMin) / (yMax - yMin)) * (H - P.t - P.b);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.k).toFixed(1)},${y(p.psnr).toFixed(1)}`).join('');
  const marks = pts.filter((p) => [5, 20, 50, 100].includes(p.k));
  const be = deck.breakEven;
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="Trade-off">Smaller file ⇄ better image</Heading>
      <div className="mt-8 grid flex-1 grid-cols-[1060px_1fr] gap-12">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-[1060px]">
          <motion.rect x={P.l} width={W - P.l - P.r} y={y(40)} height={y(30) - y(40)} fill="#22d3ee" initial={{ opacity: 0 }} animate={{ opacity: 0.1 }} transition={{ delay: 0.4 }} />
          <motion.text x={P.l + 16} y={y(35)} textAnchor="start" dominantBaseline="middle" fontSize="26" fill="#67e8f9" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            “good” zone 30–40 dB
          </motion.text>
          {[10, 20, 30, 40, 50, 60].map((v) => (
            <g key={v}>
              <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.08)" />
              <text x={P.l - 16} y={y(v)} textAnchor="end" dominantBaseline="middle" fontSize="26" fill="#94a3b8">{v}</text>
            </g>
          ))}
          {[1, 2, 5, 10, 20, 50, 100, 200, 400].map((v) => (
            <text key={v} x={x(v)} y={H - P.b + 40} textAnchor="middle" fontSize="26" fill="#94a3b8">{v}</text>
          ))}
          <text x={(P.l + W - P.r) / 2} y={H - 10} textAnchor="middle" fontSize="28" fill="#cbd5e1">rank k (log scale)</text>
          <text transform={`translate(28 ${(P.t + H - P.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize="28" fill="#cbd5e1">PSNR (dB)</text>

          <motion.line x1={x(be)} x2={x(be)} y1={P.t} y2={H - P.b} stroke="#f87171" strokeWidth="3" strokeDasharray="10 8"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 2.4, duration: 0.8 }} />
          <motion.text x={x(be) - 14} y={y(17)} textAnchor="end" fontSize="26" fill="#fca5a5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.8 }}>
            <tspan x={x(be) - 14}>break-even k ≈ {Math.round(be)}</tspan>
            <tspan x={x(be) - 14} dy="32">larger than raw beyond →</tspan>
          </motion.text>

          <defs>
            <linearGradient id="tline" x1="0" x2="1">
              <stop offset="0" stopColor="#a78bfa" />
              <stop offset="1" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <motion.path d={path} fill="none" stroke="url(#tline)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.6, duration: 2.2, ease: 'easeInOut' }} />
          {marks.map((p, i) => (
            <motion.g key={p.k} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} style={{ originX: `${x(p.k)}px`, originY: `${y(p.psnr)}px` }}
              transition={{ delay: 1.2 + i * 0.35, type: 'spring', stiffness: 260, damping: 15 }}>
              <circle cx={x(p.k)} cy={y(p.psnr)} r="12" fill="#fff" stroke="#8b5cf6" strokeWidth="5" />
              <text x={x(p.k) - 18} y={y(p.psnr) - 30} textAnchor="end" fontSize="28" fontWeight="700" fill="#fff">k={p.k}</text>
              <text x={x(p.k) - 18} y={y(p.psnr) + 2} textAnchor="end" fontSize="24" fill="#a5b4fc">{p.ratio.toFixed(1)}×</text>
            </motion.g>
          ))}
        </svg>
        <Stagger delay={1.6} gap={0.25} className="flex flex-col justify-center gap-6">
          <Card from="right" className="p-8">
            <div className="text-[26px] text-slate-400">Sweet spot</div>
            <div className="text-[56px] font-bold text-white">k ≈ 20–50</div>
            <div className="text-[28px] text-cyan-300">5–13× smaller, recognisable detail</div>
          </Card>
          <Card from="right" className="p-8">
            <div className="text-[26px] text-slate-400">Small k</div>
            <div className="text-[34px] font-semibold text-white">tiny file, blurry &amp; streaky</div>
          </Card>
          <Card from="right" className="p-8">
            <div className="text-[26px] text-slate-400">Large k</div>
            <div className="text-[34px] font-semibold text-white">sharp, but no savings</div>
          </Card>
        </Stagger>
      </div>
    </div>
  );
}

/* ───────────────────────── 11. Live demo ───────────────────────── */
function DemoSlide() {
  const { status, decomp, result, decompose, requestRank } = useSvd();
  const [k, setK] = useState(20);
  useEffect(() => {
    loadImageData('/samples/astronaut.jpg', 384).then(({ imageData }) => decompose(imageData, 'color'));
  }, [decompose]);
  const rank = decomp?.rank ?? 384;
  const kk = Math.min(k, rank);
  useEffect(() => { if (status === 'ready') requestRank(kk); }, [status, kk, requestRank]);
  const m = decomp?.height ?? 384, n = decomp?.width ?? 384;
  const ratio = (m * n) / (kk * (m + n + 1));
  const saved = 100 * (1 - 1 / ratio);
  const fill = ((kk - 1) / (rank - 1)) * 100;

  return (
    <div className={`flex h-full flex-col ${PAD}`} data-interactive>
      <Heading eyebrow="Live demo">Try it: real SVD, right here</Heading>
      <div className="mt-8 grid flex-1 grid-cols-[660px_1fr] gap-14">
        <div className="h-[660px] w-[660px]">
          {decomp ? (
            <CompareSlider original={decomp.original} compressed={result?.rgba ?? decomp.original} width={decomp.width} height={decomp.height} k={kk} boxStyle={{ width: 660, height: 660, maxHeight: 'none', maxWidth: 'none' }} large />
          ) : (
            <Shimmer className="h-full w-full" />
          )}
        </div>
        <div className="flex flex-col gap-7">
          <Card className="p-8" from="right" initial="hidden" animate="show" transition={{ delay: 0.5, duration: 0.9, ease: EASE }}>
            <div className="flex items-baseline justify-between">
              <span className="text-[30px] font-semibold text-white">rank k</span>
              <span className="font-mono text-[80px] font-bold leading-none text-white">{kk}</span>
            </div>
            <input type="range" className="k-slider k-slider-lg mt-6 w-full" min={1} max={rank} value={kk} onChange={(e) => setK(+e.target.value)} style={{ '--fill': `${fill}%` }} aria-label="rank k" />
            <div className="mt-6 grid grid-cols-5 gap-3">
              {[1, 5, 20, 50, 100].map((p) => (
                <button key={p} onClick={() => setK(p)} className={`rounded-xl py-3 font-mono text-[28px] transition ${kk === p ? 'bg-white font-bold text-ink-900' : 'bg-white/10 text-slate-200 hover:bg-white/20'}`}>
                  {p}
                </button>
              ))}
            </div>
          </Card>
          <div className="grid grid-cols-3 gap-5">
            {[
              ['ratio', `${ratio.toFixed(1)}×`],
              ['saved', `${saved.toFixed(1)}%`],
              ['PSNR', result ? `${result.psnr.toFixed(1)} dB` : '…'],
            ].map(([l, v]) => (
              <div key={l} className="rounded-[24px] border border-white/10 bg-white/[0.05] p-6">
                <div className="text-[24px] text-slate-400">{l}</div>
                <div className="font-mono text-[44px] font-bold text-white">{v}</div>
              </div>
            ))}
          </div>
          <div className="mt-auto flex items-center gap-8 rounded-[28px] border border-cyan-400/30 bg-cyan-400/5 p-7">
            <div className="grid h-[130px] w-[130px] shrink-0 place-items-center rounded-2xl border-4 border-dashed border-white/30 text-center text-[20px] leading-tight text-slate-400">QR code<br />here</div>
            <div>
              <div className="text-[26px] text-slate-400">Open it on your phone</div>
              <div className="font-mono text-[34px] font-semibold text-cyan-200">{META.demoUrl.replace('https://', '')}</div>
              <div className="text-[22px] text-slate-500">(placeholder until the app is deployed on Vercel)</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── 12. Applications ───────────────────────── */
function AppsSlide() {
  const apps = [
    ['🎬', 'Recommender systems', 'Low-rank factorisation of user × item ratings (Netflix Prize)'],
    ['📉', 'PCA', 'Principal components are right singular vectors of centred data'],
    ['🔎', 'Search engines (LSA)', 'Latent topics in term × document matrices'],
    ['🧹', 'Denoising', 'Dropping small σᵢ removes noise from images & signals'],
    ['🙂', 'Face recognition', '“Eigenfaces”: faces as combinations of a few patterns'],
    ['🤖', 'Compressing AI models', 'Low-rank factors shrink and fine-tune neural networks (e.g. LoRA)'],
  ];
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="Applications">SVD is everywhere</Heading>
      <Stagger delay={0.5} gap={0.13} className="mt-12 grid flex-1 grid-cols-3 grid-rows-2 gap-8">
        {apps.map(([icon, t, s], i) => (
          <Card key={t} from="pop" className="flex flex-col p-9 transition-transform hover:-translate-y-2">
            <motion.div className="text-[80px] leading-none" animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.37 }}>
              {icon}
            </motion.div>
            <div className="mt-6 text-[38px] font-bold text-white">{t}</div>
            <div className="mt-3 text-[27px] leading-snug text-slate-300">{s}</div>
          </Card>
        ))}
      </Stagger>
    </div>
  );
}

/* ───────────────────────── 13. Conclusion ───────────────────────── */
function ConclusionSlide() {
  const points = [
    ['Every image matrix factors as A = UΣVᵀ', 'and the top-k terms give the best rank-k approximation.'],
    ['Singular values of natural images decay fast', '99 % of the energy fits in just 36 of 512 values.'],
    ['k ≈ 20–50 is the sweet spot', '5–13× fewer numbers with recognisable detail.'],
    ['Same maths in Python and in the browser', 'notebook (NumPy) and a live web app (custom JS SVD).'],
  ];
  return (
    <div className={`flex h-full flex-col ${PAD}`}>
      <Heading eyebrow="Conclusion">What we learned</Heading>
      <div className="mt-12 grid flex-1 grid-cols-[1.5fr_1fr] gap-12">
        <Stagger delay={0.5} gap={0.3} className="flex flex-col gap-7">
          {points.map(([t, s]) => (
            <Item key={t} from="left" className="flex items-start gap-7">
              <svg viewBox="0 0 48 48" className="mt-1 h-[58px] w-[58px] shrink-0">
                <circle cx="24" cy="24" r="22" fill="rgb(34 211 238 / 0.15)" stroke="#22d3ee" strokeWidth="3" />
                <motion.path d="M14 25 l7 7 l13 -15" fill="none" stroke="#22d3ee" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"
                  variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1 } }} transition={{ duration: 0.6, delay: 0.3 }} />
              </svg>
              <div>
                <div className="text-[40px] font-bold leading-tight text-white">{t}</div>
                <div className="text-[29px] text-slate-400">{s}</div>
              </div>
            </Item>
          ))}
        </Stagger>
        <Stagger delay={1.6} gap={0.2} className="flex flex-col gap-6">
          <Card from="right" className="p-8">
            <div className="text-[30px] font-bold text-amber-300">Limitations</div>
            <ul className="mt-3 space-y-2 text-[27px] leading-snug text-slate-300">
              <li>• Plain SVD files are larger than JPEG</li>
              <li>• Full SVD is costly: O(mn·min(m,n))</li>
              <li>• Streaky artefacts at small k</li>
            </ul>
          </Card>
          <Card from="right" className="p-8">
            <div className="text-[30px] font-bold text-emerald-300">Future work</div>
            <ul className="mt-3 space-y-2 text-[27px] leading-snug text-slate-300">
              <li>• Randomised SVD for big photos</li>
              <li>• SVD on small blocks + quantisation</li>
              <li>• Choose k automatically for a target PSNR</li>
            </ul>
          </Card>
        </Stagger>
      </div>
    </div>
  );
}

/* ───────────────────────── 14. Thank you ───────────────────────── */
function ThanksSlide({ d }) {
  const dots = useMemo(() => Array.from({ length: 70 }, (_, i) => ({
    x: (Math.sin(i * 12.9898) * 43758.5453) % 1, y: (Math.sin(i * 78.233) * 12345.678) % 1, s: 6 + (i % 5) * 4, c: i % 3,
  })), []);
  return (
    <div className="relative flex h-full flex-col items-center justify-center text-center">
      {dots.map((p, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{ width: p.s, height: p.s, background: ['#a78bfa', '#22d3ee', '#f0abfc'][p.c] }}
          initial={{ left: '50%', top: '50%', opacity: 0, scale: 0 }}
          animate={{ left: `${50 + Math.abs(p.x) * 48 * Math.sign(p.x || 1)}%`, top: `${50 + Math.abs(p.y) * 46 * Math.sign(p.y || 1)}%`, opacity: [0, 0.9, 0.3], scale: 1 }}
          transition={{ duration: 2.4, delay: 0.2 + (i % 10) * 0.05, ease: EASE }}
        />
      ))}
      <h2 className="text-[200px] font-black leading-none tracking-tight">
        {'Thank you!'.split('').map((ch, i) => (
          <motion.span
            key={i}
            className="text-gradient inline-block"
            initial={{ opacity: 0, y: 140, scale: 0.4 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.06, type: 'spring', stiffness: 180, damping: 12 }}
          >
            {ch === ' ' ? ' ' : ch}
          </motion.span>
        ))}
      </h2>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 0.8 }} className="mt-6 text-[64px] font-semibold text-white">
        Questions? 🙋
      </motion.div>
      <Stagger delay={1.8} gap={0.15} className="mt-14 flex gap-6">
        {META.members.map((m, i) => (
          <Card key={i} className="px-9 py-5">
            <div className="text-[32px] font-semibold text-white">{m.name}</div>
            <div className="font-mono text-[24px] text-slate-400">{m.id}</div>
          </Card>
        ))}
      </Stagger>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.6 }} className="mt-12 text-[28px] text-slate-400">
        {META.course} · {META.teacher} · {META.university} · <span className="font-mono text-cyan-300">{META.demoUrl.replace('https://', '')}</span>
      </motion.div>
      {d && null}
    </div>
  );
}

export const SLIDES = [
  { title: 'Title', C: TitleSlide },
  { title: 'The problem', C: ProblemSlide },
  { title: 'Image as a matrix', C: MatrixSlide },
  { title: 'What is SVD', C: SvdSlide },
  { title: 'Rank-one layers', C: LayersSlide },
  { title: 'How compression works', C: BuildSlide },
  { title: 'Method', C: MethodSlide },
  { title: 'Results', C: ResultsSlide },
  { title: 'Metrics', C: MetricsSlide },
  { title: 'Trade-off', C: TradeoffSlide },
  { title: 'Live demo', C: DemoSlide },
  { title: 'Applications', C: AppsSlide },
  { title: 'Conclusion', C: ConclusionSlide },
  { title: 'Thank you', C: ThanksSlide },
];
export { BUILD_KS };
