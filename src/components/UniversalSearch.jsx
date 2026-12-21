import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function UniversalSearch({ onNavigate }) {
  const [query, setQuery] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState('all')

  async function search() {
    if (!query.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=universal-search&q=${encodeURIComponent(query)}`)
      setData(await r.json())
      setTab('all')
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  const tabs = data ? [
    { key: 'all', label: 'All', count: data.totalResults },
    { key: 'tenders', label: 'Tenders', count: data.tenders?.length || 0 },
    { key: 'awards', label: 'Awards', count: data.awards?.length || 0 },
    { key: 'contractors', label: 'Contractors', count: data.contractors?.length || 0 },
    { key: 'pes', label: 'PEs', count: data.procuringEntities?.length || 0 },
  ] : []

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Universal Search</h1>
        <p className="text-slate-400 text-sm mt-0.5">Search across tenders, awards, contractors, and procuring entities</p>
      </div>

      <form onSubmit={e => { e.preventDefault(); search() }} className="flex gap-3">
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search anything — company, sector, district, tender ID..." className="flex-1 text-lg" autoFocus />
        <button type="submit" disabled={loading || !query.trim()} className="px-6 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="flex items-center gap-1 border-b border-slate-700/50 pb-0">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`px-3 py-2 text-xs rounded-t-lg transition-colors ${tab === t.key ? 'bg-slate-800 text-white border border-slate-700/50 border-b-0' : 'text-slate-400 hover:text-white'}`}>
                {t.label} <span className="text-slate-500 ml-1">({t.count})</span>
              </button>
            ))}
          </div>

          {(tab === 'all' || tab === 'tenders') && data.tenders?.length > 0 && (
            <div className="glass rounded-xl p-4">
              <h3 className="text-xs font-semibold text-cyan-400 mb-3">TENDERS</h3>
              <div className="space-y-2">
                {data.tenders.map((t, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-800/40 cursor-pointer">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{t.description}</p>
                      <p className="text-xs text-slate-500">{t.entity} · ID: {t.tenderId}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] ${t.status?.toLowerCase().includes('live') ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-500/15 text-slate-400'}`}>{t.status}</span>
                      <span className="text-xs text-slate-500">{t.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(tab === 'all' || tab === 'awards') && data.awards?.length > 0 && (
            <div className="glass rounded-xl p-4">
              <h3 className="text-xs font-semibold text-amber-400 mb-3">AWARDS</h3>
              <div className="space-y-2">
                {data.awards.map((a, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-800/40">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{a.description}</p>
                      <p className="text-xs text-slate-500">{a.entity} · {a.district} · ID: {a.tenderId}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm text-brand-500 font-mono">{formatBDT(a.value)}</p>
                      <p className="text-[10px] text-slate-500">{a.winner}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(tab === 'all' || tab === 'contractors') && data.contractors?.length > 0 && (
            <div className="glass rounded-xl p-4">
              <h3 className="text-xs font-semibold text-purple-400 mb-3">CONTRACTS</h3>
              <div className="space-y-2">
                {data.contractors.map((c, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-800/40">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{c.organization}</p>
                      <p className="text-xs text-slate-500 truncate">{c.description}</p>
                    </div>
                    {c.amount > 0 && <span className="text-sm text-brand-500 font-mono shrink-0">{formatBDT(c.amount)}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(tab === 'all' || tab === 'pes') && data.procuringEntities?.length > 0 && (
            <div className="glass rounded-xl p-4">
              <h3 className="text-xs font-semibold text-emerald-400 mb-3">PROCURING ENTITIES</h3>
              <div className="space-y-2">
                {data.procuringEntities.map((pe, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-800/40">
                    <p className="text-sm text-white truncate">{pe.name}</p>
                    <div className="text-right text-xs shrink-0">
                      <span className="text-brand-500">{pe.awards} awards</span>
                      <span className="text-slate-500 ml-2">{formatBDT(pe.value)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.totalResults === 0 && <div className="text-center py-12 text-slate-500">No results found for "{query}"</div>}
        </>
      )}

      {!data && !loading && (
        <div className="text-center py-16">
          <p className="text-slate-500">Search across the entire e-GP database</p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            {['road construction', 'Dhaka', 'M/S', 'IT equipment', 'building'].map(s => (
              <button key={s} onClick={() => { setQuery(s); }} className="px-3 py-1 text-xs glass rounded-full text-slate-400 hover:text-white">{s}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
