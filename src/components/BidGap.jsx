import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function BidGap() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function analyze() {
    if (!keyword.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=bid-gap&keyword=${encodeURIComponent(keyword)}&pages=3`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Bid Gap Analyzer</h1>
        <p className="text-slate-400 text-sm mt-0.5">Find outlier awards that deviate from PE or district averages</p>
      </div>

      <div className="flex gap-3">
        <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Sector keyword (road, building, bridge...)" className="flex-1" onKeyDown={e => e.key === 'Enter' && analyze()} />
        <button onClick={analyze} disabled={loading || !keyword.trim()} className="px-5 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Analyzing...' : 'Analyze Gaps'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['Total Awards', data.totalAwards],
              ['Avg Value', formatBDT(data.overallStats?.avgValue)],
              ['Median', formatBDT(data.overallStats?.median)],
              ['Std Deviation', formatBDT(data.overallStats?.stdDev)],
            ].map(([label, val], i) => (
              <div key={i} className="rounded-xl p-3.5 bg-slate-800/50 border border-cyan-500/20 text-center">
                <p className="text-[10px] text-slate-400">{label}</p>
                <p className="text-lg font-bold text-cyan-400">{val}</p>
              </div>
            ))}
          </div>

          {data.biggestGaps?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-red-400 mb-3">Biggest Gaps — Outlier Awards</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50">
                      <th className="text-left text-xs text-slate-400 py-2">Description</th>
                      <th className="text-right text-xs text-slate-400 py-2">Award Value</th>
                      <th className="text-right text-xs text-slate-400 py-2">PE Avg</th>
                      <th className="text-right text-xs text-slate-400 py-2">Ratio</th>
                      <th className="text-left text-xs text-slate-400 py-2">PE</th>
                      <th className="text-left text-xs text-slate-400 py-2">District</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.biggestGaps.map((g, i) => (
                      <tr key={i} className="border-b border-slate-700/30">
                        <td className="py-2 text-slate-300 max-w-[250px] truncate">{g.description}</td>
                        <td className="text-right font-mono text-brand-400">{formatBDT(g.value)}</td>
                        <td className="text-right font-mono text-slate-400">{formatBDT(g.peAvg)}</td>
                        <td className="text-right">
                          <span className={`font-bold ${g.ratio > 3 ? 'text-red-400' : g.ratio > 2 ? 'text-amber-400' : 'text-slate-300'}`}>
                            {g.ratio?.toFixed(1)}x
                          </span>
                        </td>
                        <td className="text-slate-400 max-w-[150px] truncate text-xs">{g.pe}</td>
                        <td className="text-slate-400 text-xs">{g.district}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.peAnalysis?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-3">PE Value Analysis</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50">
                      <th className="text-left text-xs text-slate-400 py-2">Procuring Entity</th>
                      <th className="text-right text-xs text-slate-400 py-2">Avg Value</th>
                      <th className="text-right text-xs text-slate-400 py-2">Range</th>
                      <th className="text-right text-xs text-slate-400 py-2">Awards</th>
                      <th className="text-right text-xs text-slate-400 py-2">Outliers</th>
                      <th className="text-left text-xs text-slate-400 py-2 w-32">Range Bar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.peAnalysis.map((pe, i) => {
                      const globalMax = Math.max(...data.peAnalysis.map(p => p.maxValue || 0), 1)
                      return (
                        <tr key={i} className="border-b border-slate-700/30">
                          <td className="py-2 text-slate-300 max-w-[200px] truncate">{pe.pe}</td>
                          <td className="text-right font-mono text-brand-400">{formatBDT(pe.avgValue)}</td>
                          <td className="text-right text-xs text-slate-400">{formatBDT(pe.minValue)} — {formatBDT(pe.maxValue)}</td>
                          <td className="text-right text-slate-300">{pe.awardCount}</td>
                          <td className="text-right">
                            <span className={pe.outliers > 0 ? 'text-red-400 font-bold' : 'text-slate-500'}>{pe.outliers}</span>
                          </td>
                          <td className="py-2">
                            <div className="relative h-3 bg-slate-800 rounded-full overflow-hidden w-32">
                              <div className="absolute h-full bg-slate-600 rounded-full" style={{ left: `${(pe.minValue / globalMax) * 100}%`, width: `${((pe.maxValue - pe.minValue) / globalMax) * 100}%` }} />
                              <div className="absolute h-full w-0.5 bg-brand-400" style={{ left: `${(pe.avgValue / globalMax) * 100}%` }} />
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.districtAnalysis?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-3">District Breakdown</h2>
              <div className="grid md:grid-cols-2 gap-2">
                {data.districtAnalysis.map((d, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/40">
                    <div>
                      <p className="text-sm text-slate-200">{d.district}</p>
                      <p className="text-[11px] text-slate-500">{d.awardCount} awards · σ {formatBDT(d.stdDev)}</p>
                    </div>
                    <p className="text-sm font-mono text-brand-400">{formatBDT(d.avgValue)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Enter a keyword to analyze bid value gaps across PEs and districts</div>}
    </div>
  )
}
