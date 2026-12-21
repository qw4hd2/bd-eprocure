import React from 'react'

const NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: '📊' },
  { key: 'tenders', label: 'Live Tenders', icon: '📋' },
  { key: 'awards', label: 'Contract Awards', icon: '🏆' },
  { key: 'slt', label: 'SLT Calculator', icon: '🧮' },
  { key: 'rate', label: 'Rate Suggester', icon: '💡' },
  { key: 'predict', label: 'Winner Predictor', icon: '🔮' },
]

export default function Sidebar({ currentPage, onNavigate, isOpen, onToggle, isLoggedIn }) {
  return (
    <aside className={`fixed top-0 left-0 h-screen glass z-50 flex flex-col transition-all duration-300 ${isOpen ? 'w-64' : 'w-16'}`}>
      <div className="p-4 flex items-center gap-3 border-b border-slate-700/50">
        <button onClick={onToggle} className="text-xl hover:scale-110 transition-transform">
          {isOpen ? '◀' : '▶'}
        </button>
        {isOpen && (
          <div>
            <h1 className="font-bold text-brand-500 text-sm">BD e-Procure</h1>
            <p className="text-[10px] text-slate-400">Live Intelligence Platform</p>
          </div>
        )}
      </div>

      <nav className="flex-1 p-2 space-y-1">
        {NAV.map(item => (
          <button
            key={item.key}
            onClick={() => onNavigate(item.key)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
              currentPage === item.key
                ? 'bg-brand-500/20 text-brand-500 font-medium'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'
            }`}
          >
            <span className="text-lg">{item.icon}</span>
            {isOpen && <span>{item.label}</span>}
          </button>
        ))}
      </nav>

      {isOpen && (
        <div className="p-4 border-t border-slate-700/50 text-[11px] text-slate-500 space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live from eprocure.gov.bd
          </div>
          {isLoggedIn ? (
            <div className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Authenticated — full data
            </div>
          ) : (
            <div className="text-amber-500/60">Public data only</div>
          )}
        </div>
      )}
    </aside>
  )
}
