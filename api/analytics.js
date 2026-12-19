import https from 'https'

const EGP_IP = '131.186.50.80'
const EGP_HOST = 'www.eprocure.gov.bd'

function fetchPOST(path, body) {
  const data = new URLSearchParams(body).toString()
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: EGP_IP, port: 443, path, method: 'POST', rejectUnauthorized: false,
      headers: { 'Host': EGP_HOST, 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(data), 'User-Agent': 'Mozilla/5.0' },
    }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => resolve(d)) })
    req.on('error', reject)
    req.write(data)
    req.end()
  })
}

function fetchGET(path) {
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: EGP_IP, port: 443, path, method: 'GET', rejectUnauthorized: false,
      headers: { 'Host': EGP_HOST, 'User-Agent': 'Mozilla/5.0' },
    }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => resolve(d)) })
    req.on('error', reject)
    req.end()
  })
}

function strip(s) { return s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() }

function parseDate(dateStr) {
  if (!dateStr) return null
  const m = dateStr.match(/(\d{1,2})-(\w{3})-(\d{4})/)
  if (!m) return null
  const months = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }
  return new Date(parseInt(m[3]), months[m[2]] || 0, parseInt(m[1]))
}

function parseAwardRows(html) {
  const awards = []
  const rowRe = /<tr\s+class='(bgColor-white|bgColor-Green)'>([\s\S]*?)<\/tr>/g
  let m
  while ((m = rowRe.exec(html)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/g
    let cm
    while ((cm = cellRe.exec(m[2])) !== null) cells.push(cm[1])
    if (cells.length < 8) continue
    const linkMatch = cells[2].match(/pkgLotId=(\d+)&tenderid=(\d+)/)
    awards.push({
      tenderId: linkMatch?.[2] || '',
      pkgLotId: linkMatch?.[1] || '',
      ministry: strip(cells[1]),
      description: strip(cells[2]).substring(0, 200),
      procuringEntity: strip(cells[3]),
      district: strip(cells[4]),
      awardDate: strip(cells[5]),
      winnerName: strip(cells[6]),
      contractValueCrore: parseFloat(strip(cells[7])) || 0,
    })
  }
  return awards
}

// === WIN RATE ===
async function handleWinRate(query) {
  const { contractor } = query
  if (!contractor) return { error: 'contractor name required' }

  const [awardsHtml, ecmsHtml] = await Promise.all([
    fetchPOST('/SearchNoaServlet', { keyword: contractor, pageNo: '1', size: '50' }),
    fetchPOST('/AdvSearcheCMSServlet', {
      action: 'geteCMSList', keyword: '', contractAwardTo: contractor,
      expCertNo: '', officeId: '', contractStartDtFrom: '', contractStartDtTo: '',
      contractEndDtFrom: '', contractEndDtTo: '', departmentId: '', tenderId: '',
      contractAmount: '', procurementMethod: '', procurementNature: '',
      contAwrdSearchOpt: '', exCertSearchOpt: '', exCertificateNo: '', tendererId: '',
      procType: '', pageNo: '1', size: '50',
    }),
  ])

  const allAwards = parseAwardRows(awardsHtml)
  const wins = allAwards.filter(a => a.winnerName.toLowerCase().includes(contractor.toLowerCase()))

  const contracts = []
  const ecmsRe = /<tr[^>]*class='bgColor[^']*'[^>]*>([\s\S]*?)<\/tr>/gi
  let m
  while ((m = ecmsRe.exec(ecmsHtml)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let cm
    while ((cm = cellRe.exec(m[1])) !== null) cells.push(cm[1])
    if (cells.length < 8) continue
    const sl = parseInt(strip(cells[0]))
    if (isNaN(sl)) continue
    const orgParts = strip(cells[1]).split(',').map(s => s.trim())
    const typeInfo = strip(cells[2]).split(',').map(s => s.trim())
    contracts.push({
      organization: orgParts[1] || orgParts[0] || '',
      nature: typeInfo[0] || '', method: typeInfo[2] || '',
      description: strip(cells[3]).substring(0, 200),
      amount: parseFloat(strip(cells[7])) || 0,
      status: cells[9] ? strip(cells[9]) : '',
    })
  }

  const districtMap = {}
  wins.forEach(w => { districtMap[w.district] = (districtMap[w.district] || 0) + 1 })
  const natureMap = {}
  contracts.forEach(c => { if (c.nature) natureMap[c.nature] = (natureMap[c.nature] || 0) + 1 })

  return {
    contractor, totalWins: wins.length, totalContracts: contracts.length,
    totalWinValue: wins.reduce((s, w) => s + w.contractValueCrore * 10000000, 0),
    totalContractValue: contracts.reduce((s, c) => s + c.amount, 0),
    ongoing: contracts.filter(c => c.status === 'Ongoing').length,
    completed: contracts.filter(c => c.status === 'Completed').length,
    winRate: contracts.length > 0 ? Math.round((wins.length / contracts.length) * 100) : 0,
    topDistricts: Object.entries(districtMap).sort((a, b) => b[1] - a[1]).slice(0, 10),
    sectorBreakdown: Object.entries(natureMap).sort((a, b) => b[1] - a[1]),
    recentWins: wins.slice(0, 10).map(w => ({ description: w.description, district: w.district, awardDate: w.awardDate, contractValueCrore: w.contractValueCrore })),
  }
}

// === PRICE TRENDS ===
async function handlePriceTrends(query) {
  const { keyword, pages = '3' } = query
  if (!keyword) return { error: 'keyword required' }
  const pageCount = Math.min(parseInt(pages) || 3, 5)
  const fetches = []
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)

  const awards = []
  for (const html of htmlPages) {
    for (const a of parseAwardRows(html)) {
      const date = parseDate(a.awardDate)
      awards.push({ ...a, date, year: date?.getFullYear(), month: date ? date.getMonth() + 1 : null, quarter: date ? `Q${Math.ceil((date.getMonth() + 1) / 3)}` : null, valueBDT: a.contractValueCrore * 10000000 })
    }
  }

  const byYear = {}, byQuarter = {}, byDistrict = {}
  for (const a of awards) {
    if (a.year) {
      const yk = String(a.year)
      if (!byYear[yk]) byYear[yk] = { count: 0, totalValue: 0, min: Infinity, max: 0 }
      byYear[yk].count++; byYear[yk].totalValue += a.valueBDT
      byYear[yk].min = Math.min(byYear[yk].min, a.valueBDT); byYear[yk].max = Math.max(byYear[yk].max, a.valueBDT)
    }
    if (a.year && a.quarter) {
      const qk = `${a.year}-${a.quarter}`
      if (!byQuarter[qk]) byQuarter[qk] = { count: 0, totalValue: 0 }
      byQuarter[qk].count++; byQuarter[qk].totalValue += a.valueBDT
    }
    if (a.district) {
      if (!byDistrict[a.district]) byDistrict[a.district] = { count: 0, totalValue: 0 }
      byDistrict[a.district].count++; byDistrict[a.district].totalValue += a.valueBDT
    }
  }
  for (const k of Object.keys(byYear)) { byYear[k].avgValue = byYear[k].totalValue / byYear[k].count; if (byYear[k].min === Infinity) byYear[k].min = 0 }

  const totalValue = awards.reduce((s, a) => s + a.valueBDT, 0)
  return {
    keyword, totalAwards: awards.length, totalValue, avgValue: awards.length > 0 ? totalValue / awards.length : 0,
    yearTrend: Object.entries(byYear).sort((a, b) => a[0].localeCompare(b[0])).map(([year, d]) => ({ year, ...d })),
    quarterTrend: Object.entries(byQuarter).sort((a, b) => a[0].localeCompare(b[0])).map(([quarter, d]) => ({ quarter, avg: d.totalValue / d.count, ...d })),
    districtRanking: Object.entries(byDistrict).sort((a, b) => b[1].totalValue - a[1].totalValue).slice(0, 20).map(([district, d]) => ({ district, ...d, avg: d.totalValue / d.count })),
    priceRange: { min: awards.length > 0 ? Math.min(...awards.map(a => a.valueBDT)) : 0, max: awards.length > 0 ? Math.max(...awards.map(a => a.valueBDT)) : 0 },
  }
}

