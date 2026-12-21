import React, { useState, useEffect } from 'react'
import { formatBDT } from '../utils/slt'

export default function ContractorTracker() {
  const [keyword, setKeyword] = useState('')
  const [contractor, setContractor] = useState('')
  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searched, setSearched] = useState(false)

  function search(pg = 1) {
    setLoading(true)
    setPage(pg)
    setSearched(true)
    const params = new URLSearchParams({ page: pg, size: 20 })
    if (keyword) params.set('keyword', keyword)
    if (contractor) params.set('contractor', contractor)
    fetch(`/api/ecms?${params}`)
      .then(r => r.json())
      .then(d => { setContracts(d.contracts || []); setTotalPages(d.totalPages || 1) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  const stats = contracts.length > 0 ? {
    total: contracts.length,
    totalValue: contracts.reduce((s, c) => s + c.contractAmount, 0),
    ongoing: contracts.filter(c => c.status === 'Ongoing').length,
    completed: contracts.filter(c => c.status === 'Completed').length,
    contractors: [...new Set(contracts.map(c => c.contractor))].length,
  } : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">eExperience Tracker</h1>
        <p className="text-slate-400 text-sm mt-1">Search contractor performance records &amp; active contracts from e-GP</p>
      </div>

      <div className="glass rounded-xl p-5">
        <div className="grid sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Search by keyword</label>
            <input
              type="text" value={keyword} onChange={e => setKeyword(e.target.value)}
              placeholder="e.g. road, bridge, hospital..."
              className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
              onKeyDown={e => e.key === 'Enter' && search()}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Search by contractor name</label>
            <input
              type="text" value={contractor} onChange={e => setContractor(e.target.value)}
              placeholder="e.g. M/S Enterprise..."
              className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
              onKeyDown={e => e.key === 'Enter' && search()}
            />
          </div>
        </div>
        <button
          onClick={() => search()}
          disabled={loading}
          className="px-6 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50"
        >
          {loading ? 'Searching...' : 'Search Contracts'}
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard label="Contracts Found" value={stats.total} color="blue" />
          <StatCard label="Total Value" value={formatBDT(stats.totalValue)} color="emerald" />
          <StatCard label="Ongoing" value={stats.ongoing} color="amber" />
          <StatCard label="Completed" value={stats.completed} color="purple" />
          <StatCard label="Unique Contractors" value={stats.contractors} color="blue" />
        </div>
      )}

      {searched && (
        <div className="glass rounded-xl p-5">
          <h2 className="font-semibold text-white mb-4">
            Contract Records
            {loading && <span className="text-brand-500 text-xs ml-2 animate-pulse">loading...</span>}
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-left">
                  <th className="px-3 py-2 text-xs text-slate-400">#</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Contractor</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Description</th>
                  <th className="px-3 py-2 text-xs text-slate-400 text-right">Amount (BDT)</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Period</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Status</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((c, i) => (
                  <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-800/30">
                    <td className="px-3 py-2 text-xs text-slate-500">{c.sl}</td>
                    <td className="px-3 py-2">
                      <p className="text-slate-200 font-medium">{c.contractor}</p>
                      <p className="text-xs text-slate-500">{c.organization}</p>
                    </td>
                    <td className="px-3 py-2 max-w-xs">
                      <p className="text-slate-300 text-xs line-clamp-2">{c.contractDescription?.substring(0, 150)}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{c.procurementNature} &middot; {c.procurementMethod}</p>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-brand-500">{formatBDT(c.contractAmount)}</td>
                    <td className="px-3 py-2 text-xs text-slate-400">
                      {c.startDate && <span>{c.startDate}</span>}
                      {c.endDate && <span className="block">{c.endDate}</span>}
                    </td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${
                        c.status === 'Ongoing' ? 'bg-amber-500/20 text-amber-400' :
                        c.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' :
                        'bg-blue-500/20 text-blue-400'
                      }`}>{c.status || '—'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {contracts.length === 0 && !loading && (
            <p className="text-center text-slate-500 py-6">No contracts found. Try a different search.</p>
          )}

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-4">
              <button onClick={() => search(page - 1)} disabled={page <= 1} className="px-3 py-1 text-xs glass rounded disabled:opacity-30 text-slate-300">Prev</button>
              <span className="text-xs text-slate-400">{page} / {totalPages}</span>
              <button onClick={() => search(page + 1)} disabled={page >= totalPages} className="px-3 py-1 text-xs glass rounded disabled:opacity-30 text-slate-300">Next</button>
            </div>
          )}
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
