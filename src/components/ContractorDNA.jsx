import React, { useState } from 'react'
import { formatBDT } from '../utils/slt'

function RadarChart({ dims }) {
  const size = 200, cx = 100, cy = 100, r = 75
  const labels = Object.keys(dims)
  const n = labels.length
  if (n < 3) return null
  const angleStep = (2 * Math.PI) / n

  function point(i, val) {
    const angle = -Math.PI / 2 + i * angleStep
    return { x: cx + r * val * Math.cos(angle), y: cy + r * val * Math.sin(angle) }
  }

  const rings = [0.25, 0.5, 0.75, 1]
  const dataPoints = labels.map((_, i) => point(i, Math.min(dims[labels[i]] || 0, 1)))
  const polyStr = dataPoints.map(p => `${p.x},${p.y}`).join(' ')

  return (
    <svg viewBox="0 0 200 200" className="w-full max-w-[260px] mx-auto">
      {rings.map(rv => {
        const pts = labels.map((_, i) => point(i, rv))
        return <polygon key={rv} points={pts.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#334155" strokeWidth="0.5" />
      })}
      {labels.map((_, i) => {
        const ep = point(i, 1)
        return <line key={i} x1={cx} y1={cy} x2={ep.x} y2={ep.y} stroke="#334155" strokeWidth="0.5" />
      })}
      <polygon points={polyStr} fill="rgba(14,165,233,0.15)" stroke="#0ea5e9" strokeWidth="1.5" />
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3" fill="#0ea5e9" />
      ))}
      {labels.map((label, i) => {
        const lp = point(i, 1.22)
        const anchor = lp.x < cx - 10 ? 'end' : lp.x > cx + 10 ? 'start' : 'middle'
        return (
          <text key={i} x={lp.x} y={lp.y} textAnchor={anchor} dominantBaseline="middle" fill="#94a3b8" fontSize="8">{label}</text>
        )
      })}
    </svg>
  )
}

export default function ContractorDNA() {
  const [name, setName] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function profile() {
    if (!name.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=contractor-dna&contractor=${encodeURIComponent(name)}&pages=3`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  const dna = data?.dna
  const fp = data?.fingerprint

  const fpColors = {
    'Geographic Specialist': 'text-blue-400 border-blue-500/30',
    'Sector Expert': 'text-purple-400 border-purple-500/30',
    'PE Loyalist': 'text-amber-400 border-amber-500/30',
    'Diversified Player': 'text-emerald-400 border-emerald-500/30',
    'Growing Force': 'text-cyan-400 border-cyan-500/30',
    'Mega Contractor': 'text-red-400 border-red-500/30',
  }

  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Contractor DNA</h1>
        <p className="text-slate-400 text-sm mt-0.5">Behavioral fingerprint — geographic spread, sector focus, PE loyalty, and growth trajectory</p>
      </div>

      <div className="flex gap-3">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Contractor name..." className="flex-1" onKeyDown={e => e.key === 'Enter' && profile()} />
        <button onClick={profile} disabled={loading || !name.trim()} className="px-5 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Analyzing...' : 'Profile'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && dna && (
        <>
          {fp && (
            <div className={`glass rounded-xl p-5 border ${fpColors[fp] || 'border-brand-500/30'} text-center`}>
              <p className={`text-2xl font-bold ${(fpColors[fp] || 'text-brand-400').split(' ')[0]}`}>{fp}</p>
              <p className="text-xs text-slate-400 mt-1">{data.contractor}</p>
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['Total Wins', data.totalWins],
              ['Total Value', formatBDT(data.totalValue)],
              ['Active Since', data.activeSince || '—'],
              ['Trajectory', dna.trajectory?.trend || '—'],
            ].map(([label, val], i) => (
              <div key={i} className="rounded-xl p-3.5 bg-slate-800/50 border border-slate-700/50 text-center">
                <p className="text-[10px] text-slate-400">{label}</p>
                <p className="text-lg font-bold text-white">{val}</p>
              </div>
            ))}
          </div>

          <div className="glass rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-3 text-center">DNA Radar</h2>
            <RadarChart dims={{
              'Geo Diversity': dna.geoSpread?.score || 0,
              'Sector Focus': dna.sectorFocus?.score || 0,
              'Size Range': dna.sizeProfile?.score || 0,
              'PE Loyalty': dna.peLoyalty?.score || 0,
              'Growth': dna.trajectory?.score || 0,
            }} />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            {dna.geoSpread?.topDistricts?.length > 0 && (
              <div className="glass rounded-xl p-4">
                <h3 className="text-sm font-semibold text-blue-400 mb-3">Geographic Spread</h3>
                <div className="space-y-2">
                  {dna.geoSpread.topDistricts.map((d, i) => (
                    <div key={i}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-slate-300">{d.district}</span>
                        <span className="text-slate-400">{d.count} wins</span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${d.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dna.sectorFocus?.sectors?.length > 0 && (
              <div className="glass rounded-xl p-4">
                <h3 className="text-sm font-semibold text-purple-400 mb-3">Sector Focus</h3>
                <div className="space-y-2">
                  {dna.sectorFocus.sectors.map((s, i) => (
                    <div key={i} className="flex justify-between items-center text-xs">
                      <span className="text-slate-300">{s.sector}</span>
                      <span className="text-purple-400 font-bold">{s.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dna.sizeProfile && (
              <div className="glass rounded-xl p-4">
                <h3 className="text-sm font-semibold text-cyan-400 mb-3">Size Profile</h3>
                <div className="h-5 flex rounded-full overflow-hidden bg-slate-800">
                  {['small', 'medium', 'large', 'mega'].map((seg, i) => {
                    const pct = dna.sizeProfile[seg] || 0
                    if (pct <= 0) return null
                    const colors = ['bg-emerald-500', 'bg-cyan-500', 'bg-amber-500', 'bg-red-500']
                    return <div key={i} className={`${colors[i]} h-full`} style={{ width: `${pct}%` }} title={`${seg}: ${pct}%`} />
                  })}
                </div>
                <div className="flex justify-between mt-2 text-[10px] text-slate-500">
                  <span>Small ({dna.sizeProfile.small || 0}%)</span>
                  <span>Medium ({dna.sizeProfile.medium || 0}%)</span>
                  <span>Large ({dna.sizeProfile.large || 0}%)</span>
                  <span>Mega ({dna.sizeProfile.mega || 0}%)</span>
                </div>
              </div>
            )}

            {dna.peLoyalty?.topPEs?.length > 0 && (
              <div className="glass rounded-xl p-4">
                <h3 className="text-sm font-semibold text-amber-400 mb-3">PE Loyalty</h3>
                <div className="space-y-2">
                  {dna.peLoyalty.topPEs.map((pe, i) => (
                    <div key={i}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-slate-300 truncate max-w-[70%]">{pe.pe}</span>
                        <span className="text-amber-400 font-bold">{pe.pct}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: `${pe.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {dna.timing?.monthly?.length > 0 && (
            <div className="glass rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">Award Timing — Monthly Distribution</h3>
              <div className="flex items-end gap-1 h-24">
                {dna.timing.monthly.map((v, i) => {
                  const max = Math.max(...dna.timing.monthly, 1)
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div className="w-full bg-brand-500/60 rounded-t" style={{ height: `${(v / max) * 80}px` }} />
                      <span className="text-[9px] text-slate-500">{months[i]}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}

      {!data && !loading && <div className="text-center py-16 text-slate-500">Enter a contractor name to generate their behavioral DNA profile</div>}
    </div>
  )
}
