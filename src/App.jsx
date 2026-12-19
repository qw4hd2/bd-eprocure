import React, { useState } from 'react'
import Dashboard from './components/Dashboard'
import TenderTable from './components/TenderTable'
import AwardTable from './components/AwardTable'
import TenderDetail from './components/TenderDetail'
import SLTCalculator from './components/SLTCalculator'
import RateSuggester from './components/RateSuggester'
import ContractorIntel from './components/ContractorIntel'
import ProcurementPlans from './components/ProcurementPlans'
import ContractorTracker from './components/ContractorTracker'
import BudgetVsActual from './components/BudgetVsActual'
import Sidebar from './components/Sidebar'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [selectedTender, setSelectedTender] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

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
      case 'intel':
        return <ContractorIntel />
      case 'plans':
        return <ProcurementPlans />
      case 'ecms':
        return <ContractorTracker />
      case 'compare':
        return <BudgetVsActual />
      case 'detail':
        return <TenderDetail tender={selectedTender} onBack={() => setPage('tenders')} />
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
      />
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'}`}>
        <div className="p-6 max-w-[1400px] mx-auto">
          {renderPage()}
        </div>
      </main>
    </div>
  )
}
