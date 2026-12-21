import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function ContractorGrowth() {
  const [contractor, setContractor] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function analyze() {
    if (!contractor.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=growth&contractor=${encodeURIComponent(contractor)}`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function exportCSV() {
    if (!data?.timeline) return
    const rows = [['Year', 'Wins', 'Value (BDT)', 'Value (Cr)', 'Districts', 'Clients', 'Avg Deal Size']]
    data.timeline.forEach(t => rows.push([t.year, t.wins, t.value, t.valueCrore?.toFixed(2), t.districts, t.clients, t.avgDealSize]))
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'contractor-growth.csv'; el.click()
  }

  const trendColor = { growing: 'text-emerald-400', declining: 'text-red-400', 'insufficient-data': 'text-slate-400' }
  const trendLabel = { growing: 'Growing', declining: 'Declining', 'insufficient-data': 'Need More Data' }
  const maxWins = data?.timeline ? Math.max(...data.timeline.map(t => t.wins), 1) : 1
  const maxValue = data?.timeline ? Math.max(...data.timeline.map(t => t.valueCrore), 1) : 1

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Contractor Growth Tracker</h1>
        <p className="text-slate-400 text-sm mt-0.5">Year-over-year win rate, value growth, and expansion analysis</p>
      </div>

      <div className="flex gap-3">
        <input value={contractor} onChange={e => setContractor(e.target.value)} placeholder="Enter contractor name..." className="flex-1" onKeyDown={e => e.key === 'Enter' && analyze()} />
        <button onClick={analyze} disabled={loading || !contractor.trim()} className="px-5 py-2 bg-emerald-500 text-white rounded-lg text-sm hover:bg-emerald-600 disabled:opacity-50">
          {loading ? 'Analyzing...' : 'Track Growth'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="glass rounded-xl p-3 border border-slate-700/50">
              <p className="text-[10px] text-slate-400">Total Wins</p>
              <p className="text-lg font-bold text-white">{data.totalWins}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-emerald-500/20">
              <p className="text-[10px] text-slate-400">Total Value</p>
              <p className="text-lg font-bold text-emerald-400">{formatBDT(data.totalValue)}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-blue-500/20">
              <p className="text-[10px] text-slate-400">Years Active</p>
              <p className="text-lg font-bold text-blue-400">{data.yearsActive}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-purple-500/20">
              <p className="text-[10px] text-slate-400">Trend</p>
              <p className={`text-lg font-bold ${trendColor[data.trend]}`}>{trendLabel[data.trend]}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-slate-700/50">
              <button onClick={exportCSV} className="mt-1 px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded hover:bg-slate-600">Export CSV</button>
            </div>
          </div>

          {data.timeline?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-4">Year-over-Year Performance</h2>
              <div className="space-y-3">
                {data.timeline.map((t, i) => (
                  <div key={i} className="grid grid-cols-12 gap-3 items-center">
                    <div className="col-span-1">
                      <span className="text-sm font-bold text-white">{t.year}</span>
                    </div>
                    <div className="col-span-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-4 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500/60 rounded-full" style={{ width: `${(t.wins / maxWins) * 100}%` }} />
                        </div>
                        <span className="text-xs text-slate-300 w-8 text-right font-mono">{t.wins}</span>
                      </div>
                    </div>
                    <div className="col-span-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-4 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-brand-500/60 rounded-full" style={{ width: `${(t.valueCrore / maxValue) * 100}%` }} />
                        </div>
                        <span className="text-xs text-brand-500 w-16 text-right">{t.valueCrore?.toFixed(1)} Cr</span>
                      </div>
                    </div>
                    <div className="col-span-1 text-center">
                      <span className="text-xs text-slate-400">{t.districts}d</span>
                    </div>
                    <div className="col-span-2 text-right">
                      <span className="text-xs text-slate-400">{t.clients} clients</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.growth?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-3">Growth Rates</h2>
              <div className="grid md:grid-cols-3 gap-3">
                {data.growth.map((g, i) => (
                  <div key={i} className="rounded-xl p-3 bg-slate-800/50 border border-slate-700/50">
                    <p className="text-xs text-slate-400 mb-2">{g.period}</p>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Win Growth</span>
                        <span className={g.winGrowth > 0 ? 'text-emerald-400' : g.winGrowth < 0 ? 'text-red-400' : 'text-slate-400'}>
                          {g.winGrowth !== null ? `${g.winGrowth > 0 ? '+' : ''}${g.winGrowth}%` : '—'}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Value Growth</span>
                        <span className={g.valueGrowth > 0 ? 'text-emerald-400' : g.valueGrowth < 0 ? 'text-red-400' : 'text-slate-400'}>
                          {g.valueGrowth !== null ? `${g.valueGrowth > 0 ? '+' : ''}${g.valueGrowth}%` : '—'}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Avg Deal Size</span>
                        <span className={g.dealSizeGrowth > 0 ? 'text-emerald-400' : g.dealSizeGrowth < 0 ? 'text-red-400' : 'text-slate-400'}>
                          {g.dealSizeGrowth !== null ? `${g.dealSizeGrowth > 0 ? '+' : ''}${g.dealSizeGrowth}%` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-5">
            {data.topDistricts?.length > 0 && (
              <div className="glass rounded-xl p-5">
                <h2 className="text-sm font-semibold text-white mb-3">Top Districts</h2>
                <div className="space-y-2">
                  {data.topDistricts.map(([district, count], i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-slate-300">{district}</span>
                      <span className="text-brand-500 font-mono">{count} wins</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {data.topClients?.length > 0 && (
              <div className="glass rounded-xl p-5">
                <h2 className="text-sm font-semibold text-white mb-3">Top Clients (PEs)</h2>
                <div className="space-y-2">
                  {data.topClients.map(([pe, count], i) => (
                    <div key={i} className="flex justify-between text-sm gap-3">
                      <span className="text-slate-300 truncate">{pe}</span>
                      <span className="text-brand-500 font-mono shrink-0">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Enter a contractor name and click "Track Growth" to see their evolution</div>}
    </div>
  )
}
