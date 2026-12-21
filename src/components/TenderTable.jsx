import React, { useState, useEffect } from 'react'
import PageSearch from './PageSearch'

export default function TenderTable({ onSelect }) {
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState({ method: '', nature: '' })
  const [tenders, setTenders] = useState([])
  const [totalPages, setTotalPages] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  function doLoad(kw, f, pg) {
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({ page: pg, size: 25 })
    if (kw) params.set('keyword', kw)
    if (f.method) params.set('procMethod', f.method)
    if (f.nature) params.set('procNature', f.nature)

    fetch(`/api/adv-tenders?${params}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error('Failed')))
      .then(d => {
        setTenders(d.tenders || [])
        setTotalPages(d.totalPages || 1)
        setTotalRecords(d.tenders?.length ? (d.totalPages || 1) * 25 : 0)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { doLoad(keyword, filters, page) }, [])

  const [statusFilter, setStatusFilter] = useState('')
  const displayed = statusFilter
    ? tenders.filter(t => t.status?.toLowerCase().includes(statusFilter.toLowerCase()))
    : tenders

  function handleSearch() {
    setKeyword(searchInput)
    setPage(1)
    doLoad(searchInput, filters, 1)
  }

  function handleFilterChange(key, val) {
    const next = { ...filters, [key]: val }
    setFilters(next)
    setPage(1)
    doLoad(keyword, next, 1)
  }

  function handlePageChange(pg) {
    setPage(pg)
    doLoad(keyword, filters, pg)
  }

  const statusBadge = (status) => {
    if (!status) return null
    const s = status.toLowerCase()
    if (s.includes('live')) return <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs">Live</span>
    if (s.includes('evaluation')) return <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs">Evaluation</span>
    if (s.includes('awarded')) return <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs">Awarded</span>
    return <span className="px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-400 text-xs">{status}</span>
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-white">Live Tenders</h1>
        <div className="flex items-center gap-3">
          {tenders.length > 0 && (
            <button onClick={() => {
              const rows = [['Tender ID', 'Description', 'Ministry', 'Method', 'Status', 'Closing Date']]
              tenders.forEach(t => rows.push([t.tenderId, t.description, t.ministry, t.procurementMethod, t.status, t.closingDate]))
              const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
              const blob = new Blob([csv], { type: 'text/csv' })
              const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'tenders.csv'; el.click()
            }} className="px-3 py-1.5 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600">Export CSV</button>
          )}
        </div>
      </div>

      <PageSearch
        keyword={searchInput}
        onKeywordChange={setSearchInput}
        onSearch={handleSearch}
        placeholder="Search tenders by keyword, description, ministry..."
        filters={['method', 'nature']}
        filterValues={filters}
        onFilterChange={handleFilterChange}
        resultCount={totalRecords}
        loading={loading}
      >
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[120px]">
          <option value="">All Statuses</option>
          <option value="live">Live</option>
          <option value="evaluation">Under Evaluation</option>
          <option value="awarded">Awarded</option>
        </select>
      </PageSearch>

      {error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {error}</div>}

      <div className="glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50 text-left">
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Tender ID</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Description</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Ministry</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Method</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Status</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Closing Date</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((t, i) => (
                <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20 cursor-pointer transition-colors" onClick={() => onSelect(t)}>
                  <td className="px-4 py-3 text-brand-500 font-mono text-xs">{t.tenderId}</td>
                  <td className="px-4 py-3 max-w-xs truncate">{t.description}</td>
                  <td className="px-4 py-3 text-xs text-slate-400 max-w-[200px] truncate">{t.ministry?.replace('Ministry of ', '')}</td>
                  <td className="px-4 py-3 text-xs">{t.procurementMethod}</td>
                  <td className="px-4 py-3">{statusBadge(t.status)}</td>
                  <td className="px-4 py-3 text-xs text-slate-400">{t.closingDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading && <div className="text-center py-8 text-slate-500 animate-pulse">Loading tenders from e-GP...</div>}
        {!loading && !displayed.length && <div className="text-center py-12 text-slate-500">No tenders found</div>}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">Page {page} of {totalPages.toLocaleString()}</span>
          <div className="flex gap-2">
            <button onClick={() => handlePageChange(Math.max(1, page - 1))} disabled={page <= 1}
              className="px-3 py-1.5 glass rounded-lg text-sm disabled:opacity-30 hover:bg-slate-700/50 transition-colors">Previous</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i
              if (p > totalPages) return null
              return (
                <button key={p} onClick={() => handlePageChange(p)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${p === page ? 'bg-brand-500 text-white' : 'glass hover:bg-slate-700/50'}`}>{p}</button>
              )
            })}
            <button onClick={() => handlePageChange(Math.min(totalPages, page + 1))} disabled={page >= totalPages}
              className="px-3 py-1.5 glass rounded-lg text-sm disabled:opacity-30 hover:bg-slate-700/50 transition-colors">Next</button>
          </div>
        </div>
      )}
    </div>
  )
}
