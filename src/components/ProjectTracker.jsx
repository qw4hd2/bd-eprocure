import React, { useState } from 'react'
import { Lock, FolderKanban, ChevronDown, ChevronRight } from 'lucide-react'
import { formatBDT } from '../utils/slt'

export default function ProjectTracker() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState({})

  async function search() {
    if (!keyword.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/deep?action=project-tracker&keyword=${encodeURIComponent(keyword)}&pages=2`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function toggle(idx) {
    setExpanded(p => ({ ...p, [idx]: !p[idx] }))
  }

  const totalAwards = data?.projects?.reduce((s, p) => s + (p.awardCount || 0), 0) || 0
  const totalValue = data?.projects?.reduce((s, p) => s + (p.totalValue || 0), 0) || 0

  function MethodBadge({ method }) {
    if (!method) return null
    const colors = {
      RFQ: 'bg-blue-500/15 text-blue-400',
      OTM: 'bg-emerald-500/15 text-emerald-400',
      LTM: 'bg-amber-500/15 text-amber-400',
      Direct: 'bg-red-500/15 text-red-400',
    }
    const key = Object.keys(colors).find(k => method.toUpperCase().includes(k.toUpperCase()))
    return <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${colors[key] || 'bg-slate-700 text-slate-300'}`}>{method}</span>
  }

  function isOverdue(dateStr) {
    if (!dateStr) return false
    const m = dateStr.match(/(\d{1,2})-(\w{3})-(\d{4})/)
    if (!m) return false
    const months = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }
    const d = new Date(parseInt(m[3]), months[m[2]] || 0, parseInt(m[1]))
    return d < new Date()
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            Project Tracker
            <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-500/15 text-amber-400 rounded text-[10px] font-medium">
              <Lock size={10} /> Authenticated Data
            </span>
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">Track government projects — budgets, contractors, timelines, and funding sources</p>
        </div>
      </div>

      <div className="flex gap-3">
        <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Search projects (e.g. road, bridge, school)..." className="flex-1" onKeyDown={e => e.key === 'Enter' && search()} />
        <button onClick={search} disabled={loading || !keyword.trim()} className="px-5 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Tracking...' : 'Track Projects'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['Projects Found', data.totalProjects],
              ['Total Awards', totalAwards],
              ['Total Value', formatBDT(totalValue)],
              ['Avg per Project', data.totalProjects > 0 ? formatBDT(totalValue / data.totalProjects) : '—'],
            ].map(([label, val], i) => (
              <div key={i} className="rounded-xl p-3.5 bg-slate-800/50 border border-slate-700/50 text-center">
                <p className="text-[10px] text-slate-400">{label}</p>
                <p className="text-lg font-bold text-white">{val}</p>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            {data.projects?.map((proj, idx) => (
              <div key={idx} className="glass rounded-xl overflow-hidden border border-slate-700/50">
                <div className="p-4 cursor-pointer hover:bg-slate-800/40 transition-colors" onClick={() => toggle(idx)}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <FolderKanban size={16} className="text-brand-400 shrink-0" />
                        <h3 className="text-sm font-semibold text-white truncate">{proj.projectName}</h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {proj.projectCode && proj.projectCode !== 'Unknown' && (
                          <span className="px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded text-[10px] font-mono">{proj.projectCode}</span>
                        )}
                        <span className="text-[11px] text-slate-500">{proj.ministry}</span>
                        {proj.agency && <span className="text-[11px] text-slate-600">· {proj.agency}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-sm font-bold text-brand-400">{formatBDT(proj.totalValue)}</p>
                        <p className="text-[10px] text-slate-500">{proj.awardCount} awards · {proj.uniqueContractors} contractors</p>
                      </div>
                      {expanded[idx] ? <ChevronDown size={16} className="text-slate-500" /> : <ChevronRight size={16} className="text-slate-500" />}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {proj.districts?.map((d, i) => (
                      <span key={i} className="px-1.5 py-0.5 bg-cyan-500/10 text-cyan-400 rounded text-[10px]">{d}</span>
                    ))}
                  </div>
                </div>

                {expanded[idx] && (
                  <div className="border-t border-slate-700/50 p-4">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-700/50">
                            <th className="text-left text-[10px] text-slate-400 py-2 pr-3">Description</th>
                            <th className="text-left text-[10px] text-slate-400 py-2 pr-3">Winner</th>
                            <th className="text-right text-[10px] text-slate-400 py-2 pr-3">Price</th>
                            <th className="text-center text-[10px] text-slate-400 py-2 pr-3">Method</th>
                            <th className="text-left text-[10px] text-slate-400 py-2 pr-3">Signing</th>
                            <th className="text-left text-[10px] text-slate-400 py-2 pr-3">Completion</th>
                            <th className="text-left text-[10px] text-slate-400 py-2 pr-3">Officer</th>
                            <th className="text-left text-[10px] text-slate-400 py-2">Budget</th>
                          </tr>
                        </thead>
                        <tbody>
                          {proj.awards?.map((a, ai) => (
                            <tr key={ai} className="border-b border-slate-700/30">
                              <td className="py-2 pr-3 text-slate-300 max-w-[200px] truncate">{a.description}</td>
                              <td className="py-2 pr-3 text-slate-200 max-w-[150px] truncate">{a.winnerName}</td>
                              <td className="py-2 pr-3 text-right text-brand-400 font-mono">{formatBDT(a.contractPrice)}</td>
                              <td className="py-2 pr-3 text-center"><MethodBadge method={a.procMethod} /></td>
                              <td className="py-2 pr-3 text-slate-400">{a.signingDate || '—'}</td>
                              <td className="py-2 pr-3">
                                <span className={isOverdue(a.completionDate) ? 'text-amber-400' : 'text-slate-400'}>
                                  {a.completionDate || '—'}
                                </span>
                                {isOverdue(a.completionDate) && <span className="ml-1 text-[9px] text-amber-400">OVERDUE</span>}
                              </td>
                              <td className="py-2 pr-3 text-slate-400 max-w-[120px] truncate">{a.officer || '—'}</td>
                              <td className="py-2">
                                {a.budgetSource && (
                                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${a.budgetSource.includes('Development') ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                                    {a.budgetSource.includes('Development') ? 'Dev' : 'Op'}
                                  </span>
                                )}
                                {a.devPartner && a.devPartner !== 'NA' && (
                                  <span className="ml-1 px-1.5 py-0.5 bg-purple-500/15 text-purple-400 rounded text-[10px]">{a.devPartner}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {!data && !loading && (
        <div className="text-center py-16">
          <p className="text-slate-500">Search for a keyword to track related government projects</p>
          <div className="flex flex-wrap justify-center gap-3 mt-3 text-xs text-slate-600">
            <span>Try: road, bridge, school, hospital, water</span>
          </div>
        </div>
      )}
    </div>
  )
}
