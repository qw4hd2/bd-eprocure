import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function BidPredictor() {
  const [keyword, setKeyword] = useState('')
  const [district, setDistrict] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function predict() {
    if (!keyword.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=bid-predict&keyword=${encodeURIComponent(keyword)}&district=${encodeURIComponent(district)}`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Bid Price Predictor</h1>
        <p className="text-slate-400 text-sm mt-0.5">Statistical winning bid estimate based on historical awards</p>
      </div>

      <div className="flex gap-3">
        <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Sector/item (road, building, IT)..." className="flex-1" onKeyDown={e => e.key === 'Enter' && predict()} />
        <input value={district} onChange={e => setDistrict(e.target.value)} placeholder="District (optional)..." className="w-48" />
        <button onClick={predict} disabled={loading || !keyword.trim()} className="px-5 py-2 bg-emerald-500 text-white rounded-lg text-sm hover:bg-emerald-600 disabled:opacity-50">
          {loading ? 'Predicting...' : 'Predict Price'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">{data.error}</div>}

      {data && !data.error && (
        <>
          <div className="glass rounded-xl p-5 border border-emerald-500/30">
            <h2 className="text-sm font-semibold text-emerald-400 mb-4">Recommended Bid Ranges — {data.keyword} ({data.district})</h2>
            <p className="text-[10px] text-slate-500 mb-3">Based on {data.sampleSize} historical awards</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-xl p-4 bg-red-500/10 border border-red-500/30 text-center">
                <p className="text-[10px] text-red-400 mb-1">Aggressive (risky)</p>
                <p className="text-xl font-bold text-red-400">{formatBDT(data.prediction.aggressive)}</p>
                <p className="text-[10px] text-slate-500 mt-1">P10 — may undercut</p>
              </div>
              <div className="rounded-xl p-4 bg-emerald-500/10 border border-emerald-500/30 text-center">
                <p className="text-[10px] text-emerald-400 mb-1">Recommended</p>
                <p className="text-xl font-bold text-emerald-400">{formatBDT(data.prediction.recommended)}</p>
                <p className="text-[10px] text-slate-500 mt-1">P25 × 0.95 — sweet spot</p>
              </div>
              <div className="rounded-xl p-4 bg-blue-500/10 border border-blue-500/30 text-center">
                <p className="text-[10px] text-blue-400 mb-1">Competitive</p>
                <p className="text-xl font-bold text-blue-400">{formatBDT(data.prediction.competitive)}</p>
                <p className="text-[10px] text-slate-500 mt-1">P25 — strong contender</p>
              </div>
              <div className="rounded-xl p-4 bg-amber-500/10 border border-amber-500/30 text-center">
                <p className="text-[10px] text-amber-400 mb-1">Safe (conservative)</p>
                <p className="text-xl font-bold text-amber-400">{formatBDT(data.prediction.safe)}</p>
                <p className="text-[10px] text-slate-500 mt-1">Median — likely competitive</p>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-3">Statistical Profile</h2>
              <div className="space-y-2">
                {[
                  ['Mean', data.stats.mean],
                  ['Median', data.stats.median],
                  ['25th Percentile', data.stats.p25],
                  ['75th Percentile', data.stats.p75],
                  ['Minimum', data.stats.min],
                  ['Maximum', data.stats.max],
                  ['Std Deviation', data.stats.stddev],
                ].map(([label, val], i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-slate-400">{label}</span>
                    <span className="text-brand-500 font-mono">{formatBDT(val)}</span>
                  </div>
                ))}
              </div>
            </div>

            {data.districtStats?.length > 0 && (
              <div className="glass rounded-xl p-5">
                <h2 className="text-sm font-semibold text-white mb-3">By District</h2>
                <div className="space-y-2">
                  {data.districtStats.slice(0, 10).map((d, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="text-slate-300">{d.district}</span>
                      <div className="text-right text-xs">
                        <span className="text-brand-500 font-mono">{formatBDT(d.avg)}</span>
                        <span className="text-slate-500 ml-2">({d.count})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {data.recentAwards?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-3">Recent Comparable Awards</h2>
              <div className="space-y-2">
                {data.recentAwards.map((a, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800/40 text-sm">
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-200 truncate">{a.description}</p>
                      <p className="text-xs text-slate-500">{a.winner} · {a.district} · {a.date}</p>
                    </div>
                    <span className="text-brand-500 font-mono shrink-0 ml-3">{formatBDT(a.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Enter a sector keyword to get bid price predictions</div>}
    </div>
  )
}
