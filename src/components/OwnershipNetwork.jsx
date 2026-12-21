import React, { useState } from 'react'

export default function OwnershipNetwork() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  function search() {
    if (!keyword.trim()) return
    setLoading(true)
    fetch(`/api/analytics?action=ownership&keyword=${encodeURIComponent(keyword)}&pages=3`)
      .then(r => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false))
  }

  function exportCSV() {
    if (!data?.connections?.length) return
    const rows = [['Owner', 'Companies', 'Total Awards', 'Total Value (BDT)']]
    data.connections.forEach(c => {
      rows.push([c.name, c.companies.join(' | '), c.totalAwards, c.totalValue])
    })
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = `ownership-${keyword}.csv`; a.click()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Beneficial Ownership Network</h1>
        <p className="text-slate-400 text-sm mt-1">Cross-reference owners across companies — find hidden connections behind winning contractors</p>
      </div>

      <div className="glass rounded-xl p-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[250px]">
          <label className="text-xs text-slate-400 block mb-1">Search by sector or company</label>
          <input type="text" value={keyword} onChange={e => setKeyword(e.target.value)}
            placeholder="e.g. road, bridge, construction..."
            className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
            onKeyDown={e => e.key === 'Enter' && search()} />
        </div>
        <button onClick={search} disabled={loading}
          className="px-6 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Scanning Awards...' : 'Map Owners'}
        </button>
      </div>

      {loading && (
        <div className="text-center py-16">
          <div className="text-brand-500 animate-pulse text-sm">Scanning award details & extracting beneficial ownership data...</div>
          <div className="text-slate-500 text-xs mt-2">This checks up to 20 awards for ownership records</div>
        </div>
      )}

      {data && !loading && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="Awards Scanned" value={data.awardsScanned} color="blue" />
            <StatCard label="Unique Owners" value={data.totalOwners} color="purple" />
            <StatCard label="Cross-linked" value={data.crossLinkedOwners} color="red" sub="Same person, multiple companies" />
            <StatCard label="Companies" value={data.companies?.length || 0} color="emerald" />
          </div>

          {data.connections?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="font-semibold text-white">Cross-Linked Owners</h2>
                  <p className="text-xs text-red-400 mt-0.5">Same person appears as owner in multiple winning companies</p>
                </div>
                <button onClick={exportCSV} className="px-3 py-1.5 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600">Export CSV</button>
              </div>
              <div className="space-y-3">
                {data.connections.map((conn, i) => (
                  <div key={i} className="border border-red-500/20 rounded-lg p-4 bg-red-500/5">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-red-400 font-semibold">{conn.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">Appears in {conn.companies.length} companies · {conn.totalAwards} awards</p>
                      </div>
                      <span className="text-sm font-mono text-amber-400">৳{(conn.totalValue / 10000000).toFixed(2)} Cr</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {conn.companies.map((c, j) => (
                        <span key={j} className="px-2 py-1 bg-slate-800 rounded text-xs text-slate-300">{c}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.companies?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="font-semibold text-white mb-4">Company Ownership Details</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50 text-left">
                      <th className="px-3 py-2 text-xs text-slate-400">Company</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Owners</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Awards</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.companies.map((c, i) => (
                      <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-800/30">
                        <td className="px-3 py-2 text-brand-400 font-medium max-w-[250px]">{c.name}</td>
                        <td className="px-3 py-2">
                          {c.owners?.length > 0 ? c.owners.map((o, j) => (
                            <div key={j} className="text-xs">
                              <span className="text-slate-200">{o.name}</span>
                              {o.designation && <span className="text-slate-500 ml-1">({o.designation})</span>}
                              {o.ownership && <span className="text-amber-400 ml-1">{o.ownership}</span>}
                            </div>
                          )) : <span className="text-slate-500 text-xs">No ownership data</span>}
                        </td>
                        <td className="px-3 py-2 text-xs font-mono">{c.awards}</td>
                        <td className="px-3 py-2 text-xs font-mono text-emerald-400">৳{(c.value / 10000000).toFixed(2)} Cr</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.connections?.length === 0 && data.companies?.length > 0 && (
            <div className="glass rounded-xl p-8 text-center">
              <p className="text-emerald-400 font-medium">No cross-linked owners found</p>
              <p className="text-slate-500 text-sm mt-1">Each company has unique beneficial owners in this dataset</p>
            </div>
          )}
        </>
      )}

      {!data && !loading && (
        <div className="glass rounded-xl p-12 text-center">
          <p className="text-slate-400">Search a sector or company to map beneficial ownership networks</p>
          <p className="text-slate-500 text-xs mt-2">Scans award details to extract owner names, designations, and cross-references them</p>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, color, sub }) {
  const colors = {
    blue: 'border-blue-500/20 text-blue-400',
    purple: 'border-purple-500/20 text-purple-400',
    red: 'border-red-500/20 text-red-400',
    emerald: 'border-emerald-500/20 text-emerald-400',
  }
  return (
    <div className={`rounded-xl p-3.5 bg-slate-800/50 border ${colors[color]}`}>
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="text-xl font-bold mt-1">{value}</p>
      {sub && <p className="text-[10px] text-slate-500 mt-0.5">{sub}</p>}
    </div>
  )
}
