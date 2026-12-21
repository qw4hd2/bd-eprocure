import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function PriceTrends() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  function search() {
    if (!keyword.trim()) return
    setLoading(true)
    setSearched(true)
    fetch(`/api/analytics?action=price-trends&keyword=${encodeURIComponent(keyword)}&pages=4`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }

  const maxBarValue = data?.yearTrend ? Math.max(...data.yearTrend.map(y => y.avgValue)) : 0
  const maxQValue = data?.quarterTrend ? Math.max(...data.quarterTrend.map(q => q.avg)) : 0
  const maxDistValue = data?.districtRanking ? (data.districtRanking[0]?.totalValueBDT || 0) : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Price Trend Engine</h1>
        <p className="text-slate-400 text-sm mt-1">Track how contract prices change over time — by year, quarter, and district</p>
      </div>

      <div className="glass rounded-xl p-5">
        <label className="text-xs text-slate-400 block mb-2">Work Type / Keyword</label>
        <div className="flex gap-3">
          <input type="text" value={keyword} onChange={e => setKeyword(e.target.value)}
            placeholder="e.g. road repair, bridge construction, hospital..."
            className="flex-1 bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
            onKeyDown={e => e.key === 'Enter' && search()} />
          <button onClick={search} disabled={loading}
            className="px-6 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50">
            {loading ? 'Analyzing...' : 'Analyze Trends'}
          </button>
        </div>
      </div>

      {loading && <div className="text-center py-12 text-brand-500 animate-pulse text-sm">Fetching price history...</div>}

      {data && !loading && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Awards Analyzed" value={data.totalAwards} color="blue" />
            <StatCard label="Total Value" value={formatBDT(data.totalValue)} color="emerald" />
            <StatCard label="Average Value" value={formatBDT(data.avgValue)} color="amber" />
            <StatCard label="Price Range" value={`${formatBDT(data.priceRange?.min)} — ${formatBDT(data.priceRange?.max)}`} color="purple" small />
          </div>

          {/* Year Trend */}
          {data.yearTrend?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="font-semibold text-white mb-4">Yearly Average Price</h2>
              <div className="space-y-3">
                {data.yearTrend.map((y, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <span className="text-sm text-slate-400 w-12 shrink-0">{y.year}</span>
                    <div className="flex-1">
                      <div className="h-6 bg-slate-700/50 rounded-lg overflow-hidden relative">
                        <div className="h-full bg-gradient-to-r from-brand-500 to-brand-400 rounded-lg transition-all"
                          style={{ width: `${maxBarValue > 0 ? (y.avgValue / maxBarValue) * 100 : 0}%` }} />
                        <span className="absolute inset-0 flex items-center px-3 text-xs text-white font-medium">
                          {formatBDT(y.avgValue)} avg &middot; {y.count} awards
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0 w-28">
                      <span className="text-xs text-slate-400">Range: </span>
                      <span className="text-xs text-emerald-400">{formatBDT(y.min)}</span>
                      <span className="text-xs text-slate-500"> — </span>
                      <span className="text-xs text-amber-400">{formatBDT(y.max)}</span>
                    </div>
                  </div>
                ))}
              </div>
              {data.yearTrend.length >= 2 && (
                <div className="mt-4 p-3 rounded-lg bg-slate-800/50 text-xs">
                  {(() => {
                    const first = data.yearTrend[0]
                    const last = data.yearTrend[data.yearTrend.length - 1]
                    const change = ((last.avgValue - first.avgValue) / first.avgValue * 100).toFixed(1)
                    const up = last.avgValue > first.avgValue
                    return <span className={up ? 'text-red-400' : 'text-emerald-400'}>
                      {up ? '📈' : '📉'} Average price {up ? 'increased' : 'decreased'} {Math.abs(change)}% from {first.year} to {last.year}
                    </span>
                  })()}
                </div>
              )}
            </div>
          )}

          {/* Quarter Trend */}
          {data.quarterTrend?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="font-semibold text-white mb-4">Quarterly Breakdown</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {data.quarterTrend.slice(-12).map((q, i) => (
                  <div key={i} className="p-3 rounded-lg glass-light text-center">
                    <p className="text-xs text-slate-400 mb-1">{q.quarter}</p>
                    <p className="text-sm font-bold text-brand-500">{formatBDT(q.avg)}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{q.count} awards</p>
                    <div className="mt-2 h-12 flex items-end justify-center">
                      <div className="w-6 bg-brand-500/30 rounded-t" style={{ height: `${maxQValue > 0 ? (q.avg / maxQValue) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* District Ranking */}
          {data.districtRanking?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="font-semibold text-white mb-4">Top Districts by Spend</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50 text-left">
                      <th className="px-3 py-2 text-xs text-slate-400">#</th>
                      <th className="px-3 py-2 text-xs text-slate-400">District</th>
                      <th className="px-3 py-2 text-xs text-slate-400 text-right">Awards</th>
                      <th className="px-3 py-2 text-xs text-slate-400 text-right">Total Spend</th>
                      <th className="px-3 py-2 text-xs text-slate-400 text-right">Avg Value</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Spend Bar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.districtRanking.map((d, i) => (
                      <tr key={i} className="border-b border-slate-700/30">
                        <td className="px-3 py-2 text-xs text-slate-500">{i + 1}</td>
                        <td className="px-3 py-2 text-slate-200 font-medium">{d.district}</td>
                        <td className="px-3 py-2 text-right text-xs">{d.count}</td>
                        <td className="px-3 py-2 text-right font-mono text-brand-500">{formatBDT(d.totalValueBDT)}</td>
                        <td className="px-3 py-2 text-right text-xs text-slate-400">{formatBDT(d.avg)}</td>
                        <td className="px-3 py-2 w-32">
                          <div className="h-2 bg-slate-700 rounded-full">
                            <div className="h-full bg-brand-500 rounded-full" style={{ width: `${maxDistValue > 0 ? (d.totalValueBDT / maxDistValue) * 100 : 0}%` }} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {!searched && (
        <div className="glass rounded-xl p-8 text-center">
          <span className="text-5xl block mb-4">📈</span>
          <h2 className="text-lg font-semibold text-white mb-2">Price Trend Analysis</h2>
          <p className="text-slate-400 text-sm max-w-lg mx-auto">
            Enter a work type to see how prices have changed year-over-year, quarterly patterns,
            and which districts pay the most. Find seasonal pricing windows and undervalued markets.
          </p>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, color, small }) {
  const colors = {
    emerald: 'from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 text-emerald-400',
    amber: 'from-amber-500/10 to-amber-500/5 border-amber-500/20 text-amber-400',
    blue: 'from-blue-500/10 to-blue-500/5 border-blue-500/20 text-blue-400',
    purple: 'from-purple-500/10 to-purple-500/5 border-purple-500/20 text-purple-400',
  }
  return (
    <div className={`rounded-xl p-3 bg-gradient-to-br border ${colors[color]}`}>
      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
      <p className={`font-bold ${small ? 'text-xs' : 'text-lg'}`}>{value}</p>
    </div>
  )
}
