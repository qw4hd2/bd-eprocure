import React, { useState } from 'react'
import { useRateSuggestion } from '../hooks/useIntelligence'
import { formatBDT } from '../utils/slt'

const IT_KEYWORDS = ['GPU', 'server', 'computer', 'laptop', 'desktop', 'IT equipment', 'network', 'data center', 'switch', 'router', 'UPS', 'printer', 'software']

export default function RateSuggester() {
  const [keyword, setKeyword] = useState('')
  const [ministry, setMinistry] = useState('')
  const [district, setDistrict] = useState('')
  const [budgetStr, setBudgetStr] = useState('')
  const { data, loading, suggest } = useRateSuggestion()

  function handleSearch(e) {
    e.preventDefault()
    if (!keyword.trim()) return
    const budget = parseFloat(budgetStr) || 0
    suggest(keyword, {
      ministry: ministry || undefined,
      district: district || undefined,
      maxValue: budget > 0 ? (budget * 1.5).toString() : undefined,
    })
  }

  const budget = parseFloat(budgetStr) || 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Rate Suggester</h1>
        <p className="text-slate-400 text-sm mt-1">
          Get competitive bid ranges based on 4,617 historical IT contract awards
        </p>
      </div>

      <form onSubmit={handleSearch} className="glass rounded-xl p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-slate-300 block mb-1.5">What are you bidding on?</label>
            <input
              type="text"
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="e.g. GPU, laptop, server, network"
              className="w-full"
              list="kw-list"
            />
            <datalist id="kw-list">
              {IT_KEYWORDS.map(k => <option key={k} value={k} />)}
            </datalist>
          </div>
          <div>
            <label className="text-sm text-slate-300 block mb-1.5">Your Budget (BDT)</label>
            <input
              type="number"
              value={budgetStr}
              onChange={e => setBudgetStr(e.target.value)}
              placeholder="e.g. 5000000 (50 Lac)"
            />
            {budget > 0 && <p className="text-xs text-slate-500 mt-1">{formatBDT(budget)}</p>}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-slate-300 block mb-1.5">Ministry (optional)</label>
            <input
              type="text"
              value={ministry}
              onChange={e => setMinistry(e.target.value)}
              placeholder="e.g. Health, Education"
            />
          </div>
          <div>
            <label className="text-sm text-slate-300 block mb-1.5">District (optional)</label>
            <input
              type="text"
              value={district}
              onChange={e => setDistrict(e.target.value)}
              placeholder="e.g. Dhaka, Chattogram"
            />
          </div>
        </div>
        <button type="submit" disabled={loading || !keyword.trim()} className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-medium text-sm disabled:opacity-50 transition-colors">
          {loading ? 'Analyzing...' : 'Suggest Rate'}
        </button>
      </form>

      {data && data.count > 0 && (
        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-4">
            {/* Suggested Bid Range */}
            <div className="glass rounded-xl p-6 border-brand-500/30">
              <h2 className="text-xs text-slate-400 mb-3">SUGGESTED BID RANGE</h2>
              <div className="flex items-baseline gap-3">
                <p className="text-3xl font-bold text-brand-500">{formatBDT(data.suggestedLow)}</p>
                <span className="text-slate-500 text-xl">—</span>
                <p className="text-3xl font-bold text-brand-500">{formatBDT(data.suggestedHigh)}</p>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Based on {data.count} similar awarded contracts (25th-75th percentile ×0.95-1.02)
              </p>
              {budget > 0 && (
                <div className="mt-3 p-3 rounded-lg bg-slate-700/30">
                  <p className="text-xs text-slate-300">
                    Your budget: <strong>{formatBDT(budget)}</strong>
                    {budget >= data.suggestedLow && budget <= data.suggestedHigh
                      ? <span className="text-emerald-400 ml-2">✓ Within competitive range</span>
                      : budget < data.suggestedLow
                        ? <span className="text-amber-400 ml-2">⚠ Below typical range — may be flagged as abnormally low</span>
                        : <span className="text-amber-400 ml-2">⚠ Above typical range — competitors may undercut</span>
                    }
                  </p>
                </div>
              )}
            </div>

            {/* Price Distribution */}
            <div className="glass rounded-xl p-5">
              <h2 className="font-semibold text-white text-sm mb-4">Price Distribution</h2>
              <div className="space-y-3">
                <DistBar label="Minimum" value={data.min} max={data.max} color="bg-blue-500/60" />
                <DistBar label="25th Percentile" value={data.p25} max={data.max} color="bg-brand-500/40" />
                <DistBar label="Median" value={data.median} max={data.max} color="bg-brand-500" />
                <DistBar label="Average" value={data.avg} max={data.max} color="bg-purple-500/60" />
                <DistBar label="75th Percentile" value={data.p75} max={data.max} color="bg-brand-500/40" />
                <DistBar label="Maximum" value={data.max} max={data.max} color="bg-red-500/40" />
                {budget > 0 && (
                  <DistBar label="Your Budget" value={budget} max={data.max} color="bg-emerald-500" highlight />
                )}
              </div>
            </div>

            {/* Top Winners in this category */}
            <div className="glass rounded-xl p-5">
              <h2 className="font-semibold text-white text-sm mb-4">Top Competitors in "{keyword}"</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50 text-left">
                      <th className="px-3 py-2 text-xs text-slate-400">#</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Company</th>
                      <th className="px-3 py-2 text-xs text-slate-400 text-right">Wins</th>
                      <th className="px-3 py-2 text-xs text-slate-400 text-right">Avg Contract</th>
                      <th className="px-3 py-2 text-xs text-slate-400 text-right">Total Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topWinners?.map((w, i) => (
                      <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                        <td className="px-3 py-2 text-xs text-slate-500">{i + 1}</td>
                        <td className="px-3 py-2 text-slate-200">{w.name}</td>
                        <td className="px-3 py-2 text-right font-mono text-brand-400">{w.wins}</td>
                        <td className="px-3 py-2 text-right font-mono">{formatBDT(w.avgValue)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-400">{formatBDT(w.totalValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-2 space-y-4">
            <div className="glass rounded-xl p-5">
              <h3 className="text-xs text-slate-400 mb-3">MARKET STATS</h3>
              <div className="space-y-2.5">
                <StatRow label="Contracts Analyzed" value={data.count.toLocaleString()} />
                <StatRow label="Min Award" value={formatBDT(data.min)} />
                <StatRow label="Avg Award" value={formatBDT(data.avg)} />
                <StatRow label="Median Award" value={formatBDT(data.median)} />
                <StatRow label="Max Award" value={formatBDT(data.max)} />
                <StatRow label="Sweet Spot (P25-P75)" value={`${formatBDT(data.p25)} — ${formatBDT(data.p75)}`} highlight />
              </div>
            </div>

            <div className="glass rounded-xl p-5">
              <h3 className="text-xs text-slate-400 mb-3">BY PROCUREMENT METHOD</h3>
              <div className="space-y-2">
                {data.methods?.map((m, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-slate-300">{m.name || 'Unknown'}</span>
                    <span className="text-slate-400 font-mono">{m.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass rounded-xl p-5">
              <h3 className="text-xs text-slate-400 mb-3">TOP DISTRICTS</h3>
              <div className="space-y-2">
                {data.districts?.map((d, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-slate-300">{d.name}</span>
                    <span className="text-slate-400 font-mono">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass rounded-xl p-5 border-amber-500/10">
              <h3 className="text-xs text-amber-400 mb-2">STRATEGY TIP</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {budget > 0 && budget < data.p25
                  ? 'Your budget is below the 25th percentile. Under PPR 2008, bids below 80% of estimated cost are flagged as abnormally low. Consider increasing your bid to avoid rejection.'
                  : budget > data.p75
                    ? `Most contracts in this category award between ${formatBDT(data.p25)} and ${formatBDT(data.p75)}. Consider pricing closer to the median (${formatBDT(data.median)}) to stay competitive.`
                    : `The winning sweet spot for "${keyword}" contracts is ${formatBDT(data.p25)} — ${formatBDT(data.p75)}. Bidding near the median (${formatBDT(data.median)}) maximizes your win probability while maintaining margin.`
                }
              </p>
            </div>
          </div>
        </div>
      )}

      {data && data.count === 0 && (
        <div className="glass rounded-xl p-8 text-center">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-slate-400">No matching contracts found. Try broader keywords.</p>
        </div>
      )}
    </div>
  )
}

function DistBar({ label, value, max, color, highlight }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className={highlight ? 'text-emerald-400 font-medium' : 'text-slate-300'}>{label}</span>
        <span className="text-slate-400 font-mono">{formatBDT(value)}</span>
      </div>
      <div className="h-4 bg-slate-700/50 rounded overflow-hidden">
        <div className={`h-full rounded ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function StatRow({ label, value, highlight }) {
  return (
    <div className="flex justify-between">
      <span className="text-xs text-slate-400">{label}</span>
      <span className={`text-sm font-medium ${highlight ? 'text-brand-500' : 'text-white'}`}>{value}</span>
    </div>
  )
}
