import React, { useState } from 'react'

export default function SeasonalIntel() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function analyze() {
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=seasonal&keyword=${encodeURIComponent(keyword)}&pages=5`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  const maxAwards = data?.monthlyAwards ? Math.max(...data.monthlyAwards.map(m => m.awards), 1) : 1
  const maxTenders = data?.monthlyTenders ? Math.max(...data.monthlyTenders.map(m => m.tenders), 1) : 1
  const maxQAwards = data?.quarterlyAwards ? Math.max(...data.quarterlyAwards.map(q => q.awards), 1) : 1

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Seasonal Intelligence</h1>
        <p className="text-slate-400 text-sm mt-0.5">Peak months, quarters, and seasonal patterns for strategic bidding</p>
      </div>

      <div className="flex gap-3">
        <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Filter by sector (road, building, IT)..." className="flex-1" onKeyDown={e => e.key === 'Enter' && analyze()} />
        <button onClick={analyze} disabled={loading} className="px-5 py-2 bg-cyan-500 text-white rounded-lg text-sm hover:bg-cyan-600 disabled:opacity-50">
          {loading ? 'Analyzing...' : 'Analyze Seasons'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="glass rounded-xl p-4 border border-cyan-500/20">
              <p className="text-[10px] text-slate-400">Peak Award Month</p>
              <p className="text-lg font-bold text-cyan-400">{data.peakAwardMonth}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-blue-500/20">
              <p className="text-[10px] text-slate-400">Peak Tender Month</p>
              <p className="text-lg font-bold text-blue-400">{data.peakTenderMonth}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-purple-500/20">
              <p className="text-[10px] text-slate-400">Best Quarter</p>
              <p className="text-lg font-bold text-purple-400">{data.peakQuarter}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-slate-700/50">
              <p className="text-[10px] text-slate-400">Data Points</p>
              <p className="text-lg font-bold text-white">{data.awardsAnalyzed + data.tendersAnalyzed}</p>
            </div>
          </div>

          {data.insight && (
            <div className="glass rounded-xl p-4 border border-cyan-500/20">
              <p className="text-sm text-cyan-300">{data.insight}</p>
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-5">
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-4">Monthly Awards</h2>
              <div className="space-y-2">
                {data.monthlyAwards?.map((m, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-8 text-xs text-slate-400 shrink-0">{m.month}</span>
                    <div className="flex-1 h-5 bg-slate-800 rounded-full overflow-hidden relative">
                      <div className={`h-full rounded-full transition-all ${m.month === data.peakAwardMonth ? 'bg-cyan-500' : 'bg-cyan-500/40'}`}
                        style={{ width: `${(m.awards / maxAwards) * 100}%` }} />
                    </div>
                    <span className="w-8 text-xs text-slate-300 text-right font-mono">{m.awards}</span>
                    <span className="w-16 text-[10px] text-slate-500 text-right">{m.valueCrore?.toFixed(1)} Cr</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-4">Monthly Tenders Published</h2>
              <div className="space-y-2">
                {data.monthlyTenders?.map((m, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-8 text-xs text-slate-400 shrink-0">{m.month}</span>
                    <div className="flex-1 h-5 bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${m.month === data.peakTenderMonth ? 'bg-blue-500' : 'bg-blue-500/40'}`}
                        style={{ width: `${(m.tenders / maxTenders) * 100}%` }} />
                    </div>
                    <span className="w-8 text-xs text-slate-300 text-right font-mono">{m.tenders}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="glass rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-4">Quarterly Awards Breakdown</h2>
            <div className="grid grid-cols-4 gap-4">
              {data.quarterlyAwards?.map((q, i) => (
                <div key={i} className={`rounded-xl p-4 border text-center ${q.quarter === data.peakQuarter ? 'border-purple-500/40 bg-purple-500/10' : 'border-slate-700/50 bg-slate-800/30'}`}>
                  <p className={`text-lg font-bold ${q.quarter === data.peakQuarter ? 'text-purple-400' : 'text-white'}`}>{q.quarter}</p>
                  <p className="text-2xl font-bold text-white mt-1">{q.awards}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">awards</p>
                  <p className="text-sm text-brand-500 mt-1">{q.valueCrore?.toFixed(1)} Cr</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Click "Analyze Seasons" to discover peak procurement months</div>}
    </div>
  )
}
