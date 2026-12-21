import React, { useState } from 'react'

const METHODS = ['', 'OTM', 'LTM', 'DPM', 'RFQL', 'RFQG', 'OSPM', 'NCT']
const NATURES = ['', 'Goods', 'Works', 'Services', 'Non Consultancy', 'Revenue']

export default function AdvancedSearch({ onViewTender }) {
  const [filters, setFilters] = useState({
    keyword: '', pubFrom: '', pubTo: '', closeFrom: '', closeTo: '',
    procMethod: '', procNature: '', budgetType: ''
  })
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  function search(pg = 1) {
    setLoading(true)
    setPage(pg)
    const params = new URLSearchParams({ page: pg, size: 20 })
    if (filters.keyword) params.set('keyword', filters.keyword)
    if (filters.pubFrom) params.set('pubFrom', formatDate(filters.pubFrom))
    if (filters.pubTo) params.set('pubTo', formatDate(filters.pubTo))
    if (filters.closeFrom) params.set('closeFrom', formatDate(filters.closeFrom))
    if (filters.closeTo) params.set('closeTo', formatDate(filters.closeTo))
    if (filters.procMethod) params.set('procMethod', filters.procMethod)
    if (filters.procNature) params.set('procNature', filters.procNature)
    if (filters.budgetType) params.set('budgetType', filters.budgetType)

    fetch(`/api/adv-tenders?${params}`)
      .then(r => r.json())
      .then(d => { setResults(d.tenders || []); setTotalPages(d.totalPages || 1) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  function formatDate(iso) {
    if (!iso) return ''
    const d = new Date(iso)
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    return `${String(d.getDate()).padStart(2,'0')}-${months[d.getMonth()]}-${d.getFullYear()}`
  }

  function handleKey(e) { if (e.key === 'Enter') search() }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <span className="text-3xl">🔍</span> Advanced Tender Search
        </h1>
        <p className="text-sm text-slate-400 mt-1">Full-filter search across all e-GP tenders — dates, methods, procurement types</p>
      </div>

      {/* Filters */}
      <div className="glass rounded-xl p-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Keyword</label>
            <input value={filters.keyword} onChange={e => setFilters(f => ({ ...f, keyword: e.target.value }))}
              onKeyDown={handleKey} placeholder="computer, server, laptop..."
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Procurement Method</label>
            <select value={filters.procMethod} onChange={e => setFilters(f => ({ ...f, procMethod: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm">
              <option value="">All Methods</option>
              {METHODS.filter(Boolean).map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Procurement Nature</label>
            <select value={filters.procNature} onChange={e => setFilters(f => ({ ...f, procNature: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm">
              <option value="">All Natures</option>
              {NATURES.filter(Boolean).map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Budget Type</label>
            <select value={filters.budgetType} onChange={e => setFilters(f => ({ ...f, budgetType: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm">
              <option value="">All Budget Types</option>
              <option value="Development">Development</option>
              <option value="Revenue">Revenue</option>
              <option value="Own Fund">Own Fund</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Published From</label>
            <input type="date" value={filters.pubFrom} onChange={e => setFilters(f => ({ ...f, pubFrom: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Published To</label>
            <input type="date" value={filters.pubTo} onChange={e => setFilters(f => ({ ...f, pubTo: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Closing From</label>
            <input type="date" value={filters.closeFrom} onChange={e => setFilters(f => ({ ...f, closeFrom: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Closing To</label>
            <input type="date" value={filters.closeTo} onChange={e => setFilters(f => ({ ...f, closeTo: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={() => search()} disabled={loading}
            className="px-6 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
            {loading ? 'Searching...' : 'Search'}
          </button>
          <button onClick={() => { setFilters({ keyword: '', pubFrom: '', pubTo: '', closeFrom: '', closeTo: '', procMethod: '', procNature: '', budgetType: '' }); setResults([]) }}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm">Clear</button>
        </div>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="glass rounded-xl p-6">
          <h2 className="font-semibold text-white mb-4">Results</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-left">
                  <th className="px-3 py-2 text-xs text-slate-400">#</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Tender</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Ministry / Office</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Method</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Published</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Closing</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Status</th>
                  <th className="px-3 py-2 text-xs text-slate-400">PDF</th>
                </tr>
              </thead>
              <tbody>
                {results.map((t, i) => (
                  <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                    <td className="px-3 py-2 text-xs text-slate-500">{t.sl}</td>
                    <td className="px-3 py-2">
                      <button onClick={() => onViewTender?.({ tenderId: t.tenderId, description: t.description })}
                        className="text-left hover:text-brand-400 transition-colors">
                        <p className="text-white text-sm max-w-sm truncate">{t.description}</p>
                        <p className="text-xs text-slate-500 font-mono">{t.tenderId}</p>
                      </button>
                    </td>
                    <td className="px-3 py-2">
                      <p className="text-xs text-slate-300">{t.ministry}</p>
                      <p className="text-xs text-slate-500">{t.office}</p>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-xs px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">{t.procurementMethod}</span>
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-400 whitespace-nowrap">{t.publishDate}</td>
                    <td className="px-3 py-2 text-xs text-slate-400 whitespace-nowrap">{t.closingDate}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                        t.status?.includes('Live') ? 'bg-emerald-500/20 text-emerald-400' :
                        t.status?.includes('Evaluation') ? 'bg-amber-500/20 text-amber-400' :
                        'bg-slate-700 text-slate-400'
                      }`}>{t.status || '—'}</span>
                    </td>
                    <td className="px-3 py-2">
                      <a href={`/api/tender-pdf?id=${t.tenderId}`} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-brand-400 hover:text-brand-300">PDF</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-4 pt-4 border-t border-slate-700/50">
              <button onClick={() => search(Math.max(1, page - 1))} disabled={page === 1}
                className="px-3 py-1 text-xs rounded bg-slate-700 text-white disabled:opacity-30">Prev</button>
              <span className="text-xs text-slate-400">Page {page} / {totalPages}</span>
              <button onClick={() => search(Math.min(totalPages, page + 1))} disabled={page >= totalPages}
                className="px-3 py-1 text-xs rounded bg-slate-700 text-white disabled:opacity-30">Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
