import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function CompareMode() {
  const [entity1, setEntity1] = useState('')
  const [entity2, setEntity2] = useState('')
  const [type, setType] = useState('district')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function compare() {
    if (!entity1.trim() || !entity2.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=compare&entity1=${encodeURIComponent(entity1)}&entity2=${encodeURIComponent(entity2)}&type=${type}`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function Bar({ label, v1, v2, fmt }) {
    const max = Math.max(v1, v2, 1)
    const winner = v1 > v2 ? 1 : v2 > v1 ? 2 : 0
    return (
      <div className="mb-4">
        <p className="text-xs text-slate-400 mb-1.5">{label}</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="text-right">
            <div className="flex items-center justify-end gap-2">
              <span className={`text-sm font-mono ${winner === 1 ? 'text-emerald-400 font-bold' : 'text-slate-300'}`}>{fmt(v1)}</span>
              <div className="w-32 h-3 bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full float-right ${winner === 1 ? 'bg-emerald-500' : 'bg-slate-600'}`} style={{ width: `${(v1 / max) * 100}%` }} />
              </div>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <div className="w-32 h-3 bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${winner === 2 ? 'bg-brand-500' : 'bg-slate-600'}`} style={{ width: `${(v2 / max) * 100}%` }} />
              </div>
              <span className={`text-sm font-mono ${winner === 2 ? 'text-brand-400 font-bold' : 'text-slate-300'}`}>{fmt(v2)}</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const fmtN = n => n?.toLocaleString() || '0'
  const fmtV = v => formatBDT(v)
  const fmtP = v => `${(v * 100).toFixed(0)}%`

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Compare Mode</h1>
        <p className="text-slate-400 text-sm mt-0.5">Side-by-side comparison of districts, PEs, or sectors</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select value={type} onChange={e => setType(e.target.value)} className="bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm">
          <option value="district">District vs District</option>
          <option value="pe">PE vs PE</option>
          <option value="sector">Sector vs Sector</option>
        </select>
        <input value={entity1} onChange={e => setEntity1(e.target.value)} placeholder={`First ${type}...`} className="flex-1 min-w-[150px]" />
        <span className="self-center text-slate-500 font-bold">VS</span>
        <input value={entity2} onChange={e => setEntity2(e.target.value)} placeholder={`Second ${type}...`} className="flex-1 min-w-[150px]" onKeyDown={e => e.key === 'Enter' && compare()} />
        <button onClick={compare} disabled={loading || !entity1.trim() || !entity2.trim()} className="px-5 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Comparing...' : 'Compare'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 gap-5">
            <div className="glass rounded-xl p-4 border border-emerald-500/20 text-center">
              <p className="text-lg font-bold text-emerald-400">{data.entity1?.name}</p>
              <p className="text-xs text-slate-400 mt-1">{data.entity1?.awards} awards · {formatBDT(data.entity1?.totalValue)}</p>
            </div>
            <div className="glass rounded-xl p-4 border border-brand-500/20 text-center">
              <p className="text-lg font-bold text-brand-400">{data.entity2?.name}</p>
              <p className="text-xs text-slate-400 mt-1">{data.entity2?.awards} awards · {formatBDT(data.entity2?.totalValue)}</p>
            </div>
          </div>

          <div className="glass rounded-xl p-5">
            <div className="grid grid-cols-2 gap-3 mb-5">
              <p className="text-sm font-semibold text-emerald-400 text-right">{data.entity1?.name}</p>
              <p className="text-sm font-semibold text-brand-400">{data.entity2?.name}</p>
            </div>

            <Bar label="Awards" v1={data.entity1?.awards || 0} v2={data.entity2?.awards || 0} fmt={fmtN} />
            <Bar label="Total Value" v1={data.entity1?.totalValue || 0} v2={data.entity2?.totalValue || 0} fmt={fmtV} />
            <Bar label="Avg Deal Size" v1={data.entity1?.avgValue || 0} v2={data.entity2?.avgValue || 0} fmt={fmtV} />
            <Bar label="Unique Winners" v1={data.entity1?.uniqueWinners || 0} v2={data.entity2?.uniqueWinners || 0} fmt={fmtN} />
            <Bar label="Competition Index" v1={data.entity1?.competitionIndex || 0} v2={data.entity2?.competitionIndex || 0} fmt={fmtP} />
          </div>

          <div className="glass rounded-xl p-4 border border-brand-500/20">
            <h3 className="text-sm font-semibold text-white mb-2">Verdict</h3>
            <div className="grid md:grid-cols-2 gap-2 text-xs">
              <p className="text-slate-400">More Awards: <span className="text-white font-bold">{data.comparison?.moreAwards}</span></p>
              <p className="text-slate-400">Higher Value: <span className="text-white font-bold">{data.comparison?.higherValue}</span></p>
              <p className="text-slate-400">More Competitive: <span className="text-white font-bold">{data.comparison?.moreCompetitive}</span></p>
              <p className="text-slate-400">Higher Avg Deal: <span className="text-white font-bold">{data.comparison?.higherAvgDeal}</span></p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            {[data.entity1, data.entity2].map((e, idx) => (
              <div key={idx} className="glass rounded-xl p-4">
                <h3 className={`text-sm font-semibold ${idx === 0 ? 'text-emerald-400' : 'text-brand-400'} mb-3`}>{e?.name} — Top Winners</h3>
                <div className="space-y-1.5">
                  {e?.topWinners?.map((w, i) => (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-slate-300 truncate">{w.name}</span>
                      <span className="text-slate-400 shrink-0">{w.count} wins</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {!data && !loading && (
        <div className="text-center py-16">
          <p className="text-slate-500">Select a type and enter two entities to compare</p>
          <div className="flex flex-wrap justify-center gap-3 mt-4 text-xs text-slate-600">
            <span>Districts: Dhaka vs Chittagong</span>
            <span>Sectors: road vs building</span>
          </div>
        </div>
      )}
    </div>
  )
}
