import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'
import PageSearch from './PageSearch'

const depBadge = {
  Critical: 'bg-red-500/15 text-red-400 border-red-500/30',
  High: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  Moderate: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  Low: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
}

export default function PEDependency() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState({})
  const [depFilter, setDepFilter] = useState('')

  async function scan() {
    if (!keyword.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=pe-dependency&keyword=${encodeURIComponent(keyword)}&pages=3`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function toggle(i) {
    setExpanded(p => ({ ...p, [i]: !p[i] }))
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">PE Dependency Tracker</h1>
        <p className="text-slate-400 text-sm mt-0.5">Which PEs are dangerously dependent on single contractors?</p>
      </div>

      <PageSearch
        keyword={keyword}
        onKeywordChange={setKeyword}
        onSearch={scan}
        placeholder="Sector keyword (road, building, water...)"
        loading={loading}
        resultCount={data?.peList?.length}
      >
        <select value={depFilter} onChange={e => setDepFilter(e.target.value)}
          className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[140px]">
          <option value="">All Levels</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Moderate">Moderate</option>
          <option value="Low">Low</option>
        </select>
      </PageSearch>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['PEs Analyzed', data.summary?.totalPEs || data.peList?.length || 0, 'brand'],
              ['Critical', data.summary?.critical || 0, 'red'],
              ['High Risk', data.summary?.high || 0, 'amber'],
              ['Low Risk', data.summary?.low || 0, 'emerald'],
            ].map(([label, val, color], i) => {
              const c = { brand: 'border-brand-500/20 text-brand-400', red: 'border-red-500/20 text-red-400', amber: 'border-amber-500/20 text-amber-400', emerald: 'border-emerald-500/20 text-emerald-400' }
              return (
                <div key={i} className={`rounded-xl p-3.5 bg-slate-800/50 border ${c[color]} text-center`}>
                  <p className="text-[10px] text-slate-400">{label}</p>
                  <p className="text-xl font-bold">{val}</p>
                </div>
              )
            })}
          </div>

          {data.riskiestPEs?.length > 0 && (
            <div className="glass rounded-xl p-4 border border-red-500/20">
              <h2 className="text-sm font-semibold text-red-400 mb-3">Riskiest PEs</h2>
              <div className="flex flex-wrap gap-2">
                {data.riskiestPEs.map((pe, i) => (
                  <div key={i} className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${depBadge[pe.dependencyLevel] || depBadge.High}`}>
                    {pe.pe} <span className="text-slate-400 ml-1">({pe.topContractorShare}% → {pe.topContractor})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.peList?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-3">Full PE Analysis</h2>
              <div className="space-y-1">
                {data.peList.filter(pe => !depFilter || pe.dependencyLevel === depFilter).map((pe, i) => (
                  <div key={i}>
                    <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-800/40 cursor-pointer transition-colors" onClick={() => toggle(i)}>
                      <span className="text-slate-500 text-xs w-4">{expanded[i] ? '▼' : '▶'}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-200 truncate">{pe.pe}</p>
                        <p className="text-[11px] text-slate-500">{pe.totalAwards} awards · {pe.uniqueContractors} contractors · {formatBDT(pe.totalValue)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-24">
                          <div className="flex justify-between text-[10px] mb-0.5">
                            <span className="text-slate-500">Top: {pe.topContractorShare}%</span>
                          </div>
                          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${pe.topContractorShare > 70 ? 'bg-red-500' : pe.topContractorShare > 50 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                              style={{ width: `${Math.min(pe.topContractorShare, 100)}%` }} />
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-500 w-14 text-right">HHI: {pe.hhi}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${depBadge[pe.dependencyLevel] || depBadge.Low}`}>
                          {pe.dependencyLevel}
                        </span>
                        {pe.singleSourceRisk && (
                          <span className="px-1.5 py-0.5 bg-red-500/20 text-red-400 rounded text-[9px] font-bold">SOLE</span>
                        )}
                      </div>
                    </div>
                    {expanded[i] && pe.contractors?.length > 0 && (
                      <div className="ml-9 mb-2 p-3 rounded-lg bg-slate-800/30 border border-slate-700/30">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-slate-700/30">
                              <th className="text-left text-slate-500 py-1">Contractor</th>
                              <th className="text-right text-slate-500 py-1">Wins</th>
                              <th className="text-right text-slate-500 py-1">Value</th>
                              <th className="text-right text-slate-500 py-1">Share</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pe.contractors.map((c, j) => (
                              <tr key={j} className="border-b border-slate-700/20">
                                <td className="py-1 text-slate-300 max-w-[250px] truncate">{c.name}</td>
                                <td className="text-right text-slate-400">{c.wins}</td>
                                <td className="text-right text-brand-400 font-mono">{formatBDT(c.value)}</td>
                                <td className="text-right">
                                  <span className={`font-bold ${c.share > 50 ? 'text-red-400' : c.share > 30 ? 'text-amber-400' : 'text-slate-300'}`}>
                                    {c.share}%
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Enter a keyword to scan PE dependency on contractors</div>}
    </div>
  )
}
