import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'
import PageSearch from './PageSearch'

export default function CartelDetector() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [riskFilter, setRiskFilter] = useState('')

  async function scan() {
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=cartel&keyword=${encodeURIComponent(keyword)}&pages=5`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function exportCSV() {
    if (!data?.rings) return
    const rows = [['Company A', 'Company B', 'Shared PEs', 'Shared Districts', 'Total Wins', 'Total Value', 'Turn Taking', 'Risk']]
    data.rings.forEach(r => rows.push([r.companies[0], r.companies[1], r.sharedPEs, r.sharedDistricts, r.totalWins, r.totalValue, r.turnTaking, r.risk]))
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'cartel-analysis.csv'; el.click()
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Cartel / Collusion Detector</h1>
        <p className="text-slate-400 text-sm mt-0.5">Find suspicious bidding rings — companies that always appear together or take turns winning</p>
      </div>

      <PageSearch
        keyword={keyword}
        onKeywordChange={setKeyword}
        onSearch={scan}
        placeholder="Filter by keyword (optional)..."
        loading={loading}
        resultCount={data?.suspiciousRings}
      >
        <select value={riskFilter} onChange={e => setRiskFilter(e.target.value)}
          className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[120px]">
          <option value="">All Risk Levels</option>
          <option value="high">High Risk</option>
          <option value="medium">Medium Risk</option>
        </select>
      </PageSearch>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="glass rounded-xl p-4 border border-slate-700/50">
              <p className="text-xs text-slate-400">Awards Analyzed</p>
              <p className="text-xl font-bold text-white">{data.awardsAnalyzed}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-red-500/30">
              <p className="text-xs text-slate-400">Suspicious Rings</p>
              <p className="text-xl font-bold text-red-400">{data.suspiciousRings}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-amber-500/30">
              <p className="text-xs text-slate-400">High Risk</p>
              <p className="text-xl font-bold text-amber-400">{data.highRisk}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-slate-700/50">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-400">Export</p>
              </div>
              <button onClick={exportCSV} className="mt-1 px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded hover:bg-slate-600">CSV</button>
            </div>
          </div>

          {data.rings?.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-white">Bidding Rings</h2>
              {data.rings.filter(r => !riskFilter || r.risk === riskFilter).map((ring, i) => (
                <div key={i} className={`glass rounded-xl p-4 border ${ring.risk === 'high' ? 'border-red-500/40' : 'border-amber-500/30'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ring.risk === 'high' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
                          {ring.risk.toUpperCase()}
                        </span>
                        {ring.turnTaking && <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-500/20 text-purple-400">TURN-TAKING</span>}
                      </div>
                      <p className="text-sm text-white font-medium">{ring.companies[0]}</p>
                      <p className="text-xs text-slate-500 my-0.5">↔ appears with</p>
                      <p className="text-sm text-white font-medium">{ring.companies[1]}</p>
                    </div>
                    <div className="text-right text-xs space-y-1 shrink-0">
                      <p className="text-slate-400">{ring.sharedPEs} shared PEs</p>
                      <p className="text-slate-400">{ring.sharedDistricts} shared districts</p>
                      <p className="text-brand-500 font-medium">{ring.totalWins} combined wins</p>
                      <p className="text-emerald-400">{formatBDT(ring.totalValue)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {data.soloPlayers?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-3">Solo Players (single PE dependency)</h2>
              <div className="space-y-2">
                {data.soloPlayers.map((s, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800/40">
                    <div>
                      <p className="text-sm text-white">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.singlePE}</p>
                    </div>
                    <div className="text-right text-xs">
                      <p className="text-brand-500">{s.wins} wins</p>
                      <p className="text-slate-400">{s.districts} district{s.districts > 1 ? 's' : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.rings?.length === 0 && <div className="text-center py-12 text-slate-500">No suspicious bidding rings detected</div>}
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Click "Detect Cartels" to scan recent awards for collusion patterns</div>}
    </div>
  )
}
