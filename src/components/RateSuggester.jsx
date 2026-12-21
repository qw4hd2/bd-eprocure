import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function RateSuggester() {
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  async function search(e) {
    e.preventDefault()
    if (!keyword.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/similar-awards?keyword=${encodeURIComponent(keyword)}&size=20&details=true`)
      if (!res.ok) throw new Error('API error')
      const data = await res.json()
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const stats = result?.stats
  const awards = result?.awards || []
  const withBidCounts = awards.filter(a => a.tendersReceived > 0)

  const avgBidders = withBidCounts.length > 0
    ? (withBidCounts.reduce((s, a) => s + a.tendersReceived, 0) / withBidCounts.length).toFixed(1)
    : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Rate Suggester</h1>
        <p className="text-slate-400 text-sm mt-1">
          Analyze historical contract prices to find competitive bid ranges for similar tenders
        </p>
      </div>

      <form onSubmit={search} className="glass rounded-xl p-5">
        <label className="text-sm font-medium text-white block mb-2">
          Describe the tender (keywords from title/description)
        </label>
        <div className="flex gap-3">
          <input
            type="text"
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            placeholder='e.g. "road repair" or "medical equipment" or "construction building"'
            className="flex-1 text-lg"
          />
          <button type="submit" disabled={loading} className="px-6 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 transition-colors disabled:opacity-50">
            {loading ? 'Analyzing...' : 'Analyze'}
          </button>
        </div>
        <p className="text-xs text-slate-500 mt-2">
          Searches 458K+ awarded contracts to find similar work and calculate price distributions
        </p>
      </form>

      {error && <div className="glass rounded-xl p-4 text-red-400 text-sm">Error: {error}</div>}

      {result && !stats && (
        <div className="glass rounded-xl p-8 text-center text-slate-400">
          No matching awards found. Try different keywords.
        </div>
      )}

      {stats && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Price Range Analysis */}
          <div className="lg:col-span-2 space-y-4">
            {/* Suggested Range */}
            <div className="glass rounded-xl p-6 border-brand-500/30">
              <h2 className="text-xs text-slate-400 mb-3">SUGGESTED BID RANGE</h2>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <p className="text-xs text-slate-500 mb-1">Aggressive (Low)</p>
                  <p className="text-lg font-bold text-amber-400">{formatBDT(stats.q1 * 10000000)}</p>
                  <p className="text-[10px] text-slate-500">25th percentile</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-500 mb-1">Competitive (Mid)</p>
                  <p className="text-xl font-bold text-brand-500">{formatBDT(stats.median * 10000000)}</p>
                  <p className="text-[10px] text-slate-500">Median price</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-500 mb-1">Safe (High)</p>
                  <p className="text-lg font-bold text-blue-400">{formatBDT(stats.q3 * 10000000)}</p>
                  <p className="text-[10px] text-slate-500">75th percentile</p>
                </div>
              </div>

              <div className="glass-light rounded-lg p-3">
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Min: {formatBDT(stats.min * 10000000)}</span>
                  <span>Max: {formatBDT(stats.max * 10000000)}</span>
                </div>
                <div className="h-4 bg-slate-700 rounded-full relative overflow-hidden">
                  <div className="absolute h-full bg-amber-500/30 rounded-full" style={{ left: '0%', width: '25%' }} />
                  <div className="absolute h-full bg-brand-500/40 rounded-full" style={{ left: '25%', width: '25%' }} />
                  <div className="absolute h-full bg-blue-500/30 rounded-full" style={{ left: '50%', width: '25%' }} />
                  <div className="absolute h-full bg-slate-600/30 rounded-full" style={{ left: '75%', width: '25%' }} />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                  <span>Aggressive</span>
                  <span>Competitive</span>
                  <span>Safe</span>
                  <span>High</span>
                </div>
              </div>
            </div>

            {/* Price Distribution Chart */}
            <div className="glass rounded-xl p-5">
              <h2 className="font-semibold text-white text-sm mb-3">Historical Contract Prices</h2>
              <div className="space-y-2">
                {awards.filter(a => a.contractValueCrore > 0).slice(0, 15).map((a, i) => {
                  const pct = stats.max > 0 ? (a.contractValueCrore / stats.max) * 100 : 0
                  return (
                    <div key={i}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-slate-300 truncate max-w-[300px]">{a.description?.substring(0, 60)}</span>
                        <span className="text-slate-400 shrink-0 ml-2">{formatBDT(a.contractValueCrore * 10000000)}</span>
                      </div>
                      <div className="h-3 bg-slate-700/50 rounded overflow-hidden">
                        <div
                          className={`h-full rounded ${
                            a.contractValueCrore <= stats.q1 ? 'bg-amber-500/60' :
                            a.contractValueCrore <= stats.median ? 'bg-brand-500/60' :
                            a.contractValueCrore <= stats.q3 ? 'bg-blue-500/60' :
                            'bg-slate-500/60'
                          }`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Detailed Awards Table */}
            <div className="glass rounded-xl overflow-hidden">
              <div className="p-4">
                <h2 className="font-semibold text-white text-sm">Similar Awards ({result.totalRecords?.toLocaleString()} total)</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50 text-left">
                      <th className="px-4 py-2 text-xs text-slate-400">#</th>
                      <th className="px-4 py-2 text-xs text-slate-400">Description</th>
                      <th className="px-4 py-2 text-xs text-slate-400">District</th>
                      <th className="px-4 py-2 text-xs text-slate-400">Winner</th>
                      <th className="px-4 py-2 text-xs text-slate-400">Bidders</th>
                      <th className="px-4 py-2 text-xs text-slate-400 text-right">Contract Value</th>
                      <th className="px-4 py-2 text-xs text-slate-400">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {awards.slice(0, 20).map((a, i) => (
                      <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                        <td className="px-4 py-2 text-xs text-slate-500">{i + 1}</td>
                        <td className="px-4 py-2 max-w-[250px] truncate">{a.description}</td>
                        <td className="px-4 py-2 text-xs">{a.district}</td>
                        <td className="px-4 py-2 text-xs font-medium">{a.winnerName}</td>
                        <td className="px-4 py-2 text-xs text-center">
                          {a.tendersReceived > 0 ? (
                            <span className="text-brand-500 font-medium">{a.tendersReceived}</span>
                          ) : '—'}
                        </td>
                        <td className="px-4 py-2 text-right text-brand-500 font-medium">
                          {a.contractPrice > 0 ? formatBDT(a.contractPrice) : formatBDT(a.contractValueCrore * 10000000)}
                        </td>
                        <td className="px-4 py-2 text-xs text-slate-400">{a.awardDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Panel - Stats */}
          <div className="space-y-4">
            <div className="glass rounded-xl p-5">
              <h3 className="text-xs text-slate-400 mb-3">MARKET STATS</h3>
              <div className="space-y-2.5">
                <SumRow label="Matching Awards" value={result.totalRecords?.toLocaleString()} />
                <SumRow label="Avg Contract Value" value={formatBDT(stats.avg * 10000000)} />
                <SumRow label="Median Value" value={formatBDT(stats.median * 10000000)} />
                <SumRow label="Min Value" value={formatBDT(stats.min * 10000000)} />
                <SumRow label="Max Value" value={formatBDT(stats.max * 10000000)} />
                {avgBidders && <SumRow label="Avg Bidders" value={avgBidders} />}
              </div>
            </div>

            <div className="glass rounded-xl p-5">
              <h3 className="text-xs text-slate-400 mb-3">ESTIMATED BUDGET RANGE</h3>
              <p className="text-xs text-slate-500 mb-3">
                Based on PPR 2008: Engineer's estimate is typically ±10% of market price
              </p>
              <div className="space-y-2">
                <div className="glass-light rounded-lg p-3">
                  <p className="text-[10px] text-slate-500">Low Estimate</p>
                  <p className="text-lg font-bold text-white">{formatBDT(stats.median * 10000000 * 0.9)}</p>
                </div>
                <div className="glass-light rounded-lg p-3 border border-brand-500/20">
                  <p className="text-[10px] text-slate-500">Most Likely Budget</p>
                  <p className="text-lg font-bold text-brand-500">{formatBDT(stats.median * 10000000)}</p>
                </div>
                <div className="glass-light rounded-lg p-3">
                  <p className="text-[10px] text-slate-500">High Estimate</p>
                  <p className="text-lg font-bold text-white">{formatBDT(stats.median * 10000000 * 1.1)}</p>
                </div>
              </div>
            </div>

            {/* Top Contractors */}
            {result.topContractors?.length > 0 && (
              <div className="glass rounded-xl p-5">
                <h3 className="text-xs text-slate-400 mb-3">TOP CONTRACTORS</h3>
                <div className="space-y-2">
                  {result.topContractors.slice(0, 8).map((c, i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-white truncate">{c.name}</p>
                        <p className="text-[10px] text-slate-500">{c.wins} wins &middot; Avg {formatBDT(c.avgValue * 10000000)}</p>
                      </div>
                      <span className="text-xs text-brand-500 font-bold shrink-0">{c.wins}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="glass rounded-xl p-5">
              <h3 className="text-xs text-slate-400 mb-3">HOW TO USE</h3>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>1. Search keywords matching your tender description</li>
                <li>2. The <span className="text-brand-500">green zone</span> (median) is where most contracts land</li>
                <li>3. Bid in the <span className="text-amber-400">aggressive zone</span> (Q1) to maximize win chance</li>
                <li>4. Bid in the <span className="text-blue-400">safe zone</span> (Q3) for higher margin</li>
                <li>5. Check "Top Contractors" to know your likely competitors</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SumRow({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-sm font-medium text-white">{value}</span>
    </div>
  )
}
