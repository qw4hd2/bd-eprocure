import React, { useState, useMemo } from 'react'
import { calculateSLT, formatBDT } from '../utils/slt'

const EMPTY_BID = { name: '', price: '', responsive: true }

export default function SLTCalculator() {
  const [estimatedCost, setEstimatedCost] = useState('')
  const [bids, setBids] = useState([
    { ...EMPTY_BID },
    { ...EMPTY_BID },
    { ...EMPTY_BID },
  ])

  function updateBid(index, field, value) {
    setBids(prev => prev.map((b, i) => i === index ? { ...b, [field]: value } : b))
  }

  function addBid() {
    setBids(prev => [...prev, { ...EMPTY_BID }])
  }

  function removeBid(index) {
    if (bids.length <= 1) return
    setBids(prev => prev.filter((_, i) => i !== index))
  }

  function clearAll() {
    setEstimatedCost('')
    setBids([{ ...EMPTY_BID }, { ...EMPTY_BID }, { ...EMPTY_BID }])
    setSelectedTenderId('')
  }

  const result = useMemo(() => {
    const validBids = bids.filter(b => b.name && b.price)
    if (!estimatedCost || validBids.length < 1) return null
    return calculateSLT(estimatedCost, validBids)
  }, [estimatedCost, bids])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">SLT Calculator</h1>
        <p className="text-slate-400 text-sm mt-1">
          Substantially Lowest Tender evaluation per Bangladesh PPR 2008
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Input Panel */}
        <div className="lg:col-span-3 space-y-4">
          {/* Estimated Cost Input */}
          <div className="glass rounded-xl p-5">
            <label className="text-sm font-medium text-white block mb-2">
              Official Estimated Cost (BDT)
            </label>
            <input
              type="number"
              value={estimatedCost}
              onChange={e => setEstimatedCost(e.target.value)}
              placeholder="e.g. 450000000"
              className="w-full text-lg"
            />
            {estimatedCost && (
              <p className="text-xs text-slate-400 mt-1">{formatBDT(parseFloat(estimatedCost))}</p>
            )}
          </div>

          {/* Bids Input */}
          <div className="glass rounded-xl p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold text-white">Bidder Prices</h2>
              <div className="flex gap-2">
                <button onClick={clearAll} className="px-3 py-1 text-xs text-slate-400 hover:text-white border border-slate-600 rounded-lg">
                  Clear All
                </button>
                <button onClick={addBid} className="px-3 py-1 text-xs text-brand-500 hover:text-brand-400 border border-brand-500/30 rounded-lg">
                  + Add Bidder
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {bids.map((bid, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-5 shrink-0">{i + 1}</span>
                  <input
                    type="text"
                    value={bid.name}
                    onChange={e => updateBid(i, 'name', e.target.value)}
                    placeholder="Bidder name"
                    className="flex-1"
                  />
                  <input
                    type="number"
                    value={bid.price}
                    onChange={e => updateBid(i, 'price', e.target.value)}
                    placeholder="Quoted price (BDT)"
                    className="w-48"
                  />
                  <label className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
                    <input
                      type="checkbox"
                      checked={bid.responsive}
                      onChange={e => updateBid(i, 'responsive', e.target.checked)}
                      className="accent-brand-500"
                    />
                    Responsive
                  </label>
                  <button
                    onClick={() => removeBid(i)}
                    className="text-red-400/60 hover:text-red-400 text-xs shrink-0"
                    title="Remove"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* PPR Rules Reference */}
          <div className="glass rounded-xl p-5">
            <h3 className="font-semibold text-white text-sm mb-3">PPR 2008 Rules Applied</h3>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex gap-2">
                <span className="text-brand-500">1.</span>
                Non-responsive bids are excluded from SLT selection
              </li>
              <li className="flex gap-2">
                <span className="text-brand-500">2.</span>
                Bids below 80% of Estimated Cost flagged as <span className="text-amber-400">abnormally low</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-500">3.</span>
                SLT = lowest responsive bid that is not abnormally low (if all are low, lowest responsive wins)
              </li>
              <li className="flex gap-2">
                <span className="text-brand-500">4.</span>
                Bids above Estimated Cost flagged but not auto-disqualified
              </li>
              <li className="flex gap-2">
                <span className="text-brand-500">5.</span>
                Savings calculated as (Estimated Cost − SLT Price) / Estimated Cost
              </li>
            </ul>
          </div>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-2 space-y-4">
          {!result ? (
            <div className="glass rounded-xl p-8 text-center">
              <p className="text-4xl mb-3">🧮</p>
              <p className="text-slate-400 text-sm">Enter estimated cost and at least one bid to see the SLT analysis</p>
            </div>
          ) : (
            <>
              {/* SLT Result */}
              <div className="glass rounded-xl p-5 border-brand-500/30">
                <h2 className="text-xs text-slate-400 mb-2">SUBSTANTIALLY LOWEST TENDER</h2>
                {result.slt ? (
                  <>
                    <p className="text-lg font-bold text-brand-500">{result.slt.name}</p>
                    <p className="text-2xl font-bold text-white mt-1">{formatBDT(result.slt.price)}</p>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div className="glass-light rounded-lg p-2.5">
                        <p className="text-[10px] text-slate-500">vs Estimate</p>
                        <p className={`text-sm font-bold ${result.slt.deviation > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {result.slt.deviation > 0 ? '+' : ''}{result.slt.deviation}%
                        </p>
                      </div>
                      <div className="glass-light rounded-lg p-2.5">
                        <p className="text-[10px] text-slate-500">Savings</p>
                        <p className="text-sm font-bold text-emerald-400">{formatBDT(result.slt.savings)}</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-amber-400">No qualifying SLT found</p>
                )}
              </div>

              {/* Summary Stats */}
              <div className="glass rounded-xl p-5">
                <h3 className="text-xs text-slate-400 mb-3">SUMMARY</h3>
                <div className="space-y-2.5">
                  <SumRow label="Estimated Cost" value={formatBDT(result.estimatedCost)} />
                  <SumRow label="Total Bids" value={result.bidCount} />
                  <SumRow label="Responsive Bids" value={result.responsiveCount} />
                  <SumRow label="Avg Bid Price" value={formatBDT(result.avgBidPrice)} />
                  <SumRow label="Responsive Avg" value={formatBDT(result.responsiveAvgPrice)} />
                  {result.abnormallyLowCount > 0 && (
                    <SumRow label="Abnormally Low" value={result.abnormallyLowCount} warn />
                  )}
                  {result.aboveECCount > 0 && (
                    <SumRow label="Above Estimate" value={result.aboveECCount} warn />
                  )}
                </div>
              </div>

              {/* Ranked Bids */}
              <div className="glass rounded-xl p-5">
                <h3 className="text-xs text-slate-400 mb-3">BID RANKING</h3>
                <div className="space-y-2">
                  {result.bids.map((b, i) => (
                    <div
                      key={i}
                      className={`flex items-center justify-between p-2.5 rounded-lg ${
                        b.isSLT ? 'bg-brand-500/15 border border-brand-500/30' :
                        !b.responsive ? 'bg-red-500/5 border border-red-500/10' :
                        b.isAbnormallyLow ? 'bg-amber-500/5 border border-amber-500/10' :
                        'glass-light'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`text-xs font-bold w-5 shrink-0 ${b.isSLT ? 'text-brand-500' : 'text-slate-500'}`}>
                          #{b.rank}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm truncate">{b.name}</p>
                          <div className="flex gap-2 mt-0.5">
                            {b.isSLT && <span className="text-[10px] px-1 rounded bg-brand-500/20 text-brand-400">SLT</span>}
                            {!b.responsive && <span className="text-[10px] px-1 rounded bg-red-500/20 text-red-400">Non-responsive</span>}
                            {b.isAbnormallyLow && <span className="text-[10px] px-1 rounded bg-amber-500/20 text-amber-400">Abnormally low</span>}
                            {b.isAboveEC && <span className="text-[10px] px-1 rounded bg-amber-500/20 text-amber-400">Above EC</span>}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <p className="text-sm font-mono font-medium">{formatBDT(b.price)}</p>
                        <p className={`text-[10px] ${b.deviationFromEC > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {b.deviationFromEC > 0 ? '+' : ''}{b.deviationFromEC}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Visual Bar Chart */}
              <div className="glass rounded-xl p-5">
                <h3 className="text-xs text-slate-400 mb-3">PRICE COMPARISON</h3>
                <div className="space-y-2">
                  {/* Estimated Cost bar */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">Estimated Cost</span>
                      <span className="text-slate-400">{formatBDT(result.estimatedCost)}</span>
                    </div>
                    <div className="h-5 bg-slate-700/50 rounded overflow-hidden">
                      <div className="h-full bg-slate-500/50 rounded" style={{ width: '100%' }} />
                    </div>
                  </div>
                  {/* Bid bars */}
                  {result.bids.map((b, i) => {
                    const pct = Math.min((b.price / result.estimatedCost) * 100, 150)
                    return (
                      <div key={i}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className={b.isSLT ? 'text-brand-400 font-medium' : 'text-slate-300'}>
                            {b.name}
                          </span>
                          <span className="text-slate-400">{formatBDT(b.price)}</span>
                        </div>
                        <div className="h-5 bg-slate-700/50 rounded overflow-hidden">
                          <div
                            className={`h-full rounded ${
                              b.isSLT ? 'bg-brand-500' :
                              !b.responsive ? 'bg-red-500/40' :
                              b.isAbnormallyLow ? 'bg-amber-500/60' :
                              b.isAboveEC ? 'bg-amber-500/40' :
                              'bg-blue-500/60'
                            }`}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div className="flex gap-4 mt-3 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-brand-500 inline-block" /> SLT</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-blue-500/60 inline-block" /> Normal</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-amber-500/60 inline-block" /> Low/Above</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-red-500/40 inline-block" /> Non-responsive</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function SumRow({ label, value, warn }) {
  return (
    <div className="flex justify-between">
      <span className="text-xs text-slate-400">{label}</span>
      <span className={`text-sm font-medium ${warn ? 'text-amber-400' : 'text-white'}`}>{value}</span>
    </div>
  )
}
