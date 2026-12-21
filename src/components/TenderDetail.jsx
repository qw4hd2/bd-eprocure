import React from 'react'
import { useTenderDetail } from '../hooks/useEGP'
import { formatBDT, calculateSLT } from '../utils/slt'
import BudgetEstimator from './BudgetEstimator'
import CompetitorBids from './CompetitorBids'

export default function TenderDetail({ tender, onBack, session }) {
  if (!tender) return null

  const { detail, loading, error } = useTenderDetail(tender.tenderId, tender.pkgLotId)

  const merged = detail ? { ...tender, ...detail } : tender
  const hasBidders = merged.bidders?.length > 0
  const hasPurchasers = merged.docPurchasers?.length > 0
  const hasEstimatedCost = !!merged.estimatedCost

  const sltResult = hasBidders && hasEstimatedCost
    ? calculateSLT(merged.estimatedCost, merged.bidders.map(b => ({
        name: b.name,
        price: b.correctedPrice || b.quotedPrice,
        responsive: b.responsive !== 'No',
      })))
    : null

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="text-sm text-brand-500 hover:underline flex items-center gap-1">
        ← Back to list
      </button>

      <div className="glass rounded-xl p-6">
        <div className="flex justify-between items-start gap-4 mb-4">
          <div>
            <h1 className="text-xl font-bold text-white">
              {merged.description || tender.description || 'Tender Detail'}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Tender ID: <span className="text-brand-500 font-mono">{merged.tenderId}</span>
              {loading && <span className="ml-2 text-brand-500 animate-pulse">fetching details...</span>}
            </p>
          </div>
          {merged.status && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              merged.status.toLowerCase().includes('live') ? 'bg-emerald-500/20 text-emerald-400' :
              merged.status.toLowerCase().includes('evaluation') ? 'bg-amber-500/20 text-amber-400' :
              'bg-blue-500/20 text-blue-400'
            }`}>{merged.status}</span>
          )}
        </div>

        {error && <div className="p-3 rounded-lg bg-red-500/10 text-red-400 text-sm mb-4">Error loading details: {error}</div>}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <Field label="Ministry" value={merged.ministry} />
          <Field label="Procuring Entity" value={merged.procuringEntity} />
          <Field label="District" value={merged.district} />
          <Field label="Procurement Method" value={merged.procurementMethod} />
          <Field label="Budget Type" value={merged.budgetType} />
          <Field label="Source of Funds" value={merged.sourceOfFunds} />
          <Field label="Publish Date" value={merged.publishDate} />
          <Field label="Closing Date" value={merged.closingDate} />
          <Field label="Doc Price" value={merged.docPrice ? `৳${merged.docPrice}` : ''} />
        </div>
      </div>

      {/* Award Info */}
      {merged.award && (
        <div className="glass rounded-xl p-6">
          <h2 className="font-semibold text-white mb-3">Award Details</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <Field label="Contract Price" value={merged.award.contractPrice} />
            <Field label="Winner" value={merged.award.winnerName || merged.winnerName} />
            <Field label="Award Date" value={merged.award.awardDate || merged.awardDate} />
            <Field label="Contract Date" value={merged.award.contractDate} />
            <Field label="Completion Date" value={merged.award.completionDate} />
          </div>
        </div>
      )}

      {/* Contract value from listing (if no detail) */}
      {!merged.award && merged.contractValueCrore > 0 && (
        <div className="glass rounded-xl p-6">
          <h2 className="font-semibold text-white mb-2">Award Summary</h2>
          <div className="grid sm:grid-cols-3 gap-4 text-sm">
            <Field label="Contract Value" value={formatBDT(merged.contractValueCrore * 10000000)} />
            <Field label="Winner" value={merged.winnerName} />
            <Field label="Award Date" value={merged.awardDate} />
          </div>
        </div>
      )}

      {/* Budget Intelligence (Feature 1) */}
      <BudgetEstimator detail={merged} />

      {/* SLT Analysis */}
      {sltResult && (
        <div className="glass rounded-xl p-6">
          <h2 className="font-semibold text-white mb-4">SLT Analysis</h2>
          <div className="grid sm:grid-cols-4 gap-4 mb-4">
            <MiniStat label="Estimated Cost" value={formatBDT(sltResult.estimatedCost)} />
            <MiniStat label="Avg Bid Price" value={formatBDT(sltResult.avgBidPrice)} />
            <MiniStat label="SLT Price" value={sltResult.slt ? formatBDT(sltResult.slt.price) : '—'} highlight />
            <MiniStat label="Savings" value={sltResult.slt ? `${sltResult.slt.savingsPercent.toFixed(1)}%` : '—'} />
          </div>
          {sltResult.slt && (
            <p className="text-sm text-slate-300">
              Substantially Lowest Tender: <strong className="text-brand-500">{sltResult.slt.name}</strong>
              {' '}at {formatBDT(sltResult.slt.price)} ({sltResult.slt.deviation > 0 ? '+' : ''}{sltResult.slt.deviation}% vs estimate)
            </p>
          )}
        </div>
      )}

      {/* Competitor Bids + Doc Purchasers + Similar Awards (Feature 2) */}
      <CompetitorBids tender={merged} session={session} />
    </div>
  )
}

function Field({ label, value }) {
  if (!value) return null
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-slate-200 mt-0.5">{value}</p>
    </div>
  )
}

function MiniStat({ label, value, highlight }) {
  return (
    <div className="glass-light rounded-lg p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-lg font-bold mt-0.5 ${highlight ? 'text-brand-500' : 'text-white'}`}>{value}</p>
    </div>
  )
}
