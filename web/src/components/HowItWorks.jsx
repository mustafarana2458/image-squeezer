import { PixelCanvas, Reveal, SectionTitle } from './ui.jsx';

const STEPS = [
  {
    n: '01',
    title: 'An image is a matrix',
    body: 'A grayscale picture with m rows and n columns is just an m×n matrix A of brightness values (0–255). A color image is three of them: R, G and B.',
    visual: <MatrixGlyph />,
  },
  {
    n: '02',
    title: 'Factor it: A = UΣVᵀ',
    body: 'SVD splits A into orthonormal "pattern" matrices U and V and a diagonal Σ of singular values σ₁ ≥ σ₂ ≥ … ≥ 0 that rank how much each pattern matters.',
    visual: <SvdGlyph />,
  },
  {
    n: '03',
    title: 'Keep only the top k',
    body: 'Aₖ = Σᵢ≤ₖ σᵢuᵢvᵢᵀ is the best possible rank-k approximation (Eckart–Young). Store k(m+n+1) numbers instead of m·n.',
    visual: <TruncGlyph />,
  },
];

export default function HowItWorks({ decomp }) {
  return (
    <section id="how" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <SectionTitle eyebrow="How it works" title="Linear algebra, made visible">
        Singular Value Decomposition rewrites any image as a sum of simple rank-one layers, ordered from most to least important.
      </SectionTitle>

      <div className="grid gap-5 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 120} className="glass group p-6 transition hover:-translate-y-1 hover:border-violet-400/30">
            <div className="mb-5 flex h-28 items-center justify-center rounded-2xl bg-ink-950/60 ring-1 ring-white/5">{s.visual}</div>
            <div className="font-mono text-xs text-cyan-300/80">{s.n}</div>
            <h3 className="mt-1 text-lg font-semibold text-white">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.body}</p>
          </Reveal>
        ))}
      </div>

      {decomp && (
        <Reveal className="glass mt-8 p-6 sm:p-8">
          <h3 className="text-lg font-semibold text-white">Your image, layer by layer</h3>
          <p className="mt-1 text-sm text-slate-400">
            Top row: the individual rank-one layers σᵢuᵢvᵢᵀ (gray = 0). Bottom row: their running sum, i.e. the image at rank 1, 2, 3…
          </p>
          <div className="mt-6 overflow-x-auto pb-2">
            <div className="grid min-w-[640px] grid-cols-[auto_repeat(5,1fr)] items-center gap-3">
              <span className="text-xs font-medium text-slate-400">layer</span>
              {decomp.layers.map((rgba, i) => (
                <figure key={i} className="text-center">
                  <PixelCanvas rgba={rgba} width={decomp.width} height={decomp.height} className="w-full rounded-lg ring-1 ring-white/10" />
                  <figcaption className="mt-1 font-mono text-[11px] text-slate-400">σ{sub(i + 1)}u{sub(i + 1)}v{sub(i + 1)}ᵀ</figcaption>
                </figure>
              ))}
              <span className="text-xs font-medium text-slate-400">sum</span>
              {decomp.partials.map((rgba, i) => (
                <figure key={i} className="text-center">
                  <PixelCanvas rgba={rgba} width={decomp.width} height={decomp.height} className="w-full rounded-lg ring-1 ring-white/10" />
                  <figcaption className="mt-1 font-mono text-[11px] text-slate-400">rank {i + 1}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </Reveal>
      )}

      <Reveal className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="glass p-6">
          <h3 className="font-semibold text-white">Why does it work?</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Natural images are highly redundant: neighbouring rows and columns look alike, so the singular values drop off fast.
            A handful of layers already carry most of the “energy” ‖A‖² = Σσᵢ². The rest is fine texture and noise.
          </p>
        </div>
        <div className="glass p-6">
          <h3 className="font-semibold text-white">The trade-off</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Small k means a tiny file but a blurry, streaky image. Large k looks perfect, but once k &gt; mn/(m+n+1) you store
            <em> more</em> numbers than the raw pixels. Good choices live in between.
          </p>
        </div>
      </Reveal>
    </section>
  );
}

const sub = (n) => String(n).split('').map((d) => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');

function MatrixGlyph() {
  const cells = [];
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 8; j++) {
      const v = 0.25 + 0.6 * Math.abs(Math.sin(i * 0.9 + j * 0.5));
      cells.push(<rect key={`${i}-${j}`} x={j * 11} y={i * 11} width="10" height="10" rx="2" fill={`rgb(167 139 250 / ${v})`} />);
    }
  return <svg viewBox="0 0 88 66" className="h-20 animate-float">{cells}</svg>;
}

function SvdGlyph() {
  return (
    <svg viewBox="0 0 150 70" className="h-20">
      <rect x="2" y="5" width="34" height="60" rx="4" fill="#8b5cf6" opacity="0.75" />
      <text x="19" y="40" textAnchor="middle" fontSize="13" fill="white" fontWeight="700">U</text>
      <rect x="46" y="5" width="44" height="44" rx="4" fill="none" stroke="#e879f9" strokeOpacity="0.6" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={52 + i * 10.5} cy={11 + i * 10.5} r={5 - i} fill="#e879f9" />
      ))}
      <text x="68" y="62" textAnchor="middle" fontSize="11" fill="#e879f9" fontWeight="700">Σ</text>
      <rect x="100" y="5" width="48" height="44" rx="4" fill="#22d3ee" opacity="0.7" />
      <text x="124" y="32" textAnchor="middle" fontSize="13" fill="white" fontWeight="700">Vᵀ</text>
    </svg>
  );
}

function TruncGlyph() {
  return (
    <svg viewBox="0 0 120 70" className="h-20">
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect
          key={i}
          x={4 + i * 14}
          y={64 - 58 * Math.exp(-i * 0.55)}
          width="10"
          height={58 * Math.exp(-i * 0.55)}
          rx="3"
          fill={i < 3 ? 'url(#tg)' : 'rgb(255 255 255 / 0.12)'}
        />
      ))}
      <defs>
        <linearGradient id="tg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <line x1="45" x2="45" y1="2" y2="68" stroke="white" strokeDasharray="3 3" opacity="0.7" />
      <text x="49" y="10" fontSize="9" fill="white">k</text>
    </svg>
  );
}
