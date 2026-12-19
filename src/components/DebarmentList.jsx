import React, { useState, useEffect } from 'react'

export default function DebarmentList() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('Live')
  const [keyword, setKeyword] = useState('')

  function load() {
    setLoading(true)
    const params = new URLSearchParams({ action: 'debarment', status, page: '3' })
    if (keyword) params.set('keyword', keyword)
    fetch(`/api/analytics?${params}`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [status])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Debarment / Blacklist</h1>
        <p className="text-slate-400 text-sm mt-1">Contractors banned from e-GP procurement — check before you partner or compete</p>
      </div>

      <div className="glass rounded-xl p-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs text-slate-400 block mb-1">Search company</label>
          <input type="text" value={keyword} onChange={e => setKeyword(e.target.value)}
            placeholder="Company name..."
            className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
            onKeyDown={e => e.key === 'Enter' && load()} />
        </div>
        <div>
          <label className="text-xs text-slate-400 block mb-1">Status</label>
          <div className="flex gap-2">
            {['Live', 'Archive'].map(s => (
              <button key={s} onClick={() => setStatus(s)}
                className={`px-4 py-2 text-sm rounded-lg ${status === s ? 'bg-brand-500 text-white' : 'glass text-slate-400 hover:text-white'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <button onClick={load} disabled={loading}
          className="px-6 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Loading...' : 'Search'}
        </button>
      </div>

      {data && !loading && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl p-3 bg-gradient-to-br border from-red-500/10 to-red-500/5 border-red-500/20">
              <p className="text-xs text-slate-400 mb-0.5">Debarred Companies</p>
              <p className="text-lg font-bold text-red-400">{data.totalRecords}</p>
            </div>
            <div className="rounded-xl p-3 bg-gradient-to-br border from-amber-500/10 to-amber-500/5 border-amber-500/20">
              <p className="text-xs text-slate-400 mb-0.5">Status</p>
              <p className="text-lg font-bold text-amber-400">{data.status}</p>
            </div>
          </div>

          <div className="glass rounded-xl p-5">
            <h2 className="font-semibold text-white mb-4">Blacklisted Contractors</h2>
            {data.debarredTenderers?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50 text-left">
                      <th className="px-3 py-2 text-xs text-slate-400">#</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Company</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Country</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Reason</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Period</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Responsible Org</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.debarredTenderers.map((d, i) => (
                      <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-800/30">
                        <td className="px-3 py-2 text-xs text-slate-500">{d.sl}</td>
                        <td className="px-3 py-2">
                          <p className="text-red-400 font-medium">{d.companyName}</p>
                          {d.address && <p className="text-xs text-slate-500 mt-0.5">{d.address}</p>}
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

      {loading && <div className="text-center py-12 text-brand-500 animate-pulse text-sm">Fetching debarment list...</div>}
    </div>
  )
}
