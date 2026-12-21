import React, { useState } from 'react'
import { useAwards } from '../hooks/useEGP'
import { formatBDT } from '../utils/slt'
import PageSearch from './PageSearch'

export default function AwardTable({ onSelect }) {
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState({ district: '', method: '', value: '' })

  const effectiveKeyword = [keyword, filters.district, filters.method].filter(Boolean).join(' ')
  const { awards, totalRecords, totalPages, loading, error } = useAwards(page, effectiveKeyword, 25)

  const valRange = filters.value ? filters.value.split('-').map(Number) : null
  const displayed = valRange
    ? awards.filter(a => {
        const v = (a.contractValueCrore || 0) * 100
        return v >= valRange[0] && v <= valRange[1]
      })
    : awards

  function handleSearch() {
    setKeyword(searchInput)
    setPage(1)
  }

  function handleFilterChange(key, val) {
    setFilters(f => ({ ...f, [key]: val }))
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-white">Contract Awards</h1>
        <div className="flex items-center gap-3">
          {awards.length > 0 && (
            <button onClick={() => {
              const rows = [['Tender ID', 'Description', 'Procuring Entity', 'District', 'Winner', 'Contract Value (Cr)', 'Award Date']]
              awards.forEach(a => rows.push([a.tenderId, a.description, a.procuringEntity, a.district, a.winnerName, a.contractValueCrore, a.awardDate]))
              const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
              const blob = new Blob([csv], { type: 'text/csv' })
              const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'awards.csv'; el.click()
            }} className="px-3 py-1.5 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600">Export CSV</button>
          )}
        </div>
      </div>

      <PageSearch
        keyword={searchInput}
        onKeywordChange={setSearchInput}
        onSearch={handleSearch}
        placeholder="Search awards, winners, procuring entities..."
        filters={['district', 'method', 'value']}
        filterValues={filters}
        onFilterChange={handleFilterChange}
        resultCount={totalRecords}
        loading={loading}
      />

      {error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {error}</div>}

      <div className="glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50 text-left">
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Tender ID</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Description</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Procuring Entity</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">District</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Winner</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Contract Value</th>
                <th className="px-4 py-3 text-xs text-slate-400 font-medium">Award Date</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((a, i) => (
                <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20 cursor-pointer transition-colors" onClick={() => onSelect(a)}>
                  <td className="px-4 py-3 text-brand-500 font-mono text-xs">{a.tenderId}</td>
                  <td className="px-4 py-3 max-w-xs truncate">{a.description}</td>
                  <td className="px-4 py-3 text-xs text-slate-400 max-w-[180px] truncate">{a.procuringEntity}</td>
                  <td className="px-4 py-3 text-xs">{a.district}</td>
                  <td className="px-4 py-3 text-xs font-medium text-white">{a.winnerName}</td>
                  <td className="px-4 py-3 text-right text-brand-500 font-medium">{formatBDT(a.contractValueCrore * 10000000)}</td>
                  <td className="px-4 py-3 text-xs text-slate-400">{a.awardDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading && <div className="text-center py-8 text-slate-500 animate-pulse">Loading awards from e-GP...</div>}
        {!loading && !displayed.length && <div className="text-center py-12 text-slate-500">No awards found</div>}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">Page {page} of {totalPages.toLocaleString()}</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
              className="px-3 py-1.5 glass rounded-lg text-sm disabled:opacity-30 hover:bg-slate-700/50 transition-colors">Previous</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i
              if (p > totalPages) return null
              return (
                <button key={p} onClick={() => setPage(p)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${p === page ? 'bg-brand-500 text-white' : 'glass hover:bg-slate-700/50'}`}>{p}</button>
              )
            })}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
              className="px-3 py-1.5 glass rounded-lg text-sm disabled:opacity-30 hover:bg-slate-700/50 transition-colors">Next</button>
          </div>
        </div>
      )}
    </div>
  )
}
