import React, { useState } from 'react'
import { Lock, ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react'
import { formatBDT } from '../utils/slt'

export default function OfficerTracker() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState({})

  async function search() {
    if (!keyword.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/deep?action=officer-tracker&keyword=${encodeURIComponent(keyword)}&pages=2`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function toggle(idx) {
    setExpanded(p => ({ ...p, [idx]: !p[idx] }))
  }

  const favColors = {
    HIGH: 'bg-red-500/15 text-red-400 border-red-500/30',
    MODERATE: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    LOW: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          Officer Tracker
          <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-500/15 text-amber-400 rounded text-[10px] font-medium">
            <Lock size={10} /> Authenticated Data
          </span>
        </h1>
        <p className="text-slate-400 text-sm mt-0.5">Track authorised officers — who signs awards, to whom, and how often</p>
      </div>

      <div className="flex gap-3">
        <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Search by sector or PE (e.g. road, LGED, agriculture)..." className="flex-1" onKeyDown={e => e.key === 'Enter' && search()} />
        <button onClick={search} disabled={loading || !keyword.trim()} className="px-5 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Scanning...' : 'Scan Officers'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl p-3.5 bg-slate-800/50 border border-slate-700/50 text-center">
              <p className="text-[10px] text-slate-400">Officers Found</p>
              <p className="text-xl font-bold text-white">{data.totalOfficers}</p>
            </div>
            <div className="rounded-xl p-3.5 bg-slate-800/50 border border-red-500/20 text-center">
              <p className="text-[10px] text-slate-400">Flagged for Favoritism</p>
              <p className="text-xl font-bold text-red-400">{data.flagged}</p>
            </div>
            <div className="rounded-xl p-3.5 bg-slate-800/50 border border-emerald-500/20 text-center">
              <p className="text-[10px] text-slate-400">Clean Officers</p>
              <p className="text-xl font-bold text-emerald-400">{data.totalOfficers - data.flagged}</p>
            </div>
          </div>

          {data.flagged > 0 && (
            <div className="glass rounded-xl p-4 border border-red-500/20">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={16} className="text-red-400" />
                <h3 className="text-sm font-semibold text-red-400">Flagged Officers</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {data.officers?.filter(o => o.favoritism !== 'LOW').map((o, i) => (
                  <span key={i} className={`px-2 py-1 rounded-lg text-xs border ${favColors[o.favoritism]}`}>
                    {o.name} — {o.favoritism}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {data.officers?.map((officer, idx) => (
              <div key={idx} className={`glass rounded-xl overflow-hidden border ${officer.favoritism === 'HIGH' ? 'border-red-500/30' : officer.favoritism === 'MODERATE' ? 'border-amber-500/20' : 'border-slate-700/50'}`}>
                <div className="p-4 cursor-pointer hover:bg-slate-800/40 transition-colors" onClick={() => toggle(idx)}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-sm font-semibold text-white">{officer.name}</h3>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${favColors[officer.favoritism]}`}>
                          {officer.favoritism} RISK
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{officer.designation} · {officer.pe}</p>
                      <p className="text-[11px] text-slate-500">{officer.district}</p>
                      {officer.favoritism === 'HIGH' && (
                        <p className="text-[11px] text-red-400 mt-1 flex items-center gap-1">
                          <AlertTriangle size={10} /> Always awards to same contractor: {officer.contractors?.[0]}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-sm font-bold text-brand-400">{formatBDT(officer.totalValue)}</p>
                        <p className="text-[10px] text-slate-500">{officer.awardCount} awards · {officer.uniqueContractors} contractors</p>
                      </div>
                      {expanded[idx] ? <ChevronDown size={16} className="text-slate-500" /> : <ChevronRight size={16} className="text-slate-500" />}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {officer.contractors?.map((c, i) => (
                      <span key={i} className="px-1.5 py-0.5 bg-slate-700/50 text-slate-300 rounded text-[10px]">{c}</span>
                    ))}
                  </div>
                </div>

                {expanded[idx] && (
                  <div className="border-t border-slate-700/50 p-4">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-slate-700/50">
                          <th className="text-left text-[10px] text-slate-400 py-2 pr-3">Description</th>
                          <th className="text-left text-[10px] text-slate-400 py-2 pr-3">Winner</th>
                          <th className="text-right text-[10px] text-slate-400 py-2 pr-3">Price</th>
                          <th className="text-left text-[10px] text-slate-400 py-2">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {officer.awards?.map((a, ai) => (
                          <tr key={ai} className="border-b border-slate-700/30">
                            <td className="py-2 pr-3 text-slate-300 max-w-[300px] truncate">{a.description}</td>
                            <td className="py-2 pr-3 text-slate-200 max-w-[150px] truncate">{a.winnerName}</td>
                            <td className="py-2 pr-3 text-right text-brand-400 font-mono">{formatBDT(a.contractPrice)}</td>
                            <td className="py-2 text-slate-400">{a.awardDate}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {!data && !loading && (
        <div className="text-center py-16">
          <p className="text-slate-500">Search to find officers who sign procurement awards</p>
          <div className="flex flex-wrap justify-center gap-3 mt-3 text-xs text-slate-600">
            <span>Try: road, LGED, agriculture, school, water</span>
          </div>
        </div>
      )}
    </div>
  )
}
