import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function MethodBreakdown() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function analyze() {
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=method-breakdown&keyword=${encodeURIComponent(keyword)}&pages=5`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function exportCSV() {
    if (!data?.methods) return
    const rows = [['Method', 'Awards', 'Value (Cr)', 'Share %', 'Unique Winners', 'Competition Ratio', 'Top Winner']]
    data.methods.forEach(m => rows.push([m.name, m.awards, m.valueCrore?.toFixed(2), m.sharePercent, m.uniqueWinners, m.competitionRatio?.toFixed(2), m.topWinner]))
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'method-breakdown.csv'; el.click()
  }

  const maxAwards = data?.methods ? Math.max(...data.methods.map(m => m.awards), 1) : 1

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Procurement Method Breakdown</h1>
        <p className="text-slate-400 text-sm mt-0.5">OTM vs LTM vs Direct — which methods have more competition?</p>
      </div>

      <div className="flex gap-3">
        <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Filter by sector (optional)..." className="flex-1" onKeyDown={e => e.key === 'Enter' && analyze()} />
        <button onClick={analyze} disabled={loading} className="px-5 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50">
          {loading ? 'Analyzing...' : 'Breakdown Methods'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <div className="glass rounded-xl p-4 border border-blue-500/20">
              <p className="text-[10px] text-slate-400">Award Methods</p>
              <p className="text-lg font-bold text-blue-400">{data.methods?.length}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-brand-500/20">
              <p className="text-[10px] text-slate-400">Total Value</p>
              <p className="text-lg font-bold text-brand-500">{formatBDT(data.totalValue)}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-slate-700/50">
              <p className="text-[10px] text-slate-400">Awards + Tenders</p>
              <p className="text-lg font-bold text-white">{data.awardsAnalyzed} + {data.tendersAnalyzed}</p>
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={exportCSV} className="px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600">Export CSV</button>
          </div>

          <div className="glass rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-4">Award Methods</h2>
            <div className="space-y-4">
              {data.methods?.map((m, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-white font-medium">{m.name}</span>
                      <span className="text-[10px] text-slate-500">{m.awards} awards · {m.sharePercent}%</span>
                    </div>
                    <span className="text-sm text-brand-500 font-mono">{m.valueCrore?.toFixed(1)} Cr</span>
                  </div>
                  <div className="h-6 bg-slate-800 rounded-full overflow-hidden relative">
                    <div className="h-full bg-gradient-to-r from-blue-500/60 to-cyan-500/60 rounded-full" style={{ width: `${(m.awards / maxAwards) * 100}%` }} />
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-[10px] text-slate-500">
                    <span>{m.uniqueWinners} unique winners</span>
                    <span>Competition: {(m.competitionRatio * 100).toFixed(0)}%</span>
                    <span>Top: {m.topWinner} ({m.topWinnerWins}x)</span>
                    <span>{m.districts} districts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {data.tenderMethods?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-3">Tender Methods (published tenders)</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.tenderMethods.map((m, i) => (
                  <div key={i} className="rounded-xl p-3 bg-slate-800/50 border border-slate-700/50">
                    <p className="text-sm text-white font-medium">{m.name}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-slate-400">{m.count} tenders</span>
                      {m.live > 0 && <span className="text-xs text-emerald-400">{m.live} live</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Click "Breakdown Methods" to compare procurement methods</div>}
    </div>
  )
}
