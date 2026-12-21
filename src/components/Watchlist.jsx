import React, { useState, useEffect } from 'react'
import { formatBDT } from '../utils/slt'

const STORAGE_KEY = 'bd-egp-watchlist'

function getWatchlist() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}

function saveWatchlist(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export default function Watchlist({ onNavigate }) {
  const [items, setItems] = useState([])
  const [name, setName] = useState('')
  const [type, setType] = useState('contractor')
  const [alerts, setAlerts] = useState({})
  const [checking, setChecking] = useState(false)

  useEffect(() => { setItems(getWatchlist()) }, [])

  function addItem() {
    if (!name.trim()) return
    const newItem = { id: Date.now(), name: name.trim(), type, addedAt: new Date().toISOString(), lastChecked: null }
    const updated = [newItem, ...items]
    setItems(updated)
    saveWatchlist(updated)
    setName('')
  }

  function removeItem(id) {
    const updated = items.filter(i => i.id !== id)
    setItems(updated)
    saveWatchlist(updated)
  }

  async function checkAlerts() {
    setChecking(true)
    const results = {}
    for (const item of items) {
      try {
        if (item.type === 'contractor') {
          const r = await fetch(`/api/analytics?action=win-rate&contractor=${encodeURIComponent(item.name)}`)
          const d = await r.json()
          results[item.id] = { wins: d.totalWins, value: d.totalWinValue, recentWins: d.recentWins?.slice(0, 3) }
        } else if (item.type === 'keyword') {
          const r = await fetch(`/api/analytics?action=alerts&keywords=${encodeURIComponent(item.name)}`)
          const d = await r.json()
          results[item.id] = { liveCount: d.totalLiveMatches, tenders: d.results?.[0]?.liveTenders?.slice(0, 3) }
        } else if (item.type === 'pe') {
          const r = await fetch(`/api/analytics?action=pe-scoreboard&keyword=${encodeURIComponent(item.name)}&pages=2`)
          const d = await r.json()
          const pe = d.scoreboard?.find(p => p.name.toLowerCase().includes(item.name.toLowerCase()))
          results[item.id] = pe ? { grade: pe.grade, awards: pe.awards, value: pe.totalValue } : { note: 'Not found in recent data' }
        }
      } catch { results[item.id] = { error: 'Failed to check' } }
    }
    setAlerts(results)
    const updated = items.map(i => ({ ...i, lastChecked: new Date().toISOString() }))
    setItems(updated)
    saveWatchlist(updated)
    setChecking(false)
  }

  const typeColors = { contractor: 'bg-purple-500/15 text-purple-400', keyword: 'bg-cyan-500/15 text-cyan-400', pe: 'bg-amber-500/15 text-amber-400' }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Watchlist</h1>
          <p className="text-slate-400 text-sm mt-0.5">Track contractors, keywords, and PEs — stored locally in your browser</p>
        </div>
        {items.length > 0 && (
          <button onClick={checkAlerts} disabled={checking} className="px-4 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
            {checking ? 'Checking...' : 'Check All'}
          </button>
        )}
      </div>

      <div className="flex gap-3">
        <select value={type} onChange={e => setType(e.target.value)} className="bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm">
          <option value="contractor">Contractor</option>
          <option value="keyword">Keyword Alert</option>
          <option value="pe">Procuring Entity</option>
        </select>
        <input value={name} onChange={e => setName(e.target.value)} placeholder={`Add ${type} to watch...`} className="flex-1" onKeyDown={e => e.key === 'Enter' && addItem()} />
        <button onClick={addItem} disabled={!name.trim()} className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm hover:bg-emerald-600 disabled:opacity-50">
          + Add
        </button>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-slate-500">Your watchlist is empty</p>
          <p className="text-xs text-slate-600 mt-1">Add contractors, keywords, or PEs to monitor</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(item => (
            <div key={item.id} className="glass rounded-xl p-4 border border-slate-700/30">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${typeColors[item.type]}`}>{item.type.toUpperCase()}</span>
                    <span className="text-sm font-medium text-white">{item.name}</span>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Added {new Date(item.addedAt).toLocaleDateString()}
                    {item.lastChecked && ` · Last checked ${new Date(item.lastChecked).toLocaleTimeString()}`}
                  </p>

                  {alerts[item.id] && (
                    <div className="mt-2 p-2.5 rounded-lg bg-slate-800/50 text-xs">
                      {alerts[item.id].error ? (
                        <span className="text-red-400">{alerts[item.id].error}</span>
                      ) : alerts[item.id].note ? (
                        <span className="text-slate-400">{alerts[item.id].note}</span>
                      ) : item.type === 'contractor' ? (
                        <div>
                          <span className="text-emerald-400">{alerts[item.id].wins} wins</span>
                          <span className="text-slate-500 mx-2">·</span>
                          <span className="text-brand-500">{formatBDT(alerts[item.id].value)}</span>
                          {alerts[item.id].recentWins?.length > 0 && (
                            <div className="mt-1.5 space-y-1">
                              {alerts[item.id].recentWins.map((w, i) => (
                                <p key={i} className="text-slate-400 truncate">{w.description} — {w.district} ({w.awardDate})</p>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : item.type === 'keyword' ? (
                        <div>
                          <span className={alerts[item.id].liveCount > 0 ? 'text-emerald-400' : 'text-slate-400'}>
                            {alerts[item.id].liveCount} live tenders
                          </span>
                          {alerts[item.id].tenders?.map((t, i) => (
                            <p key={i} className="text-slate-400 truncate mt-1">{t.description}</p>
                          ))}
                        </div>
                      ) : (
                        <div>
                          {alerts[item.id].grade && <span className="text-amber-400 font-bold">Grade {alerts[item.id].grade}</span>}
                          <span className="text-slate-500 mx-2">·</span>
                          <span className="text-slate-400">{alerts[item.id].awards} awards</span>
                          {alerts[item.id].value > 0 && <span className="text-brand-500 ml-2">{formatBDT(alerts[item.id].value)}</span>}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <button onClick={() => removeItem(item.id)} className="text-slate-500 hover:text-red-400 text-xs px-2 py-1">Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
