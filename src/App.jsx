import React, { useState } from 'react'
import Dashboard from './components/Dashboard'
import TenderTable from './components/TenderTable'
import AwardTable from './components/AwardTable'
import TenderDetail from './components/TenderDetail'
import SLTCalculator from './components/SLTCalculator'
import RateSuggester from './components/RateSuggester'
import WinnerPredictor from './components/WinnerPredictor'
import LoginPanel from './components/LoginPanel'
import Sidebar from './components/Sidebar'
import { useSession } from './hooks/useSession'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [selectedTender, setSelectedTender] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const { session, login, logout, setSessionId, loading: authLoading, error: authError, isLoggedIn } = useSession()

  function viewTenderDetail(tender) {
    setSelectedTender(tender)
    setPage('detail')
  }

  function renderPage() {
    switch (page) {
      case 'dashboard':
        return <Dashboard onViewTender={viewTenderDetail} onNavigate={setPage} />
      case 'tenders':
        return <TenderTable onSelect={viewTenderDetail} />
      case 'awards':
        return <AwardTable onSelect={viewTenderDetail} />
      case 'slt':
        return <SLTCalculator />
      case 'rate':
        return <RateSuggester />
      case 'predict':
        return <WinnerPredictor />
      case 'detail':
        return <TenderDetail tender={selectedTender} onBack={() => setPage('tenders')} session={session} />
      default:
        return <Dashboard onViewTender={viewTenderDetail} onNavigate={setPage} />
    }
  }

  return (
    <div className="min-h-screen flex">
      <Sidebar
        currentPage={page}
        onNavigate={setPage}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        isLoggedIn={isLoggedIn}
      />
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'}`}>
        <div className="p-6 max-w-[1400px] mx-auto">
          {!isLoggedIn && page === 'dashboard' && (
            <div className="mb-6">
              <LoginPanel
                session={session}
                onLogin={login}
                onSetSession={setSessionId}
                onLogout={logout}
                loading={authLoading}
                error={authError}
              />
            </div>
          )}
          {isLoggedIn && (
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-xs text-emerald-400">e-GP Authenticated — bid data & estimated costs available</span>
              </div>
              <button onClick={logout} className="text-xs text-slate-500 hover:text-red-400">Disconnect</button>
            </div>
          )}
          {renderPage()}
        </div>
      </main>
    </div>
  )
}