// === DISTRICT SPEND ===
async function handleDistrictSpend(query) {
  const { keyword = '', pages = '3' } = query
  const pageCount = Math.min(parseInt(pages) || 3, 5)
  const fetches = []
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)

  const districtData = {}; let totalAwards = 0
  for (const html of htmlPages) {
    for (const a of parseAwardRows(html)) {
      if (!a.district) continue
      totalAwards++
      if (!districtData[a.district]) districtData[a.district] = { count: 0, totalValueBDT: 0, winners: {}, ministries: {} }
      const dd = districtData[a.district]
      dd.count++; dd.totalValueBDT += a.contractValueCrore * 10000000
      if (a.winnerName) dd.winners[a.winnerName] = (dd.winners[a.winnerName] || 0) + 1
      const ministry = a.ministry.split(',')[0]?.trim()
      if (ministry) dd.ministries[ministry] = (dd.ministries[ministry] || 0) + 1
    }
  }

  const totalSpend = Object.values(districtData).reduce((s, d) => s + d.totalValueBDT, 0)
  const maxSpend = Math.max(...Object.values(districtData).map(d => d.totalValueBDT), 0)
  const districts = Object.entries(districtData).sort((a, b) => b[1].totalValueBDT - a[1].totalValueBDT).map(([name, d]) => {
    const topW = Object.entries(d.winners).sort((a, b) => b[1] - a[1])[0]
    return {
      name, awards: d.count, totalValueBDT: d.totalValueBDT, totalValueCrore: d.totalValueBDT / 10000000,
      avgValueBDT: d.totalValueBDT / d.count,
      topWinner: topW?.[0] || '—', topWinnerCount: topW?.[1] || 0,
      uniqueWinners: Object.keys(d.winners).length,
      topMinistry: Object.entries(d.ministries).sort((a, b) => b[1] - a[1])[0]?.[0] || '—',
      competitionIndex: Object.keys(d.winners).length / Math.max(d.count, 1),
      sharePercent: totalSpend > 0 ? Math.round((d.totalValueBDT / totalSpend) * 10000) / 100 : 0,
      heatLevel: maxSpend > 0 ? Math.round((d.totalValueBDT / maxSpend) * 100) : 0,
    }
  })
  return { keyword: keyword || '(all recent)', totalAwards, totalDistricts: districts.length, totalSpend, districts }
}

