import React, { useState } from 'react'
import PageSearch from './PageSearch'

const SEVERITY_COLORS = {
  high: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400', badge: 'bg-red-500/20 text-red-400' },
  medium: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400', badge: 'bg-amber-500/20 text-amber-400' },
  low: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', badge: 'bg-blue-500/20 text-blue-400' },
}

const TYPE_LABELS = {
  'repeat-winner': 'Repeat Winner',
  'district-monopoly': 'District Monopoly',
  'pe-favorite': 'PE Favorite',
  'high-value': 'High Value',
}

export default function AnomalyDetector() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('all')
  const [severityFilter, setSeverityFilter] = useState('')

  function scan() {
    setLoading(true)
    const params = new URLSearchParams({ action: 'anomalies', pages: '4' })
    if (keyword.trim()) params.set('keyword', keyword)
    fetch(`/api/analytics?${params}`)
      .then(r => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false))
  }

  function exportCSV() {
    if (!data?.anomalies?.length) return
    const rows = [['Type', 'Severity', 'Title', 'Detail', 'Company', 'Value']]
    data.anomalies.forEach(a => {
      rows.push([TYPE_LABELS[a.type] || a.type, a.severity, a.title, a.detail, a.company || '', a.totalValue || ''])
    })
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const el = document.createElement('a'); el.href = URL.createObjectURL(blob)
    el.download = `anomalies-${keyword || 'all'}.csv`; el.click()
  }

  const filtered = (data?.anomalies || [])
    .filter(a => filter === 'all' || a.type === filter)
    .filter(a => !severityFilter || a.severity === severityFilter)
  const types = data ? [...new Set(data.anomalies.map(a => a.type))] : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Anomaly Detector</h1>
        <p className="text-slate-400 text-sm mt-1">AI-powered red flag scanner — find suspicious patterns in procurement awards</p>
      </div>

      <PageSearch
        keyword={keyword}
        onKeywordChange={setKeyword}
        onSearch={scan}
        placeholder="Filter by sector (leave empty to scan all)..."
        loading={loading}
        resultCount={data?.anomaliesFound}
      >
        <select value={severityFilter} onChange={e => setSeverityFilter(e.target.value)}
          className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[120px]">
          <option value="">All Severities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </PageSearch>

      {loading && (
        <div className="text-center py-16">
          <div className="text-red-400 animate-pulse text-sm">Analyzing award patterns for anomalies...</div>
          <div className="text-slate-500 text-xs mt-2">Checking repeat winners, district monopolies, PE favorites, and high-value outliers</div>
        </div>
      )}

      {data && !loading && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="rounded-xl p-3.5 bg-slate-800/50 border border-slate-700/50">
              <p className="text-[11px] text-slate-400">Awards Analyzed</p>
              <p className="text-xl font-bold text-white mt-1">{data.awardsAnalyzed}</p>
            </div>
            <div className="rounded-xl p-3.5 bg-slate-800/50 border border-slate-700/50">
              <p className="text-[11px] text-slate-400">Anomalies Found</p>
              <p className="text-xl font-bold text-amber-400 mt-1">{data.anomaliesFound}</p>
            </div>
            <div className="rounded-xl p-3.5 bg-red-500/10 border border-red-500/20">
              <p className="text-[11px] text-slate-400">High Severity</p>
              <p className="text-xl font-bold text-red-400 mt-1">{data.highSeverity}</p>
            </div>
            <div className="rounded-xl p-3.5 bg-amber-500/10 border border-amber-500/20">
              <p className="text-[11px] text-slate-400">Medium Severity</p>
              <p className="text-xl font-bold text-amber-400 mt-1">{data.mediumSeverity}</p>
            </div>
            <div className="rounded-xl p-3.5 bg-blue-500/10 border border-blue-500/20">
              <p className="text-[11px] text-slate-400">Low Severity</p>
              <p className="text-xl font-bold text-blue-400 mt-1">{data.lowSeverity}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <button onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs rounded-lg ${filter === 'all' ? 'bg-brand-500 text-white' : 'glass text-slate-400 hover:text-white'}`}>
              All ({data.anomaliesFound})
            </button>
            {types.map(t => (
              <button key={t} onClick={() => setFilter(t)}
                className={`px-3 py-1.5 text-xs rounded-lg ${filter === t ? 'bg-brand-500 text-white' : 'glass text-slate-400 hover:text-white'}`}>
                {TYPE_LABELS[t] || t} ({data.anomalies.filter(a => a.type === t).length})
              </button>
            ))}
            <div className="flex-1" />
            <button onClick={exportCSV} className="px-3 py-1.5 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600">Export CSV</button>
          </div>

          <div className="space-y-3">
            {filtered.map((a, i) => {
              const c = SEVERITY_COLORS[a.severity] || SEVERITY_COLORS.low
              return (
                <div key={i} className={`${c.bg} border ${c.border} rounded-xl p-4`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${c.badge}`}>{a.severity.toUpperCase()}</span>
                        <span className="px-2 py-0.5 rounded text-[11px] bg-slate-700/50 text-slate-400">{TYPE_LABELS[a.type] || a.type}</span>
                      </div>
                      <p className={`font-medium text-sm ${c.text}`}>{a.title}</p>
                      <p className="text-xs text-slate-400 mt-1">{a.detail}</p>
                    </div>
                    {a.totalValue > 0 && (
                      <div className="text-right shrink-0">
                        <p className="text-sm font-mono text-amber-400">৳{(a.totalValue / 10000000).toFixed(2)} Cr</p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
            {filtered.length === 0 && (
              <div className="text-center py-8 text-emerald-400">No anomalies found matching this filter</div>
            )}
          </div>
        </>
      )}

      {!data && !loading && (
        <div className="glass rounded-xl p-12 text-center">
          <p className="text-slate-400">Click "Scan for Anomalies" to analyze recent awards</p>
          <p className="text-slate-500 text-xs mt-2">Detects: repeat winners, district monopolies, PE favorites, high-value outliers</p>
        </div>
      )}
    </div>
  )
}
