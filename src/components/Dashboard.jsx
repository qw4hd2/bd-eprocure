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
  Fingerprint, Link2, FolderSearch, UserCheck, Scan
} from 'lucide-react'

export default function Dashboard({ onViewTender, onNavigate }) {
  const { tenders, totalRecords: totalTenders, loading: tLoad } = useTenders(1, '', 10)
  const { awards, totalRecords: totalAwards, loading: aLoad } = useAwards(1, '', 10)

  const totalAwardValue = awards.reduce((s, a) => s + (a.contractValueCrore || 0), 0)

  const ministryCount = {}
  for (const t of [...tenders, ...awards]) {
    const m = t.ministry?.split(',')[0]?.replace(/and\s*$/, '').trim() || 'Unknown'
    ministryCount[m] = (ministryCount[m] || 0) + 1
  }
  const topMinistries = Object.entries(ministryCount).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const ministryChartData = topMinistries.map(([name, count]) => ({ name: name.replace('Ministry of ', ''), value: count }))

  const methodCount = {}
  for (const t of tenders) {
    const m = t.procurementMethod || 'Other'
    methodCount[m] = (methodCount[m] || 0) + 1
  }
  const methodChartData = Object.entries(methodCount).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }))

  const topAwards = awards.slice(0, 6).map(a => ({
    name: (a.winnerName || '').slice(0, 15),
    value: a.contractValueCrore || 0,
  })).filter(a => a.value > 0)

  const loading = tLoad || aLoad

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">Bangladesh e-GP Intelligence — Live Data</p>
        </div>
        {loading && <span className="text-brand-500 text-xs animate-pulse">Fetching live data...</span>}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Total Tenders" value={totalTenders?.toLocaleString() || '—'} icon={FileText} color="emerald" onClick={() => onNavigate('tenders')} />
        <MetricCard label="Live Tenders" value={tenders.filter(t => t.status === 'Live').length} icon={Bell} color="blue" onClick={() => onNavigate('tenders')} />
        <MetricCard label="Total Awards" value={totalAwards?.toLocaleString() || '—'} icon={Award} color="amber" onClick={() => onNavigate('awards')} />
        <MetricCard label="Recent Award Value" value={`${totalAwardValue.toFixed(1)} Cr`} icon={DollarSign} color="purple" sub="BDT (this page)" />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Recent Awards */}
        <div className="lg:col-span-2 glass rounded-xl p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-white text-sm">Latest Awards</h2>
            <button onClick={() => onNavigate('awards')} className="text-xs text-brand-500 hover:underline flex items-center gap-1">View all <ArrowRight size={12} /></button>
          </div>
          <div className="space-y-2">
            {awards.slice(0, 6).map((a, i) => (
              <div key={i} className="flex items-start justify-between gap-3 p-2.5 rounded-lg hover:bg-slate-800/40 cursor-pointer transition-colors" onClick={() => onViewTender(a)}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-200 truncate">{a.description}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{a.procuringEntity} · {a.district}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-medium text-brand-500 font-mono">{formatBDT(a.contractValueCrore * 10000000)}</p>
                  <p className="text-[11px] text-slate-500">{a.winnerName}</p>
                </div>
              </div>
            ))}
            {aLoad && <div className="text-center py-4 text-slate-500 animate-pulse text-xs">Loading...</div>}
          </div>
        </div>

        {/* Charts */}
        <div className="space-y-5">
          <div className="glass rounded-xl p-5">
            <h2 className="font-semibold text-white text-sm mb-4">Top Ministries</h2>
            <HorizontalBar data={ministryChartData} maxItems={5} color="#6366f1" />
          </div>
          <div className="glass rounded-xl p-5">
            <h2 className="font-semibold text-white text-sm mb-4">By Method</h2>
            <DonutChart data={methodChartData} size={140} />
          </div>
        </div>
      </div>

      {/* Featured */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        <FeatureCard icon={ShieldAlert} color="red" title="Cartel Detector" desc="Find bidding rings — companies colluding or taking turns" onClick={() => onNavigate('cartel')} />
        <FeatureCard icon={AlertTriangle} color="amber" title="Anomaly Detector" desc="AI red-flag scanner — suspicious patterns in awards" onClick={() => onNavigate('anomalies')} />
        <FeatureCard icon={Network} color="emerald" title="Ownership Network" desc="Cross-reference beneficial owners for hidden connections" onClick={() => onNavigate('ownership')} />
      </div>

      {/* Deep Intelligence */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        <FeatureCard icon={Gauge} color="red" title="Risk Score" desc="Composite 0-100 corruption risk for any contractor or PE" onClick={() => onNavigate('risk-score')} />
        <FeatureCard icon={Fingerprint} color="amber" title="Contractor DNA" desc="Behavioral fingerprint — geography, sector, size, loyalty" onClick={() => onNavigate('dna')} />
        <FeatureCard icon={Share2} color="emerald" title="Network Graph" desc="Interactive relationship map of contractors, PEs & districts" onClick={() => onNavigate('network')} />
      </div>

      {/* Authenticated Deep Data */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Lock size={14} className="text-red-400" />
          <h2 className="text-sm font-semibold text-red-400">Authenticated Deep Data</h2>
          <span className="text-[10px] text-slate-500">— Hidden fields only visible to logged-in users</span>
        </div>
        <div className="grid md:grid-cols-3 gap-3">
          <FeatureCard icon={Scan} color="red" title="Deep Awards" desc="Full 25-field award data: officer names, project codes, signing dates" onClick={() => onNavigate('deep-awards')} />
          <FeatureCard icon={FolderSearch} color="amber" title="Project Tracker" desc="Track government projects — budget, contractors, completion dates" onClick={() => onNavigate('projects')} />
          <FeatureCard icon={UserCheck} color="red" title="Officer Tracker" desc="Which officers award to which contractors — favoritism detection" onClick={() => onNavigate('officers')} />
        </div>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <ToolCard icon={SearchCode} label="Universal Search" color="blue" onClick={() => onNavigate('search')} />
        <ToolCard icon={Target} label="Bid Predictor" color="cyan" onClick={() => onNavigate('bid-predict')} />
        <ToolCard icon={PieChart} label="Market Share" color="purple" onClick={() => onNavigate('market-share')} />
        <ToolCard icon={Bell} label="Tender Alerts" color="blue" onClick={() => onNavigate('alerts')} />
        <ToolCard icon={Building2} label="PE Scoreboard" color="purple" onClick={() => onNavigate('pe-score')} />
        <ToolCard icon={Landmark} label="Ministry Spend" color="purple" onClick={() => onNavigate('ministry')} />
        <ToolCard icon={Layers} label="Method Analysis" color="cyan" onClick={() => onNavigate('methods')} />
        <ToolCard icon={CalendarRange} label="Seasonal Intel" color="cyan" onClick={() => onNavigate('seasonal')} />
        <ToolCard icon={LineChart} label="Growth Tracker" color="cyan" onClick={() => onNavigate('growth')} />
        <ToolCard icon={TrendingUp} label="Price Trends" color="cyan" onClick={() => onNavigate('trends')} />
        <ToolCard icon={Map} label="District Map" color="blue" onClick={() => onNavigate('heatmap')} />
        <ToolCard icon={Trophy} label="Win Rate" color="purple" onClick={() => onNavigate('winrate')} />
        <ToolCard icon={Swords} label="Rivalry Map" color="purple" onClick={() => onNavigate('rivalry')} />
        <ToolCard icon={GitCompare} label="Compare Mode" color="blue" onClick={() => onNavigate('vs')} />
        <ToolCard icon={Clock} label="Tender Timeline" color="cyan" onClick={() => onNavigate('timeline')} />
        <ToolCard icon={Star} label="Watchlist" color="blue" onClick={() => onNavigate('watchlist')} />
        <ToolCard icon={Printer} label="PDF Report" color="slate" onClick={() => onNavigate('report')} />
        <ToolCard icon={Lock} label="Budget Plans" color="cyan" onClick={() => onNavigate('plans')} />
        <ToolCard icon={Scale} label="Budget vs Actual" color="cyan" onClick={() => onNavigate('compare')} />
        <ToolCard icon={ScrollText} label="eExperience" color="slate" onClick={() => onNavigate('ecms')} />
        <ToolCard icon={Ban} label="Blacklist" color="red" onClick={() => onNavigate('blacklist')} />
        <ToolCard icon={DollarSign} label="Rate Suggester" color="slate" onClick={() => onNavigate('rate')} />
        <ToolCard icon={BarChart3} label="Bid Gap" color="cyan" onClick={() => onNavigate('bid-gap')} />
        <ToolCard icon={Link2} label="PE Dependency" color="purple" onClick={() => onNavigate('pe-dependency')} />
        <ToolCard icon={Calculator} label="SLT Calculator" color="slate" onClick={() => onNavigate('slt')} />
      </div>

      {/* Latest Tenders */}
      <div className="glass rounded-xl p-5">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-white text-sm">Latest Tenders</h2>
          <button onClick={() => onNavigate('tenders')} className="text-xs text-brand-500 hover:underline flex items-center gap-1">View all <ArrowRight size={12} /></button>
        </div>
        <div className="space-y-1.5">
          {tenders.slice(0, 5).map((t, i) => (
            <div key={i} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-800/40 cursor-pointer transition-colors" onClick={() => onViewTender(t)}>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-200 truncate">{t.description}</p>
                <p className="text-xs text-slate-500">{t.ministry?.replace('Ministry of ', '')}</p>
              </div>
              <div className="flex items-center gap-2 text-xs shrink-0">
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${t.status === 'Live' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>{t.status}</span>
                <span className="text-slate-500">{t.closingDate}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function MetricCard({ label, value, icon: Icon, color, sub, onClick }) {
  const c = {
    emerald: 'border-emerald-500/20 text-emerald-400',
    amber: 'border-amber-500/20 text-amber-400',
    blue: 'border-blue-500/20 text-blue-400',
    purple: 'border-purple-500/20 text-purple-400',
  }
  return (
    <div className={`rounded-xl p-3.5 bg-slate-800/50 border ${c[color]} ${onClick ? 'cursor-pointer hover:bg-slate-800/80 transition-colors' : ''}`} onClick={onClick}>
      <div className="flex items-center gap-2 mb-1.5">
        <Icon size={14} className="text-slate-500" />
        <p className="text-[11px] text-slate-400">{label}</p>
      </div>
      <p className="text-xl font-bold">{value}</p>
      {sub && <p className="text-[10px] text-slate-500 mt-0.5">{sub}</p>}
    </div>
  )
}

function FeatureCard({ icon: Icon, color, title, desc, onClick }) {
  const border = { emerald: 'border-emerald-500/20 hover:border-emerald-500/40', amber: 'border-amber-500/20 hover:border-amber-500/40', red: 'border-red-500/20 hover:border-red-500/40' }
  const text = { emerald: 'text-emerald-400', amber: 'text-amber-400', red: 'text-red-400' }
  return (
    <div className={`glass rounded-xl p-4 cursor-pointer transition-colors border ${border[color]}`} onClick={onClick}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg bg-slate-800/80 ${text[color]}`}><Icon size={20} /></div>
        <div>
          <h3 className={`font-semibold text-sm ${text[color]}`}>{title}</h3>
          <p className="text-slate-400 text-xs mt-0.5">{desc}</p>
        </div>
      </div>
    </div>
  )
}

function ToolCard({ icon: Icon, label, color, onClick }) {
  const c = {
    cyan: 'border-cyan-500/15 hover:border-cyan-500/30 text-cyan-400',
    blue: 'border-blue-500/15 hover:border-blue-500/30 text-blue-400',
    purple: 'border-purple-500/15 hover:border-purple-500/30 text-purple-400',
    red: 'border-red-500/15 hover:border-red-500/30 text-red-400',
    slate: 'border-slate-700/50 hover:border-slate-600/50 text-slate-300',
  }
  return (
    <div className={`rounded-xl p-3.5 bg-slate-800/30 border cursor-pointer transition-colors ${c[color]}`} onClick={onClick}>
      <Icon size={18} className="mb-1.5" />
      <p className="text-xs font-medium">{label}</p>
    </div>
  )
}
