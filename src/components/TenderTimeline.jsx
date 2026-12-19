import React, { useState } from 'react'

export default function TenderTimeline() {
  const [tenderId, setTenderId] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  function search() {
    if (!tenderId.trim()) return
    setLoading(true)
    fetch(`/api/analytics?action=timeline&tenderId=${encodeURIComponent(tenderId)}`)
      .then(r => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false))
  }

  const eventColors = {
    milestone: 'bg-brand-500',
    deadline: 'bg-amber-500',
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Tender Timeline</h1>
        <p className="text-slate-400 text-sm mt-1">Track a tender's full lifecycle — from publication to contract completion</p>
      </div>

      <div className="glass rounded-xl p-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[250px]">
          <label className="text-xs text-slate-400 block mb-1">Tender ID</label>
          <input type="text" value={tenderId} onChange={e => setTenderId(e.target.value)}
            placeholder="e.g. 1397466"
            className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
            onKeyDown={e => e.key === 'Enter' && search()} />
        </div>
        <button onClick={search} disabled={loading}
          className="px-6 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Loading...' : 'Track Timeline'}
        </button>
      </div>

      {data && !loading && (
        <>
          <div className="glass rounded-xl p-5">
            <h2 className="font-semibold text-white mb-3">{data.title || `Tender #${data.tenderId}`}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              {data.procuringEntity && (
                <div><p className="text-xs text-slate-500">Procuring Entity</p><p className="text-slate-200">{data.procuringEntity}</p></div>
              )}
              {data.method && (
                <div><p className="text-xs text-slate-500">Method</p><p className="text-slate-200">{data.method}</p></div>
              )}
              {data.estimatedCost && (
                <div><p className="text-xs text-slate-500">Estimated Cost</p><p className="text-amber-400 font-mono">{data.estimatedCost}</p></div>
              )}
              {data.tendersSold > 0 && (
                <div><p className="text-xs text-slate-500">Sold / Received</p><p className="text-slate-200">{data.tendersSold} / {data.tendersReceived}</p></div>
              )}
            </div>
            {data.awardInfo && (
              <div className="mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <p className="text-xs text-slate-400">Award Winner</p>
                <p className="text-emerald-400 font-medium">{data.awardInfo.winner}</p>
                <p className="text-xs text-slate-500 mt-0.5">৳{data.awardInfo.value} Cr · {data.awardInfo.district}</p>
              </div>
            )}
          </div>

          {data.timeline?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="font-semibold text-white mb-6">Timeline</h2>
              <div className="relative ml-4">
                <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-slate-700" />
                {data.timeline.map((event, i) => {
                  const isLast = i === data.timeline.length - 1
                  const isPast = event.timestamp && event.timestamp < Date.now()
                  return (
                    <div key={i} className="relative flex items-start gap-4 mb-6 last:mb-0">
                      <div className={`relative z-10 w-4 h-4 rounded-full border-2 mt-0.5 shrink-0 ${
                        isPast ? `${eventColors[event.type]} border-transparent` : 'bg-slate-900 border-slate-500'
                      }`} />
                      <div className="flex-1 pb-1">
                        <div className="flex items-baseline gap-2">
                          <p className={`text-sm font-medium ${isPast ? 'text-white' : 'text-slate-400'}`}>{event.label}</p>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${
                            event.type === 'deadline' ? 'bg-amber-500/15 text-amber-400' : 'bg-slate-700/50 text-slate-400'
                          }`}>{event.type}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{event.date}</p>
                      </div>
                      {isPast && (
                        <span className="text-[10px] text-emerald-500 mt-1 shrink-0">Done</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {data.timeline?.length === 0 && (
            <div className="glass rounded-xl p-8 text-center">
              <p className="text-slate-400">No timeline events found for this tender</p>
            </div>
          )}
        </>
      )}

      {loading && <div className="text-center py-16 text-brand-500 animate-pulse text-sm">Loading tender timeline...</div>}

      {!data && !loading && (
        <div className="glass rounded-xl p-12 text-center">
          <p className="text-slate-400">Enter a Tender ID to see its full lifecycle timeline</p>
          <p className="text-slate-500 text-xs mt-2">Shows: publication, closing, opening, evaluation, NOA, contract signing, start, and end dates</p>
        </div>
      )}
    </div>
  )
}
