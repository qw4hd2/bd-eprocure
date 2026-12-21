import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function MinistrySpending() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState('table')

  async function analyze() {
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=ministry-spend&keyword=${encodeURIComponent(keyword)}&pages=5`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function exportCSV() {
    if (!data?.ministries) return
    const rows = [['Ministry', 'Awards', 'Total Value (Cr)', 'Avg Value (Cr)', 'Share %', 'Unique Winners', 'PEs', 'Districts', 'Top Winner', 'Efficiency']]
    data.ministries.forEach(m => rows.push([m.name, m.awards, m.totalValueCrore?.toFixed(2), m.avgValueCrore?.toFixed(2), m.sharePercent, m.uniqueWinners, m.uniquePEs, m.districts, m.topWinner, m.efficiency?.toFixed(2)]))
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'ministry-spending.csv'; el.click()
  }

  const maxValue = data?.ministries ? Math.max(...data.ministries.map(m => m.totalValue), 1) : 1

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Ministry Spending Dashboard</h1>
        <p className="text-slate-400 text-sm mt-0.5">Which ministries spend the most, and how competitive is their procurement?</p>
      </div>

      <div className="flex gap-3">
        <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Filter by sector keyword (optional)..." className="flex-1" onKeyDown={e => e.key === 'Enter' && analyze()} />
        <button onClick={analyze} disabled={loading} className="px-5 py-2 bg-purple-500 text-white rounded-lg text-sm hover:bg-purple-600 disabled:opacity-50">
          {loading ? 'Analyzing...' : 'Analyze Ministries'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="glass rounded-xl p-4 border border-purple-500/20">
              <p className="text-[10px] text-slate-400">Total Ministries</p>
              <p className="text-lg font-bold text-purple-400">{data.totalMinistries}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-brand-500/20">
              <p className="text-[10px] text-slate-400">Total Spend</p>
              <p className="text-lg font-bold text-brand-500">{formatBDT(data.totalSpend)}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-amber-500/20">
              <p className="text-[10px] text-slate-400">Top Spender</p>
              <p className="text-xs font-bold text-amber-400 truncate">{data.topSpender?.replace('Ministry of ', '')}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-emerald-500/20">
              <p className="text-[10px] text-slate-400">Most Competitive</p>
              <p className="text-xs font-bold text-emerald-400 truncate">{data.mostCompetitive?.replace('Ministry of ', '')}</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <button onClick={() => setView('table')} className={`px-3 py-1 text-xs rounded-lg ${view === 'table' ? 'bg-brand-500 text-white' : 'glass text-slate-400 hover:text-white'}`}>Table</button>
              <button onClick={() => setView('bars')} className={`px-3 py-1 text-xs rounded-lg ${view === 'bars' ? 'bg-brand-500 text-white' : 'glass text-slate-400 hover:text-white'}`}>Bar Chart</button>
            </div>
            <button onClick={exportCSV} className="px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600">Export CSV</button>
          </div>

          {view === 'bars' ? (
            <div className="glass rounded-xl p-5 space-y-3">
              {data.ministries?.slice(0, 15).map((m, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-300 truncate max-w-[300px]">{m.name.replace('Ministry of ', '')}</span>
                    <span className="text-xs text-brand-500 font-mono shrink-0">{m.totalValueCrore?.toFixed(1)} Cr</span>
                  </div>
                  <div className="h-6 bg-slate-800 rounded-full overflow-hidden relative">
                    <div className="h-full bg-gradient-to-r from-purple-500/60 to-brand-500/60 rounded-full flex items-center pl-2"
                      style={{ width: `${Math.max((m.totalValue / maxValue) * 100, 3)}%` }}>
                      <span className="text-[10px] text-white/80 whitespace-nowrap">{m.awards} awards · {m.sharePercent}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="glass rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50 text-left">
                      <th className="px-4 py-3 text-xs text-slate-400 font-medium">Ministry</th>
                      <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Awards</th>
                      <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Total Value</th>
                      <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Share</th>
                      <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Winners</th>
                      <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">PEs</th>
                      <th className="px-4 py-3 text-xs text-slate-400 font-medium">Top Winner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.ministries?.map((m, i) => (
                      <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                        <td className="px-4 py-3 text-white max-w-[250px] truncate">{m.name.replace('Ministry of ', '')}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs">{m.awards}</td>
                        <td className="px-4 py-3 text-right text-brand-500">{formatBDT(m.totalValue)}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-xs text-slate-300">{m.sharePercent}%</span>
                        </td>
                        <td className="px-4 py-3 text-right text-xs">{m.uniqueWinners}</td>
                        <td className="px-4 py-3 text-right text-xs">{m.uniquePEs}</td>
                        <td className="px-4 py-3 text-xs text-slate-400 max-w-[200px] truncate">{m.topWinner}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Click "Analyze Ministries" to see spending breakdown</div>}
    </div>
  )
}
