import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'
import PageSearch from './PageSearch'

export default function WinRateCalc() {
  const [contractor, setContractor] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  function search() {
    if (!contractor.trim()) return
    setLoading(true)
    setSearched(true)
    fetch(`/api/analytics?action=win-rate&contractor=${encodeURIComponent(contractor)}`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Win Rate Calculator</h1>
        <p className="text-slate-400 text-sm mt-1">Analyze any contractor's win record, sector dominance, and district presence</p>
      </div>

      <div className="glass rounded-xl p-5">
        <label className="text-xs text-slate-400 block mb-2">Contractor Name</label>
        <div className="flex gap-3">
          <input
            type="text" value={contractor} onChange={e => setContractor(e.target.value)}
            placeholder="e.g. M/S Enterprise, Janata Construction..."
            className="flex-1 bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
            onKeyDown={e => e.key === 'Enter' && search()}
          />
          <button onClick={search} disabled={loading}
            className="px-6 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50">
            {loading ? 'Analyzing...' : 'Analyze'}
          </button>
        </div>
      </div>

      {loading && <div className="text-center py-12 text-brand-500 animate-pulse text-sm">Fetching award + eCMS data for "{contractor}"...</div>}

      {data && !loading && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Award Wins" value={data.totalWins} color="emerald" />
            <StatCard label="Total Contracts" value={data.totalContracts} color="blue" />
            <StatCard label="Win Value" value={formatBDT(data.totalWinValue)} color="amber" />
            <StatCard label="Win Rate" value={`${data.winRate}%`} color={data.winRate > 50 ? 'emerald' : data.winRate > 25 ? 'amber' : 'purple'} />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard label="Ongoing Contracts" value={data.ongoing} color="amber" />
            <StatCard label="Completed" value={data.completed} color="emerald" />
            <StatCard label="Contract Value" value={formatBDT(data.totalContractValue)} color="purple" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {data.topDistricts?.length > 0 && (
              <div className="glass rounded-xl p-5">
                <h2 className="font-semibold text-white mb-4">District Presence</h2>
                <div className="space-y-2">
                  {data.topDistricts.map(([name, count], i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-xs text-slate-400 w-5">{i + 1}</span>
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-300">{name}</span>
                          <span className="text-brand-500">{count} wins</span>
                        </div>
                        <div className="h-1.5 bg-slate-700 rounded-full">
                          <div className="h-full bg-brand-500 rounded-full" style={{ width: `${(count / data.topDistricts[0][1]) * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.sectorBreakdown?.length > 0 && (
              <div className="glass rounded-xl p-5">
                <h2 className="font-semibold text-white mb-4">Sector Specialization</h2>
                <div className="space-y-3">
                  {data.sectorBreakdown.map(([sector, count], i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg glass-light">
                      <span className="text-sm text-slate-300">{sector}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">{count} contracts</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${
                          count >= 5 ? 'bg-emerald-500/20 text-emerald-400' :
                          count >= 2 ? 'bg-amber-500/20 text-amber-400' :
                          'bg-slate-500/20 text-slate-400'
                        }`}>{count >= 5 ? 'Expert' : count >= 2 ? 'Active' : 'Entry'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {data.recentWins?.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="font-semibold text-white mb-4">Recent Award Wins</h2>
              <div className="space-y-2">
                {data.recentWins.map((w, i) => (
                  <div key={i} className="flex items-start justify-between gap-4 p-3 rounded-lg glass-light">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-200 line-clamp-1">{w.description}</p>
                      <p className="text-xs text-slate-500">{w.district} &middot; {w.awardDate}</p>
                    </div>
                    <span className="text-brand-500 font-mono text-sm shrink-0">{formatBDT(w.contractValueCrore * 10000000)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {searched && !data && !loading && (
        <div className="text-center py-12 text-slate-500">No data found for this contractor.</div>
      )}

      {!searched && (
        <div className="glass rounded-xl p-8 text-center">
          <span className="text-5xl block mb-4">🏆</span>
          <h2 className="text-lg font-semibold text-white mb-2">Contractor Win Rate Analysis</h2>
          <p className="text-slate-400 text-sm max-w-lg mx-auto">
            Enter a contractor name to see their complete profile — win rate, sector expertise,
            district presence, ongoing contracts, and total award value from e-GP records.
          </p>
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
