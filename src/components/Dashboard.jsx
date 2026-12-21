import React from 'react'
import { useTenders, useAwards } from '../hooks/useEGP'
import { formatBDT } from '../utils/slt'
import { DonutChart, HorizontalBar } from './MiniChart'
import {
  Bell, TrendingUp, Trophy, Map, Scale, ScrollText, DollarSign,
  Search, Calculator, Lock, Ban, FileText, Award, ArrowRight,
  Network, AlertTriangle, Clock, Swords, ShieldAlert, Building2,
  CalendarRange, LineChart, Landmark, Target, PieChart, Layers,
  SearchCode, Star, GitCompare, Printer, Gauge, Share2, BarChart3,
  Fingerprint, Link2, FolderSearch, UserCheck, Scan, Activity,
  MapPin, Briefcase, Users
} from 'lucide-react'

export default function Dashboard({ onViewTender, onNavigate }) {
  const { tenders, totalRecords: totalTenders, loading: tLoad } = useTenders(1, '', 10)
  const { awards, totalRecords: totalAwards, loading: aLoad } = useAwards(1, '', 10)

  const totalAwardValue = awards.reduce((s, a) => s + (a.contractValueCrore || 0), 0)
  const liveTenders = tenders.filter(t => t.status === 'Live').length

  const ministryCount = {}
  for (const t of [...tenders, ...awards]) {
    const m = t.ministry?.split(',')[0]?.replace(/and\s*$/, '').trim() || 'Unknown'
    ministryCount[m] = (ministryCount[m] || 0) + 1
  }
  const topMinistries = Object.entries(ministryCount).sort((a, b) => b[1] - a[1]).slice(0, 6)
  const ministryChartData = topMinistries.map(([name, count]) => ({ name: name.replace('Ministry of ', ''), value: count }))

  const methodCount = {}
  for (const t of tenders) {
    const m = t.procurementMethod || 'Other'
    methodCount[m] = (methodCount[m] || 0) + 1
  }
  const methodChartData = Object.entries(methodCount).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }))

  const districtCount = {}
  const contractorCount = {}
  for (const a of awards) {
    if (a.district) districtCount[a.district] = (districtCount[a.district] || 0) + 1
    if (a.winnerName) contractorCount[a.winnerName] = (contractorCount[a.winnerName] || 0) + 1
  }
  const topDistricts = Object.entries(districtCount).sort((a, b) => b[1] - a[1]).slice(0, 3)
  const topContractor = Object.entries(contractorCount).sort((a, b) => b[1] - a[1])[0]
  const avgValue = awards.length > 0 ? totalAwardValue / awards.length : 0

  const maxAwardVal = Math.max(...awards.slice(0, 8).map(a => a.contractValueCrore || 0), 0.01)

  const loading = tLoad || aLoad

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Bangladesh e-GP Intelligence Platform — Real-time procurement analytics</p>
        </div>
        {loading && (
          <div className="flex items-center gap-2">
            <Activity size={14} className="text-brand-500 animate-pulse" />
            <span className="text-brand-500 text-xs">Syncing live data...</span>
          </div>
        )}
      </div>

      {/* Hero Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <HeroStat
          icon={FileText} label="Total Tenders" value={totalTenders?.toLocaleString() || '—'}
          gradient="from-emerald-500/15 via-emerald-500/5 to-transparent"
          accent="text-emerald-400" border="border-emerald-500/25"
          onClick={() => onNavigate('tenders')}
        />
        <HeroStat
          icon={Bell} label="Live Now" value={liveTenders}
          gradient="from-blue-500/15 via-blue-500/5 to-transparent"
          accent="text-blue-400" border="border-blue-500/25"
          sub="Active tenders accepting bids"
          onClick={() => onNavigate('closing')}
        />
        <HeroStat
          icon={Award} label="Total Awards" value={totalAwards?.toLocaleString() || '—'}
          gradient="from-amber-500/15 via-amber-500/5 to-transparent"
          accent="text-amber-400" border="border-amber-500/25"
          onClick={() => onNavigate('awards')}
        />
        <HeroStat
          icon={DollarSign} label="Award Value" value={`${totalAwardValue.toFixed(1)} Cr`}
          gradient="from-purple-500/15 via-purple-500/5 to-transparent"
          accent="text-purple-400" border="border-purple-500/25"
          sub="BDT — this page"
        />
      </div>

      {/* Main Content: Awards + Charts */}
      <div className="grid lg:grid-cols-5 gap-5">
        {/* Latest Awards — wider */}
        <div className="lg:col-span-3 glass rounded-2xl p-6">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h2 className="font-semibold text-white">Latest Awards</h2>
              <p className="text-xs text-slate-500 mt-0.5">{awards.length} most recent contract awards</p>
            </div>
            <button onClick={() => onNavigate('awards')} className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-brand-400 bg-brand-500/10 hover:bg-brand-500/20 rounded-lg transition-colors">
              View all <ArrowRight size={12} />
            </button>
          </div>
          <div className="space-y-1">
            {awards.slice(0, 8).map((a, i) => {
              const val = a.contractValueCrore || 0
              const barPct = (val / maxAwardVal) * 100
              return (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-800/50 cursor-pointer transition-all group" onClick={() => onViewTender(a)}>
                  <span className="text-xs text-slate-600 font-mono w-5 shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-200 truncate group-hover:text-white transition-colors">{a.description}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">{a.procuringEntity} · {a.district}</p>
                  </div>
                  <div className="w-28 shrink-0 hidden sm:block">
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-brand-500/60 to-brand-500 transition-all" style={{ width: `${barPct}%` }} />
                    </div>
                  </div>
                  <div className="text-right shrink-0 w-24">
                    <p className="text-sm font-semibold text-brand-500 font-mono">{formatBDT(val * 10000000)}</p>
                    <p className="text-[10px] text-slate-600 truncate">{a.winnerName}</p>
                  </div>
                </div>
              )
            })}
            {aLoad && <div className="text-center py-6 text-brand-500 animate-pulse text-xs">Loading awards...</div>}
          </div>
        </div>

        {/* Charts Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-white text-sm">Procurement Methods</h2>
              <button onClick={() => onNavigate('methods')} className="text-[10px] text-slate-500 hover:text-brand-400 transition-colors">Details →</button>
            </div>
            <DonutChart data={methodChartData} size={150} />
          </div>
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-white text-sm">Top Ministries</h2>
              <button onClick={() => onNavigate('ministry')} className="text-[10px] text-slate-500 hover:text-brand-400 transition-colors">Details →</button>
            </div>
            <HorizontalBar data={ministryChartData} maxItems={6} color="#6366f1" />
          </div>
        </div>
      </div>

      {/* Quick Insights Row */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-lg bg-blue-500/10"><MapPin size={14} className="text-blue-400" /></div>
            <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wider">Top Districts</h3>
          </div>
          {topDistricts.length > 0 ? (
            <div className="space-y-2.5">
              {topDistricts.map(([name, count], i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      i === 0 ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-800 text-slate-500'
                    }`}>{i + 1}</span>
                    <span className="text-sm text-slate-200">{name}</span>
                  </div>
                  <span className="text-xs font-mono text-blue-400">{count} awards</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600">No data yet</p>
          )}
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-lg bg-amber-500/10"><Briefcase size={14} className="text-amber-400" /></div>
            <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wider">Top Contractor</h3>
          </div>
          {topContractor ? (
            <div>
              <p className="text-sm font-semibold text-white leading-snug">{topContractor[0]}</p>
              <p className="text-xs text-amber-400 mt-1.5">{topContractor[1]} awards won</p>
              <button onClick={() => onNavigate('intel')} className="text-[11px] text-slate-500 hover:text-brand-400 mt-2 transition-colors">View contractor intel →</button>
            </div>
          ) : (
            <p className="text-xs text-slate-600">No data yet</p>
          )}
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-lg bg-emerald-500/10"><TrendingUp size={14} className="text-emerald-400" /></div>
            <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wider">Average Contract</h3>
          </div>
          <p className="text-2xl font-bold text-white">{formatBDT(avgValue * 10000000)}</p>
          <p className="text-xs text-slate-500 mt-1">Across {awards.length} recent awards</p>
          <button onClick={() => onNavigate('trends')} className="text-[11px] text-slate-500 hover:text-brand-400 mt-2 transition-colors">View price trends →</button>
        </div>
      </div>

      {/* Latest Tenders */}
      <div className="glass rounded-2xl p-6">
        <div className="flex justify-between items-center mb-5">
          <div>
            <h2 className="font-semibold text-white">Latest Tenders</h2>
            <p className="text-xs text-slate-500 mt-0.5">Recently published procurement notices</p>
          </div>
          <button onClick={() => onNavigate('tenders')} className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-brand-400 bg-brand-500/10 hover:bg-brand-500/20 rounded-lg transition-colors">
            View all <ArrowRight size={12} />
          </button>
        </div>
        <div className="space-y-1">
          {tenders.slice(0, 5).map((t, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-800/40 cursor-pointer transition-all group" onClick={() => onViewTender(t)}>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-200 truncate group-hover:text-white transition-colors">{t.description}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{t.ministry?.replace('Ministry of ', '')}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                  t.status === 'Live'
                    ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/20'
                    : 'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/20'
                }`}>{t.status}</span>
                <span className="text-xs text-slate-500 w-32 text-right">{t.closingDate}</span>
              </div>
            </div>
          ))}
          {tLoad && <div className="text-center py-4 text-brand-500 animate-pulse text-xs">Loading tenders...</div>}
        </div>
      </div>

      {/* Intelligence Suite */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <h2 className="text-lg font-semibold text-white">Intelligence Suite</h2>
          <div className="flex-1 h-px bg-slate-800" />
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          <IntelCard
            icon={ShieldAlert} title="Cartel Detector"
            desc="Detect bidding rings — companies colluding on prices or taking turns winning"
            color="red" onClick={() => onNavigate('cartel')}
          />
          <IntelCard
            icon={AlertTriangle} title="Anomaly Scanner"
            desc="AI-powered red-flag detection for suspicious patterns in contract awards"
            color="amber" onClick={() => onNavigate('anomalies')}
          />
          <IntelCard
            icon={Network} title="Ownership Network"
            desc="Cross-reference beneficial owners to uncover hidden corporate connections"
            color="emerald" onClick={() => onNavigate('ownership')}
          />
          <IntelCard
            icon={Gauge} title="Risk Score"
            desc="Composite 0-100 corruption risk assessment for any contractor or PE"
            color="red" onClick={() => onNavigate('risk-score')}
          />
          <IntelCard
            icon={Fingerprint} title="Contractor DNA"
            desc="Behavioral fingerprint — geographic spread, sector focus, PE loyalty"
            color="purple" onClick={() => onNavigate('dna')}
          />
          <IntelCard
            icon={Share2} title="Network Graph"
            desc="Interactive relationship map of contractors, procuring entities & districts"
            color="cyan" onClick={() => onNavigate('network')}
          />
        </div>
      </div>

      {/* Authenticated Deep Data */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <Lock size={16} className="text-red-400" />
          <h2 className="text-lg font-semibold text-white">Deep Data</h2>
          <span className="text-[11px] text-slate-500 bg-red-500/10 px-2 py-0.5 rounded-full">Authenticated</span>
          <div className="flex-1 h-px bg-slate-800" />
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <IntelCard icon={Scan} title="Deep Awards" desc="Full 25-field award data: officer names, project codes, signing dates" color="red" onClick={() => onNavigate('deep-awards')} />
          <IntelCard icon={FolderSearch} title="Project Tracker" desc="Track government projects — budget, contractors, completion dates" color="amber" onClick={() => onNavigate('projects')} />
          <IntelCard icon={UserCheck} title="Officer Tracker" desc="Which officers award to which contractors — favoritism detection" color="red" onClick={() => onNavigate('officers')} />
        </div>
      </div>

      {/* All Tools */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <h2 className="text-lg font-semibold text-white">All Tools</h2>
          <div className="flex-1 h-px bg-slate-800" />
        </div>

        {/* Analysis */}
        <div className="mb-3">
          <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-2 pl-1">Analysis & Prediction</p>
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            <Tool icon={SearchCode} label="Universal Search" onClick={() => onNavigate('search')} />
            <Tool icon={Target} label="Bid Predictor" onClick={() => onNavigate('bid-predict')} />
            <Tool icon={PieChart} label="Market Share" onClick={() => onNavigate('market-share')} />
            <Tool icon={BarChart3} label="Bid Gap" onClick={() => onNavigate('bid-gap')} />
            <Tool icon={Trophy} label="Win Rate" onClick={() => onNavigate('winrate')} />
            <Tool icon={Swords} label="Rivalry Map" onClick={() => onNavigate('rivalry')} />
          </div>
        </div>

        {/* Tracking */}
        <div className="mb-3">
          <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-2 pl-1">Tracking & Monitoring</p>
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            <Tool icon={Bell} label="Tender Alerts" onClick={() => onNavigate('alerts')} />
            <Tool icon={Star} label="Watchlist" onClick={() => onNavigate('watchlist')} />
            <Tool icon={Clock} label="Timeline" onClick={() => onNavigate('timeline')} />
            <Tool icon={LineChart} label="Growth Tracker" onClick={() => onNavigate('growth')} />
            <Tool icon={TrendingUp} label="Price Trends" onClick={() => onNavigate('trends')} />
            <Tool icon={CalendarRange} label="Seasonal Intel" onClick={() => onNavigate('seasonal')} />
          </div>
        </div>

        {/* Organizations */}
        <div className="mb-3">
          <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-2 pl-1">Organizations & Geography</p>
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            <Tool icon={Building2} label="PE Scoreboard" onClick={() => onNavigate('pe-score')} />
            <Tool icon={Landmark} label="Ministry Spend" onClick={() => onNavigate('ministry')} />
            <Tool icon={Map} label="District Map" onClick={() => onNavigate('heatmap')} />
            <Tool icon={Layers} label="Methods" onClick={() => onNavigate('methods')} />
            <Tool icon={Link2} label="PE Dependency" onClick={() => onNavigate('pe-dependency')} />
            <Tool icon={GitCompare} label="Compare" onClick={() => onNavigate('vs')} />
          </div>
        </div>

        {/* Budget & Misc */}
        <div>
          <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-2 pl-1">Budget, Reports & Utilities</p>
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            <Tool icon={Lock} label="Budget Plans" onClick={() => onNavigate('plans')} />
            <Tool icon={Scale} label="Budget vs Actual" onClick={() => onNavigate('compare')} />
            <Tool icon={Printer} label="PDF Report" onClick={() => onNavigate('report')} />
            <Tool icon={ScrollText} label="eExperience" onClick={() => onNavigate('ecms')} />
            <Tool icon={Ban} label="Blacklist" onClick={() => onNavigate('blacklist')} />
            <Tool icon={DollarSign} label="Rate Suggester" onClick={() => onNavigate('rate')} />
            <Tool icon={Calculator} label="SLT Calculator" onClick={() => onNavigate('slt')} />
            <Tool icon={Search} label="Contractor Intel" onClick={() => onNavigate('intel')} />
          </div>
        </div>
      </div>
    </div>
  )
}

function HeroStat({ icon: Icon, label, value, gradient, accent, border, sub, onClick }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br ${gradient} border ${border} ${onClick ? 'cursor-pointer hover:scale-[1.02] transition-transform' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">{label}</p>
          <p className={`text-3xl font-bold mt-2 ${accent}`}>{value}</p>
          {sub && <p className="text-[11px] text-slate-500 mt-1">{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-xl bg-slate-800/40 ${accent}`}>
          <Icon size={22} strokeWidth={1.5} />
        </div>
      </div>
    </div>
  )
}

function IntelCard({ icon: Icon, title, desc, color, onClick }) {
  const styles = {
    red: { bg: 'bg-red-500/5', border: 'border-red-500/20 hover:border-red-500/40', text: 'text-red-400', iconBg: 'bg-red-500/10' },
    amber: { bg: 'bg-amber-500/5', border: 'border-amber-500/20 hover:border-amber-500/40', text: 'text-amber-400', iconBg: 'bg-amber-500/10' },
    emerald: { bg: 'bg-emerald-500/5', border: 'border-emerald-500/20 hover:border-emerald-500/40', text: 'text-emerald-400', iconBg: 'bg-emerald-500/10' },
    purple: { bg: 'bg-purple-500/5', border: 'border-purple-500/20 hover:border-purple-500/40', text: 'text-purple-400', iconBg: 'bg-purple-500/10' },
    cyan: { bg: 'bg-cyan-500/5', border: 'border-cyan-500/20 hover:border-cyan-500/40', text: 'text-cyan-400', iconBg: 'bg-cyan-500/10' },
  }
  const s = styles[color] || styles.emerald
  return (
    <div className={`rounded-2xl p-5 ${s.bg} border ${s.border} cursor-pointer transition-all hover:translate-y-[-2px]`} onClick={onClick}>
      <div className={`w-10 h-10 rounded-xl ${s.iconBg} flex items-center justify-center mb-3`}>
        <Icon size={20} className={s.text} />
      </div>
      <h3 className={`font-semibold text-sm ${s.text}`}>{title}</h3>
      <p className="text-slate-400 text-xs mt-1 leading-relaxed">{desc}</p>
      <div className={`flex items-center gap-1 mt-3 text-xs ${s.text} opacity-60`}>
        <span>Explore</span> <ArrowRight size={11} />
      </div>
    </div>
  )
}

function Tool({ icon: Icon, label, onClick }) {
  return (
    <div
      className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800/30 border border-slate-700/30 hover:border-slate-600/50 hover:bg-slate-800/60 cursor-pointer transition-all text-slate-400 hover:text-slate-200"
      onClick={onClick}
    >
      <Icon size={15} strokeWidth={1.5} className="shrink-0" />
      <span className="text-xs font-medium truncate">{label}</span>
    </div>
  )
}
