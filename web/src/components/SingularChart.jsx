import { useEffect, useMemo, useRef, useState } from 'react';

const SERIES = {
  gray: [{ name: 'Luminance', color: '#a78bfa', dash: '' }],
  color: [
    { name: 'Red', color: '#f87171', dash: '' },
    { name: 'Green', color: '#4ade80', dash: '6 4' },
    { name: 'Blue', color: '#60a5fa', dash: '2 3' },
  ],
};

const PAD = { l: 56, r: 16, t: 16, b: 36 };

/**
 * Two views, one y-axis each (never dual-axis):
 *   - singular values σᵢ on a log scale
 *   - cumulative energy Σσ² / total (%)
 * Hover shows a crosshair + tooltip; clicking sets k.
 */
export default function SingularChart({ singular, mode, k, onPickK }) {
  const [view, setView] = useState('sigma');
  const [hover, setHover] = useState(null);
  const svgRef = useRef(null);
  const boxRef = useRef(null);
  // Match the SVG coordinate system to the real pixel width so text stays legible on phones.
  const [W, setW] = useState(720);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, []);
  const H = W < 500 ? 230 : 280;
  const series = SERIES[singular.length === 1 ? 'gray' : 'color'] ?? SERIES[mode];
  const r = singular[0].length;

  const data = useMemo(() => {
    return singular.map((S) => {
      const total = S.reduce((a, s) => a + s * s, 0) || 1;
      let acc = 0;
      const energy = Array.from(S, (s) => ((acc += s * s), (100 * acc) / total));
      const logS = Array.from(S, (s) => Math.log10(Math.max(s, 1e-6)));
      return { S, energy, logS };
    });
  }, [singular]);

  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const x = (i) => PAD.l + (r === 1 ? 0 : (i / (r - 1)) * iw);

  // y domain
  let yMin, yMax, ticks, fmt;
  if (view === 'sigma') {
    const all = data.flatMap((d) => d.logS);
    yMax = Math.ceil(Math.max(...all));
    // ignore the numerical noise floor when picking the bottom of the axis
    yMin = Math.floor(Math.max(Math.min(...all), yMax - 6));
    ticks = [];
    for (let v = yMin; v <= yMax; v++) ticks.push(v);
    fmt = (v) => (v >= 3 || v <= -1 ? `10${sup(v)}` : `${10 ** v}`);
  } else {
    yMin = 0; yMax = 100; ticks = [0, 25, 50, 75, 100]; fmt = (v) => `${v}%`;
  }
  const y = (v) => PAD.t + ih - ((Math.min(Math.max(v, yMin), yMax) - yMin) / (yMax - yMin || 1)) * ih;
  const value = (d, i) => (view === 'sigma' ? d.logS[i] : d.energy[i]);

  const paths = data.map((d) => {
    let p = '';
    for (let i = 0; i < r; i++) p += `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(value(d, i)).toFixed(1)}`;
    return p;
  });

  const kx = x(Math.min(k, r) - 1);

  const idxFromEvent = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    return Math.round(((px - PAD.l) / iw) * (r - 1));
  };
  const onMove = (e) => {
    const i = idxFromEvent(e);
    setHover(i >= 0 && i < r ? i : null);
  };
  const onClick = (e) => {
    const i = idxFromEvent(e);
    if (i >= 0 && i < r) onPickK(i + 1);
  };

  const hoverLeft = hover != null ? (x(hover) / W) * 100 : 0;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-white/5 p-1 text-sm ring-1 ring-white/10" role="tablist">
          {[
            ['sigma', 'σᵢ (log scale)'],
            ['energy', 'Cumulative energy'],
          ].map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={`rounded-full px-4 py-1.5 transition ${view === id ? 'bg-white text-ink-900 font-semibold shadow' : 'text-slate-300 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {series.length > 1 && (
          <div className="flex items-center gap-4 text-xs text-slate-300">
            {series.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-2">
                <svg width="22" height="6"><line x1="0" y1="3" x2="22" y2="3" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dash} /></svg>
                {s.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="relative" ref={boxRef}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full cursor-crosshair"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          onClick={onClick}
          role="img"
          aria-label={view === 'sigma' ? 'Singular values on a log scale' : 'Cumulative energy captured by the first k singular values'}
        >
          {/* retained region */}
          <rect x={PAD.l} y={PAD.t} width={Math.max(0, kx - PAD.l)} height={ih} fill="url(#kept)" />
          <defs>
            <linearGradient id="kept" x1="0" x2="1">
              <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.16" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="rgb(255 255 255 / 0.07)" />
              <text x={PAD.l - 10} y={y(t)} textAnchor="end" dominantBaseline="middle" fontSize="11" fill="#94a3b8">{fmt(t)}</text>
            </g>
          ))}
          {xTicks(r).map((t) => (
            <text key={t} x={x(t - 1)} y={H - PAD.b + 20} textAnchor="middle" fontSize="11" fill="#94a3b8">{t}</text>
          ))}
          <text x={W - PAD.r} y={H - 4} textAnchor="end" fontSize="11" fill="#64748b">index i →</text>
          {paths.map((p, c) => (
            <path key={c} d={p} fill="none" stroke={series[c].color} strokeWidth="2" strokeDasharray={series[c].dash} strokeLinejoin="round" />
          ))}
          {/* k marker */}
          <line x1={kx} x2={kx} y1={PAD.t} y2={PAD.t + ih} stroke="#fff" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.8" />
          <text x={Math.min(kx + 6, W - 60)} y={PAD.t + 12} fontSize="11" fontWeight="600" fill="#fff">k = {k}</text>
          {hover != null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="rgb(255 255 255 / 0.35)" />
              {data.map((d, c) => (
                <circle key={c} cx={x(hover)} cy={y(value(d, hover))} r="4.5" fill={series[c].color} stroke="#0b0b14" strokeWidth="2" />
              ))}
            </g>
          )}
        </svg>
        {hover != null && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-40 rounded-xl border border-white/10 bg-ink-800/95 px-3 py-2 text-xs shadow-xl backdrop-blur"
            style={hoverLeft > 60 ? { right: `${100 - hoverLeft + 2}%` } : { left: `${hoverLeft + 2}%` }}
          >
            <div className="mb-1 font-semibold text-white">i = {hover + 1}</div>
            {data.map((d, c) => (
              <div key={c} className="flex items-center justify-between gap-3 text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: series[c].color }} />
                  {series[c].name}
                </span>
                <span className="font-mono text-slate-100">
                  σ={fmtNum(d.S[hover])} · {d.energy[hover].toFixed(1)}%
                </span>
              </div>
            ))}
            <div className="mt-1 text-[10px] text-slate-500">click to set k</div>
          </div>
        )}
      </div>
    </div>
  );
}

function xTicks(r) {
  const step = r <= 50 ? 10 : r <= 200 ? 50 : 100;
  const out = [1];
  for (let t = step; t <= r; t += step) out.push(t);
  return out;
}
function sup(n) {
  const map = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return String(n).split('').map((ch) => map[ch]).join('');
}
function fmtNum(v) {
  if (v >= 1000) return v.toExponential(2);
  if (v >= 10) return v.toFixed(1);
  return v.toFixed(3);
}
