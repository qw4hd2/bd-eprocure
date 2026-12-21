import React, { useState, useEffect } from 'react'
import { formatBDT } from '../utils/slt'
import PageSearch from './PageSearch'

const YEARS = ['2027-2028', '2026-2027', '2025-2026', '2024-2025']

export default function UpcomingRadar() {
  const [year, setYear] = useState('2027-2028')
  const [projects, setProjects] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [packages, setPackages] = useState([])
  const [pkgLoading, setPkgLoading] = useState(false)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [searchKw, setSearchKw] = useState('')

  const q = searchKw.toLowerCase()
  const filteredProjects = q
    ? projects.filter(p => [p.projectName, p.ministry, p.organization, p.division].join(' ').toLowerCase().includes(q))
    : projects

  useEffect(() => { loadProjects() }, [year, page])

  function loadProjects() {
    setLoading(true)
    fetch(`/api/app-search?year=${year}&page=${page}&size=20`)
      .then(r => r.json())
      .then(d => { setProjects(d.projects || []); setTotalPages(d.totalPages || 1) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  function selectProject(proj) {
    setSelected(proj)
    setPackages([])
    setDetail(null)
    setPkgLoading(true)
    fetch(`/api/app-search?officeId=${proj.officeId}&bTypeId=${proj.bTypeId}&size=50`)
      .then(r => r.json())
      .then(d => setPackages(d.packages || []))
      .catch(() => {})
      .finally(() => setPkgLoading(false))
  }

  function viewDetail(pkg) {
    if (!pkg.appId || !pkg.pkgId) return
    setDetailLoading(true)
    fetch(`/api/app-detail?appId=${pkg.appId}&pkgId=${pkg.pkgId}`)
      .then(r => r.json())
      .then(d => setDetail(d))
      .catch(() => {})
      .finally(() => setDetailLoading(false))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <span className="text-3xl">📡</span> Upcoming Tender Radar
        </h1>
        <p className="text-sm text-slate-400 mt-1">Future procurement plans — know what tenders are coming before they're published</p>
      </div>

      <PageSearch
        keyword={searchKw}
        onKeywordChange={setSearchKw}
        onSearch={() => {}}
        placeholder="Filter projects by name, ministry, organization..."
        filters={[]}
        filterValues={{}}
        resultCount={filteredProjects.length}
        loading={loading}
      >
        <select value={year} onChange={e => { setYear(e.target.value); setPage(1); setSelected(null) }}
          className="bg-slate-800/80 border border-slate-600/50 text-white rounded-lg px-3 py-2 text-xs">
          {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </PageSearch>

      {year === '2027-2028' && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <p className="text-sm text-amber-400 font-medium">Future Year Data</p>
          <p className="text-xs text-slate-400 mt-1">These procurement plans are for next fiscal year. Tenders haven't been published yet — this gives you months of advance notice.</p>
        </div>
      )}

      {/* Project list */}
      {!selected && (
        <div className="glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Procuring Entities with Plans ({year})</h2>
            {loading && <span className="text-brand-500 text-xs animate-pulse">Loading...</span>}
          </div>

          <div className="space-y-2">
            {filteredProjects.map((p, i) => (
              <button key={i} onClick={() => selectProject(p)}
                className="w-full text-left p-3 rounded-lg hover:bg-slate-700/40 transition-colors border border-transparent hover:border-slate-600/50">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm text-white font-medium">{p.projectName || p.organization}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{p.ministry} → {p.division}</p>
                    <p className="text-xs text-slate-500">{p.organization}</p>
                  </div>
                  <div className="flex gap-1">
                    {p.budgetTypes?.map(b => (
                      <span key={b.id} className={`text-[10px] px-1.5 py-0.5 rounded ${
                        b.label === 'DB' ? 'bg-blue-500/20 text-blue-400' :
                        b.label === 'OB' ? 'bg-emerald-500/20 text-emerald-400' :
                        'bg-purple-500/20 text-purple-400'
                      }`}>{b.label}</span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-4 pt-4 border-t border-slate-700/50">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1 text-xs rounded bg-slate-700 text-white disabled:opacity-30">Prev</button>
              <span className="text-xs text-slate-400">Page {page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                className="px-3 py-1 text-xs rounded bg-slate-700 text-white disabled:opacity-30">Next</button>
            </div>
          )}
        </div>
      )}

      {/* Package list */}
      {selected && !detail && (
        <div className="glass rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => setSelected(null)} className="text-brand-500 hover:underline text-sm">← Back</button>
            <div>
              <h2 className="font-semibold text-white">{selected.projectName || selected.organization}</h2>
              <p className="text-xs text-slate-400">{selected.ministry}</p>
            </div>
          </div>

          {pkgLoading && <p className="text-brand-500 animate-pulse text-sm">Loading packages...</p>}

          {packages.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 text-left">
                    <th className="px-3 py-2 text-xs text-slate-400">#</th>
                    <th className="px-3 py-2 text-xs text-slate-400">Package</th>
                    <th className="px-3 py-2 text-xs text-slate-400">Nature</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Est. Cost</th>
                    <th className="px-3 py-2 text-xs text-slate-400">Method</th>
                  </tr>
                </thead>
                <tbody>
                  {packages.map((pkg, i) => (
                    <tr key={i} onClick={() => viewDetail(pkg)}
                      className="border-b border-slate-700/30 hover:bg-slate-700/20 cursor-pointer">
                      <td className="px-3 py-2 text-xs text-slate-500">{pkg.sl}</td>
                      <td className="px-3 py-2">
                        <p className="text-white text-sm">{pkg.packageNo}</p>
                        <p className="text-xs text-slate-400 max-w-md truncate">{pkg.packageDesc}</p>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-300">{pkg.procurementNature}</td>
                      <td className="px-3 py-2 text-right font-mono text-brand-400">
                        {pkg.estimatedCost > 0 ? formatBDT(pkg.estimatedCost) : '—'}
                      </td>
                      <td className="px-3 py-2">
                        <span className="text-xs px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">{pkg.procurementMethod}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!pkgLoading && packages.length === 0 && (
            <p className="text-slate-500 text-sm">No packages found for this entity.</p>
          )}
        </div>
      )}

      {/* Package detail */}
      {detail && (
        <div className="glass rounded-xl p-6">
          <button onClick={() => setDetail(null)} className="text-brand-500 hover:underline text-sm mb-4">← Back to packages</button>

          {detailLoading && <p className="text-brand-500 animate-pulse text-sm">Loading detail...</p>}

          <h2 className="text-lg font-bold text-white mb-4">{detail.packageDescription || detail.packageNo}</h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm mb-6">
            <Field label="Ministry" value={detail.ministry} />
            <Field label="Organization" value={detail.organization} />
            <Field label="PE Office" value={detail.peOffice} />
            <Field label="District" value={detail.district} />
            <Field label="Budget Type" value={detail.budgetType} />
            <Field label="Financial Year" value={detail.financialYear} />
            <Field label="Procurement Method" value={detail.procurementMethod} />
            <Field label="Procurement Nature" value={detail.procurementNature} />
            <Field label="Source of Fund" value={detail.sourceOfFund} />
            <Field label="Approving Authority" value={detail.approvingAuthority} />
            <Field label="Category" value={detail.category} />
            <Field label="Signed By" value={detail.signedBy} />
          </div>

          {detail.estimatedCost > 0 && (
            <div className="p-4 rounded-lg bg-brand-500/10 border border-brand-500/20 mb-6">
              <p className="text-xs text-slate-400">Estimated Cost</p>
              <p className="text-2xl font-bold text-brand-400">{formatBDT(detail.estimatedCost)}</p>
            </div>
          )}

          {detail.dates && Object.values(detail.dates).some(Boolean) && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-white mb-3">Expected Timeline</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  ['Advertisement', detail.dates.advertisement],
                  ['Submission', detail.dates.submission],
                  ['Opening', detail.dates.opening],
                  ['Evaluation Report', detail.dates.evaluationReport],
                  ['Approval for Award', detail.dates.approvalForAward],
                  ['NOA Issuance', detail.dates.noa],
                  ['Contract Signing', detail.dates.signing],
                  ['Completion', detail.dates.completion],
                ].filter(([, v]) => v).map(([label, value]) => (
                  <div key={label} className="glass-light rounded-lg p-2.5">
                    <p className="text-[10px] text-slate-500">{label}</p>
                    <p className="text-xs font-medium text-white mt-0.5">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {detail.lots?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Lot Breakdown</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700/50">
                      <th className="px-3 py-2 text-xs text-slate-400 text-left">Lot</th>
                      <th className="px-3 py-2 text-xs text-slate-400 text-left">Description</th>
                      <th className="px-3 py-2 text-xs text-slate-400 text-right">Qty</th>
                      <th className="px-3 py-2 text-xs text-slate-400">Unit</th>
                      <th className="px-3 py-2 text-xs text-slate-400 text-right">Est. Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.lots.map((lot, i) => (
                      <tr key={i} className="border-b border-slate-700/30">
                        <td className="px-3 py-2 text-slate-300">{lot.lotNo}</td>
                        <td className="px-3 py-2 text-slate-200">{lot.description}</td>
                        <td className="px-3 py-2 text-right font-mono">{lot.quantity}</td>
                        <td className="px-3 py-2 text-slate-400">{lot.unit}</td>
                        <td className="px-3 py-2 text-right font-mono text-brand-400">{lot.estimatedCost > 0 ? formatBDT(lot.estimatedCost) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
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
