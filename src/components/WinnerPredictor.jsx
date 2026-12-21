import React, { useState } from 'react'
import { useWinnerPredictor } from '../hooks/useIntelligence'
import { formatBDT } from '../utils/slt'

const IT_KEYWORDS = ['GPU', 'server', 'computer', 'laptop', 'desktop', 'IT equipment', 'network', 'data center', 'switch', 'router', 'UPS', 'printer', 'software']

export default function WinnerPredictor() {
  const [keyword, setKeyword] = useState('')
  const [ministry, setMinistry] = useState('')
  const [district, setDistrict] = useState('')
  const { data, loading, predict } = useWinnerPredictor()

  function handlePredict(e) {
    e.preventDefault()
    if (!keyword.trim()) return
    predict(keyword, {
      ministry: ministry || undefined,
      district: district || undefined,
    })
  }

  const topScore = data?.predictions?.[0]?.score || 1

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Winner Predictor</h1>
        <p className="text-slate-400 text-sm mt-1">
          Predict likely winners based on historical win patterns from 4,617 IT contracts
        </p>
      </div>

      <form onSubmit={handlePredict} className="glass rounded-xl p-5 space-y-4">
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="text-sm text-slate-300 block mb-1.5">Tender Category</label>
            <input
              type="text"
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="e.g. laptop, server, GPU"
              list="kw-list2"
            />
            <datalist id="kw-list2">
              {IT_KEYWORDS.map(k => <option key={k} value={k} />)}
            </datalist>
          </div>
          <div>
            <label className="text-sm text-slate-300 block mb-1.5">Ministry</label>
            <input
              type="text"
              value={ministry}
              onChange={e => setMinistry(e.target.value)}
              placeholder="e.g. Health, Education"
            />
          </div>
          <div>
            <label className="text-sm text-slate-300 block mb-1.5">District</label>
            <input
              type="text"
              value={district}
              onChange={e => setDistrict(e.target.value)}
              placeholder="e.g. Dhaka, Chattogram"
            />
          </div>
        </div>
        <button type="submit" disabled={loading || !keyword.trim()} className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-medium text-sm disabled:opacity-50 transition-colors">
          {loading ? 'Analyzing...' : 'Predict Winner'}
        </button>
      </form>

      {data?.predictions?.length > 0 && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Top 3 Predictions */}
          <div className="lg:col-span-3 grid sm:grid-cols-3 gap-4">
            {data.predictions.slice(0, 3).map((p, i) => (
              <div key={i} className={`glass rounded-xl p-5 ${i === 0 ? 'border-brand-500/30' : ''}`}>
                <div className="flex items-center gap-2 mb-3">
                  <span className={`text-lg ${i === 0 ? 'text-yellow-400' : i === 1 ? 'text-slate-300' : 'text-amber-600'}`}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}
                  </span>
                  <span className="text-xs text-slate-400">#{i + 1} Most Likely</span>
                </div>
                <p className="text-lg font-bold text-white truncate" title={p.name}>{p.name}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <MiniStat label="Past Wins" value={p.wins} />
                  <MiniStat label="Win Rate" value={`${p.winRate}%`} />
                  <MiniStat label="Avg Contract" value={formatBDT(p.avgValue)} />
                  <MiniStat label="Total Won" value={formatBDT(p.totalValue)} />
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Confidence Score</span>
                    <span className="text-brand-400">{Math.round((p.score / topScore) * 100)}%</span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${i === 0 ? 'bg-brand-500' : 'bg-brand-500/50'}`}
                      style={{ width: `${(p.score / topScore) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Full Rankings */}
          <div className="lg:col-span-2 glass rounded-xl p-5">
            <h2 className="font-semibold text-white text-sm mb-4">
              All Predicted Competitors ({data.predictions.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 text-left">
                    <th className="px-3 py-2 text-xs text-slate-400">#</th>
                    <th className="px-3 py-2 text-xs text-slate-400">Company</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Wins</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Win %</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Avg Value</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {data.predictions.map((p, i) => (
                    <tr key={i} className={`border-b border-slate-700/30 ${i < 3 ? 'bg-brand-500/5' : 'hover:bg-slate-700/20'}`}>
                      <td className="px-3 py-2 text-xs text-slate-500">{i + 1}</td>
                      <td className="px-3 py-2 text-slate-200 max-w-[200px] truncate">{p.name}</td>
                      <td className="px-3 py-2 text-right font-mono text-brand-400">{p.wins}</td>
                      <td className="px-3 py-2 text-right font-mono">{p.winRate}%</td>
                      <td className="px-3 py-2 text-right font-mono text-slate-400">{formatBDT(p.avgValue)}</td>
                      <td className="px-3 py-2 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                            <div className="h-full bg-brand-500 rounded-full" style={{ width: `${(p.score / topScore) * 100}%` }} />
                          </div>
                          <span className="text-xs text-slate-400 w-8 text-right">{Math.round((p.score / topScore) * 100)}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Insights */}
          <div className="space-y-4">
            <div className="glass rounded-xl p-5">
              <h3 className="text-xs text-slate-400 mb-3">ANALYSIS</h3>
              <div className="space-y-2.5">
                <StatRow label="Contracts Analyzed" value={data.totalContracts.toLocaleString()} />
                <StatRow label="Unique Bidders" value={data.predictions.length} />
                <StatRow label="Top Winner" value={data.predictions[0]?.name} highlight />
                <StatRow label="Top Win Rate" value={`${data.predictions[0]?.winRate}%`} />
              </div>
            </div>

            <div className="glass rounded-xl p-5">
              <h3 className="text-xs text-slate-400 mb-3">TOP METHODS USED</h3>
              <div className="space-y-2">
                {data.predictions.slice(0, 5).map((p, i) => {
                  const topMethod = Object.entries(p.methods || {}).sort((a, b) => b[1] - a[1])[0]
                  return (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-slate-300 truncate pr-2">{p.name}</span>
                      <span className="text-slate-400 shrink-0">{topMethod ? `${topMethod[0]} (${topMethod[1]})` : '—'}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="glass rounded-xl p-5 border-amber-500/10">
              <h3 className="text-xs text-amber-400 mb-2">PREDICTION METHOD</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Scores are based on historical win frequency, with bonuses for
                matching ministry (+20 per win) and district (+15 per win).
                Higher score = more likely to participate and win.
                This is a pattern-based prediction, not a guarantee.
              </p>
            </div>
          </div>
        </div>
      )}

      {data?.predictions?.length === 0 && (
        <div className="glass rounded-xl p-8 text-center">
          <p className="text-4xl mb-3">🔮</p>
          <p className="text-slate-400">No matching data. Try different keywords or fewer filters.</p>
        </div>
      )}
    </div>
  )
}

function MiniStat({ label, value }) {
  return (
    <div className="glass-light rounded-lg p-2">
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className="text-xs font-bold text-white">{value}</p>
    </div>
  )
}

function StatRow({ label, value, highlight }) {
  return (
    <div className="flex justify-between">
      <span className="text-xs text-slate-400">{label}</span>
      <span className={`text-sm font-medium ${highlight ? 'text-brand-500' : 'text-white'} max-w-[150px] truncate`}>{value}</span>
    </div>
  )
}
