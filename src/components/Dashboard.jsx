import React from 'react'
import { useTenders, useAwards } from '../hooks/useEGP'
import { formatBDT } from '../utils/slt'

export default function Dashboard({ onViewTender, onNavigate }) {
  const { tenders, totalRecords: totalTenders, loading: tLoad } = useTenders(1, '', 10)
  const { awards, totalRecords: totalAwards, loading: aLoad } = useAwards(1, '', 10)

  const totalAwardValue = awards.reduce((s, a) => s + (a.contractValueCrore || 0), 0)

  const ministryCount = {}
  for (const t of [...tenders, ...awards]) {
    const m = t.ministry?.split(',')[0]?.replace(/and\s*$/, '').trim() || 'Unknown'
    ministryCount[m] = (ministryCount[m] || 0) + 1
  }
  const topMinistries = Object.entries(ministryCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  const loading = tLoad || aLoad

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">
          Bangladesh e-GP — Live Data from eprocure.gov.bd
          {loading && <span className="ml-2 text-brand-500 animate-pulse">fetching...</span>}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Tenders" value={totalTenders?.toLocaleString() || '—'} color="emerald" onClick={() => onNavigate('tenders')} />
        <StatCard label="Live Tenders" value={tenders.filter(t => t.status === 'Live').length} color="blue" onClick={() => onNavigate('tenders')} />
        <StatCard label="Total Awards" value={totalAwards?.toLocaleString() || '—'} color="amber" onClick={() => onNavigate('awards')} />
        <StatCard label="Recent Award Value" value={`${totalAwardValue.toFixed(1)} Cr`} color="purple" sub="BDT (this page)" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Awards */}
        <div className="lg:col-span-2 glass rounded-xl p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-white">Latest Awards</h2>
            <button onClick={() => onNavigate('awards')} className="text-xs text-brand-500 hover:underline">View all</button>
          </div>
          <div className="space-y-3">
            {awards.slice(0, 6).map((a, i) => (
              <div
                key={i}
                className="flex items-start justify-between gap-4 p-3 rounded-lg glass-light cursor-pointer hover:border-brand-500/30 transition-colors"
                onClick={() => onViewTender(a)}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{a.description}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{a.procuringEntity} &middot; {a.district}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-medium text-brand-500">{formatBDT(a.contractValueCrore * 10000000)}</p>
                  <p className="text-xs text-slate-400">{a.winnerName}</p>
                </div>
              </div>
            ))}
            {aLoad && <div className="text-center py-4 text-slate-500 animate-pulse">Loading awards...</div>}
          </div>
        </div>

        {/* Top Ministries */}
        <div className="glass rounded-xl p-5">
          <h2 className="font-semibold text-white mb-4">Top Ministries</h2>
          <div className="space-y-3">
            {topMinistries.map(([name, count], i) => (
              <div key={i}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 truncate pr-2">{name.replace('Ministry of ', '')}</span>
                  <span className="text-slate-400 shrink-0">{count}</span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500 rounded-full" style={{ width: `${(count / topMinistries[0]?.[1]) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Latest Tenders */}
      <div className="glass rounded-xl p-5">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-white">Latest Tenders</h2>
          <button onClick={() => onNavigate('tenders')} className="text-xs text-brand-500 hover:underline">View all</button>
        </div>
        <div className="space-y-2">
          {tenders.slice(0, 5).map((t, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-3 rounded-lg glass-light cursor-pointer hover:border-brand-500/30 transition-colors"
              onClick={() => onViewTender(t)}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{t.description}</p>
                <p className="text-xs text-slate-400">{t.ministry?.replace('Ministry of ', '')}</p>
              </div>
              <div className="flex items-center gap-3 text-xs shrink-0">
                <span className={`px-2 py-0.5 rounded-full ${t.status === 'Live' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                  {t.status}
                </span>
                <span className="text-slate-400">{t.closingDate}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SLT Calculator CTA */}
      <div
        className="glass rounded-xl p-6 flex items-center justify-between cursor-pointer hover:border-brand-500/30 transition-colors"
        onClick={() => onNavigate('slt')}
      >
        <div>
          <h2 className="font-semibold text-white text-lg">SLT Calculator</h2>
          <p className="text-slate-400 text-sm mt-1">
            Calculate Substantially Lowest Tender — input estimated cost + bid prices for instant analysis
          </p>
        </div>
        <span className="text-4xl">🧮</span>
      </div>
    </div>
  )
}

function StatCard({ label, value, color, sub, onClick }) {
  const colors = {
    emerald: 'from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 text-emerald-400',
    amber: 'from-amber-500/10 to-amber-500/5 border-amber-500/20 text-amber-400',
    blue: 'from-blue-500/10 to-blue-500/5 border-blue-500/20 text-blue-400',
    purple: 'from-purple-500/10 to-purple-500/5 border-purple-500/20 text-purple-400',
  }
  return (
    <div className={`rounded-xl p-4 bg-gradient-to-br border ${colors[color]} ${onClick ? 'cursor-pointer hover:scale-[1.02] transition-transform' : ''}`} onClick={onClick}>
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  )
}
