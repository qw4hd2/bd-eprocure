import React, { useState } from 'react'

export default function RivalryMap() {
  const [company1, setCompany1] = useState('')
  const [company2, setCompany2] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  function compare() {
    if (!company1.trim() || !company2.trim()) return
    setLoading(true)
    fetch(`/api/analytics?action=rivalry&company1=${encodeURIComponent(company1)}&company2=${encodeURIComponent(company2)}`)
      .then(r => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false))
  }

  function exportCSV() {
    if (!data?.headToHead?.length) return
    const rows = [['Tender ID', 'Description', 'District', 'Value (Cr)', 'Winner', 'Date']]
    data.headToHead.forEach(h => rows.push([h.tenderId, h.description, h.district, h.value, h.winner, h.awardDate]))
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = `rivalry-${company1}-vs-${company2}.csv`; a.click()
  }

  const fmtBDT = v => `৳${(v / 10000000).toFixed(2)} Cr`

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Company Rivalry Map</h1>
        <p className="text-slate-400 text-sm mt-1">Head-to-head comparison between two contractors — who wins more, where, and by how much</p>
      </div>

      <div className="glass rounded-xl p-5">
        <div className="grid md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Company 1</label>
            <input type="text" value={company1} onChange={e => setCompany1(e.target.value)}
              placeholder="e.g. M/S Enterprise..."
              className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Company 2</label>
            <input type="text" value={company2} onChange={e => setCompany2(e.target.value)}
              placeholder="e.g. ABC Construction..."
              className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
              onKeyDown={e => e.key === 'Enter' && compare()} />
          </div>
        </div>
        <div className="mt-3 flex justify-between">
          <span className="text-xs text-slate-500">Enter partial names — matches awards containing these words</span>
          <button onClick={compare} disabled={loading}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
            {loading ? 'Comparing...' : 'Compare'}
          </button>
        </div>
      </div>

      {loading && <div className="text-center py-16 text-purple-400 animate-pulse text-sm">Analyzing head-to-head records...</div>}

      {data && !loading && (
        <>
          <div className="grid md:grid-cols-3 gap-4">
            <CompanyCard data={data.company1} color="blue" isWinner={data.verdict === data.company1.name} />
            <div className="flex flex-col items-center justify-center">
              <div className="text-3xl font-bold text-white">{data.company1.h2hWins} — {data.company2.h2hWins}</div>
              <p className="text-xs text-slate-500 mt-1">Head-to-Head Record</p>
              <p className="text-sm text-slate-400 mt-2">{data.sharedTenders} shared tenders</p>
              {data.verdict !== 'Tied' ? (
                <p className="mt-2 px-3 py-1 bg-emerald-500/15 text-emerald-400 rounded-full text-xs font-medium">{data.verdict} leads</p>
              ) : (
                <p className="mt-2 px-3 py-1 bg-slate-700/50 text-slate-400 rounded-full text-xs font-medium">Tied</p>
              )}
            </div>
            <CompanyCard data={data.company2} color="purple" isWinner={data.verdict === data.company2.name} />
          </div>

          {data.headToHead?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-semibold text-white">Head-to-Head Battles</h2>
                <button onClick={exportCSV} className="px-3 py-1.5 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600">Export CSV</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50 text-left">
                      <th className="px-3 py-2 text-xs text-slate-400">Tender</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Description</th>
                      <th className="px-3 py-2 text-xs text-slate-400">District</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Value</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Winner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.headToHead.map((h, i) => (
                      <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-800/30">
                        <td className="px-3 py-2 text-xs text-brand-400 font-mono">{h.tenderId}</td>
                        <td className="px-3 py-2 text-xs text-slate-300 max-w-[300px] truncate">{h.description}</td>
                        <td className="px-3 py-2 text-xs text-slate-400">{h.district}</td>
                        <td className="px-3 py-2 text-xs font-mono text-emerald-400">{h.value} Cr</td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            h.winner === data.company1.name ? 'bg-blue-500/15 text-blue-400'
                            : h.winner === data.company2.name ? 'bg-purple-500/15 text-purple-400'
                            : 'bg-slate-700/50 text-slate-400'
                          }`}>{h.winner}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {!data && !loading && (
        <div className="glass rounded-xl p-12 text-center">
          <p className="text-slate-400">Enter two company names to see their head-to-head procurement rivalry</p>
          <p className="text-slate-500 text-xs mt-2">Shows: total wins, district presence, shared tenders, and who beats whom</p>
        </div>
      )}
    </div>
  )
}

function CompanyCard({ data, color, isWinner }) {
  const border = color === 'blue' ? 'border-blue-500/30' : 'border-purple-500/30'
  const text = color === 'blue' ? 'text-blue-400' : 'text-purple-400'
  return (
    <div className={`glass rounded-xl p-4 border ${border} ${isWinner ? 'ring-1 ring-emerald-500/30' : ''}`}>
      <div className="flex items-center gap-2 mb-3">
        <h3 className={`font-semibold text-sm ${text} truncate`}>{data.name}</h3>
        {isWinner && <span className="px-1.5 py-0.5 bg-emerald-500/15 text-emerald-400 rounded text-[10px]">LEADER</span>}
      </div>
      <div className="space-y-2 text-xs">
        <div className="flex justify-between"><span className="text-slate-500">Total Wins</span><span className="text-white font-medium">{data.totalWins}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Win Value</span><span className="text-emerald-400 font-mono">৳{(data.totalValue / 10000000).toFixed(2)} Cr</span></div>
        <div className="flex justify-between"><span className="text-slate-500">H2H Wins</span><span className="text-white font-bold">{data.h2hWins}</span></div>
      </div>
      {data.topDistricts?.length > 0 && (
        <div className="mt-3 pt-2 border-t border-slate-700/50">
          <p className="text-[10px] text-slate-500 mb-1">Top Districts</p>
          <div className="flex flex-wrap gap-1">
            {data.topDistricts.map(([d, c], i) => (
              <span key={i} className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px] text-slate-400">{d} ({c})</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
