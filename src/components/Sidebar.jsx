import React, { useState, useRef, useEffect } from 'react'
import {
  LayoutDashboard, Bell, FileText, Award, Lock, Scale, TrendingUp,
  Map, Trophy, ScrollText, DollarSign, Search, Calculator, Ban,
  Network, AlertTriangle, Clock, Swords, ShieldAlert, Building2,
  CalendarRange, LineChart, Landmark, Target, PieChart, Layers,
  SearchCode, Star, GitCompare, Printer, Gauge, Share2, BarChart3,
  Fingerprint, Link2, FolderSearch, UserCheck, Scan,
  ChevronLeft, ChevronRight, ChevronDown, Radio, Radar, Filter, Microscope, Timer, X,
  Compass, Users, ShieldCheck, Eye, Wrench
} from 'lucide-react'

const NAV_ITEMS = {
  dashboard: { label: 'Dashboard', Icon: LayoutDashboard },
  radar: { label: 'Upcoming Radar', Icon: Radar, isDeep: true },
  closing: { label: 'Closing Soon', Icon: Timer, isDeep: true },
  'adv-search': { label: 'Advanced Search', Icon: Filter, isDeep: true },
  search: { label: 'Universal Search', Icon: SearchCode },
  tenders: { label: 'Live Tenders', Icon: FileText },
  awards: { label: 'Contract Awards', Icon: Award },
  'deep-awards': { label: 'Deep Awards', Icon: Scan, isDeep: true },
  'bid-predict': { label: 'Bid Predictor', Icon: Target },
  'market-share': { label: 'Market Share', Icon: PieChart },
  compare: { label: 'Budget vs Actual', Icon: Scale },
  trends: { label: 'Price Trends', Icon: TrendingUp },
  methods: { label: 'Method Analysis', Icon: Layers },
  'bid-gap': { label: 'Bid Gap Analysis', Icon: BarChart3 },
  seasonal: { label: 'Seasonal Intel', Icon: CalendarRange },
  intel: { label: 'Contractor Intel', Icon: Search },
  dna: { label: 'Contractor DNA', Icon: Fingerprint },
  xray: { label: 'Company X-Ray', Icon: Microscope, isDeep: true },
  'pe-score': { label: 'PE Scoreboard', Icon: Building2 },
  'pe-dependency': { label: 'PE Dependency', Icon: Link2 },
  growth: { label: 'Growth Tracker', Icon: LineChart },
  anomalies: { label: 'Anomaly Scan', Icon: AlertTriangle },
  cartel: { label: 'Cartel Detector', Icon: ShieldAlert },
  ownership: { label: 'Owner Network', Icon: Network },
  'risk-score': { label: 'Risk Score', Icon: Gauge },
  network: { label: 'Network Graph', Icon: Share2 },
  rivalry: { label: 'Rivalry Map', Icon: Swords },
  officers: { label: 'Officer Tracker', Icon: UserCheck, isDeep: true },
  alerts: { label: 'Tender Alerts', Icon: Bell },
  watchlist: { label: 'Watchlist', Icon: Star },
  projects: { label: 'Project Tracker', Icon: FolderSearch, isDeep: true },
  winrate: { label: 'Win Rate', Icon: Trophy },
  vs: { label: 'Compare Mode', Icon: GitCompare },
  timeline: { label: 'Tender Timeline', Icon: Clock },
  plans: { label: 'Budget Plans', Icon: Lock },
  slt: { label: 'SLT Calculator', Icon: Calculator },
  rate: { label: 'Rate Suggester', Icon: DollarSign },
  report: { label: 'Report Generator', Icon: Printer },
  blacklist: { label: 'Blacklist', Icon: Ban, isDeep: true },
  ecms: { label: 'eExperience', Icon: ScrollText },
  ministry: { label: 'Ministry Spend', Icon: Landmark },
  heatmap: { label: 'District Map', Icon: Map },
}

