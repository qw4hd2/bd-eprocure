import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'
import PageSearch from './PageSearch'

export default function PEScoreboard() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [sortBy, setSortBy] = useState('awards')
  const [gradeFilter, setGradeFilter] = useState('')

  async function scan() {
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=pe-scoreboard&keyword=${encodeURIComponent(keyword)}&pages=4`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function exportCSV() {
    if (!data?.scoreboard) return
    const rows = [['Procuring Entity', 'Grade', 'Awards', 'Total Value (Cr)', 'Unique Winners', 'Top Winner', 'Top Winner %', 'Transparency Score']]
    data.scoreboard.forEach(p => rows.push([p.name, p.grade, p.awards, p.totalValueCrore?.toFixed(2), p.uniqueWinners, p.topWinner, p.topWinnerPct, p.transparencyScore]))
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'pe-scoreboard.csv'; el.click()
  }

  const gradeColor = { A: 'text-emerald-400 bg-emerald-500/15', B: 'text-blue-400 bg-blue-500/15', C: 'text-amber-400 bg-amber-500/15', D: 'text-red-400 bg-red-500/15' }
  const sorted = data?.scoreboard ? [...data.scoreboard]
    .filter(pe => !gradeFilter || pe.grade === gradeFilter)
    .sort((a, b) => {
      if (sortBy === 'grade') return a.transparencyScore - b.transparencyScore
      if (sortBy === 'value') return b.totalValue - a.totalValue
      return b.awards - a.awards
    }) : []

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">PE Scoreboard</h1>
        <p className="text-slate-400 text-sm mt-0.5">Transparency scores for Procuring Entities — competition, diversity, favoritism</p>
      </div>

      <PageSearch
        keyword={keyword}
        onKeywordChange={setKeyword}
        onSearch={scan}
        placeholder="Filter by sector keyword (optional)..."
        loading={loading}
        resultCount={data?.totalPEs}
      >
        <select value={gradeFilter} onChange={e => setGradeFilter(e.target.value)}
          className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[120px]">
          <option value="">All Grades</option>
          <option value="A">Grade A</option>
          <option value="B">Grade B</option>
          <option value="C">Grade C</option>
          <option value="D">Grade D</option>
        </select>
      </PageSearch>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="glass rounded-xl p-3 border border-slate-700/50">
              <p className="text-[10px] text-slate-400">PEs Scored</p>
              <p className="text-lg font-bold text-white">{data.totalPEs}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-emerald-500/20">
              <p className="text-[10px] text-slate-400">Grade A</p>
              <p className="text-lg font-bold text-emerald-400">{data.gradeDistribution?.A || 0}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-blue-500/20">
              <p className="text-[10px] text-slate-400">Grade B</p>
              <p className="text-lg font-bold text-blue-400">{data.gradeDistribution?.B || 0}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-amber-500/20">
              <p className="text-[10px] text-slate-400">Grade C</p>
              <p className="text-lg font-bold text-amber-400">{data.gradeDistribution?.C || 0}</p>
            </div>
            <div className="glass rounded-xl p-3 border border-red-500/20">
              <p className="text-[10px] text-slate-400">Grade D</p>
              <p className="text-lg font-bold text-red-400">{data.gradeDistribution?.D || 0}</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {['awards', 'value', 'grade'].map(s => (
                <button key={s} onClick={() => setSortBy(s)} className={`px-3 py-1 text-xs rounded-lg ${sortBy === s ? 'bg-brand-500 text-white' : 'glass text-slate-400 hover:text-white'}`}>
                  {s === 'awards' ? 'Most Active' : s === 'value' ? 'Highest Spend' : 'Worst Grade'}
                </button>
              ))}
            </div>
            <button onClick={exportCSV} className="px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600">Export CSV</button>
          </div>

          <div className="glass rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 text-left">
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium">Grade</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium">Procuring Entity</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Awards</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Total Value</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Winners</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium">Top Winner</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((pe, i) => (
                    <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${gradeColor[pe.grade]}`}>{pe.grade}</span>
                      </td>
                      <td className="px-4 py-3 max-w-[250px] truncate text-white">{pe.name}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs">{pe.awards}</td>
                      <td className="px-4 py-3 text-right text-brand-500">{formatBDT(pe.totalValue)}</td>
                      <td className="px-4 py-3 text-right">{pe.uniqueWinners}</td>
                      <td className="px-4 py-3 text-xs text-slate-400 max-w-[200px] truncate">
                        {pe.topWinner} <span className="text-amber-400">({pe.topWinnerPct}%)</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${pe.transparencyScore >= 70 ? 'bg-emerald-500' : pe.transparencyScore >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                              style={{ width: `${pe.transparencyScore}%` }} />
                          </div>
                          <span className="text-xs font-mono">{pe.transparencyScore}</span>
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

      {!data && !loading && <div className="text-center py-16 text-slate-500">Click "Score PEs" to generate transparency scorecards</div>}
    </div>
  )
}