// === ALERTS ===
async function handleAlerts(query) {
  const keywords = (query.keywords || '').split(',').map(k => k.trim()).filter(Boolean)
  if (!keywords.length) return { error: 'Provide comma-separated keywords' }

  const results = await Promise.all(keywords.map(async keyword => {
    const html = await fetchPOST('/SearchTenderServlet', { keyword, pageNo: '1', size: '10' })
    const tenders = []
    const rowRe = /<tr\s+class='(bgColor-white|bgColor-Green)'>([\s\S]*?)<\/tr>/g
    let m
    while ((m = rowRe.exec(html)) !== null) {
      const cells = []
      const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/g
      let cm
      while ((cm = cellRe.exec(m[2])) !== null) cells.push(cm[1])
      if (cells.length < 8) continue
      const statusCell = strip(cells[6])
      tenders.push({
        tenderId: strip(cells[0]), ministry: strip(cells[1]),
        description: strip(cells[2]).substring(0, 200),
        procuringEntity: strip(cells[3]), method: strip(cells[4]),
        status: statusCell, closingDate: strip(cells[7]),
        isLive: statusCell.toLowerCase().includes('live'),
      })
    }
    return { keyword, totalFound: tenders.length, liveCount: tenders.filter(t => t.isLive).length, liveTenders: tenders.filter(t => t.isLive), allTenders: tenders.slice(0, 5) }
  }))

  return { checkedAt: new Date().toISOString(), keywords, totalLiveMatches: results.reduce((s, r) => s + r.liveCount, 0), results }
}