const SECTIONS = [
  { id: 'discovery', label: 'Discovery', Icon: Compass, keys: ['radar', 'closing', 'adv-search', 'search'] },
  { id: 'tenders', label: 'Tenders & Awards', Icon: FileText, keys: ['tenders', 'awards', 'deep-awards'] },
  { id: 'analysis', label: 'Analysis', Icon: BarChart3, keys: ['bid-predict', 'market-share', 'compare', 'trends', 'methods', 'bid-gap', 'seasonal'] },
  { id: 'entities', label: 'Entities', Icon: Users, keys: ['intel', 'dna', 'xray', 'pe-score', 'pe-dependency', 'growth'] },
  { id: 'intelligence', label: 'Intelligence', Icon: ShieldCheck, keys: ['anomalies', 'cartel', 'ownership', 'risk-score', 'network', 'rivalry', 'officers'] },
  { id: 'monitoring', label: 'Monitoring', Icon: Eye, keys: ['alerts', 'watchlist', 'projects'] },
  { id: 'tools', label: 'Tools', Icon: Wrench, keys: ['winrate', 'vs', 'timeline', 'plans', 'slt', 'rate', 'report', 'blacklist', 'ecms', 'ministry', 'heatmap'] },
]

const ALL_NAV = [{ key: 'dashboard', ...NAV_ITEMS.dashboard }]
SECTIONS.forEach(s => s.keys.forEach(k => { if (NAV_ITEMS[k]) ALL_NAV.push({ key: k, ...NAV_ITEMS[k] }) }))

