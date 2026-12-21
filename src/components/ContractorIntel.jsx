import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'
import PageSearch from './PageSearch'

export default function ContractorIntel() {
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [selectedContractor, setSelectedContractor] = useState(null)
  const [filters, setFilters] = useState({ district: '', method: '' })

  async function doSearch(kw, f) {
    if (!kw.trim()) return
    setLoading(true)
    try {
      const combined = [kw, f.district, f.method].filter(Boolean).join(' ')
      const res = await fetch(`/api/similar-awards?keyword=${encodeURIComponent(combined)}&size=50`)
      if (!res.ok) throw new Error('API error')
      setResult(await res.json())
      setSelectedContractor(null)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function search() { doSearch(keyword, filters) }

  function handleFilterChange(key, val) {
    const next = { ...filters, [key]: val }
    setFilters(next)
    if (keyword.trim()) doSearch(keyword, next)
  }

  const awards = result?.awards || []

  const contractors = {}
  for (const a of awards) {
    if (!a.winnerName) continue
    if (!contractors[a.winnerName]) {
      contractors[a.winnerName] = { wins: [], districts: new Set(), entities: new Set(), totalValue: 0 }
    }
    contractors[a.winnerName].wins.push(a)
    contractors[a.winnerName].totalValue += a.contractValueCrore
    if (a.district) contractors[a.winnerName].districts.add(a.district)
    if (a.procuringEntity) contractors[a.winnerName].entities.add(a.procuringEntity)
  }

  const ranked = Object.entries(contractors)
    .map(([name, d]) => ({
      name,
      winCount: d.wins.length,
      totalValue: d.totalValue,
      avgValue: d.totalValue / d.wins.length,
      districts: [...d.districts],
      entities: [...d.entities],
      wins: d.wins,
      winRate: ((d.wins.length / awards.length) * 100).toFixed(1),
    }))
    .sort((a, b) => b.winCount - a.winCount)

  const selectedData = selectedContractor ? ranked.find(c => c.name === selectedContractor) : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Contractor Intelligence</h1>
        <p className="text-slate-400 text-sm mt-1">
          Analyze which contractors dominate specific sectors — predict who you're competing against
        </p>
      </div>

      <PageSearch
        keyword={keyword}
        onKeywordChange={setKeyword}
        onSearch={search}
        placeholder='Search sector, tender type, or area — e.g. "road construction Dhaka"'
        filters={['district', 'method']}
        filterValues={filters}
        onFilterChange={handleFilterChange}
        resultCount={result ? ranked.length : undefined}
        loading={loading}
      />

      {result && ranked.length === 0 && (
        <div className="glass rounded-xl p-8 text-center text-slate-400">No matching awards found.</div>
      )}

      {ranked.length > 0 && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Contractor List */}
          <div className="lg:col-span-2 space-y-4">
            {/* Winner Prediction */}
            <div className="glass rounded-xl p-5 border-brand-500/30">
              <h2 className="text-xs text-slate-400 mb-3">LIKELY WINNER PREDICTION</h2>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-brand-500/20 flex items-center justify-center text-2xl">
                  🏆
                </div>
                <div>
                  <p className="text-lg font-bold text-brand-500">{ranked[0].name}</p>
                  <p className="text-sm text-slate-400">
                    {ranked[0].winCount} wins ({ranked[0].winRate}% win rate) &middot;
                    Total: {formatBDT(ranked[0].totalValue * 10000000)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Active in: {ranked[0].districts.slice(0, 3).join(', ')}
                    {ranked[0].districts.length > 3 && ` +${ranked[0].districts.length - 3} more`}
                  </p>
                </div>
              </div>
              {ranked.length > 1 && (
                <div className="mt-4 flex gap-3">
                  {ranked.slice(1, 4).map((c, i) => (
                    <div key={i} className="glass-light rounded-lg p-3 flex-1">
                      <p className="text-xs text-slate-500">#{i + 2} contender</p>
                      <p className="text-sm font-medium text-white truncate">{c.name}</p>
                      <p className="text-xs text-slate-400">{c.winCount} wins ({c.winRate}%)</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Full Contractor Table */}
            <div className="glass rounded-xl overflow-hidden">
              <div className="p-4">
                <h2 className="font-semibold text-white text-sm">
                  All Contractors ({ranked.length} found in {result.totalRecords?.toLocaleString()} awards)
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50 text-left">
                      <th className="px-4 py-2 text-xs text-slate-400">#</th>
                      <th className="px-4 py-2 text-xs text-slate-400">Contractor</th>
                      <th className="px-4 py-2 text-xs text-slate-400 text-center">Wins</th>
                      <th className="px-4 py-2 text-xs text-slate-400 text-center">Win Rate</th>
                      <th className="px-4 py-2 text-xs text-slate-400 text-right">Total Value</th>
                      <th className="px-4 py-2 text-xs text-slate-400 text-right">Avg Value</th>
                      <th className="px-4 py-2 text-xs text-slate-400">Districts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranked.map((c, i) => (
                      <tr
                        key={i}
                        className={`border-b border-slate-700/30 cursor-pointer transition-colors ${
                          selectedContractor === c.name ? 'bg-brand-500/10' : 'hover:bg-slate-700/20'
                        }`}
                        onClick={() => setSelectedContractor(c.name === selectedContractor ? null : c.name)}
                      >
                        <td className="px-4 py-2 text-xs text-slate-500">{i + 1}</td>
                        <td className="px-4 py-2 font-medium max-w-[200px] truncate">
                          {i === 0 && <span className="text-brand-500 mr-1">🏆</span>}
                          {c.name}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <span className="text-brand-500 font-bold">{c.winCount}</span>
                        </td>
                        <td className="px-4 py-2 text-center text-xs">{c.winRate}%</td>
                        <td className="px-4 py-2 text-right text-xs">{formatBDT(c.totalValue * 10000000)}</td>
                        <td className="px-4 py-2 text-right text-xs">{formatBDT(c.avgValue * 10000000)}</td>
                        <td className="px-4 py-2 text-xs text-slate-400 max-w-[150px] truncate">
                          {c.districts.slice(0, 2).join(', ')}
                          {c.districts.length > 2 && ` +${c.districts.length - 2}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Selected Contractor Detail */}
          <div className="space-y-4">
            {selectedData ? (
              <>
                <div className="glass rounded-xl p-5">
                  <h3 className="text-xs text-slate-400 mb-2">CONTRACTOR PROFILE</h3>
                  <p className="text-lg font-bold text-white">{selectedData.name}</p>
                  <div className="mt-3 space-y-2">
                    <SumRow label="Total Wins" value={selectedData.winCount} />
                    <SumRow label="Win Rate" value={`${selectedData.winRate}%`} />
                    <SumRow label="Total Value" value={formatBDT(selectedData.totalValue * 10000000)} />
                    <SumRow label="Avg Contract" value={formatBDT(selectedData.avgValue * 10000000)} />
                  </div>
                </div>

                <div className="glass rounded-xl p-5">
                  <h3 className="text-xs text-slate-400 mb-2">ACTIVE DISTRICTS</h3>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedData.districts.map((d, i) => (
                      <span key={i} className="px-2 py-1 rounded-full bg-brand-500/10 text-brand-400 text-xs">{d}</span>
                    ))}
                  </div>
                </div>

                <div className="glass rounded-xl p-5">
                  <h3 className="text-xs text-slate-400 mb-2">RECENT WINS</h3>
                  <div className="space-y-2 mt-2">
                    {selectedData.wins.slice(0, 6).map((w, i) => (
                      <div key={i} className="glass-light rounded-lg p-2.5">
                        <p className="text-xs text-white truncate">{w.description}</p>
                        <div className="flex justify-between mt-1 text-[10px] text-slate-500">
                          <span>{w.district}</span>
                          <span className="text-brand-500 font-medium">{formatBDT(w.contractValueCrore * 10000000)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="glass rounded-xl p-8 text-center">
                <p className="text-3xl mb-3">👆</p>
                <p className="text-sm text-slate-400">Click a contractor in the table to see their full profile</p>
              </div>
            )}

            <div className="glass rounded-xl p-5">
              <h3 className="text-xs text-slate-400 mb-3">COMPETITION INSIGHTS</h3>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>• <strong className="text-white">{ranked.length}</strong> contractors compete in this sector</li>
                <li>• Top contractor has <strong className="text-brand-500">{ranked[0]?.winRate}%</strong> win rate</li>
                <li>• Average contract: <strong className="text-white">{result.stats ? formatBDT(result.stats.avg * 10000000) : '—'}</strong></li>
                <li>• {ranked.filter(c => c.winCount >= 2).length} repeat winners (won 2+ times)</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SumRow({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-sm font-medium text-white">{value}</span>
    </div>
  )
}
