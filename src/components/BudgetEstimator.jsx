import React from 'react'
import { formatBDT } from '../utils/slt'

export default function BudgetEstimator({ detail }) {
  if (!detail) return null

  const hasOfficialCost = !!detail.estimatedCost
  const hasBackCalc = detail.estimatedBudgetLow && detail.estimatedBudgetHigh
  const securityRaw = detail.securityAmount

  if (!hasOfficialCost && !hasBackCalc && !securityRaw) return null

  let secNum = 0
  if (securityRaw) {
    secNum = parseFloat(securityRaw.replace(/[^0-9.]/g, ''))
  }

  const budgetLow = detail.estimatedBudgetLow || (secNum > 0 ? Math.round(secNum / 0.03) : 0)
  const budgetHigh = detail.estimatedBudgetHigh || (secNum > 0 ? Math.round(secNum / 0.02) : 0)

  return (
    <div className="glass rounded-xl p-6 border-amber-500/30">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-lg">💰</span>
        <h2 className="font-semibold text-white">Budget Intelligence</h2>
      </div>

      {hasOfficialCost ? (
        <div className="mb-4">
          <p className="text-xs text-slate-400 mb-1">Official Estimated Cost</p>
          <p className="text-3xl font-bold text-emerald-400">{formatBDT(parseFloat(detail.estimatedCost.replace(/[^0-9.]/g, '')))}</p>
          <p className="text-xs text-emerald-500/60 mt-1">From e-GP authenticated data</p>
        </div>
      ) : budgetLow > 0 ? (
        <div className="mb-4">
          <p className="text-xs text-slate-400 mb-1">Estimated Budget Range</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold text-amber-400">{formatBDT(budgetLow)}</p>
            <span className="text-slate-500">—</span>
            <p className="text-2xl font-bold text-amber-400">{formatBDT(budgetHigh)}</p>
          </div>
          <p className="text-xs text-amber-500/60 mt-1">Back-calculated from security amount</p>
        </div>
      ) : null}

      <div className="grid sm:grid-cols-3 gap-3 mt-3">
        {secNum > 0 && (
          <div className="glass-light rounded-lg p-3">
            <p className="text-[10px] text-slate-500">Security Amount</p>
            <p className="text-sm font-bold text-white">{formatBDT(secNum)}</p>
          </div>
        )}
        {detail.docPrice && (
          <div className="glass-light rounded-lg p-3">
            <p className="text-[10px] text-slate-500">Document Price</p>
            <p className="text-sm font-bold text-white">৳{detail.docPrice}</p>
          </div>
        )}
        {detail.evaluationType && (
          <div className="glass-light rounded-lg p-3">
            <p className="text-[10px] text-slate-500">Evaluation Type</p>
            <p className="text-sm font-bold text-white">{detail.evaluationType}</p>
          </div>
        )}
      </div>

      {!hasOfficialCost && budgetLow > 0 && (
        <div className="mt-4 p-3 rounded-lg bg-amber-500/5 border border-amber-500/10">
          <p className="text-xs text-amber-400 font-medium mb-1">How this works</p>
          <p className="text-xs text-slate-400">
            PPR 2008 requires tender security of 2-3% of estimated cost.
            Security ÷ 0.03 = lower bound, Security ÷ 0.02 = upper bound.
            {hasOfficialCost ? '' : ' Login with your e-GP account to see the exact official cost.'}
          </p>
        </div>
      )}
    </div>
  )
}