export default function Sidebar({ currentPage, onNavigate, isOpen, onToggle, onGlobalSearch }) {
  const [query, setQuery] = useState('')
  const [showResults, setShowResults] = useState(false)
  const [collapsed, setCollapsed] = useState({})
  const inputRef = useRef(null)
  const wrapRef = useRef(null)

  useEffect(() => {
    function close(e) { if (wrapRef.current && !wrapRef.current.contains(e.target)) setShowResults(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const q = query.toLowerCase()
  const matched = q ? ALL_NAV.filter(n => n.label.toLowerCase().includes(q) || n.key.includes(q)) : []

  function go(key) {
    onNavigate(key)
    if (onGlobalSearch) onGlobalSearch(query, key)
    setShowResults(false)
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!query.trim()) return
    if (matched.length) {
      go(matched[0].key)
    } else {
      onNavigate('search')
      if (onGlobalSearch) onGlobalSearch(query, 'search')
      setShowResults(false)
    }
  }

  function toggleSection(id) {
    setCollapsed(c => ({ ...c, [id]: !c[id] }))
  }

  function renderItem(key) {
    const item = NAV_ITEMS[key]
    if (!item) return null
    const { label, Icon, isDeep } = item
    const active = currentPage === key

    return (
      <button
        key={key}
        onClick={() => onNavigate(key)}
        title={!isOpen ? label : undefined}
        className={`group w-full flex items-center gap-2.5 rounded-lg text-[13px] transition-all duration-150 ${
          isOpen ? 'px-2.5 py-[7px]' : 'justify-center py-2.5'
        } ${
          active
            ? 'bg-brand-500/10 text-brand-400 font-medium border-l-2 border-brand-500 -ml-px'
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-l-2 border-transparent -ml-px'
        }`}
      >
        <Icon size={16} strokeWidth={active ? 2 : 1.5} className={`shrink-0 transition-colors ${active ? 'text-brand-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
        {isOpen && <span className="truncate">{label}</span>}
        {isOpen && isDeep && <span className="ml-auto px-1 py-0.5 bg-red-500/10 text-red-400/80 rounded text-[8px] font-semibold shrink-0 tracking-wide">DEEP</span>}
      </button>
    )
  }

  return (
    <aside className={`fixed top-0 left-0 h-screen z-50 flex flex-col transition-all duration-300 bg-slate-900/95 backdrop-blur-xl border-r border-slate-700/40 ${isOpen ? 'w-64' : 'w-[60px]'}`}>
      {/* Header */}
      <div className={`h-14 flex items-center border-b border-slate-700/40 ${isOpen ? 'px-4 gap-3' : 'justify-center'}`}>
        {isOpen && (
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-white text-sm tracking-tight">BD e-Procure</h1>
            <p className="text-[10px] text-slate-500 leading-none mt-0.5">Intelligence Platform</p>
          </div>
        )}
        <button onClick={onToggle} className="p-1.5 rounded-lg hover:bg-slate-700/50 text-slate-400 hover:text-white transition-colors">
          {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {/* Global Search */}
      <div className={`border-b border-slate-700/40 ${isOpen ? 'px-3 py-2.5' : 'px-1.5 py-2.5'}`} ref={wrapRef}>
        {isOpen ? (
          <form onSubmit={handleSubmit} className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => { setQuery(e.target.value); setShowResults(true) }}
              onFocus={() => query && setShowResults(true)}
              placeholder="Search pages..."
              className="w-full pl-8 pr-7 py-1.5 bg-slate-800/60 border border-slate-700/50 rounded-lg text-xs text-white placeholder-slate-500 focus:border-brand-500/50 outline-none"
            />
            {query && (
              <button type="button" onClick={() => { setQuery(''); setShowResults(false); inputRef.current?.focus() }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"><X size={12} /></button>
            )}
            {showResults && query && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-slate-800 border border-slate-700/50 rounded-lg shadow-xl overflow-hidden z-50 max-h-64 overflow-y-auto">
                {matched.length > 0 ? matched.slice(0, 8).map(n => (
                  <button key={n.key} onClick={() => go(n.key)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors text-left">
                    <n.Icon size={14} className="shrink-0 text-slate-500" />
                    <span>{n.label}</span>
                    {n.isDeep && <span className="ml-auto text-[8px] text-red-400/80 font-semibold">DEEP</span>}
                  </button>
                )) : (
                  <button onClick={handleSubmit} className="w-full px-3 py-2.5 text-xs text-brand-400 hover:bg-slate-700/50 text-left">
                    Search "{query}" in Universal Search →
                  </button>
                )}
              </div>
            )}
          </form>
        ) : (
          <button onClick={() => { onToggle(); setTimeout(() => inputRef.current?.focus(), 300) }}
            title="Search" className="w-full flex justify-center p-1.5 rounded-lg hover:bg-slate-700/50 text-slate-400 hover:text-white transition-colors">
            <Search size={16} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-2 px-2 overflow-y-auto scrollbar-thin">
        {renderItem('dashboard')}

        {SECTIONS.map(section => {
          const hasActive = section.keys.includes(currentPage)
          const isCollapsed = collapsed[section.id] && !hasActive

          if (!isOpen) {
            return (
              <div key={section.id} className="mt-1">
                {section.keys.map(k => renderItem(k))}
              </div>
            )
          }

          return (
            <div key={section.id} className="mt-3">
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full flex items-center gap-2 px-2 py-1 group cursor-pointer"
              >
                <section.Icon size={11} className={`shrink-0 ${hasActive ? 'text-brand-500/70' : 'text-slate-600'}`} />
                <span className={`text-[10px] uppercase tracking-wider font-semibold select-none ${hasActive ? 'text-brand-500/70' : 'text-slate-600 group-hover:text-slate-400'} transition-colors`}>
                  {section.label}
                </span>
                <ChevronDown size={10} className={`ml-auto text-slate-600 group-hover:text-slate-400 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`} />
              </button>
              <div className={`space-y-0.5 mt-0.5 overflow-hidden transition-all duration-200 ${isCollapsed ? 'max-h-0 opacity-0' : 'max-h-[500px] opacity-100'}`}>
                {section.keys.map(k => renderItem(k))}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Footer */}
      <div className={`border-t border-slate-700/40 py-3 ${isOpen ? 'px-4' : 'px-2'}`}>
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          {isOpen && <span className="text-[10px] text-slate-500">Live from eprocure.gov.bd</span>}
        </div>
      </div>
    </aside>
  )
}
