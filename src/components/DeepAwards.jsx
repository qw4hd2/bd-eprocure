import React, { useState } from 'react'
import { Lock, Building2, User, MapPin, Calendar, Briefcase } from 'lucide-react'
import { formatBDT } from '../utils/slt'

export default function DeepAwards() {
  const [keyword, setKeyword] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function search() {
    if (!keyword.trim()) return
    setLoading(true)
    try {
      const r = await fetch(`/api/deep?action=deep-award&keyword=${encodeURIComponent(keyword)}&pages=1`)
      setData(await r.json())
    } catch (e) { setData({ error: e.message }) }
    setLoading(false)
  }

  function MethodBadge({ method }) {
    if (!method) return null
    const colors = {
      RFQ: 'bg-blue-500/15 text-blue-400',
      OTM: 'bg-emerald-500/15 text-emerald-400',
      LTM: 'bg-amber-500/15 text-amber-400',
      DIRECT: 'bg-red-500/15 text-red-400',
    }
    const key = Object.keys(colors).find(k => method.toUpperCase().includes(k))
    return <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${colors[key] || 'bg-slate-700 text-slate-300'}`}>{method}</span>
  }

  function Field({ label, value, className = '' }) {
    if (!value) return null
    return (
      <div className={className}>
        <p className="text-[10px] text-slate-500 mb-0.5">{label}</p>
        <p className="text-xs text-slate-200">{value}</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          Deep Award Scanner
          <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-500/15 text-amber-400 rounded text-[10px] font-medium">
            <Lock size={10} /> Authenticated Data
          </span>
        </h1>
        <p className="text-slate-400 text-sm mt-0.5">Full 25-field award intelligence — project codes, officers, ownership, funding sources</p>
      </div>

      <div className="flex gap-3">
        <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Search awards (e.g. road, bridge, fertilizer)..." className="flex-1" onKeyDown={e => e.key === 'Enter' && search()} />
        <button onClick={search} disabled={loading || !keyword.trim()} className="px-5 py-2 bg-brand-500 text-white rounded-lg text-sm hover:bg-brand-600 disabled:opacity-50">
          {loading ? 'Deep Scanning...' : 'Deep Scan'}
        </button>
      </div>

      {!loading && !data && (
        <div className="glass rounded-xl p-3 border border-amber-500/20">
          <p className="text-xs text-amber-400">This scans each award individually with an authenticated session — may take 30-60 seconds for results.</p>
        </div>
      )}

      {loading && (
        <div className="glass rounded-xl p-6 text-center">
          <div className="inline-block w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-slate-400 text-sm">Authenticating and scanning award details...</p>
          <p className="text-slate-500 text-xs mt-1">Extracting 25 fields per award from the government portal</p>
        </div>
      )}

      {data?.error && <div className="p-4 glass rounded-xl text-red-400 text-sm">Error: {data.error}</div>}

      {data && !data.error && (
        <>
          <div className="glass rounded-xl p-3 border border-brand-500/20">
            <p className="text-xs text-slate-400">
              Found <span className="text-white font-bold">{data.totalDetailedAwards}</span> awards with full details for "{data.keyword}"
            </p>
          </div>

          <div className="space-y-4">
            {data.awards?.map((award, idx) => {
              const d = award.deep || {}
              return (
                <div key={idx} className="glass rounded-xl overflow-hidden border border-slate-700/50">
                  {/* Header */}
                  <div className="p-4 border-b border-slate-700/50 bg-slate-800/30">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white">{award.description}</p>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          <MethodBadge method={d['Procurement Method (National/Internation)'] || ''} />
                          {d['Contract Award for'] && (
                            <span className="px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded text-[10px]">{d['Contract Award for']}</span>
                          )}
                          {d['Tender/Proposal ID'] && (
                            <span className="text-[10px] text-slate-500 font-mono">ID: {d['Tender/Proposal ID']}</span>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <p className="text-lg font-bold text-brand-400">{d['Contract Price'] || formatBDT(award.contractValueCrore * 10000000)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="grid lg:grid-cols-3 gap-4">
                      {/* Column 1: Organizational Hierarchy */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Building2 size={12} className="text-purple-400" />
                          <p className="text-[11px] font-medium text-purple-400">Organization</p>
                        </div>
                        <Field label="Ministry/Division" value={d['Ministry/Division']} />
                        <Field label="Agency" value={d['Agency']} />
                        <Field label="Procuring Entity" value={d['Procuring Entity Name']} />
                        <Field label="District" value={award.district} />
                        <Field label="Project Code" value={d['Project/Program Code (if applicable)']} />
                        <Field label="Project Name" value={d['Project/Program Name (if applicable)']} />
                      </div>

                      {/* Column 2: Contract Details */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Calendar size={12} className="text-cyan-400" />
                          <p className="text-[11px] font-medium text-cyan-400">Contract Timeline</p>
                        </div>
                        <Field label="Advertisement Date" value={d['Date of Advertisement']} />
                        <Field label="Award Notification" value={d['Date of Notification of Award']} />
                        <Field label="Contract Signing" value={d['Date of Contract Signing']} />
                        <Field label="Expected Completion" value={d['Expected Date of Contract Completion']} />
                        <div className="pt-2 border-t border-slate-700/30">
                          <Field label="Budget Source" value={d['Budget and Source of Funds']} />
                          {d['Development Partner (if applicable)'] && d['Development Partner (if applicable)'] !== 'NA' && (
                            <div className="mt-2">
                              <p className="text-[10px] text-slate-500 mb-0.5">Development Partner</p>
                              <span className="px-2 py-0.5 bg-purple-500/15 text-purple-400 rounded text-[11px]">
                                {d['Development Partner (if applicable)']}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Column 3: Winner & Officer */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-1.5 mb-2">
                          <User size={12} className="text-emerald-400" />
                          <p className="text-[11px] font-medium text-emerald-400">Winner & Officer</p>
                        </div>
                        <Field label="Winner" value={award.winnerName} />
                        <Field label="Tenderer ID" value={d['Tenderer ID of the Economic Operator (If any)']} />
                        <Field label="Business Address" value={d['Business Address of the Economic Operator']} />
                        <div className="flex items-start gap-1 mt-1">
                          <MapPin size={10} className="text-slate-500 mt-0.5 shrink-0" />
                          <Field label="Delivery Location" value={d['Location of Delivery/Works/Service Delivery']} />
                        </div>
                        <div className="pt-2 border-t border-slate-700/30">
                          <div className="flex items-start gap-1">
                            <Briefcase size={10} className="text-slate-500 mt-0.5 shrink-0" />
                            <div>
                              <Field label="Authorised Officer" value={d['Name of Authorised Officer']} />
                              <Field label="Designation" value={d['Designation of Authorised Officer']} className="mt-1" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Beneficial Ownership */}
                    {d['Beneficial Ownership Information'] && (
                      <div className="mt-4 pt-3 border-t border-slate-700/30">
                        <p className="text-[11px] font-medium text-amber-400 mb-2">Beneficial Ownership</p>
                        <p className="text-xs text-slate-300">{d['Beneficial Ownership Information']}</p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {!data && !loading && (
        <div className="text-center py-12">
          <p className="text-slate-500">Enter a keyword to deep-scan award details with full authenticated data</p>
          <div className="flex flex-wrap justify-center gap-3 mt-3 text-xs text-slate-600">
            <span>Try: road, bridge, school, fertilizer, construction</span>
          </div>
        </div>
      )}
    </div>
  )
}
