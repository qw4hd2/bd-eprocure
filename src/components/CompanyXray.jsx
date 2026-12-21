import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'
import PageSearch from './PageSearch'

export default function CompanyXray() {
  const [query, setQuery] = useState('')
  const [ecmsData, setEcmsData] = useState(null)
  const [intelData, setIntelData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [ecmsPage, setEcmsPage] = useState(1)
  const [ecmsTotalPages, setEcmsTotalPages] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')

  function search(pg = 1) {
    if (!query.trim()) return
    setLoading(true)
    setEcmsPage(pg)

    Promise.all([
      fetch(`/api/ecms?contractor=${encodeURIComponent(query)}&page=${pg}&size=20`).then(r => r.json()).catch(() => null),
      pg === 1 ? fetch(`/api/intelligence?mode=competitor&winner=${encodeURIComponent(query)}`).then(r => r.json()).catch(() => null) : Promise.resolve(intelData),
    ]).then(([ecms, intel]) => {
      setEcmsData(ecms)
      setEcmsTotalPages(ecms?.totalPages || 1)
      if (intel) setIntelData(intel)
    }).finally(() => setLoading(false))
  }

  function handleKey(e) { if (e.key === 'Enter') search() }

  const allContracts = ecmsData?.contracts || []
  const contracts = statusFilter
    ? allContracts.filter(c => c.status?.toLowerCase().includes(statusFilter))
    : allContracts
  const totalValue = contracts.reduce((s, c) => s + (c.contractAmount || 0), 0)
  const ongoing = allContracts.filter(c => c.status?.toLowerCase().includes('ongoing')).length
  const completed = allContracts.filter(c => c.status?.toLowerCase().includes('completed') || c.status?.toLowerCase().includes('closed')).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <span className="text-3xl">🔬</span> Company X-Ray
        </h1>
        <p className="text-sm text-slate-400 mt-1">Deep intelligence on any company — contracts, win history, methods, districts</p>
      </div>

      <PageSearch
        keyword={query}
        onKeywordChange={setQuery}
        onSearch={() => search()}
        placeholder="Enter company name (e.g. Smart Technologies, Star Tech)"
        loading={loading}
      >
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[130px]">
          <option value="">All Statuses</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
        </select>
      </PageSearch>

      {/* Intel summary */}
      {intelData && intelData.totalWins > 0 && (
        <div className="glass rounded-xl p-6 border-brand-500/20">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
            <span>📊</span> Historical Intelligence — {intelData.name}
          </h2>
          <div className="grid sm:grid-cols-4 gap-4 mb-4">
            <StatCard label="Total Wins" value={intelData.totalWins} />
            <StatCard label="Total Value" value={formatBDT(intelData.totalValue)} />
            <StatCard label="Avg Contract" value={formatBDT(intelData.avgValue)} />
            <StatCard label="Active Contracts" value={ongoing} />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            {intelData.methods?.length > 0 && (
              <div>
                <p className="text-xs text-slate-400 mb-2">Top Methods</p>
                {intelData.methods.slice(0, 5).map((m, i) => (
                  <div key={i} className="flex justify-between text-xs py-0.5">
                    <span className="text-slate-300">{m.name}</span>
                    <span className="text-slate-500">{m.count}</span>
                  </div>
                ))}
              </div>
            )}
            {intelData.districts?.length > 0 && (
              <div>
                <p className="text-xs text-slate-400 mb-2">Top Districts</p>
                {intelData.districts.slice(0, 5).map((d, i) => (
                  <div key={i} className="flex justify-between text-xs py-0.5">
                    <span className="text-slate-300">{d.name}</span>
                    <span className="text-slate-500">{d.count}</span>
                  </div>
                ))}
              </div>
            )}
            {intelData.keywords?.length > 0 && (
              <div>
                <p className="text-xs text-slate-400 mb-2">Top Categories</p>
                {intelData.keywords.slice(0, 5).map((k, i) => (
                  <div key={i} className="flex justify-between text-xs py-0.5">
                    <span className="text-slate-300">{k.name}</span>
                    <span className="text-slate-500">{k.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* eCMS Contracts */}
      {contracts.length > 0 && (
        <div className="glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <span>📋</span> Active & Past Contracts (eCMS)
            </h2>
            <div className="flex gap-3 text-xs">
              <span className="text-emerald-400">{ongoing} ongoing</span>
              <span className="text-slate-400">{completed} completed</span>
              <span className="text-brand-400">{formatBDT(totalValue)} total</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-left">
                  <th className="px-3 py-2 text-xs text-slate-400">#</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Contract</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Organization</th>
                  <th className="px-3 py-2 text-xs text-slate-400 text-right">Amount</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Method</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Period</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Status</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((c, i) => (
                  <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                    <td className="px-3 py-2 text-xs text-slate-500">{c.sl}</td>
                    <td className="px-3 py-2">
                      <p className="text-white text-sm max-w-xs truncate">{c.contractDescription}</p>
                      <p className="text-xs text-slate-500 font-mono">{c.certificateNo}</p>
                    </td>
                    <td className="px-3 py-2">
                      <p className="text-xs text-slate-300">{c.division}</p>
                      <p className="text-xs text-slate-500">{c.office}</p>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-brand-400">
                      {c.contractAmount > 0 ? formatBDT(c.contractAmount) : '—'}
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-xs px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">{c.procurementMethod}</span>
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-400">
                      {c.startDate && <span>{c.startDate}</span>}
                      {c.endDate && <span className="text-slate-600"> → </span>}
                      {c.endDate && <span>{c.endDate}</span>}
                    </td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                        c.status?.toLowerCase().includes('ongoing') ? 'bg-emerald-500/20 text-emerald-400' :
                        c.status?.toLowerCase().includes('completed') || c.status?.toLowerCase().includes('closed') ? 'bg-blue-500/20 text-blue-400' :
                        'bg-slate-700 text-slate-400'
                      }`}>{c.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {ecmsTotalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-4 pt-4 border-t border-slate-700/50">
              <button onClick={() => search(Math.max(1, ecmsPage - 1))} disabled={ecmsPage === 1}
                className="px-3 py-1 text-xs rounded bg-slate-700 text-white disabled:opacity-30">Prev</button>
              <span className="text-xs text-slate-400">Page {ecmsPage} / {ecmsTotalPages}</span>
              <button onClick={() => search(Math.min(ecmsTotalPages, ecmsPage + 1))} disabled={ecmsPage >= ecmsTotalPages}
                className="px-3 py-1 text-xs rounded bg-slate-700 text-white disabled:opacity-30">Next</button>
            </div>
          )}
        </div>
      )}

      {!loading && ecmsData && contracts.length === 0 && !intelData?.totalWins && (
        <div className="glass rounded-xl p-8 text-center">
          <p className="text-slate-400">No data found for "{query}". Try a shorter or different name.</p>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value }) {
  return (
    <div className="glass-light rounded-lg p-3">
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className="text-lg font-bold text-white mt-0.5">{value}</p>
    </div>
  )
}
