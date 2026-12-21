import React, { useEffect, useState } from 'react'
import { formatBDT } from '../utils/slt'

export default function CompetitorBids({ tender, session }) {
  const [bidData, setBidData] = useState(null)
  const [purchasers, setPurchasers] = useState(null)
  const [similar, setSimilar] = useState(null)
  const [loading, setLoading] = useState(false)

  const tenderId = tender?.tenderId
  const winnerName = tender?.winnerName || tender?.award?.winnerName || tender?.awardedTo || ''
  const description = tender?.description || ''
  const contractValue = tender?.contractValueCrore ? tender.contractValueCrore * 10000000 : 0

  useEffect(() => {
    if (!tenderId) return

    if (session) {
      setLoading(true)
      Promise.all([
        fetch(`/api/bid-eval?tenderId=${tenderId}&session=${session}`).then(r => r.ok ? r.json() : null),
        fetch(`/api/bid-eval?tenderId=${tenderId}&mode=purchasers&session=${session}`).then(r => r.ok ? r.json() : null),
      ]).then(([bids, purch]) => {
        setBidData(bids)
        setPurchasers(purch?.purchasers || null)
        setLoading(false)
      }).catch(() => setLoading(false))
    }

    const kws = extractKeywords(description)
    if (kws) {
      fetch(`/api/intelligence?mode=similar&keyword=${encodeURIComponent(kws)}&limit=15`)
        .then(r => r.json())
        .then(d => setSimilar(d.results || []))
        .catch(() => {})
    }
  }, [tenderId, session, description])

  const hasBidders = bidData?.bidders?.length > 0
  const hasPurchasers = purchasers?.length > 0
  const hasSimilar = similar?.length > 0

  if (!hasBidders && !hasPurchasers && !hasSimilar && !loading) return null

  return (
    <div className="space-y-4">
      {/* Real Bid Evaluation (authenticated) */}
      {loading && (
        <div className="glass rounded-xl p-5 text-center">
          <p className="text-brand-500 animate-pulse">Fetching bid evaluation data from e-GP...</p>
        </div>
      )}

      {hasBidders && (
        <div className="glass rounded-xl p-6 border-emerald-500/20">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-lg">🔓</span>
            <h2 className="font-semibold text-white">Competitor Bids (Live from e-GP)</h2>
            <span className="text-xs px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full">Authenticated</span>
          </div>

          {bidData.estimatedCost && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
              <span className="text-xs text-slate-400">Official Estimated Cost: </span>
              <span className="text-lg font-bold text-emerald-400">{formatBDT(parseFloat(bidData.estimatedCost.replace(/[^0-9.]/g, '')))}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-left">
                  <th className="px-3 py-2 text-xs text-slate-400">#</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Bidder</th>
                  <th className="px-3 py-2 text-xs text-slate-400 text-right">Quoted Price</th>
                  <th className="px-3 py-2 text-xs text-slate-400 text-right">Corrected Price</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Status</th>
                </tr>
              </thead>
              <tbody>
                {bidData.bidders.map((b, i) => {
                  const isWinner = b.name && winnerName && b.name.toLowerCase().includes(winnerName.toLowerCase().slice(0, 15))
                  return (
                    <tr key={i} className={`border-b border-slate-700/30 ${isWinner ? 'bg-brand-500/10' : 'hover:bg-slate-700/20'}`}>
                      <td className="px-3 py-2 text-xs text-slate-500">{b.rank || (i + 1)}</td>
                      <td className="px-3 py-2">
                        <span className="text-slate-200">{b.name}</span>
                        {isWinner && <span className="ml-2 text-[10px] px-1 py-0.5 rounded bg-brand-500/20 text-brand-400">Winner</span>}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{b.quotedPrice || '—'}</td>
                      <td className="px-3 py-2 text-right font-mono">{b.correctedPrice || '—'}</td>
                      <td className="px-3 py-2 text-xs">
                        {b.responsive?.toLowerCase?.() === 'yes' || b.responsive === true
                          ? <span className="text-emerald-400">Responsive</span>
                          : b.responsive
                            ? <span className="text-red-400">{b.responsive}</span>
                            : <span className="text-slate-500">—</span>
                        }
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Doc Purchasers (authenticated) */}
      {hasPurchasers && (
        <div className="glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-lg">📄</span>
            <h2 className="font-semibold text-white">Document Purchasers ({purchasers.length})</h2>
            <span className="text-xs px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full">Authenticated</span>
          </div>
          <p className="text-xs text-slate-400 mb-3">Companies that bought the tender document — these are your potential competitors</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-left">
                  <th className="px-3 py-2 text-xs text-slate-400">#</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Company</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Purchase Date</th>
                </tr>
              </thead>
              <tbody>
                {purchasers.map((p, i) => (
                  <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                    <td className="px-3 py-2 text-xs text-slate-500">{p.sl}</td>
                    <td className="px-3 py-2 text-slate-200">{p.name}</td>
                    <td className="px-3 py-2 text-xs text-slate-400">{p.purchaseDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Similar Historical Awards */}
      {hasSimilar && (
        <div className="glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-lg">📊</span>
            <h2 className="font-semibold text-white">Similar Past Awards</h2>
            <span className="text-xs px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded-full">Historical Data</span>
          </div>
          <p className="text-xs text-slate-400 mb-3">Other companies that won similar contracts — with their winning prices</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-left">
                  <th className="px-3 py-2 text-xs text-slate-400">#</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Winner</th>
                  <th className="px-3 py-2 text-xs text-slate-400 text-right">Contract Value</th>
                  <th className="px-3 py-2 text-xs text-slate-400">Method</th>
                  <th className="px-3 py-2 text-xs text-slate-400">District</th>
                </tr>
              </thead>
              <tbody>
                {similar.map((s, i) => (
                  <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                    <td className="px-3 py-2 text-xs text-slate-500">{i + 1}</td>
                    <td className="px-3 py-2 text-slate-200 max-w-[200px] truncate">{s.w}</td>
                    <td className="px-3 py-2 text-right font-mono text-brand-400">{formatBDT(s.v)}</td>
                    <td className="px-3 py-2 text-xs text-slate-400">{s.pm}</td>
                    <td className="px-3 py-2 text-xs text-slate-400">{s.d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!session && !hasSimilar && (
        <div className="glass rounded-xl p-5 border-amber-500/10 text-center">
          <p className="text-amber-400 text-sm mb-1">Login to see real bid prices</p>
          <p className="text-xs text-slate-400">With e-GP authentication, you can see all bidders' quoted prices, corrected prices, and document purchasers.</p>
        </div>
      )}
    </div>
  )
}

function extractKeywords(desc) {
  if (!desc) return ''
  const common = ['supply', 'procurement', 'of', 'and', 'the', 'for', 'with', 'related', 'service', 'goods', 'works', 'including', 'under', 'project']
  const words = desc.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 2 && !common.includes(w))
  return words.slice(0, 5).join(',')
}
