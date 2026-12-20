import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function RiskScore() {
  const [entity, setEntity] = useState('')
  const [type, setType] = useState('contractor')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function analyze() {
    if (!entity.trim()) return
    setLoading(true)
    try {
      const param = type === 'contractor' ? 'contractor' : 'pe'
      const r = await fetch(`/api/analytics?action=risk-score&${param}=${encodeURIComponent(entity)}&pages=3`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  const scoreColor = s => s >= 75 ? 'text-red-400' : s >= 50 ? 'text-orange-400' : s >= 25 ? 'text-amber-400' : 'text-emerald-400'
  const strokeColor = s => s >= 75 ? '#f87171' : s >= 50 ? '#fb923c' : s >= 25 ? '#fbbf24' : '#34d399'
  const levelLabel = s => s >= 75 ? 'Critical' : s >= 50 ? 'High' : s >= 25 ? 'Medium' : 'Low'
  const levelBg = s => s >= 75 ? 'bg-red-500/15 text-red-400' : s >= 50 ? 'bg-orange-500/15 text-orange-400' : s >= 25 ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'

  const radius = 70
  const circumference = 2 * Math.PI * radius
  const score = data?.riskScore ?? 0
  const dashOffset = circumference - (score / 100) * circumference

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Risk Score Calculator</h1>
        <p className="text-slate-400 text-sm mt-0.5">Composite 0–100 risk assessment combining monopoly, repeat-winner, value anomaly & competition signals</p>
      </div>

      <div className="flex gap-3">
        <select value={type} onChange={e => setType(e.target.value)} className="bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm">
          <option value="contractor">Contractor</option>
          <option value="pe">Procuring Entity</option>
        </select>
        <input value={entity} onChange={e => setEntity(e.target.value)} placeholder={type === 'contractor' ? 'Enter contractor name...' : 'Enter PE name...'} className="flex-1" onKeyDown={e => e.key === 'Enter' && analyze()} />
        <button onClick={analyze} disabled={loading || !entity.trim()} className="px-5 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Analyzing...' : 'Analyze Risk'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid lg:grid-cols-3 gap-5">
            {/* Gauge */}
            <div className="glass rounded-xl p-5 flex flex-col items-center justify-center">
              <svg width="180" height="180" viewBox="0 0 180 180">
                <circle cx="90" cy="90" r={radius} fill="none" stroke="#1e293b" strokeWidth="12" />
                <circle
                  cx="90" cy="90" r={radius} fill="none"
                  stroke={strokeColor(score)} strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 90 90)"
                  style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                />
                <text x="90" y="82" textAnchor="middle" className={scoreColor(score)} style={{ fontSize: '36px', fontWeight: 700 }} fill="currentColor">{score}</text>
                <text x="90" y="105" textAnchor="middle" fill="#94a3b8" style={{ fontSize: '12px' }}>/ 100</text>
              </svg>
              <span className={`mt-3 px-3 py-1 rounded-full text-xs font-bold ${levelBg(score)}`}>{levelLabel(score)} Risk</span>
              <p className="text-slate-500 text-xs mt-2">{data.entityName}</p>
            </div>

            {/* Sub-scores */}
            <div className="lg:col-span-2 grid grid-cols-2 gap-3">
              {[
                { label: 'Monopoly', key: 'monopoly', desc: 'Single-winner dominance' },
                { label: 'Repeat Winner', key: 'repeatWinner', desc: 'Same winner across tenders' },
                { label: 'Value Anomaly', key: 'valueAnomaly', desc: 'Outlier contract values' },
                { label: 'Competition', key: 'competition', desc: 'Low bidder diversity' },
              ].map(({ label, key, desc }) => {
                const val = data.breakdown?.[key] ?? 0
                return (
                  <div key={key} className="rounded-xl p-4 bg-slate-800/50 border border-slate-700/50">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="text-sm font-medium text-white">{label}</p>
                        <p className="text-[10px] text-slate-500">{desc}</p>
                      </div>
                      <span className={`text-lg font-bold font-mono ${scoreColor(val * 4)}`}>{val}</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(val / 25) * 100}%`, backgroundColor: strokeColor(val * 4) }} />
                    </div>
                    <p className="text-[10px] text-slate-500 text-right mt-1">/ 25</p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Red Flags */}
          {data.redFlags?.length > 0 && (
            <div className="glass rounded-xl p-5 border border-red-500/20">
              <h2 className="text-sm font-semibold text-red-400 mb-3">Red Flags</h2>
              <ul className="space-y-1.5">
                {data.redFlags.map((flag, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="text-red-400 mt-0.5 shrink-0">•</span>
                    {flag}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Details */}
          <div className="glass rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-3">Analysis Details</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[
                ['Total Awards', data.details?.totalAwards],
                ['Unique Winners', data.details?.uniqueWinners],
                ['Top Winner Share', `${data.details?.topWinnerSharePct ?? 0}%`],
                ['Max/Median Ratio', `${data.details?.maxValueRatio ?? 0}x`],
                ['Median Value', formatBDT(data.details?.medianValue ?? 0)],
              ].map(([label, val], i) => (
                <div key={i} className="rounded-lg p-3 bg-slate-800/50 border border-slate-700/50 text-center">
                  <p className="text-[10px] text-slate-400">{label}</p>
                  <p className="text-sm font-bold text-white mt-1">{val}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Enter a contractor or PE name to calculate risk score</div>}
    </div>
  )
}
