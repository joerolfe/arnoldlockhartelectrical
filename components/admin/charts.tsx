import { money } from '@/lib/dates'

// Series colours validated for the dark surface (CVD-safe, adjacent pair): brand red + blue.
export const SERIES = { revenue: '#ef4444', profit: '#338ced' }

export type MonthPoint = { label: string; revenue: number; profit: number }

export function MonthlyChart({ data }: { data: MonthPoint[] }) {
  const W = 640, H = 250, padL = 8, padB = 28, padT = 22
  const max = Math.max(1, ...data.flatMap(d => [d.revenue, d.profit]))
  const nice = Math.pow(10, Math.floor(Math.log10(max)))
  const top = Math.ceil(max / nice) * nice
  const plotH = H - padB - padT
  const slot = (W - padL * 2) / data.length
  const bw = Math.min(26, slot / 2 - 6)
  const y = (v: number) => padT + plotH - (v / top) * plotH
  return (
    <div>
      <div className="mb-3 flex gap-4 text-xs text-gray-400">
        <span className="flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: SERIES.revenue }} />Revenue (paid)</span>
        <span className="flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: SERIES.profit }} />Profit after costs</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Revenue and profit by month">
        {[0, 0.5, 1].map(f => (
          <g key={f}>
            <line x1={padL} x2={W - padL} y1={y(top * f)} y2={y(top * f)} stroke="rgba(255,255,255,0.07)" />
            {f > 0 && <text x={padL} y={y(top * f) - 4} fontSize="10" fill="#6b7280">{money(top * f)}</text>}
          </g>
        ))}
        {data.map((d, i) => {
          const cx = padL + slot * i + slot / 2
          return (
            <g key={d.label}>
              <title>{`${d.label}: revenue ${money(d.revenue)}, profit ${money(d.profit)}`}</title>
              <rect x={cx - bw - 1} y={y(d.revenue)} width={bw} height={Math.max(0, y(0) - y(d.revenue))} rx="4" fill={SERIES.revenue} />
              <rect x={cx + 1} y={y(Math.max(0, d.profit))} width={bw} height={Math.max(0, y(0) - y(Math.max(0, d.profit)))} rx="4" fill={SERIES.profit} />
              {d.revenue > 0 && <text x={cx - bw / 2 - 1} y={y(d.revenue) - 5} fontSize="10" textAnchor="middle" fill="#e5e7eb">{money(d.revenue)}</text>}
              <text x={cx} y={H - 8} fontSize="11" textAnchor="middle" fill="#9ca3af">{d.label}</text>
            </g>
          )
        })}
      </svg>
      <details className="mt-3 text-xs text-gray-400">
        <summary className="cursor-pointer text-gray-500 hover:text-gray-300">View as table</summary>
        <table className="mt-2 w-full"><tbody>
          {data.map(d => <tr key={d.label} className="border-t border-white/5"><td className="py-1.5">{d.label}</td><td className="text-right">{money(d.revenue)}</td><td className="text-right">{money(d.profit)}</td></tr>)}
        </tbody></table>
      </details>
    </div>
  )
}

export function HBars({ rows, format = (n: number) => String(n), color = SERIES.revenue }: {
  rows: { label: string; value: number; sub?: string }[]; format?: (n: number) => string; color?: string
}) {
  const max = Math.max(1, ...rows.map(r => r.value))
  if (rows.length === 0) return <p className="text-sm text-gray-500">Not enough data yet.</p>
  return (
    <ul className="space-y-3">
      {rows.map(r => (
        <li key={r.label} title={`${r.label}: ${format(r.value)}${r.sub ? ' · ' + r.sub : ''}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-gray-300">{r.label}</span>
            <span className="shrink-0 font-semibold text-white">{format(r.value)}{r.sub && <span className="ml-2 text-xs font-normal text-gray-500">{r.sub}</span>}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  )
}
