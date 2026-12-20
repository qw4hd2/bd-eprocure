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

// === OWNERSHIP NETWORK ===
async function handleOwnership(query) {
  const { keyword = '', contractor = '', pages = '3' } = query
  if (!keyword && !contractor) return { error: 'keyword or contractor required' }
  const pageCount = Math.min(parseInt(pages) || 3, 5)

  const fetches = []
  for (let p = 1; p <= pageCount; p++) {
    fetches.push(fetchPOST('/SearchNoaServlet', {
      keyword: keyword || contractor, pageNo: String(p), size: '50',
    }))
  }
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const detailFetches = awards.slice(0, 20).map(a =>
    fetchGET(`/resources/common/ViewAwardedContracts.jsp?pkgLotId=${a.pkgLotId}&tenderid=${a.tenderId}`)
      .then(html => ({ award: a, html }))
      .catch(() => null)
  )
  const details = (await Promise.all(detailFetches)).filter(Boolean)

  const ownerMap = {}
  const companyOwners = {}
  for (const { award, html } of details) {
    const boSection = html.match(/Beneficial\s*Ownership[\s\S]*?<table[^>]*>([\s\S]*?)<\/table>/i)
    if (!boSection) continue
    const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
    let m
    const owners = []
    while ((m = rowRe.exec(boSection[1])) !== null) {
      const cells = []
      const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
      let cm
      while ((cm = cellRe.exec(m[1])) !== null) cells.push(strip(cm[1]))
      if (cells.length >= 3 && !isNaN(parseInt(cells[0]))) {
        const owner = { name: cells[1], designation: cells[2], ownership: cells[3] || '' }
        owners.push(owner)
        const key = owner.name.toLowerCase().trim()
        if (!ownerMap[key]) ownerMap[key] = { name: owner.name, companies: [], totalAwards: 0, totalValue: 0 }
        ownerMap[key].companies.push(award.winnerName)
        ownerMap[key].totalAwards++
        ownerMap[key].totalValue += award.contractValueCrore * 10000000
      }
    }
    const compKey = award.winnerName.toLowerCase().trim()
    if (!companyOwners[compKey]) companyOwners[compKey] = { name: award.winnerName, owners: [], awards: 0, value: 0 }
    companyOwners[compKey].owners.push(...owners)
    companyOwners[compKey].awards++
    companyOwners[compKey].value += award.contractValueCrore * 10000000
  }

  for (const k of Object.keys(ownerMap)) {
    ownerMap[k].companies = [...new Set(ownerMap[k].companies)]
  }
  for (const k of Object.keys(companyOwners)) {
    const seen = new Set()
    companyOwners[k].owners = companyOwners[k].owners.filter(o => {
      const key = o.name.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }

  const crossLinks = Object.values(ownerMap).filter(o => o.companies.length > 1)
    .sort((a, b) => b.companies.length - a.companies.length)

  return {
    keyword: keyword || contractor,
    awardsScanned: details.length,
    totalOwners: Object.keys(ownerMap).length,
    crossLinkedOwners: crossLinks.length,
    owners: Object.values(ownerMap).sort((a, b) => b.totalAwards - a.totalAwards).slice(0, 50),
    companies: Object.values(companyOwners).sort((a, b) => b.value - a.value).slice(0, 30),
    connections: crossLinks.slice(0, 20),
  }
}

// === ANOMALY DETECTOR ===
async function handleAnomalies(query) {
  const { keyword = '', pages = '4' } = query
  const pageCount = Math.min(parseInt(pages) || 4, 6)

  const fetches = []
  for (let p = 1; p <= pageCount; p++) {
    fetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
  }
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const anomalies = []

  const winnerCount = {}
  for (const a of awards) {
    const k = a.winnerName.toLowerCase().trim()
    winnerCount[k] = (winnerCount[k] || 0) + 1
  }
  const repeatWinners = Object.entries(winnerCount)
    .filter(([, c]) => c >= 3)
    .sort((a, b) => b[1] - a[1])
  for (const [name, count] of repeatWinners) {
    const pct = Math.round((count / awards.length) * 100)
    const totalVal = awards.filter(a => a.winnerName.toLowerCase().trim() === name)
      .reduce((s, a) => s + a.contractValueCrore * 10000000, 0)
    anomalies.push({
      type: 'repeat-winner', severity: pct > 20 ? 'high' : 'medium',
      title: `${awards.find(a => a.winnerName.toLowerCase().trim() === name)?.winnerName} won ${count}/${awards.length} awards (${pct}%)`,
      detail: `Total value: ৳${(totalVal / 10000000).toFixed(2)} Cr across ${count} contracts`,
      company: awards.find(a => a.winnerName.toLowerCase().trim() === name)?.winnerName,
      count, percent: pct, totalValue: totalVal,
    })
  }

  const districtWinner = {}
  for (const a of awards) {
    const dk = `${a.district}|||${a.winnerName.toLowerCase().trim()}`
    if (!districtWinner[dk]) districtWinner[dk] = { district: a.district, winner: a.winnerName, count: 0, value: 0 }
    districtWinner[dk].count++
    districtWinner[dk].value += a.contractValueCrore * 10000000
  }
  const districtCounts = {}
  for (const a of awards) districtCounts[a.district] = (districtCounts[a.district] || 0) + 1
  for (const [, d] of Object.entries(districtWinner)) {
    const totalInDistrict = districtCounts[d.district] || 1
    const pct = Math.round((d.count / totalInDistrict) * 100)
    if (d.count >= 2 && pct >= 50) {
      anomalies.push({
        type: 'district-monopoly', severity: pct >= 80 ? 'high' : 'medium',
        title: `${d.winner} dominates ${d.district} (${d.count}/${totalInDistrict} = ${pct}%)`,
        detail: `৳${(d.value / 10000000).toFixed(2)} Cr in ${d.district}`,
        district: d.district, company: d.winner, count: d.count, percent: pct, totalValue: d.value,
      })
    }
  }

  const singlePE = {}
  for (const a of awards) {
    const pk = `${a.procuringEntity}|||${a.winnerName.toLowerCase().trim()}`
    if (!singlePE[pk]) singlePE[pk] = { pe: a.procuringEntity, winner: a.winnerName, count: 0, value: 0 }
    singlePE[pk].count++
    singlePE[pk].value += a.contractValueCrore * 10000000
  }
  for (const [, d] of Object.entries(singlePE)) {
    if (d.count >= 3) {
      anomalies.push({
        type: 'pe-favorite', severity: d.count >= 5 ? 'high' : 'medium',
        title: `${d.winner} won ${d.count} awards from ${d.pe}`,
        detail: `Same procuring entity, same winner — ৳${(d.value / 10000000).toFixed(2)} Cr total`,
        procuringEntity: d.pe, company: d.winner, count: d.count, totalValue: d.value,
      })
    }
  }

  const valueSorted = [...awards].sort((a, b) => b.contractValueCrore - a.contractValueCrore)
  const top3 = valueSorted.slice(0, 3)
  for (const a of top3) {
    if (a.contractValueCrore > 10) {
      anomalies.push({
        type: 'high-value', severity: a.contractValueCrore > 50 ? 'high' : 'low',
        title: `High-value award: ৳${a.contractValueCrore.toFixed(2)} Cr to ${a.winnerName}`,
        detail: `${a.description} — ${a.procuringEntity}, ${a.district}`,
        company: a.winnerName, totalValue: a.contractValueCrore * 10000000,
      })
    }
  }

  anomalies.sort((a, b) => {
    const sev = { high: 3, medium: 2, low: 1 }
    return (sev[b.severity] || 0) - (sev[a.severity] || 0)
  })

  return {
    keyword: keyword || '(all recent)',
    awardsAnalyzed: awards.length,
    anomaliesFound: anomalies.length,
    highSeverity: anomalies.filter(a => a.severity === 'high').length,
    mediumSeverity: anomalies.filter(a => a.severity === 'medium').length,
    lowSeverity: anomalies.filter(a => a.severity === 'low').length,
    anomalies: anomalies.slice(0, 30),
  }
}

// === TENDER TIMELINE ===
async function handleTimeline(query) {
  const { tenderId } = query
  if (!tenderId) return { error: 'tenderId required' }

  const [tenderHtml, awardsHtml] = await Promise.all([
    fetchPOST('/resources/common/ViewTender.jsp', { id: tenderId, h: 't' }),
    fetchPOST('/SearchNoaServlet', { keyword: tenderId, pageNo: '1', size: '5' }).catch(() => ''),
  ])

  const data = {}
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/g
  let m
  while ((m = rowRe.exec(tenderHtml)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/g
    let cm
    while ((cm = cellRe.exec(m[1])) !== null) cells.push(strip(cm[1]))
    if (cells.length >= 2 && cells[0]) {
      const key = cells[0].replace(/\s*:\s*$/, '').trim()
      if (key && key.length < 200) data[key] = cells[1]
    }
  }

  const events = []
  const addEvent = (label, dateStr, type) => {
    if (!dateStr) return
    const d = parseDate(dateStr)
    if (!d) {
      events.push({ label, date: dateStr, timestamp: 0, type })
      return
    }
    events.push({ label, date: dateStr, timestamp: d.getTime(), type })
  }

  addEvent('Published', data['Scheduled Tender/Proposal Publication Date and Time'] || data['Invitation Date'], 'milestone')
  addEvent('Closing Date', data['Tender/Proposal     Closing Date and Time'] || data['Tender/Proposal Closing Date and Time'] || data['Closing Date'], 'deadline')
  addEvent('Opening Date', data['Tender/Proposal    Opening Date and Time'] || data['Tender/Proposal Opening Date and Time'], 'milestone')

  const awardRows = parseAwardRows(awardsHtml)
  const matched = awardRows.find(a => a.tenderId === tenderId)

  if (matched?.pkgLotId) {
    try {
      const awardDetail = await fetchGET(`/resources/common/ViewAwardedContracts.jsp?pkgLotId=${matched.pkgLotId}&tenderid=${tenderId}`)
      const ad = {}
      const rowRe2 = /<tr[^>]*>([\s\S]*?)<\/tr>/g
      let m2
      while ((m2 = rowRe2.exec(awardDetail)) !== null) {
        const cells = []
        const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/g
        let cm
        while ((cm = cellRe.exec(m2[1])) !== null) cells.push(strip(cm[1]))
        if (cells.length >= 2 && cells[0]) {
          const key = cells[0].replace(/\s*:\s*$/, '').trim()
          if (key && key.length < 200) ad[key] = cells[1]
        }
      }
      addEvent('NOA Date', ad['Date of Notification of Award'] || ad['NOA Date'], 'milestone')
      addEvent('Contract Signed', ad['Date of Contract Signing'], 'milestone')
      addEvent('Contract Start', ad['Proposed Date of Contract Start'], 'milestone')
      addEvent('Contract End', ad['Proposed Date of Contract Completion'], 'deadline')
    } catch (e) {}
  }

  events.sort((a, b) => a.timestamp - b.timestamp)

  return {
    tenderId,
    title: data['Brief Description of Goods and Related Service'] || data['Brief Description of Works and Related Service'] || '',
    procuringEntity: data['Procuring Entity Name'] || '',
    method: data['Procurement Method'] || '',
    estimatedCost: data['Official Estimated Cost'] || data['Estimated Cost'] || '',
    tendersSold: parseInt(data['No. of Tenders Sold']) || 0,
    tendersReceived: parseInt(data['No. of Tenders Received']) || 0,
    status: data['Tender/Proposal Status'] || '',
    timeline: events.filter(e => e.date),
    awardInfo: matched ? { winner: matched.winnerName, value: matched.contractValueCrore, district: matched.district } : null,
  }
}

// === RIVALRY MAP ===
async function handleRivalry(query) {
  const { company1, company2 } = query
  if (!company1 || !company2) return { error: 'company1 and company2 required' }

  const [html1, html2] = await Promise.all([
    fetchPOST('/SearchNoaServlet', { keyword: company1, pageNo: '1', size: '50' }),
    fetchPOST('/SearchNoaServlet', { keyword: company2, pageNo: '1', size: '50' }),
  ])

  const awards1 = parseAwardRows(html1)
  const awards2 = parseAwardRows(html2)

  const wins1 = awards1.filter(a => a.winnerName.toLowerCase().includes(company1.toLowerCase()))
  const wins2 = awards2.filter(a => a.winnerName.toLowerCase().includes(company2.toLowerCase()))

  const tenderIds1 = new Set(awards1.map(a => a.tenderId))
  const tenderIds2 = new Set(awards2.map(a => a.tenderId))
  const sharedTenders = [...tenderIds1].filter(id => tenderIds2.has(id))

  const headToHead = []
  for (const tid of sharedTenders) {
    const a1 = awards1.find(a => a.tenderId === tid)
    const a2 = awards2.find(a => a.tenderId === tid)
    if (a1 && a2) {
      const winner = a1.winnerName.toLowerCase().includes(company1.toLowerCase()) ? company1
        : a1.winnerName.toLowerCase().includes(company2.toLowerCase()) ? company2 : 'Other'
      headToHead.push({
        tenderId: tid, description: a1.description, district: a1.district,
        value: a1.contractValueCrore, winner, awardDate: a1.awardDate,
      })
    }
  }

  const dist1 = {}, dist2 = {}
  wins1.forEach(w => { dist1[w.district] = (dist1[w.district] || 0) + 1 })
  wins2.forEach(w => { dist2[w.district] = (dist2[w.district] || 0) + 1 })

  const h2hWins1 = headToHead.filter(h => h.winner === company1).length
  const h2hWins2 = headToHead.filter(h => h.winner === company2).length

  return {
    company1: {
      name: company1, totalWins: wins1.length,
      totalValue: wins1.reduce((s, w) => s + w.contractValueCrore * 10000000, 0),
      topDistricts: Object.entries(dist1).sort((a, b) => b[1] - a[1]).slice(0, 5),
      h2hWins: h2hWins1,
    },
    company2: {
      name: company2, totalWins: wins2.length,
      totalValue: wins2.reduce((s, w) => s + w.contractValueCrore * 10000000, 0),
      topDistricts: Object.entries(dist2).sort((a, b) => b[1] - a[1]).slice(0, 5),
      h2hWins: h2hWins2,
    },
    sharedTenders: sharedTenders.length,
    headToHead: headToHead.slice(0, 20),
    verdict: h2hWins1 > h2hWins2 ? company1 : h2hWins2 > h2hWins1 ? company2 : 'Tied',
  }
}

// === CARTEL DETECTOR ===
async function handleCartel(query) {
  const { keyword = '', pages = '5' } = query
  const pageCount = Math.min(parseInt(pages) || 5, 6)
  const fetches = []
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const peTenderers = {}
  for (const a of awards) {
    const pe = a.procuringEntity
    if (!peTenderers[pe]) peTenderers[pe] = []
    peTenderers[pe].push(a.winnerName.toLowerCase().trim())
  }

  const pairCount = {}
  for (const [pe, winners] of Object.entries(peTenderers)) {
    if (winners.length < 2) continue
    const unique = [...new Set(winners)]
    for (let i = 0; i < unique.length; i++) {
      for (let j = i + 1; j < unique.length; j++) {
        const pair = [unique[i], unique[j]].sort().join('|||')
        if (!pairCount[pair]) pairCount[pair] = { pes: new Set(), count: 0 }
        pairCount[pair].pes.add(pe)
        pairCount[pair].count++
      }
    }
  }

  const rings = []
  for (const [pair, data] of Object.entries(pairCount)) {
    if (data.pes.size < 2) continue
    const [c1, c2] = pair.split('|||')
    const c1Awards = awards.filter(a => a.winnerName.toLowerCase().trim() === c1)
    const c2Awards = awards.filter(a => a.winnerName.toLowerCase().trim() === c2)

    const c1Districts = new Set(c1Awards.map(a => a.district))
    const c2Districts = new Set(c2Awards.map(a => a.district))
    const sharedDistricts = [...c1Districts].filter(d => c2Districts.has(d))

    const turnTaking = c1Awards.length > 0 && c2Awards.length > 0 &&
      Math.abs(c1Awards.length - c2Awards.length) <= Math.max(c1Awards.length, c2Awards.length) * 0.4

    rings.push({
      companies: [
        awards.find(a => a.winnerName.toLowerCase().trim() === c1)?.winnerName || c1,
        awards.find(a => a.winnerName.toLowerCase().trim() === c2)?.winnerName || c2,
      ],
      sharedPEs: data.pes.size,
      sharedDistricts: sharedDistricts.length,
      totalWins: c1Awards.length + c2Awards.length,
      totalValue: (c1Awards.reduce((s, a) => s + a.contractValueCrore, 0) + c2Awards.reduce((s, a) => s + a.contractValueCrore, 0)) * 10000000,
      turnTaking,
      risk: data.pes.size >= 3 ? 'high' : data.pes.size >= 2 && turnTaking ? 'high' : 'medium',
    })
  }

  rings.sort((a, b) => (b.risk === 'high' ? 1 : 0) - (a.risk === 'high' ? 1 : 0) || b.sharedPEs - a.sharedPEs)

  const loneWolves = {}
  for (const a of awards) {
    const k = a.winnerName.toLowerCase().trim()
    if (!loneWolves[k]) loneWolves[k] = { name: a.winnerName, wins: 0, pes: new Set(), districts: new Set() }
    loneWolves[k].wins++
    loneWolves[k].pes.add(a.procuringEntity)
    loneWolves[k].districts.add(a.district)
  }
  const soloPlayers = Object.values(loneWolves)
    .filter(l => l.wins >= 3 && l.pes.size === 1)
    .map(l => ({ name: l.name, wins: l.wins, singlePE: [...l.pes][0], districts: l.districts.size }))
    .sort((a, b) => b.wins - a.wins)

  return {
    keyword: keyword || '(all recent)', awardsAnalyzed: awards.length,
    suspiciousRings: rings.length, highRisk: rings.filter(r => r.risk === 'high').length,
    rings: rings.slice(0, 20), soloPlayers: soloPlayers.slice(0, 10),
  }
}

// === PE SCOREBOARD ===
async function handlePEScoreboard(query) {
  const { keyword = '', pages = '4' } = query
  const pageCount = Math.min(parseInt(pages) || 4, 6)
  const fetches = []
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const peMap = {}
  for (const a of awards) {
    const pe = a.procuringEntity
    if (!peMap[pe]) peMap[pe] = { name: pe, awards: 0, totalValue: 0, winners: {}, districts: new Set(), ministries: new Set() }
    peMap[pe].awards++
    peMap[pe].totalValue += a.contractValueCrore * 10000000
    peMap[pe].winners[a.winnerName.toLowerCase().trim()] = (peMap[pe].winners[a.winnerName.toLowerCase().trim()] || 0) + 1
    peMap[pe].districts.add(a.district)
    peMap[pe].ministries.add(a.ministry.split(',')[0]?.trim())
  }

  const scoreboard = Object.values(peMap).map(pe => {
    const uniqueWinners = Object.keys(pe.winners).length
    const topWinner = Object.entries(pe.winners).sort((a, b) => b[1] - a[1])[0]
    const topWinnerPct = topWinner ? Math.round((topWinner[1] / pe.awards) * 100) : 0
    const competitionScore = Math.min(100, Math.round((uniqueWinners / Math.max(pe.awards, 1)) * 100))
    const diversityScore = topWinnerPct <= 30 ? 100 : topWinnerPct <= 50 ? 70 : topWinnerPct <= 70 ? 40 : 10
    const transparencyScore = Math.round((competitionScore * 0.6 + diversityScore * 0.4))

    return {
      name: pe.name, awards: pe.awards,
      totalValue: pe.totalValue, totalValueCrore: pe.totalValue / 10000000,
      avgValue: pe.totalValue / pe.awards,
      uniqueWinners, districts: pe.districts.size,
      ministry: [...pe.ministries][0] || '',
      topWinner: awards.find(a => a.winnerName.toLowerCase().trim() === topWinner?.[0])?.winnerName || topWinner?.[0] || '',
      topWinnerWins: topWinner?.[1] || 0, topWinnerPct,
      competitionScore, diversityScore, transparencyScore,
      grade: transparencyScore >= 80 ? 'A' : transparencyScore >= 60 ? 'B' : transparencyScore >= 40 ? 'C' : 'D',
    }
  }).sort((a, b) => b.awards - a.awards)

  const gradeCount = { A: 0, B: 0, C: 0, D: 0 }
  for (const pe of scoreboard) gradeCount[pe.grade]++

  return {
    keyword: keyword || '(all recent)', awardsAnalyzed: awards.length,
    totalPEs: scoreboard.length, gradeDistribution: gradeCount,
    avgTransparency: scoreboard.length > 0 ? Math.round(scoreboard.reduce((s, p) => s + p.transparencyScore, 0) / scoreboard.length) : 0,
    scoreboard: scoreboard.slice(0, 50),
  }
}

// === SEASONAL INTELLIGENCE ===
async function handleSeasonal(query) {
  const { keyword = '', pages = '5' } = query
  const pageCount = Math.min(parseInt(pages) || 5, 6)

  const [awardFetches, tenderFetches] = [[], []]
  for (let p = 1; p <= pageCount; p++) {
    awardFetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
    tenderFetches.push(fetchPOST('/SearchTenderServlet', { keyword, pageNo: String(p), size: '50' }))
  }
  const [awardPages, tenderPages] = await Promise.all([Promise.all(awardFetches), Promise.all(tenderFetches)])

  const awards = []
  for (const html of awardPages) awards.push(...parseAwardRows(html))

  const tenders = []
  for (const html of tenderPages) {
    const rowRe = /<tr\s+class='(bgColor-white|bgColor-Green)'>([\s\S]*?)<\/tr>/g
    let m
    while ((m = rowRe.exec(html)) !== null) {
      const cells = []
      const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/g
      let cm
      while ((cm = cellRe.exec(m[2])) !== null) cells.push(cm[1])
      if (cells.length < 8) continue
      const closingDate = strip(cells[7])
      const date = parseDate(closingDate)
      if (date) tenders.push({ closingDate, date, month: date.getMonth() + 1, quarter: `Q${Math.ceil((date.getMonth() + 1) / 3)}`, year: date.getFullYear() })
    }
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const monthlyAwards = Array(12).fill(null).map(() => ({ count: 0, value: 0 }))
  const monthlyTenders = Array(12).fill(null).map(() => ({ count: 0 }))
  const quarterlyAwards = { Q1: { count: 0, value: 0 }, Q2: { count: 0, value: 0 }, Q3: { count: 0, value: 0 }, Q4: { count: 0, value: 0 } }

  for (const a of awards) {
    const d = parseDate(a.awardDate)
    if (d) {
      const mo = d.getMonth()
      monthlyAwards[mo].count++
      monthlyAwards[mo].value += a.contractValueCrore * 10000000
      const q = `Q${Math.ceil((mo + 1) / 3)}`
      quarterlyAwards[q].count++
      quarterlyAwards[q].value += a.contractValueCrore * 10000000
    }
  }
  for (const t of tenders) monthlyTenders[t.month - 1].count++

  const peakAwardMonth = monthlyAwards.indexOf(monthlyAwards.reduce((best, m) => m.count > best.count ? m : best, { count: 0 }))
  const peakTenderMonth = monthlyTenders.indexOf(monthlyTenders.reduce((best, m) => m.count > best.count ? m : best, { count: 0 }))
  const peakQuarter = Object.entries(quarterlyAwards).sort((a, b) => b[1].count - a[1].count)[0]

  return {
    keyword: keyword || '(all recent)',
    awardsAnalyzed: awards.length, tendersAnalyzed: tenders.length,
    monthlyAwards: monthlyAwards.map((m, i) => ({ month: monthNames[i], awards: m.count, value: m.value, valueCrore: m.value / 10000000 })),
    monthlyTenders: monthlyTenders.map((m, i) => ({ month: monthNames[i], tenders: m.count })),
    quarterlyAwards: Object.entries(quarterlyAwards).map(([q, d]) => ({ quarter: q, awards: d.count, value: d.value, valueCrore: d.value / 10000000 })),
    peakAwardMonth: monthNames[peakAwardMonth],
    peakTenderMonth: monthNames[peakTenderMonth],
    peakQuarter: peakQuarter?.[0],
    insight: `Peak award activity: ${monthNames[peakAwardMonth]}. Peak tender publications: ${monthNames[peakTenderMonth]}. Best quarter: ${peakQuarter?.[0]}.`,
  }
}

// === CONTRACTOR GROWTH ===
async function handleGrowth(query) {
  const { contractor } = query
  if (!contractor) return { error: 'contractor name required' }
  const fetches = []
  for (let p = 1; p <= 5; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword: contractor, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const wins = awards.filter(a => a.winnerName.toLowerCase().includes(contractor.toLowerCase()))

  const byYear = {}
  for (const w of wins) {
    const d = parseDate(w.awardDate)
    if (!d) continue
    const y = String(d.getFullYear())
    if (!byYear[y]) byYear[y] = { wins: 0, value: 0, districts: new Set(), pes: new Set() }
    byYear[y].wins++
    byYear[y].value += w.contractValueCrore * 10000000
    byYear[y].districts.add(w.district)
    byYear[y].pes.add(w.procuringEntity)
  }

  const years = Object.keys(byYear).sort()
  const timeline = years.map(y => ({
    year: y, wins: byYear[y].wins, value: byYear[y].value, valueCrore: byYear[y].value / 10000000,
    districts: byYear[y].districts.size, clients: byYear[y].pes.size,
    avgDealSize: byYear[y].value / byYear[y].wins,
  }))

  const growth = []
  for (let i = 1; i < timeline.length; i++) {
    const prev = timeline[i - 1], curr = timeline[i]
    growth.push({
      period: `${prev.year}→${curr.year}`,
      winGrowth: prev.wins > 0 ? Math.round(((curr.wins - prev.wins) / prev.wins) * 100) : null,
      valueGrowth: prev.value > 0 ? Math.round(((curr.value - prev.value) / prev.value) * 100) : null,
      dealSizeGrowth: prev.avgDealSize > 0 ? Math.round(((curr.avgDealSize - prev.avgDealSize) / prev.avgDealSize) * 100) : null,
    })
  }

  const districtMap = {}
  for (const w of wins) districtMap[w.district] = (districtMap[w.district] || 0) + 1
  const peMap = {}
  for (const w of wins) peMap[w.procuringEntity] = (peMap[w.procuringEntity] || 0) + 1

  return {
    contractor, totalWins: wins.length,
    totalValue: wins.reduce((s, w) => s + w.contractValueCrore * 10000000, 0),
    yearsActive: years.length,
    timeline, growth,
    topDistricts: Object.entries(districtMap).sort((a, b) => b[1] - a[1]).slice(0, 10),
    topClients: Object.entries(peMap).sort((a, b) => b[1] - a[1]).slice(0, 10),
    trend: timeline.length >= 2 ? (timeline[timeline.length - 1].value > timeline[timeline.length - 2].value ? 'growing' : 'declining') : 'insufficient-data',
  }
}

// === MINISTRY SPENDING ===
async function handleMinistrySpend(query) {
  const { keyword = '', pages = '5' } = query
  const pageCount = Math.min(parseInt(pages) || 5, 6)
  const fetches = []
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const ministryMap = {}
  for (const a of awards) {
    const ministry = a.ministry.split(',')[0]?.replace(/and\s*$/i, '').trim() || 'Unknown'
    if (!ministryMap[ministry]) ministryMap[ministry] = { name: ministry, awards: 0, totalValue: 0, winners: {}, districts: new Set(), pes: new Set() }
    const mm = ministryMap[ministry]
    mm.awards++
    mm.totalValue += a.contractValueCrore * 10000000
    mm.winners[a.winnerName.toLowerCase().trim()] = (mm.winners[a.winnerName.toLowerCase().trim()] || 0) + 1
    mm.districts.add(a.district)
    mm.pes.add(a.procuringEntity)
  }

  const totalSpend = awards.reduce((s, a) => s + a.contractValueCrore * 10000000, 0)
  const ministries = Object.values(ministryMap)
    .map(m => {
      const topWinner = Object.entries(m.winners).sort((a, b) => b[1] - a[1])[0]
      return {
        name: m.name, awards: m.awards,
        totalValue: m.totalValue, totalValueCrore: m.totalValue / 10000000,
        avgValue: m.totalValue / m.awards, avgValueCrore: (m.totalValue / m.awards) / 10000000,
        sharePercent: totalSpend > 0 ? Math.round((m.totalValue / totalSpend) * 10000) / 100 : 0,
        uniqueWinners: Object.keys(m.winners).length,
        uniquePEs: m.pes.size, districts: m.districts.size,
        topWinner: awards.find(a => a.winnerName.toLowerCase().trim() === topWinner?.[0])?.winnerName || topWinner?.[0] || '',
        topWinnerWins: topWinner?.[1] || 0,
        efficiency: Object.keys(m.winners).length / Math.max(m.awards, 1),
      }
    })
    .sort((a, b) => b.totalValue - a.totalValue)

  return {
    keyword: keyword || '(all recent)', awardsAnalyzed: awards.length,
    totalMinistries: ministries.length, totalSpend,
    topSpender: ministries[0]?.name || '',
    mostCompetitive: [...ministries].sort((a, b) => b.efficiency - a.efficiency)[0]?.name || '',
    ministries: ministries.slice(0, 30),
  }
}

// === BID PRICE PREDICTOR ===
async function handleBidPredict(query) {
  const { keyword, district = '' } = query
  if (!keyword) return { error: 'keyword required (sector/item)' }
  const fetches = []
  for (let p = 1; p <= 5; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword: district ? `${keyword} ${district}` : keyword, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const values = awards.map(a => a.contractValueCrore * 10000000).filter(v => v > 0).sort((a, b) => a - b)
  if (values.length < 3) return { error: 'Not enough data for prediction (need 3+ awards)', keyword, district, found: values.length }

  const sum = values.reduce((s, v) => s + v, 0)
  const mean = sum / values.length
  const median = values.length % 2 === 0 ? (values[values.length / 2 - 1] + values[values.length / 2]) / 2 : values[Math.floor(values.length / 2)]
  const p25 = values[Math.floor(values.length * 0.25)]
  const p75 = values[Math.floor(values.length * 0.75)]
  const stddev = Math.sqrt(values.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / values.length)

  const byDistrict = {}
  for (const a of awards) {
    if (!byDistrict[a.district]) byDistrict[a.district] = []
    byDistrict[a.district].push(a.contractValueCrore * 10000000)
  }
  const districtStats = Object.entries(byDistrict).map(([d, vals]) => ({
    district: d, count: vals.length, avg: vals.reduce((s, v) => s + v, 0) / vals.length,
    min: Math.min(...vals), max: Math.max(...vals),
  })).sort((a, b) => b.count - a.count)

  const recentAwards = awards.slice(0, 10).map(a => ({
    description: a.description, winner: a.winnerName, district: a.district,
    value: a.contractValueCrore * 10000000, date: a.awardDate,
  }))

  return {
    keyword, district: district || '(all)', sampleSize: values.length,
    prediction: {
      recommended: Math.round(p25 * 0.95),
      competitive: Math.round(p25),
      safe: Math.round(median),
      aggressive: Math.round(values[Math.floor(values.length * 0.1)]),
    },
    stats: {
      mean: Math.round(mean), median: Math.round(median),
      p25: Math.round(p25), p75: Math.round(p75),
      min: Math.round(values[0]), max: Math.round(values[values.length - 1]),
      stddev: Math.round(stddev),
    },
    districtStats: districtStats.slice(0, 15), recentAwards,
  }
}

// === MARKET SHARE / HHI ===
async function handleMarketShare(query) {
  const { keyword = '', district = '', pages = '5' } = query
  const pageCount = Math.min(parseInt(pages) || 5, 6)
  const fetches = []
  const searchKw = [keyword, district].filter(Boolean).join(' ')
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword: searchKw, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const totalValue = awards.reduce((s, a) => s + a.contractValueCrore, 0)
  const companyMap = {}
  for (const a of awards) {
    const k = a.winnerName.toLowerCase().trim()
    if (!companyMap[k]) companyMap[k] = { name: a.winnerName, wins: 0, value: 0, districts: new Set() }
    companyMap[k].wins++
    companyMap[k].value += a.contractValueCrore
    companyMap[k].districts.add(a.district)
  }

  const companies = Object.values(companyMap)
    .map(c => ({
      name: c.name, wins: c.wins, value: c.value * 10000000, valueCrore: c.value,
      sharePercent: totalValue > 0 ? Math.round((c.value / totalValue) * 10000) / 100 : 0,
      districts: c.districts.size,
    }))
    .sort((a, b) => b.valueCrore - a.valueCrore)

  const hhi = companies.reduce((s, c) => s + Math.pow(c.sharePercent, 2), 0)
  const top3Share = companies.slice(0, 3).reduce((s, c) => s + c.sharePercent, 0)
  const top5Share = companies.slice(0, 5).reduce((s, c) => s + c.sharePercent, 0)

  let concentration = 'Highly Competitive'
  if (hhi > 2500) concentration = 'Highly Concentrated'
  else if (hhi > 1500) concentration = 'Moderately Concentrated'
  else if (hhi > 1000) concentration = 'Mildly Concentrated'

  return {
    keyword: keyword || '(all recent)', district: district || '(all)',
    totalAwards: awards.length, totalValue: totalValue * 10000000, totalValueCrore: totalValue,
    uniqueCompanies: companies.length,
    hhi: Math.round(hhi), concentration, top3Share, top5Share,
    companies: companies.slice(0, 30),
  }
}

// === PROCUREMENT METHOD BREAKDOWN ===
async function handleMethodBreakdown(query) {
  const { keyword = '', pages = '5' } = query
  const pageCount = Math.min(parseInt(pages) || 5, 6)

  const [awardFetches, tenderFetches] = [[], []]
  for (let p = 1; p <= pageCount; p++) {
    awardFetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
    tenderFetches.push(fetchPOST('/SearchTenderServlet', { keyword, pageNo: String(p), size: '50' }))
  }
  const [awardPages, tenderPages] = await Promise.all([Promise.all(awardFetches), Promise.all(tenderFetches)])

  const awards = []
  for (const html of awardPages) awards.push(...parseAwardRows(html))

  const tenders = []
  for (const html of tenderPages) {
    const rowRe = /<tr\s+class='(bgColor-white|bgColor-Green)'>([\s\S]*?)<\/tr>/g
    let m
    while ((m = rowRe.exec(html)) !== null) {
      const cells = []
      const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/g
      let cm
      while ((cm = cellRe.exec(m[2])) !== null) cells.push(cm[1])
      if (cells.length < 8) continue
      tenders.push({ method: strip(cells[4]), status: strip(cells[6]) })
    }
  }

  const methodMap = {}
  for (const a of awards) {
    const method = a.ministry.split(',').pop()?.trim() || 'Unknown'
    if (!methodMap[method]) methodMap[method] = { name: method, awards: 0, value: 0, winners: {}, districts: new Set() }
    methodMap[method].awards++
    methodMap[method].value += a.contractValueCrore * 10000000
    methodMap[method].winners[a.winnerName.toLowerCase().trim()] = (methodMap[method].winners[a.winnerName.toLowerCase().trim()] || 0) + 1
    methodMap[method].districts.add(a.district)
  }

  const tenderMethodMap = {}
  for (const t of tenders) {
    const m = t.method || 'Unknown'
    if (!tenderMethodMap[m]) tenderMethodMap[m] = { name: m, count: 0, live: 0 }
    tenderMethodMap[m].count++
    if (t.status?.toLowerCase().includes('live')) tenderMethodMap[m].live++
  }

  const totalValue = awards.reduce((s, a) => s + a.contractValueCrore * 10000000, 0)
  const methods = Object.values(methodMap).map(m => {
    const topWinner = Object.entries(m.winners).sort((a, b) => b[1] - a[1])[0]
    return {
      name: m.name, awards: m.awards, value: m.value, valueCrore: m.value / 10000000,
      sharePercent: totalValue > 0 ? Math.round((m.value / totalValue) * 10000) / 100 : 0,
      uniqueWinners: Object.keys(m.winners).length,
      avgValue: m.value / m.awards,
      competitionRatio: Object.keys(m.winners).length / Math.max(m.awards, 1),
      topWinner: topWinner?.[0] || '', topWinnerWins: topWinner?.[1] || 0,
      districts: m.districts.size,
    }
  }).sort((a, b) => b.awards - a.awards)

  const tenderMethods = Object.values(tenderMethodMap).sort((a, b) => b.count - a.count)

  return {
    keyword: keyword || '(all recent)',
    awardsAnalyzed: awards.length, tendersAnalyzed: tenders.length,
    totalValue, methods, tenderMethods,
  }
}

// === UNIVERSAL SEARCH ===
async function handleUniversalSearch(query) {
  const { q } = query
  if (!q) return { error: 'search query required (q=...)' }

  const [tendersHtml, awardsHtml, ecmsHtml] = await Promise.all([
    fetchPOST('/SearchTenderServlet', { keyword: q, pageNo: '1', size: '10' }),
    fetchPOST('/SearchNoaServlet', { keyword: q, pageNo: '1', size: '10' }),
    fetchPOST('/AdvSearcheCMSServlet', {
      action: 'geteCMSList', keyword: q, contractAwardTo: '',
      expCertNo: '', officeId: '', contractStartDtFrom: '', contractStartDtTo: '',
      contractEndDtFrom: '', contractEndDtTo: '', departmentId: '', tenderId: '',
      contractAmount: '', procurementMethod: '', procurementNature: '',
      contAwrdSearchOpt: '', exCertSearchOpt: '', exCertificateNo: '', tendererId: '',
      procType: '', pageNo: '1', size: '10',
    }),
  ])

  const tenders = []
  const tRowRe = /<tr\s+class='(bgColor-white|bgColor-Green)'>([\s\S]*?)<\/tr>/g
  let tm
  while ((tm = tRowRe.exec(tendersHtml)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/g
    let cm
    while ((cm = cellRe.exec(tm[2])) !== null) cells.push(cm[1])
    if (cells.length < 8) continue
    tenders.push({
      type: 'tender', tenderId: strip(cells[0]),
      description: strip(cells[2]).substring(0, 150),
      entity: strip(cells[3]), status: strip(cells[6]),
      date: strip(cells[7]),
    })
  }

  const awards = parseAwardRows(awardsHtml).map(a => ({
    type: 'award', tenderId: a.tenderId,
    description: a.description.substring(0, 150),
    entity: a.procuringEntity, winner: a.winnerName,
    value: a.contractValueCrore * 10000000, district: a.district,
    date: a.awardDate,
  }))

  const contractors = []
  const ecmsRe = /<tr[^>]*class='bgColor[^']*'[^>]*>([\s\S]*?)<\/tr>/gi
  let em
  while ((em = ecmsRe.exec(ecmsHtml)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let cm
    while ((cm = cellRe.exec(em[1])) !== null) cells.push(cm[1])
    if (cells.length < 4) continue
    const sl = parseInt(strip(cells[0]))
    if (isNaN(sl)) continue
    contractors.push({
      type: 'contract', organization: strip(cells[1]).split(',').slice(0, 2).join(','),
      description: strip(cells[3]).substring(0, 150),
      amount: parseFloat(strip(cells[7])) || 0,
    })
  }

  const pes = {}
  for (const a of awards) {
    if (a.entity && !pes[a.entity]) pes[a.entity] = { type: 'pe', name: a.entity, awards: 0, value: 0 }
    if (a.entity) { pes[a.entity].awards++; pes[a.entity].value += a.value }
  }

  return {
    query: q,
    totalResults: tenders.length + awards.length + contractors.length + Object.keys(pes).length,
    tenders: tenders.slice(0, 10),
    awards: awards.slice(0, 10),
    contractors: contractors.slice(0, 10),
    procuringEntities: Object.values(pes).sort((a, b) => b.awards - a.awards).slice(0, 10),
  }
}

// === COMPARE MODE ===
async function handleCompare(query) {
  const { entity1, entity2, type = 'district' } = query
  if (!entity1 || !entity2) return { error: 'entity1 and entity2 required' }

  async function getEntityData(entity) {
    const fetches = []
    for (let p = 1; p <= 3; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword: entity, pageNo: String(p), size: '50' }))
    const htmlPages = await Promise.all(fetches)
    const awards = []
    for (const html of htmlPages) awards.push(...parseAwardRows(html))

    const filtered = type === 'district'
      ? awards.filter(a => a.district.toLowerCase().includes(entity.toLowerCase()))
      : type === 'pe'
      ? awards.filter(a => a.procuringEntity.toLowerCase().includes(entity.toLowerCase()))
      : awards

    const totalValue = filtered.reduce((s, a) => s + a.contractValueCrore * 10000000, 0)
    const winners = {}
    for (const a of filtered) winners[a.winnerName.toLowerCase().trim()] = (winners[a.winnerName.toLowerCase().trim()] || 0) + 1
    const topWinners = Object.entries(winners).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([name, count]) => ({ name: filtered.find(a => a.winnerName.toLowerCase().trim() === name)?.winnerName || name, count }))

    const methods = {}
    for (const a of filtered) {
      const m = a.ministry.split(',').pop()?.trim() || 'Unknown'
      methods[m] = (methods[m] || 0) + 1
    }

    return {
      name: entity, awards: filtered.length, totalValue, totalValueCrore: totalValue / 10000000,
      avgValue: filtered.length > 0 ? totalValue / filtered.length : 0,
      uniqueWinners: Object.keys(winners).length,
      competitionIndex: Object.keys(winners).length / Math.max(filtered.length, 1),
      topWinners, methods: Object.entries(methods).sort((a, b) => b[1] - a[1]).slice(0, 5),
    }
  }

  const [data1, data2] = await Promise.all([getEntityData(entity1), getEntityData(entity2)])

  return {
    type, entity1: data1, entity2: data2,
    comparison: {
      moreAwards: data1.awards > data2.awards ? entity1 : entity2,
      higherValue: data1.totalValue > data2.totalValue ? entity1 : entity2,
      moreCompetitive: data1.competitionIndex > data2.competitionIndex ? entity1 : entity2,
      higherAvgDeal: data1.avgValue > data2.avgValue ? entity1 : entity2,
    },
  }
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

// === RISK SCORE ===
async function handleRiskScore(query) {
  const entity = query.contractor || query.pe
  const entityType = query.contractor ? 'contractor' : 'pe'
  if (!entity) return { error: 'contractor or pe name required' }
  const pageCount = Math.min(parseInt(query.pages) || 3, 5)
  const fetches = []
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword: entity, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))
  if (awards.length === 0) return { entity, entityType, riskScore: 0, riskLevel: 'No Data', breakdown: {}, details: {}, topFlags: [] }

  const winnerMap = {}, peMap = {}
  for (const a of awards) {
    winnerMap[a.winnerName] = (winnerMap[a.winnerName] || 0) + 1
    peMap[a.procuringEntity] = (peMap[a.procuringEntity] || 0) + 1
  }
  const uniqueWinners = Object.keys(winnerMap).length
  const topWinner = Object.entries(winnerMap).sort((a, b) => b[1] - a[1])[0]
  const topWinnerShare = topWinner ? topWinner[1] / awards.length : 0

  let monopoly = 0
  if (topWinnerShare > 0.5) monopoly = 25
  else if (topWinnerShare > 0.3) monopoly = 15
  else monopoly = Math.round(topWinnerShare * 50)

  let repeatWinner = 0
  let maxConsecutive = 1, currentRun = 1
  for (let i = 1; i < awards.length; i++) {
    if (awards[i].winnerName === awards[i - 1].winnerName) { currentRun++; maxConsecutive = Math.max(maxConsecutive, currentRun) }
    else currentRun = 1
  }
  if (maxConsecutive > 5) repeatWinner = 25
  else if (maxConsecutive > 3) repeatWinner = 15
  else repeatWinner = Math.min(25, maxConsecutive * 4)

  const values = awards.map(a => a.contractValueCrore).filter(v => v > 0).sort((a, b) => a - b)
  const medianValue = values.length > 0 ? values[Math.floor(values.length / 2)] : 0
  const maxValue = values.length > 0 ? Math.max(...values) : 0
  const maxRatio = medianValue > 0 ? maxValue / medianValue : 1
  let valueAnomaly = 0
  if (maxRatio > 3) valueAnomaly = 25
  else if (maxRatio > 2) valueAnomaly = 15
  else if (maxRatio > 1.5) valueAnomaly = 10
  else valueAnomaly = Math.round(Math.min(10, (maxRatio - 1) * 20))

  const diversityRatio = awards.length > 0 ? uniqueWinners / awards.length : 1
  let competition = 0
  if (diversityRatio < 0.2) competition = 25
  else if (diversityRatio < 0.4) competition = 15
  else competition = Math.round(Math.max(0, (1 - diversityRatio * 2) * 25))

  const riskScore = monopoly + repeatWinner + valueAnomaly + competition
  const riskLevel = riskScore <= 25 ? 'Low' : riskScore <= 50 ? 'Medium' : riskScore <= 75 ? 'High' : 'Critical'
  const topFlags = []
  if (monopoly >= 15) topFlags.push(`Top winner (${topWinner[0]}) holds ${(topWinnerShare * 100).toFixed(0)}% of awards`)
  if (repeatWinner >= 15) topFlags.push(`${maxConsecutive} consecutive wins by same contractor detected`)
  if (valueAnomaly >= 15) topFlags.push(`Highest award is ${maxRatio.toFixed(1)}x the median value`)
  if (competition >= 15) topFlags.push(`Low competition: only ${uniqueWinners} unique winners in ${awards.length} awards`)

  return {
    entity, entityType, riskScore, riskLevel,
    breakdown: { monopoly, repeatWinner, valueAnomaly, competition },
    details: { totalAwards: awards.length, uniqueWinners, topWinnerShare: Math.round(topWinnerShare * 100), maxValueRatio: +maxRatio.toFixed(1), medianValue },
    topFlags,
  }
}

// === NETWORK GRAPH ===
async function handleNetworkGraph(query) {
  const { keyword } = query
  if (!keyword) return { error: 'keyword required' }
  const pageCount = Math.min(parseInt(query.pages) || 3, 5)
  const fetches = []
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const contractorVal = {}, peVal = {}, districtVal = {}
  const edgeMap = {}, peDistEdge = {}
  for (const a of awards) {
    const c = a.winnerName, pe = a.procuringEntity, d = a.district, v = a.contractValueCrore * 10000000
    contractorVal[c] = (contractorVal[c] || 0) + v
    peVal[pe] = (peVal[pe] || 0) + v
    districtVal[d] = (districtVal[d] || 0) + v
    const ek = `${c}|||${pe}`
    if (!edgeMap[ek]) edgeMap[ek] = { weight: 0, totalValue: 0 }
    edgeMap[ek].weight++; edgeMap[ek].totalValue += v
    const dk = `${pe}|||${d}`
    if (!peDistEdge[dk]) peDistEdge[dk] = { weight: 0, totalValue: 0 }
    peDistEdge[dk].weight++; peDistEdge[dk].totalValue += v
  }

  const topContractors = Object.entries(contractorVal).sort((a, b) => b[1] - a[1]).slice(0, 50)
  const topPEs = Object.entries(peVal).sort((a, b) => b[1] - a[1]).slice(0, 30)
  const topDistricts = Object.entries(districtVal).sort((a, b) => b[1] - a[1]).slice(0, 20)
  const allowedC = new Set(topContractors.map(e => e[0]))
  const allowedPE = new Set(topPEs.map(e => e[0]))
  const allowedD = new Set(topDistricts.map(e => e[0]))

  const nodes = [], degreeMap = {}
  for (const [name, val] of topContractors) { nodes.push({ id: `c_${name}`, label: name, type: 'contractor', totalValue: val }); degreeMap[`c_${name}`] = 0 }
  for (const [name, val] of topPEs) { nodes.push({ id: `pe_${name}`, label: name, type: 'pe', totalValue: val }); degreeMap[`pe_${name}`] = 0 }
  for (const [name, val] of topDistricts) { nodes.push({ id: `d_${name}`, label: name, type: 'district', totalValue: val }); degreeMap[`d_${name}`] = 0 }

  const edges = []
  for (const [key, e] of Object.entries(edgeMap)) {
    const [c, pe] = key.split('|||')
    if (allowedC.has(c) && allowedPE.has(pe)) {
      edges.push({ source: `c_${c}`, target: `pe_${pe}`, weight: e.weight, totalValue: e.totalValue })
      degreeMap[`c_${c}`] = (degreeMap[`c_${c}`] || 0) + 1
      degreeMap[`pe_${pe}`] = (degreeMap[`pe_${pe}`] || 0) + 1
    }
  }
  for (const [key, e] of Object.entries(peDistEdge)) {
    const [pe, d] = key.split('|||')
    if (allowedPE.has(pe) && allowedD.has(d)) {
      edges.push({ source: `pe_${pe}`, target: `d_${d}`, weight: e.weight, totalValue: e.totalValue })
      degreeMap[`pe_${pe}`] = (degreeMap[`pe_${pe}`] || 0) + 1
      degreeMap[`d_${d}`] = (degreeMap[`d_${d}`] || 0) + 1
    }
  }
  for (const n of nodes) n.degree = degreeMap[n.id] || 0

  const mostConnC = nodes.filter(n => n.type === 'contractor').sort((a, b) => b.degree - a.degree)[0]
  const mostConnPE = nodes.filter(n => n.type === 'pe').sort((a, b) => b.degree - a.degree)[0]
  return {
    nodes, edges,
    stats: { totalNodes: nodes.length, totalEdges: edges.length, mostConnectedContractor: mostConnC?.label || '', mostConnectedPE: mostConnPE?.label || '' },
  }
}

// === BID GAP ===
async function handleBidGap(query) {
  const { keyword } = query
  if (!keyword) return { error: 'keyword required' }
  const pageCount = Math.min(parseInt(query.pages) || 3, 5)
  const fetches = []
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  function calcStats(vals) {
    if (vals.length === 0) return { avg: 0, min: 0, max: 0, stdDev: 0, median: 0 }
    const avg = vals.reduce((s, v) => s + v, 0) / vals.length
    const min = Math.min(...vals)
    const max = Math.max(...vals)
    const sorted = [...vals].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]
    const variance = vals.reduce((s, v) => s + (v - avg) ** 2, 0) / vals.length
    return { avg, min, max, stdDev: Math.sqrt(variance), median }
  }

  const byPE = {}, byDistrict = {}
  for (const a of awards) {
    const v = a.contractValueCrore * 10000000
    if (!byPE[a.procuringEntity]) byPE[a.procuringEntity] = { values: [], awards: [] }
    byPE[a.procuringEntity].values.push(v)
    byPE[a.procuringEntity].awards.push(a)
    if (!byDistrict[a.district]) byDistrict[a.district] = []
    byDistrict[a.district].push(v)
  }

  const peAnalysis = [], biggestGaps = []
  for (const [pe, data] of Object.entries(byPE)) {
    const stats = calcStats(data.values)
    const outliers = []
    for (let i = 0; i < data.values.length; i++) {
      if (stats.stdDev > 0 && data.values[i] > stats.avg + 2 * stats.stdDev) {
        const ratio = +(data.values[i] / stats.avg).toFixed(2)
        outliers.push({ description: data.awards[i].description, value: data.values[i], ratio })
        biggestGaps.push({ pe, description: data.awards[i].description, value: data.values[i], ratio, winner: data.awards[i].winnerName })
      }
    }
    peAnalysis.push({ pe, avgValue: Math.round(stats.avg), minValue: Math.round(stats.min), maxValue: Math.round(stats.max), stdDev: Math.round(stats.stdDev), awardCount: data.values.length, outliers })
  }

  const districtAnalysis = Object.entries(byDistrict).map(([district, vals]) => {
    const stats = calcStats(vals)
    return { district, avgValue: Math.round(stats.avg), awardCount: vals.length, stdDev: Math.round(stats.stdDev) }
  }).sort((a, b) => b.awardCount - a.awardCount)

  const allValues = awards.map(a => a.contractValueCrore * 10000000).filter(v => v > 0)
  const overall = calcStats(allValues)

  return {
    keyword, totalAwards: awards.length,
    peAnalysis: peAnalysis.sort((a, b) => b.awardCount - a.awardCount).slice(0, 20),
    districtAnalysis: districtAnalysis.slice(0, 20),
    biggestGaps: biggestGaps.sort((a, b) => b.ratio - a.ratio).slice(0, 10),
    overallStats: { avgValue: Math.round(overall.avg), medianValue: Math.round(overall.median), stdDev: Math.round(overall.stdDev) },
  }
}

// === CONTRACTOR DNA ===
async function handleContractorDNA(query) {
  const { contractor } = query
  if (!contractor) return { error: 'contractor name required' }
  const pageCount = Math.min(parseInt(query.pages) || 3, 5)

  const awardFetches = []
  for (let p = 1; p <= pageCount; p++) awardFetches.push(fetchPOST('/SearchNoaServlet', { keyword: contractor, pageNo: String(p), size: '50' }))
  const ecmsFetch = fetchPOST('/AdvSearcheCMSServlet', {
    action: 'geteCMSList', keyword: '', contractAwardTo: contractor,
    expCertNo: '', officeId: '', contractStartDtFrom: '', contractStartDtTo: '',
    contractEndDtFrom: '', contractEndDtTo: '', departmentId: '', tenderId: '',
    contractAmount: '', procurementMethod: '', procurementNature: '',
    contAwrdSearchOpt: '', exCertSearchOpt: '', exCertificateNo: '', tendererId: '',
    procType: '', pageNo: '1', size: '50',
  })

  const [awardPages, ecmsHtml] = await Promise.all([Promise.all(awardFetches), ecmsFetch])
  const allAwards = []
  for (const html of awardPages) allAwards.push(...parseAwardRows(html))
  const wins = allAwards.filter(a => a.winnerName.toLowerCase().includes(contractor.toLowerCase()))

  const natureMap = {}
  const ecmsRe = /<tr[^>]*class='bgColor[^']*'[^>]*>([\s\S]*?)<\/tr>/gi
  let em
  while ((em = ecmsRe.exec(ecmsHtml)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let cm
    while ((cm = cellRe.exec(em[1])) !== null) cells.push(cm[1])
    if (cells.length < 8) continue
    const sl = parseInt(strip(cells[0]))
    if (isNaN(sl)) continue
    const typeInfo = strip(cells[2]).split(',').map(s => s.trim())
    const nature = typeInfo[0] || 'Unknown'
    natureMap[nature] = (natureMap[nature] || 0) + 1
  }

  const districtMap = {}, peMap = {}, monthMap = {}, quarterMap = {}, yearMap = {}
  let totalValue = 0
  const sizeProfile = { small: 0, medium: 0, large: 0, mega: 0 }
  for (const w of wins) {
    districtMap[w.district] = (districtMap[w.district] || 0) + 1
    peMap[w.procuringEntity] = (peMap[w.procuringEntity] || 0) + 1
    totalValue += w.contractValueCrore * 10000000
    const v = w.contractValueCrore
    if (v < 1) sizeProfile.small++
    else if (v < 10) sizeProfile.medium++
    else if (v < 50) sizeProfile.large++
    else sizeProfile.mega++
    const date = parseDate(w.awardDate)
    if (date) {
      const mo = date.getMonth() + 1
      monthMap[mo] = (monthMap[mo] || 0) + 1
      quarterMap[`Q${Math.ceil(mo / 3)}`] = (quarterMap[`Q${Math.ceil(mo / 3)}`] || 0) + 1
      const yr = date.getFullYear()
      yearMap[yr] = (yearMap[yr] || 0) + 1
    }
  }

  const topDistrict = Object.entries(districtMap).sort((a, b) => b[1] - a[1])[0]
  const topPE = Object.entries(peMap).sort((a, b) => b[1] - a[1])[0]
  const topMonth = Object.entries(monthMap).sort((a, b) => b[1] - a[1])[0]
  const topQuarter = Object.entries(quarterMap).sort((a, b) => b[1] - a[1])[0]

  const districts = Object.keys(districtMap).length
  const geoConc = topDistrict ? Math.round((topDistrict[1] / wins.length) * 100) : 0

  const sectorEntries = Object.entries(natureMap)
  const sectorTotal = sectorEntries.reduce((s, e) => s + e[1], 0)
  const specializationIndex = sectorTotal > 0 ? Math.round(sectorEntries.reduce((s, [, c]) => s + ((c / sectorTotal) * 100) ** 2, 0)) : 0
  const topSector = sectorEntries.sort((a, b) => b[1] - a[1])[0]

  const preferredSize = Object.entries(sizeProfile).sort((a, b) => b[1] - a[1])[0]?.[0] || 'medium'
  const totalPEs = Object.keys(peMap).length
  const loyaltyPercent = topPE ? Math.round((topPE[1] / wins.length) * 100) : 0

  const years = Object.entries(yearMap).sort((a, b) => a[0] - b[0])
  let trajectory = 'stable'
  if (years.length >= 2) {
    const recent = years.slice(-2).reduce((s, e) => s + e[1], 0) / 2
    const older = years.slice(0, Math.max(1, years.length - 2)).reduce((s, e) => s + e[1], 0) / Math.max(1, years.length - 2)
    if (recent > older * 1.3) trajectory = 'growing'
    else if (recent < older * 0.7) trajectory = 'declining'
  }
  const activeSince = years.length > 0 ? years[0][0] : null

  let fingerprint = 'Diversified'
  if (geoConc > 60) fingerprint = 'Geographic Specialist'
  else if (specializationIndex > 5000) fingerprint = 'Sector Specialist'
  else if (loyaltyPercent > 50) fingerprint = 'PE Loyal'
  else if (trajectory === 'growing') fingerprint = 'Growth Player'

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const monthlyDist = {}
  for (let m = 1; m <= 12; m++) monthlyDist[monthNames[m - 1]] = monthMap[m] || 0

  return {
    contractor, totalWins: wins.length, totalValue, activeSince, fingerprint,
    dna: {
      geoSpread: { districts, topDistrict: topDistrict?.[0] || '', concentration: geoConc },
      sectorFocus: { sectors: sectorEntries.slice(0, 10).map(([name, count]) => ({ name, count })), specializationIndex, topSector: topSector?.[0] || '' },
      sizeProfile: { ...sizeProfile, preferredSize },
      peLoyalty: { totalPEs, topPE: topPE?.[0] || '', loyaltyPercent },
      timing: { peakMonth: topMonth ? monthNames[parseInt(topMonth[0]) - 1] : '', peakQuarter: topQuarter?.[0] || '', monthlyDistribution: monthlyDist },
      trajectory,
    },
  }
}

// === PE DEPENDENCY ===
async function handlePEDependency(query) {
  const { keyword } = query
  if (!keyword) return { error: 'keyword required' }
  const pageCount = Math.min(parseInt(query.pages) || 3, 5)
  const fetches = []
  for (let p = 1; p <= pageCount; p++) fetches.push(fetchPOST('/SearchNoaServlet', { keyword, pageNo: String(p), size: '50' }))
  const htmlPages = await Promise.all(fetches)
  const awards = []
  for (const html of htmlPages) awards.push(...parseAwardRows(html))

  const byPE = {}
  for (const a of awards) {
    if (!byPE[a.procuringEntity]) byPE[a.procuringEntity] = []
    byPE[a.procuringEntity].push(a)
  }

  const peList = []
  let criticalPEs = 0, highDependency = 0
  for (const [pe, peAwards] of Object.entries(byPE)) {
    const contractorMap = {}
    let totalValue = 0
    for (const a of peAwards) {
      contractorMap[a.winnerName] = (contractorMap[a.winnerName] || 0) + 1
      totalValue += a.contractValueCrore * 10000000
    }
    const contractors = Object.entries(contractorMap).sort((a, b) => b[1] - a[1]).map(([name, wins]) => ({
      name, wins, share: Math.round((wins / peAwards.length) * 100),
    }))
    const topContractor = contractors[0]
    const topShare = topContractor ? topContractor.share : 0
    const uniqueContractors = contractors.length
    const hhi = Math.round(contractors.reduce((s, c) => s + (c.share) ** 2, 0))

    let dependencyLevel = 'Low'
    if (topShare > 50) { dependencyLevel = 'Critical'; criticalPEs++ }
    else if (topShare > 35) { dependencyLevel = 'High'; highDependency++ }
    else if (topShare > 20) dependencyLevel = 'Moderate'

    const singleSourceRisk = uniqueContractors < 3

    peList.push({
      pe, totalAwards: peAwards.length, totalValue, uniqueContractors,
      topContractor: topContractor?.name || '', topContractorShare: topShare,
      hhi, dependencyLevel, singleSourceRisk,
      contractors: contractors.slice(0, 10),
    })
  }

  peList.sort((a, b) => b.topContractorShare - a.topContractorShare)
  return {
    keyword,
    peList: peList.slice(0, 30),
    summary: { criticalPEs, highDependency, totalAnalyzed: peList.length },
    riskiestPEs: peList.slice(0, 5).map(p => ({ pe: p.pe, topContractor: p.topContractor, share: p.topContractorShare, level: p.dependencyLevel })),
  }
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
      case 'ownership': result = await handleOwnership(query); break
      case 'anomalies': result = await handleAnomalies(query); break
      case 'timeline': result = await handleTimeline(query); break
      case 'rivalry': result = await handleRivalry(query); break
      case 'cartel': result = await handleCartel(query); break
      case 'pe-scoreboard': result = await handlePEScoreboard(query); break
      case 'seasonal': result = await handleSeasonal(query); break
      case 'growth': result = await handleGrowth(query); break
      case 'ministry-spend': result = await handleMinistrySpend(query); break
      case 'bid-predict': result = await handleBidPredict(query); break
      case 'market-share': result = await handleMarketShare(query); break
      case 'method-breakdown': result = await handleMethodBreakdown(query); break
      case 'universal-search': result = await handleUniversalSearch(query); break
      case 'compare': result = await handleCompare(query); break
      case 'risk-score': result = await handleRiskScore(query); break
      case 'network-graph': result = await handleNetworkGraph(query); break
      case 'bid-gap': result = await handleBidGap(query); break
      case 'contractor-dna': result = await handleContractorDNA(query); break
      case 'pe-dependency': result = await handlePEDependency(query); break
      default: return res.status(400).json({ error: 'Invalid action' })
    }
    if (result.error) return res.status(400).json(result)
    return res.json(result)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
