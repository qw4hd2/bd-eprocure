import React, { useState, useEffect } from 'react'
import { formatBDT } from '../utils/slt'

const HEAT_COLORS = [
  'bg-slate-700', 'bg-blue-900', 'bg-blue-800', 'bg-blue-700',
  'bg-cyan-700', 'bg-cyan-600', 'bg-emerald-600', 'bg-emerald-500',
  'bg-amber-500', 'bg-orange-500', 'bg-red-500',
]

export default function DistrictHeatmap() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [sortBy, setSortBy] = useState('value')

  function load(kw = '') {
    setLoading(true)
    const params = new URLSearchParams({ pages: '4' })
    if (kw) params.set('keyword', kw)
    fetch(`/api/analytics?action=district-spend&${params}`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  function handleSearch(e) {
    e?.preventDefault()
    setKeyword(searchInput)
    load(searchInput)
  }

  const districts = data?.districts || []
  const sorted = [...districts].sort((a, b) => {
    if (sortBy === 'value') return b.totalValueBDT - a.totalValueBDT
    if (sortBy === 'awards') return b.awards - a.awards
    if (sortBy === 'competition') return b.competitionIndex - a.competitionIndex
    if (sortBy === 'avg') return b.avgValueBDT - a.avgValueBDT
    return 0
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">District Spending Map</h1>
        <p className="text-slate-400 text-sm mt-1">Where the money flows — spending heatmap across Bangladesh's 64 districts</p>
      </div>

      <form onSubmit={handleSearch} className="glass rounded-xl p-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs text-slate-400 block mb-1">Filter by sector</label>
          <input type="text" value={searchInput} onChange={e => setSearchInput(e.target.value)}
            placeholder="Leave empty for all sectors, or type: road, hospital, bridge..."
            className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm" />
        </div>
        <button type="submit" disabled={loading}
          className="px-6 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Loading...' : 'Load'}
        </button>
      </form>

      {data && !loading && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Districts with Data" value={data.totalDistricts} color="blue" />
            <StatCard label="Total Awards" value={data.totalAwards} color="emerald" />
            <StatCard label="Total Spend" value={formatBDT(data.totalSpend)} color="amber" />
            <StatCard label="Sector" value={data.keyword} color="purple" />
          </div>

          {/* Heatmap Grid */}
          <div className="glass rounded-xl p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold text-white">Spending Heatmap</h2>
              <div className="flex gap-1 text-[10px] text-slate-400 items-center">
                <span>Low</span>
                {HEAT_COLORS.map((c, i) => <div key={i} className={`w-4 h-3 ${c} rounded-sm`} />)}
                <span>High</span>
              </div>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
              {sorted.map((d, i) => {
                const heatIdx = Math.min(Math.floor(d.heatLevel / 10), HEAT_COLORS.length - 1)
                return (
                  <div key={i} className={`${HEAT_COLORS[heatIdx]} rounded-lg p-2 text-center cursor-default group relative`}
                    title={`${d.name}: ${formatBDT(d.totalValueBDT)} (${d.awards} awards)`}>
                    <p className="text-[10px] text-white/80 font-medium truncate">{d.name}</p>
                    <p className="text-[9px] text-white/60">{d.awards}</p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Sort + Table */}
          <div className="glass rounded-xl p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold text-white">District Rankings</h2>
              <div className="flex gap-2">
                {[['value', 'By Spend'], ['awards', 'By Awards'], ['avg', 'By Avg'], ['competition', 'By Competition']].map(([key, label]) => (
                  <button key={key} onClick={() => setSortBy(key)}
                    className={`px-3 py-1 text-xs rounded-lg ${sortBy === key ? 'bg-brand-500 text-white' : 'glass text-slate-400 hover:text-white'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 text-left">
                    <th className="px-3 py-2 text-xs text-slate-400">#</th>
                    <th className="px-3 py-2 text-xs text-slate-400">District</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Awards</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Total Spend</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Avg Award</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Share</th>
                    <th className="px-3 py-2 text-xs text-slate-400">Top Winner</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Unique Winners</th>
                    <th className="px-3 py-2 text-xs text-slate-400">Competition</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((d, i) => (
                    <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-800/30">
                      <td className="px-3 py-2 text-xs text-slate-500">{i + 1}</td>
                      <td className="px-3 py-2 font-medium text-slate-200">{d.name}</td>
                      <td className="px-3 py-2 text-right">{d.awards}</td>
                      <td className="px-3 py-2 text-right font-mono text-brand-500">{formatBDT(d.totalValueBDT)}</td>
                      <td className="px-3 py-2 text-right text-xs text-slate-400">{formatBDT(d.avgValueBDT)}</td>
                      <td className="px-3 py-2 text-right text-xs">{d.sharePercent}%</td>
                      <td className="px-3 py-2 text-xs text-slate-300 max-w-[150px] truncate">{d.topWinner} ({d.topWinnerCount})</td>
                      <td className="px-3 py-2 text-right text-xs">{d.uniqueWinners}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-700 rounded-full">
                            <div className={`h-full rounded-full ${d.competitionIndex > 0.7 ? 'bg-emerald-500' : d.competitionIndex > 0.4 ? 'bg-amber-500' : 'bg-red-500'}`}
                              style={{ width: `${d.competitionIndex * 100}%` }} />
                          </div>
                          <span className="text-[10px] text-slate-500">{(d.competitionIndex * 100).toFixed(0)}%</span>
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

      {loading && <div className="text-center py-12 text-brand-500 animate-pulse text-sm">Aggregating district spending data...</div>}
    </div>
  )
}

function StatCard({ label, value, color }) {
  const colors = {
    emerald: 'from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 text-emerald-400',
    amber: 'from-amber-500/10 to-amber-500/5 border-amber-500/20 text-amber-400',
    blue: 'from-blue-500/10 to-blue-500/5 border-blue-500/20 text-blue-400',
    purple: 'from-purple-500/10 to-purple-500/5 border-purple-500/20 text-purple-400',
  }
  return (
    <div className={`rounded-xl p-3 bg-gradient-to-br border ${colors[color]}`}>
      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  )
}
