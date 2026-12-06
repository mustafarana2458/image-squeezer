import { useCallback, useEffect, useRef, useState } from 'react';
import { loadImageData, useSvd } from './lib/useSvd.js';
import CompareSlider from './components/CompareSlider.jsx';
import SingularChart from './components/SingularChart.jsx';
import Metrics from './components/Metrics.jsx';
import HowItWorks from './components/HowItWorks.jsx';
import { Reveal, SectionTitle } from './components/ui.jsx';

const SAMPLES = [
  { id: 'astronaut', label: 'Astronaut', src: '/samples/astronaut.jpg' },
  { id: 'cat', label: 'Cat', src: '/samples/cat.jpg' },
  { id: 'coffee', label: 'Coffee', src: '/samples/coffee.jpg' },
];
const MAX_SIDE = 512;
const PRESETS = [5, 20, 50, 100];

export default function App() {
  const { status, progress, decomp, result, error, decompose, requestRank } = useSvd();
  const [source, setSource] = useState({ kind: 'sample', id: SAMPLES[0].id, name: SAMPLES[0].label });
  const [imageInfo, setImageInfo] = useState(null); // { imageData, originalSize }
  const [mode, setMode] = useState('color');
  const [k, setK] = useState(20);
  const [dragOver, setDragOver] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const compressedCanvas = useRef(null);
  const fileInput = useRef(null);

  // 1. Load + downscale the chosen image
  const loadSource = useCallback(async (src, meta) => {
    try {
      setLoadError(null);
      const info = await loadImageData(src, MAX_SIDE);
      setImageInfo(info);
      setSource(meta);
    } catch {
      setLoadError('Could not read that file. Please try a JPG, PNG or WebP image.');
    }
  }, []);

  useEffect(() => {
    loadSource(SAMPLES[0].src, { kind: 'sample', id: SAMPLES[0].id, name: SAMPLES[0].label });
  }, [loadSource]);

  // 2. Decompose whenever the image or the color mode changes
  useEffect(() => {
    if (imageInfo) decompose(imageInfo.imageData, mode);
  }, [imageInfo, mode, decompose]);

  // 3. Reconstruct whenever k changes (coalesced inside the hook)
  const rank = decomp?.rank ?? MAX_SIDE;
  const kEff = Math.min(k, rank);
  useEffect(() => {
    if (status === 'ready' && decomp) requestRank(kEff);
  }, [status, decomp, kEff, requestRank]);

  const onFiles = (files) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setLoadError('That is not an image file.');
      return;
    }
    loadSource(file, { kind: 'upload', id: 'upload', name: file.name });
  };

  const download = () => {
    compressedCanvas.current?.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      const base = source.name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_');
      a.download = `${base}_svd_k${kEff}_${mode}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  };

  const busy = status === 'decomposing';
  const channels = mode === 'gray' ? 1 : 3;
  const fill = rank > 1 ? ((kEff - 1) / (rank - 1)) * 100 : 100;

  return (
    <div className="min-h-screen overflow-x-hidden">
      <Nav />

      {/* ---------------- Hero ---------------- */}
      <header className="relative mx-auto max-w-6xl px-4 pb-14 pt-16 text-center sm:px-6 sm:pt-24">
        <div className="pointer-events-none absolute left-1/2 top-10 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-violet-600/25 blur-3xl" />
        <p className="animate-fade-up mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-slate-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> Runs 100% in your browser · no uploads
        </p>
        <h1 className="animate-fade-up mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl" style={{ animationDelay: '80ms' }}>
          Squeeze images with <span className="text-gradient">linear algebra</span>
        </h1>
        <p className="animate-fade-up mx-auto mt-5 max-w-2xl text-base text-slate-400 sm:text-lg" style={{ animationDelay: '160ms' }}>
          Image Squeezer compresses pictures using the Singular Value Decomposition. Drag the slider to keep more or fewer
          singular values and watch quality and file size trade places in real time.
        </p>
        <div className="animate-fade-up mt-8 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: '240ms' }}>
          <a href="#demo" className="rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:scale-[1.03] hover:shadow-violet-700/50">
            Try the demo
          </a>
          <a href="#how" className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/5">
            How it works
          </a>
        </div>
        <div className="animate-fade-up mt-10 font-mono text-lg text-slate-300 sm:text-2xl" style={{ animationDelay: '320ms' }}>
          A <span className="text-slate-500">=</span> <span className="text-violet-300">U</span>
          <span className="text-fuchsia-300">Σ</span>
          <span className="text-cyan-300">V</span>
          <sup className="text-cyan-300">T</sup>
          <span className="mx-3 text-slate-600">→</span>
          A<sub>k</sub> <span className="text-slate-500">=</span> Σ<sub>i≤k</sub> σ<sub>i</sub>u<sub>i</sub>v<sub>i</sub>
          <sup>T</sup>
        </div>
      </header>

      {/* ---------------- Demo ---------------- */}
      <main
        id="demo"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 sm:px-6"
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false); }}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); onFiles(e.dataTransfer.files); }}
      >
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Viewer */}
          <section className="glass relative flex min-h-[320px] flex-col p-3 sm:p-4 animate-fade-up" aria-label="Comparison viewer">
            <div className="flex flex-1 items-center justify-center">
              {decomp ? (
                <CompareSlider
                  original={decomp.original}
                  compressed={result?.rgba ?? decomp.original}
                  width={decomp.width}
                  height={decomp.height}
                  k={kEff}
                  compressedRef={compressedCanvas}
                />
              ) : (
                <div className="aspect-square w-full max-w-md animate-shimmer rounded-2xl bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.06),transparent)] bg-[length:200%_100%]" />
              )}
            </div>
            {busy && <LoadingOverlay progress={progress} />}
            {dragOver && (
              <div className="absolute inset-0 z-20 grid place-items-center rounded-3xl border-2 border-dashed border-cyan-300/70 bg-ink-900/80 text-lg font-semibold text-cyan-200 backdrop-blur-sm">
                Drop to squeeze it ✨
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
              <span className="truncate">
                {source.name}
                {imageInfo && (
                  <>
                    {' '}· {imageInfo.originalSize.width}×{imageInfo.originalSize.height}
                    {imageInfo.originalSize.width !== imageInfo.imageData.width && <> → {imageInfo.imageData.width}×{imageInfo.imageData.height}</>}
                  </>
                )}
              </span>
              <span>Drag the handle to compare ↔</span>
            </div>
          </section>

          {/* Controls */}
          <aside className="flex flex-col gap-5 animate-fade-up" style={{ animationDelay: '100ms' }}>
            <div className="glass p-5">
              <h2 className="text-sm font-semibold text-white">1 · Pick an image</h2>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {SAMPLES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => loadSource(s.src, { kind: 'sample', id: s.id, name: s.label })}
                    className={`group relative overflow-hidden rounded-xl ring-2 transition ${source.id === s.id ? 'ring-cyan-400' : 'ring-transparent hover:ring-white/30'}`}
                    aria-pressed={source.id === s.id}
                  >
                    <img src={s.src} alt={s.label} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-110" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pb-1 pt-4 text-[11px] font-medium text-white">{s.label}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => fileInput.current?.click()}
                className={`mt-3 flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition ${source.kind === 'upload' ? 'border-cyan-400/60 bg-cyan-400/5' : 'border-white/15 hover:border-violet-400/60 hover:bg-white/[0.03]'}`}
              >
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-violet-300">
                  <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="text-sm font-medium text-slate-200">Drop your image or click to upload</span>
                <span className="text-[11px] text-slate-500">Resized to max {MAX_SIDE}px · stays on your device</span>
              </button>
              <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
              {(loadError || error) && <p className="mt-2 text-xs text-rose-300">{loadError || error}</p>}
            </div>

            <div className="glass p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">2 · Choose rank k</h2>
                <ModeToggle mode={mode} setMode={setMode} disabled={busy} />
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-mono text-4xl font-bold tabular-nums text-white">{kEff}</span>
                <span className="text-xs text-slate-500">{decomp ? `of ${rank} singular values` : 'computing…'}</span>
              </div>
              <input
                type="range"
                className="k-slider mt-3 w-full"
                min={1}
                max={rank}
                value={kEff}
                disabled={!decomp || busy}
                onChange={(e) => setK(Number(e.target.value))}
                style={{ '--fill': `${fill}%` }}
                aria-label="Rank k"
              />
              <div className="mt-3 flex gap-2">
                {PRESETS.filter((p) => p <= rank).map((p) => (
                  <button
                    key={p}
                    onClick={() => setK(p)}
                    disabled={!decomp || busy}
                    className={`flex-1 rounded-lg py-1.5 font-mono text-xs transition ${kEff === p ? 'bg-white text-ink-900 font-semibold' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
                  >
                    k={p}
                  </button>
                ))}
              </div>
              <button
                onClick={download}
                disabled={!result || busy}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/30 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-40"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16" />
                </svg>
                Download compressed image
              </button>
            </div>
          </aside>
        </div>

        {decomp && (
          <div className="mt-5 grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
            <section className="glass p-5 lg:order-2">
              <h2 className="mb-1 text-sm font-semibold text-white">Singular value spectrum</h2>
              <p className="mb-4 text-xs text-slate-400">The shaded region is what you keep. Click the chart to jump to that k.</p>
              <SingularChart singular={decomp.singular} mode={mode} k={kEff} onPickK={setK} />
            </section>
            <section className="glass p-5 lg:order-1">
              <h2 className="mb-4 text-sm font-semibold text-white">3 · Live metrics</h2>
              <Metrics width={decomp.width} height={decomp.height} channels={channels} k={kEff} result={result} />
            </section>
          </div>
        )}
      </main>

      <HowItWorks decomp={decomp} />

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <Reveal>
          <SectionTitle eyebrow="Where SVD shows up" title="Beyond image compression" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['🎬', 'Recommenders', 'Netflix-style matrix factorization of user × item ratings.'],
              ['🔎', 'Search (LSA)', 'Latent semantic analysis finds topics in term × document matrices.'],
              ['📉', 'PCA', 'Principal components of data are the right singular vectors.'],
              ['🧹', 'Denoising', 'Dropping small σᵢ removes noise from signals and images.'],
            ].map(([icon, t, d]) => (
              <div key={t} className="glass p-5 transition hover:-translate-y-1">
                <div className="text-2xl">{icon}</div>
                <h3 className="mt-2 font-semibold text-white">{t}</h3>
                <p className="mt-1 text-sm text-slate-400">{d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-xs text-slate-500">
        Image Squeezer · a Linear Algebra project · SVD computed with a custom JavaScript eigen-solver in a Web Worker
      </footer>
    </div>
  );
}

function Nav() {
  return (
    <nav className="sticky top-0 z-30 border-b border-white/5 bg-ink-900/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#" className="flex items-center gap-2 font-semibold text-white">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          Image Squeezer
        </a>
        <div className="flex items-center gap-1 text-sm text-slate-300">
          <a href="#demo" className="rounded-full px-3 py-1.5 transition hover:bg-white/5 hover:text-white">Demo</a>
          <a href="#how" className="rounded-full px-3 py-1.5 transition hover:bg-white/5 hover:text-white">How it works</a>
          <a href="/slides" className="rounded-full bg-white/10 px-3 py-1.5 font-medium text-white transition hover:bg-white/20">Slides</a>
        </div>
      </div>
    </nav>
  );
}

function ModeToggle({ mode, setMode, disabled }) {
  return (
    <div className="relative inline-flex rounded-full bg-white/5 p-1 text-xs ring-1 ring-white/10">
      <span
        className="absolute inset-y-1 w-[calc(50%-4px)] rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 transition-transform duration-300"
        style={{ transform: mode === 'color' ? 'translateX(100%)' : 'translateX(0)' }}
      />
      {['gray', 'color'].map((m) => (
        <button
          key={m}
          disabled={disabled}
          onClick={() => setMode(m)}
          aria-pressed={mode === m}
          className={`relative z-10 w-16 rounded-full py-1 font-medium transition ${mode === m ? 'text-white' : 'text-slate-400 hover:text-slate-200'}`}
        >
          {m === 'gray' ? 'Gray' : 'Color'}
        </button>
      ))}
    </div>
  );
}

function LoadingOverlay({ progress }) {
  const pct = Math.round(progress.value * 100);
  return (
    <div className="absolute inset-0 z-10 grid place-items-center rounded-3xl bg-ink-900/70 backdrop-blur-sm" role="status" aria-live="polite">
      <div className="w-64 text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-cyan-400" />
        <div className="text-sm font-semibold text-white">Computing SVD… {pct}%</div>
        <div className="mt-1 text-xs text-slate-400">{progress.label}</div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
