import React from 'react'
import {
  LayoutDashboard, Bell, FileText, Award, Lock, Scale, TrendingUp,
  Map, Trophy, ScrollText, DollarSign, Search, Calculator, Ban,
  Network, AlertTriangle, Clock, Swords, ShieldAlert, Building2,
  CalendarRange, LineChart, Landmark, Target, PieChart, Layers,
  SearchCode, Star, GitCompare, Printer, Gauge, Share2, BarChart3,
  Fingerprint, Link2, FolderSearch, UserCheck, Scan,
  ChevronLeft, ChevronRight, Radio, Radar, Filter, Microscope, Timer
} from 'lucide-react'

const NAV = [
  { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { key: 'radar', label: 'Upcoming Radar', Icon: Radar, isNew: true, isDeep: true },
  { key: 'closing', label: 'Closing Soon', Icon: Timer, isNew: true, isDeep: true },
  { key: 'adv-search', label: 'Advanced Search', Icon: Filter, isNew: true, isDeep: true },
  { key: 'xray', label: 'Company X-Ray', Icon: Microscope, isNew: true, isDeep: true },
  { key: 'search', label: 'Universal Search', Icon: SearchCode, isNew: true },
  { key: 'alerts', label: 'Tender Alerts', Icon: Bell },
  { key: 'anomalies', label: 'Anomaly Scan', Icon: AlertTriangle, isNew: true },
  { key: 'cartel', label: 'Cartel Detector', Icon: ShieldAlert, isNew: true },
  { key: 'tenders', label: 'Live Tenders', Icon: FileText },
  { key: 'awards', label: 'Contract Awards', Icon: Award },
  { key: 'bid-predict', label: 'Bid Predictor', Icon: Target, isNew: true },
  { key: 'market-share', label: 'Market Share', Icon: PieChart, isNew: true },
  { key: 'pe-score', label: 'PE Scoreboard', Icon: Building2, isNew: true },
  { key: 'ministry', label: 'Ministry Spend', Icon: Landmark, isNew: true },
  { key: 'methods', label: 'Method Analysis', Icon: Layers, isNew: true },
  { key: 'plans', label: 'Budget Plans', Icon: Lock },
  { key: 'compare', label: 'Budget vs Actual', Icon: Scale },
  { key: 'trends', label: 'Price Trends', Icon: TrendingUp },
  { key: 'heatmap', label: 'District Map', Icon: Map },
  { key: 'seasonal', label: 'Seasonal Intel', Icon: CalendarRange, isNew: true },
  { key: 'winrate', label: 'Win Rate', Icon: Trophy },
  { key: 'growth', label: 'Growth Tracker', Icon: LineChart, isNew: true },
  { key: 'ownership', label: 'Owner Network', Icon: Network, isNew: true },
  { key: 'rivalry', label: 'Rivalry Map', Icon: Swords, isNew: true },
  { key: 'vs', label: 'Compare Mode', Icon: GitCompare, isNew: true },
  { key: 'timeline', label: 'Tender Timeline', Icon: Clock, isNew: true },
  { key: 'watchlist', label: 'Watchlist', Icon: Star, isNew: true },
  { key: 'report', label: 'Report Generator', Icon: Printer, isNew: true },
  { key: 'risk-score', label: 'Risk Score', Icon: Gauge, isNew: true },
  { key: 'network', label: 'Network Graph', Icon: Share2, isNew: true },
  { key: 'bid-gap', label: 'Bid Gap Analysis', Icon: BarChart3, isNew: true },
  { key: 'dna', label: 'Contractor DNA', Icon: Fingerprint, isNew: true },
  { key: 'pe-dependency', label: 'PE Dependency', Icon: Link2, isNew: true },
  { key: 'deep-awards', label: 'Deep Awards', Icon: Scan, isNew: true, isDeep: true },
  { key: 'projects', label: 'Project Tracker', Icon: FolderSearch, isNew: true, isDeep: true },
  { key: 'officers', label: 'Officer Tracker', Icon: UserCheck, isNew: true, isDeep: true },
  { key: 'ecms', label: 'eExperience', Icon: ScrollText },
  { key: 'blacklist', label: 'Blacklist', Icon: Ban, isNew: true, isDeep: true },
  { key: 'rate', label: 'Rate Suggester', Icon: DollarSign },
  { key: 'intel', label: 'Contractor Intel', Icon: Search },
  { key: 'slt', label: 'SLT Calculator', Icon: Calculator },
]

export default function Sidebar({ currentPage, onNavigate, isOpen, onToggle }) {
  return (
    <aside className={`fixed top-0 left-0 h-screen z-50 flex flex-col transition-all duration-300 bg-slate-900/95 backdrop-blur-xl border-r border-slate-700/50 ${isOpen ? 'w-60' : 'w-[60px]'}`}>
      <div className={`h-14 flex items-center border-b border-slate-700/50 ${isOpen ? 'px-4 gap-3' : 'justify-center'}`}>
        {isOpen && (
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-white text-sm tracking-tight">BD e-Procure</h1>
            <p className="text-[10px] text-slate-500 leading-none">Intelligence Platform</p>
          </div>
        )}
        <button onClick={onToggle} className="p-1.5 rounded-md hover:bg-slate-700/50 text-slate-400 hover:text-white transition-colors">
          {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      <nav className="flex-1 py-2 px-1.5 space-y-0.5 overflow-y-auto scrollbar-thin">
        {NAV.map(({ key, label, Icon, isNew, isDeep }) => {
          const active = currentPage === key
          return (
            <button
              key={key}
              onClick={() => onNavigate(key)}
              title={!isOpen ? label : undefined}
              className={`w-full flex items-center gap-2.5 rounded-md text-[13px] transition-all ${
                isOpen ? 'px-2.5 py-2' : 'justify-center py-2.5'
              } ${
                active
                  ? 'bg-brand-500/15 text-brand-400 font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon size={17} strokeWidth={active ? 2 : 1.5} className="shrink-0" />
              {isOpen && <span className="truncate">{label}</span>}
              {isOpen && isDeep && <span className="ml-auto px-1.5 py-0.5 bg-red-500/20 text-red-400 rounded text-[9px] font-bold shrink-0">DEEP</span>}
              {isOpen && isNew && !isDeep && <span className="ml-auto px-1.5 py-0.5 bg-brand-500/20 text-brand-400 rounded text-[9px] font-bold shrink-0">NEW</span>}
            </button>
          )
        })}
      </nav>

      <div className={`border-t border-slate-700/50 py-3 ${isOpen ? 'px-4' : 'px-2'}`}>
        <div className="flex items-center gap-1.5">
          <Radio size={10} className="text-emerald-500 animate-pulse" />
          {isOpen ? (
            <span className="text-[10px] text-slate-500">Live from eprocure.gov.bd</span>
          ) : null}
        </div>
      </div>
    </aside>
  )
}
