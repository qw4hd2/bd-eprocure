import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function BudgetVsActual() {
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [comparisons, setComparisons] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [appPackages, setAppPackages] = useState([])
  const [appLoading, setAppLoading] = useState(false)

  function search() {
    if (!searchInput.trim()) return
    setKeyword(searchInput)
    setLoading(true)
    setSearched(true)
    setAppPackages([])

    Promise.all([
      fetch(`/api/budget-vs-actual?keyword=${encodeURIComponent(searchInput)}&size=15`).then(r => r.json()),
      fetch(`/api/awards?keyword=${encodeURIComponent(searchInput)}&size=15`).then(r => r.json()),
    ])
      .then(([bva, awards]) => {
        setComparisons(bva.comparisons || awards.awards?.map(a => ({
          ...a,
          contractValueBDT: (a.contractValueCrore || 0) * 10000000,
        })) || [])
      })
      .catch(() => setComparisons([]))
      .finally(() => setLoading(false))
  }

  function findBudget(desc) {
    setAppLoading(true)
    const kw = desc.split(' ').slice(0, 4).join(' ')
    fetch(`/api/app-search?financialYear=2025-2026&action=Search`)
      .then(r => r.json())
      .then(data => {
        const projects = data.projects || []
        const pkgPromises = projects.slice(0, 5).map(p =>
          Promise.all([1, 2, 3].map(bt =>
            fetch(`/api/app-search?officeId=${p.officeId}&bTypeId=${bt}&action=advSearch`)
              .then(r => r.json()).catch(() => ({ packages: [] }))
          )).then(results => {
            const pkgs = results.flatMap(r => r.packages || [])
            return pkgs.map(pkg => ({ ...pkg, projectName: p.projectName, organization: p.organization }))
          })
        )
        return Promise.all(pkgPromises)
      })
      .then(all => setAppPackages(all.flat()))
      .catch(() => {})
      .finally(() => setAppLoading(false))
  }

  const stats = comparisons.length > 0 ? {
    totalContracts: comparisons.length,
    totalValue: comparisons.reduce((s, c) => s + (c.contractValueBDT || (c.contractValueCrore || 0) * 10000000), 0),
    avgValue: comparisons.reduce((s, c) => s + (c.contractValueBDT || (c.contractValueCrore || 0) * 10000000), 0) / comparisons.length,
    maxValue: Math.max(...comparisons.map(c => c.contractValueBDT || (c.contractValueCrore || 0) * 10000000)),
  } : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Budget vs Actual</h1>
        <p className="text-slate-400 text-sm mt-1">Compare government estimated budget (from APP) with actual contract award prices</p>
      </div>

      <div className="glass rounded-xl p-5">
        <label className="text-xs text-slate-400 block mb-2">Search by project/package keyword</label>
        <div className="flex gap-3">
          <input
            type="text"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            placeholder="e.g. road construction, hospital, bridge..."
            className="flex-1 bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm"
            onKeyDown={e => e.key === 'Enter' && search()}
          />
          <button
            onClick={search}
            disabled={loading}
            className="px-6 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Compare'}
          </button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Awards Found" value={stats.totalContracts} color="blue" />
          <StatCard label="Total Contract Value" value={formatBDT(stats.totalValue)} color="emerald" />
          <StatCard label="Average Value" value={formatBDT(stats.avgValue)} color="amber" />
          <StatCard label="Highest Award" value={formatBDT(stats.maxValue)} color="purple" />
        </div>
      )}

      {searched && (
        <div className="glass rounded-xl p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-white">
              Contract Awards for "{keyword}"
              {loading && <span className="text-brand-500 text-xs ml-2 animate-pulse">loading...</span>}
            </h2>
            {comparisons.length > 0 && !appPackages.length && (
              <button
                onClick={() => findBudget(keyword)}
                disabled={appLoading}
                className="px-4 py-1.5 text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg hover:bg-amber-500/30 disabled:opacity-50"
              >
                {appLoading ? 'Fetching budgets...' : 'Load APP Budgets'}
              </button>
            )}
          </div>

          {appPackages.length > 0 && (
            <div className="mb-6 p-4 rounded-lg bg-amber-500/5 border border-amber-500/20">
              <h3 className="text-amber-400 font-medium text-sm mb-3">Annual Procurement Plan — Estimated Budgets</h3>
              <div className="space-y-2">
                {appPackages.slice(0, 10).map((p, i) => (
                  <div key={i} className="flex items-center justify-between gap-4 text-sm">
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-300 truncate">{p.packageDesc || p.packageNo}</p>
                      <p className="text-xs text-slate-500">{p.projectName} &middot; {p.organization}</p>
                    </div>
                    <span className="text-amber-400 font-mono font-medium shrink-0">
                      {p.estimatedCost ? formatBDT(parseFloat(String(p.estimatedCost).replace(/,/g, '')) * 100000) : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-left">
                  <th className="px-3 py-2 text-xs text-slate-400">#</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Description</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Procuring Entity</th>
                  <th className="px-3 py-2 text-xs text-slate-400">District</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Winner</th>
                  <th className="px-3 py-2 text-xs text-slate-400 text-right">Contract Value</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Date</th>
                </tr>
              </thead>
              <tbody>
                {comparisons.map((c, i) => {
                  const val = c.contractValueBDT || (c.contractValueCrore || 0) * 10000000
                  return (
                    <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-800/30">
                      <td className="px-3 py-2 text-xs text-slate-500">{i + 1}</td>
                      <td className="px-3 py-2 max-w-xs">
                        <p className="text-slate-200 text-xs line-clamp-2">{c.description}</p>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-400">{c.procuringEntity}</td>
                      <td className="px-3 py-2 text-xs">{c.district}</td>
                      <td className="px-3 py-2 text-xs font-medium text-white">{c.winnerName}</td>
                      <td className="px-3 py-2 text-right font-mono text-brand-500">{formatBDT(val)}</td>
                      <td className="px-3 py-2 text-xs text-slate-400">{c.awardDate}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {comparisons.length === 0 && !loading && (
            <p className="text-center text-slate-500 py-6">No awards found. Try a different keyword.</p>
          )}
        </div>
      )}

      {!searched && (
        <div className="glass rounded-xl p-8 text-center">
          <span className="text-5xl block mb-4">⚖️</span>
          <h2 className="text-lg font-semibold text-white mb-2">Compare Budget Plans vs Award Prices</h2>
          <p className="text-slate-400 text-sm max-w-lg mx-auto">
            Search for a project keyword to see actual contract awards. Then click "Load APP Budgets" to pull in the government's
            estimated costs from the Annual Procurement Plan — revealing how much the final price deviated from the planned budget.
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
