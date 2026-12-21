import React, { useState, useEffect } from 'react'
import { Lock } from 'lucide-react'
import PageSearch from './PageSearch'

export default function DebarmentList() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  function load() {
    setLoading(true)
    const params = new URLSearchParams({ action: 'deep-debarment' })
    if (keyword) params.set('keyword', keyword)
    fetch(`/api/deep?${params}`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  const displayedList = data?.debarredTenderers
    ? (statusFilter ? data.debarredTenderers.filter(d => d.status === statusFilter) : data.debarredTenderers)
    : []

  useEffect(() => { load() }, [])

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-white">Debarment / Blacklist</h1>
          <span className="flex items-center gap-1 px-2 py-0.5 bg-red-500/15 text-red-400 rounded text-[10px] font-bold"><Lock size={10} /> DEEP</span>
        </div>
        <p className="text-slate-400 text-sm mt-1">Contractors banned from e-GP procurement — authenticated data with active/expired status</p>
      </div>

      <PageSearch
        keyword={keyword}
        onKeywordChange={setKeyword}
        onSearch={load}
        placeholder="Search blacklisted company name..."
        filters={[]}
        filterValues={{}}
        resultCount={data ? displayedList.length : undefined}
        loading={loading}
      >
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[120px]">
          <option value="">All Status</option>
          <option value="Active">Active Bans</option>
          <option value="Expired">Expired</option>
        </select>
      </PageSearch>

      {data && !loading && (
        <>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl p-3 bg-gradient-to-br border from-red-500/10 to-red-500/5 border-red-500/20">
              <p className="text-xs text-slate-400 mb-0.5">Total Debarred</p>
              <p className="text-lg font-bold text-red-400">{data.totalRecords}</p>
            </div>
            <div className="rounded-xl p-3 bg-gradient-to-br border from-red-500/10 to-red-500/5 border-red-500/20">
              <p className="text-xs text-slate-400 mb-0.5">Active Bans</p>
              <p className="text-lg font-bold text-red-400">{data.active}</p>
            </div>
            <div className="rounded-xl p-3 bg-gradient-to-br border from-slate-500/10 to-slate-500/5 border-slate-700/30">
              <p className="text-xs text-slate-400 mb-0.5">Expired</p>
              <p className="text-lg font-bold text-slate-400">{data.expired}</p>
            </div>
          </div>

          <div className="glass rounded-xl p-5">
            <h2 className="font-semibold text-white mb-4">Blacklisted Contractors</h2>
            {displayedList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50 text-left">
                      <th className="px-3 py-2 text-xs text-slate-400">#</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Company</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Status</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Country</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Reason</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Period</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Responsible Org</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedList.map((d, i) => (
                      <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-800/30">
                        <td className="px-3 py-2 text-xs text-slate-500">{d.sl}</td>
                        <td className="px-3 py-2">
                          <p className="text-red-400 font-medium">{d.companyName}</p>
                          {d.address && <p className="text-xs text-slate-500 mt-0.5">{d.address}</p>}
                        </td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${d.status === 'Active' ? 'bg-red-500/15 text-red-400' : 'bg-slate-700/50 text-slate-400'}`}>
                            {d.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-xs">{d.country}</td>
                        <td className="px-3 py-2 text-xs text-slate-300 max-w-xs">{d.reason}</td>
                        <td className="px-3 py-2 text-xs text-slate-400">{d.debarmentPeriod}</td>
                        <td className="px-3 py-2 text-xs text-slate-400 max-w-[200px] truncate">{d.responsibleOrg}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-center text-slate-500 py-6">No debarred companies found.</p>
            )}
          </div>
        </>
      )}

      {loading && <div className="text-center py-12 text-brand-500 animate-pulse text-sm">Authenticating & fetching debarment list...</div>}
    </div>
  )
}
