import React from 'react'

export function BarChart({ data, labelKey = 'name', valueKey = 'value', height = 200, color = '#6366f1' }) {
  if (!data?.length) return null
  const max = Math.max(...data.map(d => d[valueKey] || 0), 1)
  const barW = Math.max(20, Math.min(60, (100 / data.length)))

  return (
    <div className="w-full overflow-x-auto">
      <svg width="100%" height={height + 40} viewBox={`0 0 ${data.length * (barW + 8) + 40} ${height + 40}`} className="min-w-[200px]">
        {data.map((d, i) => {
          const val = d[valueKey] || 0
          const barH = (val / max) * height
          const x = i * (barW + 8) + 20
          return (
            <g key={i}>
              <rect x={x} y={height - barH} width={barW} height={barH} rx={4}
                fill={d.color || color} opacity={0.85} className="hover:opacity-100 transition-opacity" />
              <text x={x + barW / 2} y={height - barH - 6} textAnchor="middle" fill="#94a3b8" fontSize={10} fontFamily="monospace">
                {val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : val >= 1000 ? `${(val / 1000).toFixed(0)}K` : val}
              </text>
              <text x={x + barW / 2} y={height + 16} textAnchor="middle" fill="#64748b" fontSize={9}>
                {String(d[labelKey]).slice(0, 10)}
              </text>
            </g>
          )
        })}
        <line x1={16} y1={height} x2={data.length * (barW + 8) + 20} y2={height} stroke="#334155" strokeWidth={1} />
      </svg>
    </div>
  )
}

export function HorizontalBar({ data, labelKey = 'name', valueKey = 'value', maxItems = 10, color = '#6366f1', formatValue }) {
  if (!data?.length) return null
  const items = data.slice(0, maxItems)
  const max = Math.max(...items.map(d => d[valueKey] || 0), 1)

  return (
    <div className="space-y-2">
      {items.map((d, i) => {
        const val = d[valueKey] || 0
        const pct = (val / max) * 100
        const displayVal = formatValue ? formatValue(val) : val.toLocaleString()
        return (
          <div key={i}>
            <div className="flex justify-between text-xs mb-0.5">
              <span className="text-slate-300 truncate max-w-[200px]">{d[labelKey]}</span>
              <span className="text-slate-400 font-mono shrink-0 ml-2">{displayVal}</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-2">
              <div className="h-2 rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, background: d.color || color }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function DonutChart({ data, labelKey = 'name', valueKey = 'value', size = 160 }) {
  if (!data?.length) return null
  const total = data.reduce((s, d) => s + (d[valueKey] || 0), 0)
  if (!total) return null

  const colors = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']
  const r = size / 2 - 8
  const cx = size / 2
  const cy = size / 2
  let angle = -90

  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {data.slice(0, 8).map((d, i) => {
          const val = d[valueKey] || 0
          const sweep = (val / total) * 360
          const startAngle = angle
          angle += sweep
          const startRad = (startAngle * Math.PI) / 180
          const endRad = ((startAngle + sweep) * Math.PI) / 180
          const x1 = cx + r * Math.cos(startRad)
          const y1 = cy + r * Math.sin(startRad)
          const x2 = cx + r * Math.cos(endRad)
          const y2 = cy + r * Math.sin(endRad)
          const large = sweep > 180 ? 1 : 0
          const ir = r * 0.6

          const ix1 = cx + ir * Math.cos(endRad)
          const iy1 = cy + ir * Math.sin(endRad)
          const ix2 = cx + ir * Math.cos(startRad)
          const iy2 = cy + ir * Math.sin(startRad)

          return (
            <path key={i}
              d={`M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${ir} ${ir} 0 ${large} 0 ${ix2} ${iy2} Z`}
              fill={d.color || colors[i % colors.length]}
              opacity={0.85}
              className="hover:opacity-100 transition-opacity"
            />
          )
        })}
        <text x={cx} y={cy - 4} textAnchor="middle" fill="white" fontSize={14} fontWeight="bold">{total.toLocaleString()}</text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill="#64748b" fontSize={9}>Total</text>
      </svg>
      <div className="space-y-1.5">
        {data.slice(0, 8).map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: d.color || colors[i % colors.length] }} />
            <span className="text-slate-300 truncate max-w-[120px]">{d[labelKey]}</span>
            <span className="text-slate-500 ml-auto">{((d[valueKey] / total) * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SparkLine({ values, width = 120, height = 32, color = '#6366f1' }) {
  if (!values?.length || values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const step = width / (values.length - 1)

  const points = values.map((v, i) => `${i * step},${height - ((v - min) / range) * (height - 4) - 2}`).join(' ')

  return (
    <svg width={width} height={height} className="inline-block">
      <polyline points={points} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={(values.length - 1) * step} cy={height - ((values[values.length - 1] - min) / range) * (height - 4) - 2}
        r={2.5} fill={color} />
    </svg>
  )
}

export function StatTile({ label, value, sub, trend, color = 'brand' }) {
  const colorMap = {
    brand: 'from-brand-500/10 to-transparent border-brand-500/20 text-brand-400',
    emerald: 'from-emerald-500/10 to-transparent border-emerald-500/20 text-emerald-400',
    amber: 'from-amber-500/10 to-transparent border-amber-500/20 text-amber-400',
    cyan: 'from-cyan-500/10 to-transparent border-cyan-500/20 text-cyan-400',
    red: 'from-red-500/10 to-transparent border-red-500/20 text-red-400',
    purple: 'from-purple-500/10 to-transparent border-purple-500/20 text-purple-400',
  }
  const cls = colorMap[color] || colorMap.brand

  return (
    <div className={`rounded-xl p-4 bg-gradient-to-br ${cls} border`}>
      <p className="text-[10px] text-slate-500 uppercase tracking-wide">{label}</p>
      <p className="text-xl font-bold text-white mt-1">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      {trend != null && (
        <p className={`text-xs mt-1 ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
        </p>
      )}
    </div>
  )
}
