import React, { useState, useEffect } from 'react'
import PageSearch from './PageSearch'

export default function ClosingSoon({ onViewTender }) {
  const [tenders, setTenders] = useState([])
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState('7')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchKw, setSearchKw] = useState('')
  const [filters, setFilters] = useState({ method: '', nature: '' })

  useEffect(() => { doLoad(searchKw, filters, range, page) }, [range, page, filters.method, filters.nature])

  function doLoad(kw, f, r, pg) {
    setLoading(true)
    const now = new Date()
    const end = new Date(now)
    end.setDate(end.getDate() + parseInt(r))
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    const fmt = d => `${String(d.getDate()).padStart(2,'0')}-${months[d.getMonth()]}-${d.getFullYear()}`

    const params = new URLSearchParams({ closeFrom: fmt(now), closeTo: fmt(end), page: pg, size: 20 })
    if (kw) params.set('keyword', kw)
    if (f.method) params.set('procMethod', f.method)
    if (f.nature) params.set('procNature', f.nature)

    fetch(`/api/adv-tenders?${params}`)
      .then(r => r.json())
      .then(d => { setTenders(d.tenders || []); setTotalPages(d.totalPages || 1) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  function handleSearch() { setPage(1); doLoad(searchKw, filters, range, 1) }
  function handleFilterChange(key, val) {
    const next = { ...filters, [key]: val }
    setFilters(next)
    setPage(1)
    doLoad(searchKw, next, range, 1)
  }

  function timeLeft(dateStr) {
    if (!dateStr) return ''
    const parts = dateStr.match(/(\d{2})-(\w{3})-(\d{4})\s+(\d{2}):(\d{2})/)
    if (!parts) return dateStr
    const months = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }
    const target = new Date(parseInt(parts[3]), months[parts[2]], parseInt(parts[1]), parseInt(parts[4]), parseInt(parts[5]))
    const diff = target - new Date()
    if (diff <= 0) return 'Closed'
    const days = Math.floor(diff / 86400000)
    const hours = Math.floor((diff % 86400000) / 3600000)
    if (days > 0) return `${days}d ${hours}h`
    const mins = Math.floor((diff % 3600000) / 60000)
    return `${hours}h ${mins}m`
  }

  function urgencyClass(dateStr) {
    if (!dateStr) return ''
    const parts = dateStr.match(/(\d{2})-(\w{3})-(\d{4})\s+(\d{2}):(\d{2})/)
    if (!parts) return ''
    const months = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }
    const target = new Date(parseInt(parts[3]), months[parts[2]], parseInt(parts[1]), parseInt(parts[4]), parseInt(parts[5]))
    const hoursLeft = (target - new Date()) / 3600000
    if (hoursLeft <= 0) return 'text-slate-500'
    if (hoursLeft <= 24) return 'text-red-400 font-bold'
    if (hoursLeft <= 72) return 'text-amber-400 font-medium'
    return 'text-emerald-400'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <span className="text-3xl">⏰</span> Closing Soon
        </h1>
        <p className="text-sm text-slate-400 mt-1">Tenders approaching deadline — don't miss your window</p>
      </div>

      <PageSearch
        keyword={searchKw}
        onKeywordChange={setSearchKw}
        onSearch={handleSearch}
        placeholder="Filter by keyword, ministry, description..."
        filters={['method', 'nature']}
        filterValues={filters}
        onFilterChange={handleFilterChange}
        loading={loading}
      >
        <div className="flex gap-1.5">
          {[
            { v: '3', l: '3 Days' },
            { v: '7', l: '7 Days' },
            { v: '14', l: '14 Days' },
            { v: '30', l: '30 Days' },
          ].map(({ v, l }) => (
            <button key={v} onClick={() => { setRange(v); setPage(1) }}
              className={`px-2.5 py-1.5 text-xs rounded-lg transition-colors ${
                range === v ? 'bg-brand-500 text-white' : 'bg-slate-800/80 text-slate-400 hover:bg-slate-700'
              }`}>{l}</button>
          ))}
        </div>
      </PageSearch>

      {/* Stats */}
      {!loading && tenders.length > 0 && (
        <div className="grid sm:grid-cols-4 gap-4">
          <div className="glass rounded-lg p-4">
            <p className="text-xs text-slate-500">Total Closing</p>
            <p className="text-2xl font-bold text-white">{totalPages > 1 ? `${totalPages * 20}+` : tenders.length}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-xs text-slate-500">Within 24h</p>
            <p className="text-2xl font-bold text-red-400">
              {tenders.filter(t => {
                const tl = timeLeft(t.closingDate)
                return tl !== 'Closed' && !tl.includes('d')
              }).length}
            </p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-xs text-slate-500">Goods</p>
            <p className="text-2xl font-bold text-blue-400">{tenders.filter(t => t.type === 'Goods').length}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-xs text-slate-500">Works</p>
            <p className="text-2xl font-bold text-purple-400">{tenders.filter(t => t.type === 'Works').length}</p>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="glass rounded-xl p-6">
        {loading && <p className="text-brand-500 animate-pulse text-center py-8">Loading tenders...</p>}

        {!loading && tenders.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-left">
                  <th className="px-3 py-2 text-xs text-slate-400">Time Left</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Tender</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Ministry / Office</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Type</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Method</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Closing</th>
                  <th className="px-3 py-2 text-xs text-slate-400">PDF</th>
                </tr>
              </thead>
              <tbody>
                {tenders.map((t, i) => (
                  <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                    <td className={`px-3 py-2 text-sm font-mono whitespace-nowrap ${urgencyClass(t.closingDate)}`}>
                      {timeLeft(t.closingDate)}
                    </td>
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
                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                        t.type === 'Goods' ? 'bg-blue-500/20 text-blue-400' :
                        t.type === 'Works' ? 'bg-purple-500/20 text-purple-400' :
                        'bg-slate-700 text-slate-300'
                      }`}>{t.type || '—'}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-xs px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">{t.procurementMethod}</span>
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-400 whitespace-nowrap">{t.closingDate}</td>
                    <td className="px-3 py-2">
                      <a href={`/api/tender-pdf?id=${t.tenderId}`} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-brand-400 hover:text-brand-300">PDF</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && tenders.length === 0 && (
          <p className="text-slate-500 text-center py-8">No tenders closing in the next {range} days.</p>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-4 pt-4 border-t border-slate-700/50">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="px-3 py-1 text-xs rounded bg-slate-700 text-white disabled:opacity-30">Prev</button>
            <span className="text-xs text-slate-400">Page {page} / {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
              className="px-3 py-1 text-xs rounded bg-slate-700 text-white disabled:opacity-30">Next</button>
          </div>
        )}
      </div>
    </div>
  )
}
