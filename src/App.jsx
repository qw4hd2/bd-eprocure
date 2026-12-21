import React, { useState } from 'react'
import LoginPanel from './components/LoginPanel'
import { useSession } from './hooks/useSession'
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
import WinRateCalc from './components/WinRateCalc'
import PriceTrends from './components/PriceTrends'
import DistrictHeatmap from './components/DistrictHeatmap'
import TenderAlerts from './components/TenderAlerts'
import DebarmentList from './components/DebarmentList'
import OwnershipNetwork from './components/OwnershipNetwork'
import AnomalyDetector from './components/AnomalyDetector'
import TenderTimeline from './components/TenderTimeline'
import RivalryMap from './components/RivalryMap'
import CartelDetector from './components/CartelDetector'
import PEScoreboard from './components/PEScoreboard'
import SeasonalIntel from './components/SeasonalIntel'
import ContractorGrowth from './components/ContractorGrowth'
import MinistrySpending from './components/MinistrySpending'
import BidPredictor from './components/BidPredictor'
import MarketShare from './components/MarketShare'
import MethodBreakdown from './components/MethodBreakdown'
import UniversalSearch from './components/UniversalSearch'
import Watchlist from './components/Watchlist'
import CompareMode from './components/CompareMode'
import ReportGenerator from './components/ReportGenerator'
import RiskScore from './components/RiskScore'
import NetworkGraph from './components/NetworkGraph'
import BidGap from './components/BidGap'
import ContractorDNA from './components/ContractorDNA'
import PEDependency from './components/PEDependency'
import ProjectTracker from './components/ProjectTracker'
import OfficerTracker from './components/OfficerTracker'
import DeepAwards from './components/DeepAwards'
import UpcomingRadar from './components/UpcomingRadar'
import AdvancedSearch from './components/AdvancedSearch'
import CompanyXray from './components/CompanyXray'
import ClosingSoon from './components/ClosingSoon'
import Sidebar from './components/Sidebar'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [selectedTender, setSelectedTender] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [globalKeyword, setGlobalKeyword] = useState('')
  const { session, login, logout, setSessionId, loading: authLoading, error: authError, isLoggedIn } = useSession()

  function handleGlobalSearch(query, targetPage) {
    setGlobalKeyword(query)
  }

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
      case 'winrate':
        return <WinRateCalc />
      case 'trends':
        return <PriceTrends />
      case 'heatmap':
        return <DistrictHeatmap />
      case 'alerts':
        return <TenderAlerts />
      case 'blacklist':
        return <DebarmentList />
      case 'ownership':
        return <OwnershipNetwork />
      case 'anomalies':
        return <AnomalyDetector />
      case 'timeline':
        return <TenderTimeline />
      case 'rivalry':
        return <RivalryMap />
      case 'cartel':
        return <CartelDetector />
      case 'pe-score':
        return <PEScoreboard />
      case 'seasonal':
        return <SeasonalIntel />
      case 'growth':
        return <ContractorGrowth />
      case 'ministry':
        return <MinistrySpending />
      case 'bid-predict':
        return <BidPredictor />
      case 'market-share':
        return <MarketShare />
      case 'methods':
        return <MethodBreakdown />
      case 'search':
        return <UniversalSearch onNavigate={setPage} />
      case 'watchlist':
        return <Watchlist onNavigate={setPage} />
      case 'vs':
        return <CompareMode />
      case 'report':
        return <ReportGenerator />
      case 'risk-score':
        return <RiskScore />
      case 'network':
        return <NetworkGraph />
      case 'bid-gap':
        return <BidGap />
      case 'dna':
        return <ContractorDNA />
      case 'pe-dependency':
        return <PEDependency />
      case 'projects':
        return <ProjectTracker />
      case 'officers':
        return <OfficerTracker />
      case 'deep-awards':
        return <DeepAwards />
      case 'radar':
        return <UpcomingRadar />
      case 'adv-search':
        return <AdvancedSearch onViewTender={viewTenderDetail} />
      case 'xray':
        return <CompanyXray />
      case 'closing':
        return <ClosingSoon onViewTender={viewTenderDetail} />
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
        onGlobalSearch={handleGlobalSearch}
      />
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-60' : 'ml-[60px]'}`}>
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
