import React, { useState, useEffect } from 'react'
import { formatBDT } from '../utils/slt'
import PageSearch from './PageSearch'

export default function ProcurementPlans() {
  const [year, setYear] = useState('2025-2026')
  const [projects, setProjects] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [selectedProject, setSelectedProject] = useState(null)
  const [packages, setPackages] = useState([])
  const [pkgLoading, setPkgLoading] = useState(false)
  const [pkgPage, setPkgPage] = useState(1)
  const [pkgTotalPages, setPkgTotalPages] = useState(1)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [planKeyword, setPlanKeyword] = useState('')

  useEffect(() => {
    setLoading(true)
    fetch(`/api/app-search?year=${year}&page=${page}&size=15`)
      .then(r => r.json())
      .then(d => { setProjects(d.projects || []); setTotalPages(d.totalPages || 1) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [year, page])

  function loadPackages(proj, pg = 1) {
    setSelectedProject(proj)
    setDetail(null)
    setPkgLoading(true)
    setPkgPage(pg)
    Promise.all([1, 2, 3].map(bt =>
      fetch(`/api/app-search?officeId=${proj.officeId}&bTypeId=${bt}&page=${pg}&size=15`)
        .then(r => r.json())
        .then(d => (d.packages || []).map(p => ({ ...p, budgetTypeId: bt })))
        .catch(() => [])
    ))
      .then(results => {
        const all = results.flat()
        setPackages(all)
        setPkgTotalPages(Math.max(1, ...results.map((_, i) => results[i]?.totalPages || 1)))
      })
      .finally(() => setPkgLoading(false))
  }

  function loadDetail(pkg) {
    if (!pkg.appId || !pkg.pkgId) return
    setDetailLoading(true)
    fetch(`/api/app-detail?appId=${pkg.appId}&pkgId=${pkg.pkgId}`)
      .then(r => r.json())
      .then(d => setDetail(d))
      .catch(() => {})
      .finally(() => setDetailLoading(false))
  }

  if (detail) {
    return (
      <div className="space-y-6">
        <button onClick={() => setDetail(null)} className="text-sm text-brand-500 hover:underline">
          ← Back to packages
        </button>

        <div className="glass rounded-xl p-6">
          <h1 className="text-xl font-bold text-white mb-1">{detail.packageDescription || 'Package Detail'}</h1>
          <p className="text-sm text-slate-400">Package {detail.packageNo} &middot; APP ID: {detail.appId}</p>
        </div>

        {detail.estimatedCost > 0 && (
          <div className="glass rounded-xl p-6 border border-amber-500/30 bg-gradient-to-br from-amber-500/5 to-transparent">
            <p className="text-xs text-amber-400 uppercase tracking-wider mb-1">Official Estimated Budget</p>
            <p className="text-4xl font-bold text-amber-400">{formatBDT(detail.estimatedCost)}</p>
            <p className="text-xs text-slate-400 mt-2">Source: Annual Procurement Plan ({detail.financialYear})</p>
          </div>
        )}

        {detail.lots?.length > 0 && (
          <div className="glass rounded-xl p-6">
            <h2 className="font-semibold text-white mb-3">Lot Breakdown</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50">
                    <th className="px-3 py-2 text-xs text-slate-400 text-left">Lot</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-left">Description</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Qty</th>
                    <th className="px-3 py-2 text-xs text-slate-400">Unit</th>
                    <th className="px-3 py-2 text-xs text-slate-400 text-right">Est. Cost (BDT)</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.lots.map((lot, i) => (
                    <tr key={i} className="border-b border-slate-700/30">
                      <td className="px-3 py-2 text-slate-300">{lot.lotNo}</td>
                      <td className="px-3 py-2 text-slate-300 max-w-xs truncate">{lot.description}</td>
                      <td className="px-3 py-2 text-right font-mono text-slate-300">{lot.quantity.toLocaleString()}</td>
                      <td className="px-3 py-2 text-center text-slate-400">{lot.unit}</td>
                      <td className="px-3 py-2 text-right font-mono text-amber-400">{formatBDT(lot.estimatedCost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="glass rounded-xl p-5">
            <h3 className="font-semibold text-white mb-3">Procurement Info</h3>
            <div className="space-y-2 text-sm">
              <Field label="Ministry" value={detail.ministry} />
              <Field label="Organization" value={detail.organization} />
              <Field label="PE Office" value={detail.peOffice} />
              <Field label="District" value={detail.district} />
              <Field label="Budget Type" value={detail.budgetType} />
              <Field label="Source of Fund" value={detail.sourceOfFund} />
              <Field label="Method" value={detail.procurementMethod} />
              <Field label="Type" value={detail.procurementType} />
              <Field label="Nature" value={detail.procurementNature} />
              <Field label="Approving Authority" value={detail.approvingAuthority} />
            </div>
          </div>

          <div className="glass rounded-xl p-5">
            <h3 className="font-semibold text-white mb-3">Timeline</h3>
            <div className="space-y-2 text-sm">
              <Field label="Advertisement" value={detail.dates?.advertisement} />
              <Field label="Submission" value={detail.dates?.submission} />
              <Field label="Opening" value={detail.dates?.opening} />
              <Field label="Evaluation Report" value={detail.dates?.evaluationReport} />
              <Field label="Award Approval" value={detail.dates?.approvalForAward} />
              <Field label="NOA Issuance" value={detail.dates?.noa} />
              <Field label="Contract Signing" value={detail.dates?.signing} />
              <Field label="Completion" value={detail.dates?.completion} />
              {detail.totalTimeToSigning > 0 && <Field label="Total Days to Signing" value={`${detail.totalTimeToSigning} days`} />}
            </div>
          </div>
        </div>

        {detail.signedBy && (
          <div className="glass rounded-xl p-4 text-sm text-slate-400">
            Electronically Signed By: <span className="text-slate-200">{detail.signedBy}</span>
          </div>
        )}
      </div>
    )
  }

  if (selectedProject) {
    return (
      <div className="space-y-6">
        <button onClick={() => { setSelectedProject(null); setPackages([]) }} className="text-sm text-brand-500 hover:underline">
          ← Back to projects
        </button>

        <div className="glass rounded-xl p-6">
          <h1 className="text-lg font-bold text-white">{selectedProject.projectName || selectedProject.organization}</h1>
          <p className="text-sm text-slate-400 mt-1">{selectedProject.ministry} &middot; {selectedProject.organization}</p>
        </div>

        <div className="glass rounded-xl p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-white">
              Packages with Estimated Budgets
              {pkgLoading && <span className="text-brand-500 text-xs ml-2 animate-pulse">loading...</span>}
            </h2>
          </div>

          <div className="space-y-2">
            {packages.map((pkg, i) => (
              <div
                key={i}
                className="flex items-start justify-between gap-4 p-3 rounded-lg glass-light cursor-pointer hover:border-amber-500/30 transition-colors"
                onClick={() => loadDetail(pkg)}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white">{pkg.packageDesc || pkg.packageNo}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{pkg.procurementNature} &middot; {pkg.procurementMethod}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-amber-400 font-mono">{formatBDT(pkg.estimatedCost)}</p>
                  <p className="text-xs text-slate-500">Est. Budget</p>
                </div>
              </div>
            ))}
            {packages.length === 0 && !pkgLoading && (
              <p className="text-center text-slate-500 py-4">No packages found</p>
            )}
          </div>

          {pkgTotalPages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-4">
              <button onClick={() => loadPackages(selectedProject, pkgPage - 1)} disabled={pkgPage <= 1} className="px-3 py-1 text-xs glass rounded disabled:opacity-30 text-slate-300">Prev</button>
              <span className="text-xs text-slate-400">{pkgPage} / {pkgTotalPages}</span>
              <button onClick={() => loadPackages(selectedProject, pkgPage + 1)} disabled={pkgPage >= pkgTotalPages} className="px-3 py-1 text-xs glass rounded disabled:opacity-30 text-slate-300">Next</button>
            </div>
          )}
        </div>

        {detailLoading && (
          <div className="glass rounded-xl p-6 text-center">
            <p className="text-brand-500 animate-pulse">Loading package details...</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Procurement Plans</h1>
        <p className="text-slate-400 text-sm mt-1">Annual Procurement Plans with official estimated budgets</p>
      </div>

      <PageSearch
        keyword={planKeyword}
        onKeywordChange={setPlanKeyword}
        onSearch={() => {}}
        placeholder="Filter projects by name, ministry, organization..."
        filters={[]}
        loading={loading}
      >
        <select value={year} onChange={e => { setYear(e.target.value); setPage(1) }}
          className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[130px]">
          <option value="2025-2026">2025-2026</option>
          <option value="2024-2025">2024-2025</option>
          <option value="2023-2024">2023-2024</option>
          <option value="2022-2023">2022-2023</option>
          <option value="2021-2022">2021-2022</option>
        </select>
      </PageSearch>

      <div className="glass rounded-xl p-6 border border-amber-500/20 bg-gradient-to-br from-amber-500/5 to-transparent">
        <div className="flex items-start gap-3">
          <span className="text-2xl">🔓</span>
          <div>
            <h3 className="font-semibold text-amber-400">Hidden Budget Data — Unlocked</h3>
            <p className="text-sm text-slate-300 mt-1">
              Every procurement package in the Annual Procurement Plan includes the <strong className="text-amber-400">official estimated cost</strong> — the
              government's budget for that tender. Click any project → package to see the exact BDT figure.
            </p>
          </div>
        </div>
      </div>

      <div className="glass rounded-xl p-5">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-white">
            Projects ({year})
            {loading && <span className="text-brand-500 text-xs ml-2 animate-pulse">loading...</span>}
          </h2>
          <span className="text-xs text-slate-500">{totalPages} pages</span>
        </div>

        <div className="space-y-2">
          {projects.filter(proj => {
            if (!planKeyword) return true
            const q = planKeyword.toLowerCase()
            return (proj.projectName || '').toLowerCase().includes(q) || (proj.ministry || '').toLowerCase().includes(q) || (proj.organization || '').toLowerCase().includes(q)
          }).map((proj, i) => (
            <div
              key={i}
              className="flex items-start justify-between gap-4 p-3 rounded-lg glass-light cursor-pointer hover:border-brand-500/30 transition-colors"
              onClick={() => loadPackages(proj)}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{proj.projectName || proj.organization}</p>
                <p className="text-xs text-slate-400 mt-0.5 truncate">{proj.ministry}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-slate-400">{proj.organization}</p>
              </div>
            </div>
          ))}
          {projects.length === 0 && !loading && (
            <p className="text-center text-slate-500 py-4">No projects found for {year}</p>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-3 mt-4">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1} className="px-3 py-1 text-xs glass rounded disabled:opacity-30 text-slate-300">Prev</button>
            <span className="text-xs text-slate-400">{page} / {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="px-3 py-1 text-xs glass rounded disabled:opacity-30 text-slate-300">Next</button>
          </div>
        )}
      </div>
    </div>
  )
}

function Field({ label, value }) {
  if (!value || value === '-') return null
  return (
    <div className="flex justify-between gap-2">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span className="text-slate-200 text-right">{value}</span>
    </div>
  )
}
