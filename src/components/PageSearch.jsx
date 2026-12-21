import React, { useState, useEffect, useRef } from 'react'
import { Search, X, ChevronDown, ChevronUp } from 'lucide-react'

const PROC_METHODS = [
  { value: '', label: 'All Methods' },
  { value: 'OTM', label: 'OTM — Open Tendering' },
  { value: 'LTM', label: 'LTM — Limited Tendering' },
  { value: 'DPM', label: 'DPM — Direct Procurement' },
  { value: 'RFQL', label: 'RFQL — Request for Quotation' },
  { value: 'RFP', label: 'RFP — Request for Proposal' },
]

const BUDGET_TYPES = [
  { value: '', label: 'All Budgets' },
  { value: 'GOB', label: 'GOB — Government' },
  { value: 'DP', label: 'DP — Development Partner' },
  { value: 'OWN', label: 'Own Fund' },
  { value: 'REVENUE', label: 'Revenue' },
]

const PROC_NATURES = [
  { value: '', label: 'All Types' },
  { value: 'Goods', label: 'Goods' },
  { value: 'Works', label: 'Works' },
  { value: 'Services', label: 'Services' },
]

const VALUE_RANGES = [
  { value: '', label: 'Any Value' },
  { value: '0-10', label: 'Under ৳10 Lakh' },
  { value: '10-50', label: '৳10–50 Lakh' },
  { value: '50-100', label: '৳50 Lakh–1 Cr' },
  { value: '100-500', label: '৳1–5 Crore' },
  { value: '500-1000', label: '৳5–10 Crore' },
  { value: '1000-99999', label: '৳10 Crore+' },
]

const SORT_OPTIONS = {
  tenders: [
    { value: 'newest', label: 'Newest First' },
    { value: 'closing', label: 'Closing Soonest' },
    { value: 'alpha', label: 'A → Z' },
  ],
  awards: [
    { value: 'newest', label: 'Newest First' },
    { value: 'value-desc', label: 'Highest Value' },
    { value: 'value-asc', label: 'Lowest Value' },
    { value: 'alpha', label: 'A → Z' },
  ],
  default: [
    { value: 'relevance', label: 'Most Relevant' },
    { value: 'newest', label: 'Newest First' },
  ],
}

export default function PageSearch({
  keyword = '',
  onKeywordChange,
  onSearch,
  placeholder = 'Search...',
  filters = [],
  filterValues = {},
  onFilterChange,
  sortType,
  sortValue,
  onSortChange,
  resultCount,
  loading,
  children,
}) {
  const [showFilters, setShowFilters] = useState(false)
  const [districts, setDistricts] = useState([])
  const inputRef = useRef(null)

  useEffect(() => {
    if (filters.includes('district')) {
      fetch('/api/districts').then(r => r.json()).then(d => setDistricts(d.districts || [])).catch(() => {})
    }
  }, [filters.includes('district')])

  const hasActiveFilters = Object.values(filterValues).some(v => v && v !== '')

  function handleSubmit(e) {
    e.preventDefault()
    onSearch?.()
  }

  function clearAll() {
    onKeywordChange?.('')
    if (onFilterChange) {
      filters.forEach(f => onFilterChange(f, ''))
    }
    onSearch?.()
  }

  function renderFilter(type) {
    const val = filterValues[type] || ''
    const change = v => onFilterChange?.(type, v)

    switch (type) {
      case 'district':
        return (
          <select key={type} value={val} onChange={e => change(e.target.value)}
            className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[140px]">
            <option value="">All Districts</option>
            {districts.map(d => <option key={d.value} value={d.label}>{d.label}</option>)}
          </select>
        )
      case 'method':
        return (
          <select key={type} value={val} onChange={e => change(e.target.value)}
            className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[140px]">
            {PROC_METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        )
      case 'nature':
        return (
          <select key={type} value={val} onChange={e => change(e.target.value)}
            className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[120px]">
            {PROC_NATURES.map(n => <option key={n.value} value={n.value}>{n.label}</option>)}
          </select>
        )
      case 'budget':
        return (
          <select key={type} value={val} onChange={e => change(e.target.value)}
            className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[130px]">
            {BUDGET_TYPES.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
        )
      case 'value':
        return (
          <select key={type} value={val} onChange={e => change(e.target.value)}
            className="bg-slate-800/80 text-white border border-slate-600/50 rounded-lg px-3 py-2 text-xs min-w-[130px]">
            {VALUE_RANGES.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
          </select>
        )
      default:
        return null
    }
  }

  const sortOpts = SORT_OPTIONS[sortType] || SORT_OPTIONS.default

  return (
    <div className="space-y-3">
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            ref={inputRef}
            type="text"
            value={keyword}
            onChange={e => onKeywordChange?.(e.target.value)}
            placeholder={placeholder}
            className="w-full pl-9 pr-8 py-2 bg-slate-800/60 border border-slate-700/50 rounded-lg text-sm text-white placeholder-slate-500 focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 outline-none transition-colors"
          />
          {keyword && (
            <button type="button" onClick={() => { onKeywordChange?.(''); inputRef.current?.focus() }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
              <X size={14} />
            </button>
          )}
        </div>

        <button type="submit" className="px-4 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 transition-colors">
          Search
        </button>

        {filters.length > 0 && (
          <button type="button" onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs transition-colors ${
              hasActiveFilters ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'bg-slate-800/60 text-slate-400 border border-slate-700/50 hover:text-white'
            }`}>
            {showFilters ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            Filters {hasActiveFilters && `(${Object.values(filterValues).filter(v => v).length})`}
          </button>
        )}

        {sortType && onSortChange && (
          <select value={sortValue || sortOpts[0]?.value} onChange={e => onSortChange(e.target.value)}
            className="bg-slate-800/60 text-slate-300 border border-slate-700/50 rounded-lg px-2.5 py-2 text-xs">
            {sortOpts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        )}

        {(keyword || hasActiveFilters) && (
          <button type="button" onClick={clearAll} className="text-xs text-slate-500 hover:text-red-400 transition-colors">
            Clear all
          </button>
        )}

        {resultCount != null && (
          <span className="text-xs text-slate-500 ml-auto">
            {loading ? <span className="animate-pulse text-brand-400">searching...</span> : `${resultCount.toLocaleString()} results`}
          </span>
        )}
      </form>

      {showFilters && filters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-1 py-2 border-t border-slate-700/30">
          {filters.map(f => renderFilter(f))}
          {children}
        </div>
      )}
    </div>
  )
}

export { PROC_METHODS, BUDGET_TYPES, PROC_NATURES, VALUE_RANGES }
