import { useTweened } from './ui.jsx';

/** Live metrics tiles for the current rank k. */
export default function Metrics({ width, height, channels, k, result }) {
  const m = height, n = width;
  const original = m * n * channels;
  const stored = k * (m + n + 1) * channels;
  const ratio = original / stored;
  const saved = (1 - stored / original) * 100;
  const breakEven = Math.floor((m * n) / (m + n + 1));

  const tRatio = useTweened(ratio);
  const tSaved = useTweened(saved);
  const tPsnr = useTweened(result && Number.isFinite(result.psnr) ? result.psnr : 0);
  const tEnergy = useTweened(result ? result.energy * 100 : 0);

  const psnr = result?.psnr;
  const quality =
    psnr == null ? null
    : !Number.isFinite(psnr) || psnr >= 40 ? { label: 'Excellent', cls: 'text-emerald-300 bg-emerald-400/10 ring-emerald-400/30', icon: '★' }
    : psnr >= 30 ? { label: 'Good', cls: 'text-cyan-300 bg-cyan-400/10 ring-cyan-400/30', icon: '●' }
    : psnr >= 25 ? { label: 'Fair', cls: 'text-amber-300 bg-amber-400/10 ring-amber-400/30', icon: '◐' }
    : { label: 'Blurry', cls: 'text-rose-300 bg-rose-400/10 ring-rose-400/30', icon: '○' };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <Tile label="Compression ratio" value={`${tRatio.toFixed(ratio < 10 ? 2 : 1)}×`} hint={ratio < 1 ? 'larger than original!' : 'smaller'} />
        <Tile
          label="Storage saved"
          value={`${tSaved.toFixed(1)}%`}
          hint={saved < 0 ? `k > ${breakEven} costs more than raw pixels` : `${fmtInt(stored)} of ${fmtInt(original)} numbers`}
          warn={saved < 0}
        />
        <Tile
          label="PSNR"
          value={psnr == null ? '—' : Number.isFinite(psnr) ? `${tPsnr.toFixed(1)} dB` : '∞ dB'}
          hint={quality && (
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ring-1 ${quality.cls}`}>
              <span aria-hidden>{quality.icon}</span>{quality.label}
            </span>
          )}
        />
        <Tile label="Energy kept" value={result ? `${tEnergy.toFixed(2)}%` : '—'} hint="Σσᵢ² for i ≤ k" />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Stores <span className="font-mono text-slate-400">k(m+n+1)</span> numbers per channel instead of{' '}
        <span className="font-mono text-slate-400">m·n</span> ({m}×{n}). Break-even at k ≈ {breakEven}.
        {result && <> MSE = {result.mse.toFixed(2)}.</>}
      </p>
    </div>
  );
}

function Tile({ label, value, hint, warn }) {
  return (
    <div className={`rounded-2xl border p-3.5 transition-colors ${warn ? 'border-rose-400/30 bg-rose-500/5' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{label}</div>
      <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">{value}</div>
      <div className="mt-1 min-h-5 text-[11px] text-slate-400">{hint}</div>
    </div>
  );
}

const fmtInt = (v) => Math.round(v).toLocaleString();
