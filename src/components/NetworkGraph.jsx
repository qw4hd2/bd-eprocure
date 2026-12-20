import React, { useState, useEffect, useRef, useCallback } from 'react'
import { formatBDT } from '../utils/slt'

const NODE_COLORS = { contractor: '#22d3ee', pe: '#a78bfa', district: '#34d399' }
const W = 800, H = 500

function simulate(nodes, edges, width, height) {
  const ns = nodes.map((n, i) => {
    const angle = (2 * Math.PI * i) / nodes.length
    const r = Math.min(width, height) * 0.35
    return { ...n, x: width / 2 + r * Math.cos(angle), y: height / 2 + r * Math.sin(angle), vx: 0, vy: 0 }
  })
  const idIdx = {}
  ns.forEach((n, i) => { idIdx[n.id] = i })

  for (let iter = 0; iter < 120; iter++) {
    const alpha = 1 - iter / 120

    for (let i = 0; i < ns.length; i++) {
      ns[i].vx += (width / 2 - ns[i].x) * 0.01 * alpha
      ns[i].vy += (height / 2 - ns[i].y) * 0.01 * alpha
    }

    for (let i = 0; i < ns.length; i++) {
      for (let j = i + 1; j < ns.length; j++) {
        let dx = ns[j].x - ns[i].x
        let dy = ns[j].y - ns[i].y
        let dist = Math.sqrt(dx * dx + dy * dy) || 1
        const force = (800 * alpha) / (dist * dist)
        const fx = (dx / dist) * force
        const fy = (dy / dist) * force
        ns[i].vx -= fx; ns[i].vy -= fy
        ns[j].vx += fx; ns[j].vy += fy
      }
    }

    for (const e of edges) {
      const si = idIdx[e.source]
      const ti = idIdx[e.target]
      if (si === undefined || ti === undefined) continue
      let dx = ns[ti].x - ns[si].x
      let dy = ns[ti].y - ns[si].y
      let dist = Math.sqrt(dx * dx + dy * dy) || 1
      const ideal = 80
      const force = (dist - ideal) * 0.05 * alpha
      const fx = (dx / dist) * force
      const fy = (dy / dist) * force
      ns[si].vx += fx; ns[si].vy += fy
      ns[ti].vx -= fx; ns[ti].vy -= fy
    }

    for (const n of ns) {
      n.vx *= 0.6
      n.vy *= 0.6
      n.x += n.vx
      n.y += n.vy
      n.x = Math.max(30, Math.min(width - 30, n.x))
      n.y = Math.max(30, Math.min(height - 30, n.y))
    }
  }
  return ns
}

