import React, { useState, useEffect, useRef } from 'react'

export default function TenderAlerts() {
  const [keywords, setKeywords] = useState('')
  const [savedKeywords, setSavedKeywords] = useState(() => {
    try { return JSON.parse(localStorage.getItem('egp-alert-keywords') || '[]') } catch { return [] }
  })
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const intervalRef = useRef(null)

  function addKeywords() {
    const newKws = keywords.split(',').map(k => k.trim()).filter(k => k && !savedKeywords.includes(k))
    if (newKws.length) {
      const updated = [...savedKeywords, ...newKws]
      setSavedKeywords(updated)
      localStorage.setItem('egp-alert-keywords', JSON.stringify(updated))
      setKeywords('')
    }
  }

  function removeKeyword(kw) {
    const updated = savedKeywords.filter(k => k !== kw)
    setSavedKeywords(updated)
    localStorage.setItem('egp-alert-keywords', JSON.stringify(updated))
  }

  function checkNow() {
    if (!savedKeywords.length) return
    setLoading(true)
    fetch(`/api/analytics?action=alerts&keywords=${encodeURIComponent(savedKeywords.join(','))}`)
      .then(r => r.json())
      .then(d => setResults(d))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (savedKeywords.length > 0) checkNow()
  }, [savedKeywords.length])

  useEffect(() => {
    if (autoRefresh && savedKeywords.length > 0) {
      intervalRef.current = setInterval(checkNow, 300000) // 5 min
      return () => clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [autoRefresh, savedKeywords])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Tender Alert Monitor</h1>
        <p className="text-slate-400 text-sm mt-1">Set keywords and get alerted when new live tenders match your profile</p>
      </div>

      <div className="glass rounded-xl p-5">
        <label className="text-xs text-slate-400 block mb-2">Add keywords to monitor (comma-separated)</label>
        <div className="flex gap-3">
          <input type="text" value={keywords} onChange={e => setKeywords(e.target.value)}
            placeholder="e.g. road, bridge, hospital, water supply..."
            className="flex-1 bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
            onKeyDown={e => e.key === 'Enter' && addKeywords()} />
          <button onClick={addKeywords}
            className="px-4 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600">
            Add
          </button>
        </div>

        {savedKeywords.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {savedKeywords.map(kw => (
              <span key={kw} className="px-3 py-1 bg-brand-500/20 text-brand-500 rounded-full text-xs flex items-center gap-1.5">
                {kw}
                <button onClick={() => removeKeyword(kw)} className="hover:text-red-400 font-bold">&times;</button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-700/50">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)}
              className="w-4 h-4 rounded bg-slate-700 border-slate-600" />
            <span className="text-xs text-slate-400">Auto-refresh every 5 min</span>
          </label>
          <button onClick={checkNow} disabled={loading || !savedKeywords.length}
            className="px-4 py-1.5 text-xs glass rounded-lg text-slate-300 hover:text-white disabled:opacity-30">
            {loading ? 'Checking...' : 'Check Now'}
          </button>
        </div>
      </div>

      {results && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard label="Total Live Matches" value={results.totalLiveMatches} color={results.totalLiveMatches > 0 ? 'emerald' : 'blue'} />
            <StatCard label="Keywords Monitored" value={results.keywords?.length || 0} color="blue" />
            <StatCard label="Last Checked" value={new Date(results.checkedAt).toLocaleTimeString()} color="purple" />
          </div>

          <div className="space-y-4">
            {results.results?.map((r, i) => (
              <div key={i} className="glass rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    "{r.keyword}"
                    {r.liveCount > 0 && (
                      <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full text-xs animate-pulse">
                        {r.liveCount} LIVE
                      </span>
                    )}
                  </h3>
                  <span className="text-xs text-slate-400">{r.totalFound} total tenders found</span>
                </div>

                {r.liveTenders?.length > 0 && (
                  <div className="space-y-2 mb-3">
                    <p className="text-xs text-emerald-400 font-medium">Live Tenders:</p>
                    {r.liveTenders.map((t, j) => (
                      <div key={j} className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-white line-clamp-2">{t.description}</p>
                            <p className="text-xs text-slate-400 mt-1">{t.procuringEntity} &middot; {t.method}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full text-xs">Live</span>
                            <p className="text-xs text-slate-400 mt-1">Closes: {t.closingDate}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {r.liveCount === 0 && (
                  <p className="text-xs text-slate-500">No live tenders right now. Latest tenders are in evaluation or awarded.</p>
                )}

                {r.allTenders?.length > 0 && r.liveCount === 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-xs text-slate-400 font-medium">Recent (non-live):</p>
                    {r.allTenders.slice(0, 3).map((t, j) => (
                      <div key={j} className="flex items-center justify-between text-xs p-2 rounded glass-light">
                        <span className="text-slate-300 truncate flex-1 mr-3">{t.description}</span>
                        <span className="text-slate-500 shrink-0">{t.status} &middot; {t.closingDate}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {!savedKeywords.length && (
        <div className="glass rounded-xl p-8 text-center">
          <span className="text-5xl block mb-4">🔔</span>
          <h2 className="text-lg font-semibold text-white mb-2">Set Up Your Tender Alerts</h2>
          <p className="text-slate-400 text-sm max-w-lg mx-auto">
            Add keywords above to monitor. The system checks e-GP for live tenders matching your keywords.
            Turn on auto-refresh and keep this tab open for continuous monitoring.
          </p>
        </div>
      )}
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
