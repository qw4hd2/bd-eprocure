import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function MarketShare() {
  const [keyword, setKeyword] = useState('')
  const [district, setDistrict] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function analyze() {
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=market-share&keyword=${encodeURIComponent(keyword)}&district=${encodeURIComponent(district)}&pages=5`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function exportCSV() {
    if (!data?.companies) return
    const rows = [['Company', 'Wins', 'Value (Cr)', 'Market Share %', 'Districts']]
    data.companies.forEach(c => rows.push([c.name, c.wins, c.valueCrore?.toFixed(2), c.sharePercent, c.districts]))
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'market-share.csv'; el.click()
  }

  const hhiColor = !data ? '' : data.hhi > 2500 ? 'text-red-400' : data.hhi > 1500 ? 'text-amber-400' : data.hhi > 1000 ? 'text-blue-400' : 'text-emerald-400'
  const concColor = !data ? '' : data.concentration?.includes('Highly Conc') ? 'text-red-400 bg-red-500/15' : data.concentration?.includes('Moderate') ? 'text-amber-400 bg-amber-500/15' : 'text-emerald-400 bg-emerald-500/15'

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Market Share & HHI Index</h1>
        <p className="text-slate-400 text-sm mt-0.5">Market concentration analysis — how monopolized is a sector?</p>
      </div>

      <div className="flex gap-3">
        <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Sector keyword (road, IT, building)..." className="flex-1" onKeyDown={e => e.key === 'Enter' && analyze()} />
        <input value={district} onChange={e => setDistrict(e.target.value)} placeholder="District (optional)..." className="w-48" />
        <button onClick={analyze} disabled={loading} className="px-5 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Analyzing...' : 'Analyze Market'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="glass rounded-xl p-3 border border-slate-700/50">
              <p className="text-[10px] text-slate-400">Total Awards</p>
              <p className="text-lg font-bold text-white">{data.totalAwards}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-brand-500/20">
              <p className="text-[10px] text-slate-400">Total Value</p>
              <p className="text-lg font-bold text-brand-500">{data.totalValueCrore?.toFixed(1)} Cr</p>
            </div>
            <div className="glass rounded-xl p-3 border border-slate-700/50">
              <p className="text-[10px] text-slate-400">Companies</p>
              <p className="text-lg font-bold text-white">{data.uniqueCompanies}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-slate-700/50">
              <p className="text-[10px] text-slate-400">HHI Index</p>
              <p className={`text-lg font-bold ${hhiColor}`}>{data.hhi}</p>
            </div>
            <div className="glass rounded-xl p-3">
              <p className="text-[10px] text-slate-400">Concentration</p>
              <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-bold ${concColor}`}>{data.concentration}</span>
            </div>
          </div>

          <div className="glass rounded-xl p-4 border border-slate-700/30">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-slate-400">Top 3 share: <span className="text-white font-bold">{data.top3Share?.toFixed(1)}%</span> · Top 5: <span className="text-white font-bold">{data.top5Share?.toFixed(1)}%</span></p>
              <button onClick={exportCSV} className="px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600">Export CSV</button>
            </div>
            <div className="flex h-8 rounded-full overflow-hidden bg-slate-800">
              {data.companies?.slice(0, 8).map((c, i) => {
                const colors = ['bg-brand-500', 'bg-emerald-500', 'bg-amber-500', 'bg-purple-500', 'bg-cyan-500', 'bg-blue-500', 'bg-red-500', 'bg-pink-500']
                return c.sharePercent > 1 ? (
                  <div key={i} className={`${colors[i]} flex items-center justify-center`} style={{ width: `${c.sharePercent}%` }}
                    title={`${c.name}: ${c.sharePercent}%`}>
                    {c.sharePercent > 5 && <span className="text-[9px] text-white font-bold truncate px-1">{c.sharePercent.toFixed(0)}%</span>}
                  </div>
                ) : null
              })}
            </div>
          </div>

          <div className="glass rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 text-left">
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium w-8">#</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium">Company</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Wins</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Value</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Share</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Districts</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium">Bar</th>
                  </tr>
                </thead>
                <tbody>
                  {data.companies?.slice(0, 20).map((c, i) => (
                    <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                      <td className="px-4 py-2.5 text-xs text-slate-500">{i + 1}</td>
                      <td className="px-4 py-2.5 text-white max-w-[250px] truncate">{c.name}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs">{c.wins}</td>
                      <td className="px-4 py-2.5 text-right text-brand-500 text-xs">{formatBDT(c.value)}</td>
                      <td className="px-4 py-2.5 text-right text-xs font-bold">{c.sharePercent}%</td>
                      <td className="px-4 py-2.5 text-right text-xs">{c.districts}</td>
                      <td className="px-4 py-2.5 w-32">
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-brand-500 rounded-full" style={{ width: `${Math.min(c.sharePercent * 2, 100)}%` }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Click "Analyze Market" to calculate concentration index</div>}
    </div>
  )
}