export default function NetworkGraph() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [positions, setPositions] = useState([])
  const [hovered, setHovered] = useState(null)
  const svgRef = useRef(null)

  async function load() {
    if (!keyword.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/analytics?action=network-graph&keyword=${encodeURIComponent(keyword)}&pages=3`)
      const json = await r.json()
      setData(json)
      if (json.nodes?.length) {
        const laid = simulate(json.nodes, json.edges || [], W, H)
        setPositions(laid)
      }
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  const posById = {}
  positions.forEach(p => { posById[p.id] = p })

  const maxDegree = data?.nodes?.length ? Math.max(...data.nodes.map(n => n.degree || 1)) : 1
  const maxWeight = data?.edges?.length ? Math.max(...data.edges.map(e => e.weight || 1)) : 1

  function nodeRadius(degree) {
    return 6 + ((degree || 1) / maxDegree) * 14
  }

  const topEdges = data?.edges ? [...data.edges].sort((a, b) => (b.weight || 0) - (a.weight || 0)).slice(0, 15) : []
  const topNodes = positions.filter(n => n.degree >= 3).sort((a, b) => (b.degree || 0) - (a.degree || 0)).slice(0, 8)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Network Graph</h1>
        <p className="text-slate-400 text-sm mt-0.5">Contractor — PE — District relationship map</p>
      </div>

      <div className="flex gap-3">
        <input
          value={keyword}
          onChange={e => setKeyword(e.target.value)}
          placeholder="Enter sector keyword (road, building, bridge...)"
          className="flex-1"
          onKeyDown={e => e.key === 'Enter' && load()}
        />
        <button onClick={load} disabled={loading || !keyword.trim()} className="px-5 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Mapping...' : 'Map Network'}
        </button>
      </div>

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['Nodes', data.stats?.totalNodes || 0, 'text-cyan-400'],
              ['Edges', data.stats?.totalEdges || 0, 'text-purple-400'],
              ['Top Contractor', data.stats?.mostConnectedContractor || '—', 'text-cyan-400'],
              ['Top PE', data.stats?.mostConnectedPE || '—', 'text-emerald-400'],
            ].map(([label, val, color], i) => (
              <div key={i} className="rounded-xl p-3 bg-slate-800/50 border border-slate-700/50">
                <p className="text-[10px] text-slate-400">{label}</p>
                <p className={`text-sm font-bold mt-0.5 truncate ${color}`}>{val}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 glass rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-slate-400 font-medium">Relationship Map</p>
                <div className="flex items-center gap-4 text-[10px]">
                  {Object.entries(NODE_COLORS).map(([type, color]) => (
                    <span key={type} className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: color }} />
                      <span className="text-slate-400 capitalize">{type}</span>
                    </span>
                  ))}
                </div>
              </div>

              <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg" style={{ maxHeight: 500 }}>
                {data.edges?.map((e, i) => {
                  const s = posById[e.source]
                  const t = posById[e.target]
                  if (!s || !t) return null
                  const opacity = 0.15 + ((e.weight || 1) / maxWeight) * 0.5
                  return (
                    <line key={i} x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                      stroke="rgba(148,163,184,0.4)" strokeWidth={1 + ((e.weight || 1) / maxWeight) * 2}
                      opacity={opacity} />
                  )
                })}

                {positions.map((n, i) => {
                  const r = nodeRadius(n.degree)
                  const color = NODE_COLORS[n.type] || '#94a3b8'
                  const isHov = hovered === n.id
                  const isTop = topNodes.some(t => t.id === n.id)
                  return (
                    <g key={i}
                      onMouseEnter={() => setHovered(n.id)}
                      onMouseLeave={() => setHovered(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      {isHov && <circle cx={n.x} cy={n.y} r={r + 4} fill="none" stroke={color} strokeWidth={1.5} opacity={0.5} />}
                      <circle cx={n.x} cy={n.y} r={r} fill={color} opacity={isHov ? 1 : 0.8} />
                      {(isHov || isTop) && (
                        <text x={n.x} y={n.y - r - 4} textAnchor="middle" fill="white" fontSize={isHov ? 11 : 9} opacity={isHov ? 1 : 0.7}>
                          {n.label?.substring(0, 30) || n.id}
                        </text>
                      )}
                      {isHov && (
                        <text x={n.x} y={n.y + r + 12} textAnchor="middle" fill="#94a3b8" fontSize={9}>
                          {n.type} · {n.degree} links{n.totalValue ? ` · ${formatBDT(n.totalValue)}` : ''}
                        </text>
                      )}
                    </g>
                  )
                })}
              </svg>
            </div>

            <div className="glass rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">Top Connections</h3>
              <div className="space-y-2 max-h-[420px] overflow-y-auto scrollbar-thin">
                {topEdges.map((e, i) => (
                  <div key={i} className="p-2 rounded-lg bg-slate-800/40 border border-slate-700/30">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-cyan-400 truncate flex-1">{e.source}</span>
                      <span className="text-slate-500">↔</span>
                      <span className="text-purple-400 truncate flex-1">{e.target}</span>
                    </div>
                    <div className="flex justify-between mt-1 text-[10px] text-slate-500">
                      <span>{e.weight} contract{e.weight !== 1 ? 's' : ''}</span>
                      {e.totalValue > 0 && <span>{formatBDT(e.totalValue)}</span>}
                    </div>
                  </div>
                ))}
                {topEdges.length === 0 && <p className="text-xs text-slate-500">No connections found</p>}
              </div>
            </div>
          </div>
        </>
      )}

      {!data && !loading && (
        <div className="text-center py-16">
          <p className="text-slate-500">Enter a sector keyword to visualize the contractor–PE–district network</p>
          <div className="flex flex-wrap justify-center gap-3 mt-3 text-xs text-slate-600">
            <span>Try: road, bridge, building, water supply</span>
          </div>
        </div>
      )}
    </div>
  )
}