// === BID ANALYSIS ===
async function handleBidAnalysis(query) {
  const { tenderId, pkgLotId } = query
  if (!tenderId || !pkgLotId) return { error: 'tenderId and pkgLotId required' }

  const [awardHtml, detailHtml] = await Promise.all([
    fetchGET(`/ViewAwardedContracts.jsp?pkgLotId=${pkgLotId}&tenderId=${tenderId}`),
    fetchGET(`/ViewTenderDetail.jsp?tenderId=${tenderId}`),
  ])

  const result = { tenderId, pkgLotId, bidders: [] }
  const priceMatch = awardHtml.match(/Contract\s*Price[\s\S]*?<td[^>]*>([\d,\.]+)<\/td>/i)
  if (priceMatch) result.contractPrice = parseFloat(priceMatch[1].replace(/,/g, ''))
  const winnerMatch = awardHtml.match(/Awarded\s*(?:Tenderer|To)[\s\S]*?<td[^>]*>([\s\S]*?)<\/td>/i)
  if (winnerMatch) result.winner = strip(winnerMatch[1])
  const soldMatch = awardHtml.match(/Tender[s]?\s*Sold[\s\S]*?<td[^>]*>(\d+)<\/td>/i)
  const recvMatch = awardHtml.match(/Tender[s]?\s*Received[\s\S]*?<td[^>]*>(\d+)<\/td>/i)
  if (soldMatch) result.tendersSold = parseInt(soldMatch[1])
  if (recvMatch) result.tendersReceived = parseInt(recvMatch[1])

  const bidderTableRe = /<table[^>]*>([\s\S]*?)<\/table>/gi
  let tableMatch
  while ((tableMatch = bidderTableRe.exec(awardHtml)) !== null) {
    if (tableMatch[1].includes('Tenderer') || tableMatch[1].includes('Bidder') || tableMatch[1].includes('Quoted')) {
      const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
      let rowMatch
      while ((rowMatch = rowRe.exec(tableMatch[1])) !== null) {
        const cells = []
        const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
        let cm
        while ((cm = cellRe.exec(rowMatch[1])) !== null) cells.push(strip(cm[1]))
        if (cells.length >= 2) {
          const nameCell = cells.find(c => c.length > 3 && !/^\d/.test(c) && !/^[\d,\.]+$/.test(c))
          const amountCell = cells.find(c => /[\d,]+\.?\d*/.test(c) && parseFloat(c.replace(/,/g, '')) > 1000)
          if (nameCell && amountCell) result.bidders.push({ name: nameCell, quotedPrice: parseFloat(amountCell.replace(/,/g, '')) || 0 })
        }
      }
    }
  }

  const ecMatch = detailHtml.match(/Estimated\s*Cost[\s\S]*?<td[^>]*>([\d,\.]+)<\/td>/i)
  if (ecMatch) result.estimatedCost = parseFloat(ecMatch[1].replace(/,/g, ''))
  if (result.tendersSold && result.tendersReceived) result.competition = { participationRate: Math.round((result.tendersReceived / result.tendersSold) * 100) }
  if (result.estimatedCost && result.contractPrice) result.savings = { amount: result.estimatedCost - result.contractPrice, percent: Math.round(((result.estimatedCost - result.contractPrice) / result.estimatedCost) * 10000) / 100 }
  return result
}

// === DEBARMENT ===
async function handleDebarment(query) {
  const status = query.status || 'Live'
  const page = query.page || '1'
  const fetches = []
  for (let p = 1; p <= Math.min(parseInt(page) || 3, 5); p++) {
    fetches.push(fetchPOST('/InitDebarment', {
      action: 'getDebarListCommon',
      searchFor: 'company', keyword: query.keyword || '',
      statusTab: status, pageNo: String(p), size: '20',
      fromDate: '', toDate: '',
    }))
  }
  const htmlPages = await Promise.all(fetches)
  const rows = []
  for (const html of htmlPages) {
    const re = /<tr[^>]*class='bgColor[^']*'[^>]*>([\s\S]*?)<\/tr>/gi
    let m
    while ((m = re.exec(html)) !== null) {
      const cells = []
      const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
      let cm
      while ((cm = cellRe.exec(m[1])) !== null) cells.push(cm[1].replace(/<[^>]*>/g, '').trim())
      if (cells.length < 4) continue
      const sl = parseInt(cells[0])
      if (isNaN(sl)) continue
      rows.push({
        sl, companyName: cells[1] || '', country: cells[2] || '',
        address: cells[3] || '', reason: cells[4] || '',
        debarmentPeriod: cells[5] || '', responsibleOrg: cells[6] || '',
        status,
      })
    }
  }
  return { debarredTenderers: rows, totalRecords: rows.length, status }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  if (req.method === 'OPTIONS') return res.status(200).end()

  const query = req.query
  const action = query.action
  try {
    let result
    switch (action) {
      case 'win-rate': result = await handleWinRate(query); break
      case 'price-trends': result = await handlePriceTrends(query); break
      case 'district-spend': result = await handleDistrictSpend(query); break
      case 'alerts': result = await handleAlerts(query); break
      case 'bid-analysis': result = await handleBidAnalysis(query); break
      case 'debarment': result = await handleDebarment(query); break
      default: return res.status(400).json({ error: 'Invalid action. Use: win-rate, price-trends, district-spend, alerts, bid-analysis, debarment' })
    }
    if (result.error) return res.status(400).json(result)
    return res.json(result)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
