import https from 'https'

const EGP_IP = '131.186.50.80'
const EGP_HOST = 'www.eprocure.gov.bd'
const CREDS = { email: process.env.EGP_EMAIL, pass: process.env.EGP_PASS }

function rawRequest(method, path, body, cookies) {
  const data = body ? new URLSearchParams(body).toString() : ''
  return new Promise((resolve, reject) => {
    const headers = {
      'Host': EGP_HOST,
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'text/html,*/*',
    }
    if (cookies) headers['Cookie'] = cookies
    if (method === 'POST') {
      headers['Content-Type'] = 'application/x-www-form-urlencoded'
      headers['Content-Length'] = Buffer.byteLength(data)
    }
    const req = https.request({
      hostname: EGP_IP, port: 443, path, method, rejectUnauthorized: false, headers,
    }, res => {
      let d = ''
      res.on('data', c => d += c)
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: d,
        cookies: (res.headers['set-cookie'] || []).map(c => c.split(';')[0]).join('; '),
      }))
    })
    req.on('error', reject)
    if (data) req.write(data)
    req.end()
  })
}

async function loginSession() {
  const login = await rawRequest('POST', '/LoginSrBean?action=checkLogin', {
    emailId: CREDS.email,
    password: CREDS.pass,
  })

  const sessionCookie = login.cookies || ''
  if (!sessionCookie.includes('JSESSIONID')) {
    throw new Error('Login failed — no JSESSIONID')
  }

  const location = login.headers.location || ''
  if (location) {
    const path = location.startsWith('http') ? new URL(location).pathname : location
    await rawRequest('GET', path, null, sessionCookie)
  }

  return sessionCookie
}

function strip(s) {
  return s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}

function parseLabelValuePairs(html) {
  const data = {}
  const re = /<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/g
  let m
  while ((m = re.exec(html)) !== null) {
    const label = strip(m[1])
    const value = strip(m[2])
    if (label.endsWith(':') && value && value.length < 500 && label.length < 100) {
      data[label.replace(/:$/, '').trim()] = value
    }
  }
  return data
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

async function handleDeepAward(query) {
  const { tenderId, pkgLotId, keyword, pages = '1' } = query

  if (tenderId && pkgLotId) {
    const session = await loginSession()
    const r = await rawRequest('GET',
      `/resources/common/ViewAwardedContracts.jsp?pkgLotId=${pkgLotId}&tenderid=${tenderId}`,
      null, session)
    const fields = parseLabelValuePairs(r.body)

    const ownerRe = /<tr[^>]*>\s*<td[^>]*>\s*(\d+)\s*<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/g
    const owners = []
    let om
    while ((om = ownerRe.exec(r.body)) !== null) {
      owners.push({
        sNo: parseInt(strip(om[1])),
        name: strip(om[2]),
        designation: strip(om[3]),
        ownershipPercent: parseFloat(strip(om[4])) || 0,
        country: strip(om[5]),
      })
    }

    return {
      ...fields,
      beneficialOwners: owners,
      _source: 'authenticated',
    }
  }

  if (keyword) {
    const session = await loginSession()
    const pageCount = Math.min(parseInt(pages) || 1, 3)
    const allAwards = []

    for (let p = 1; p <= pageCount; p++) {
      const searchR = await rawRequest('POST', '/SearchNoaServlet', {
        keyword, pageNo: String(p), size: '50',
      }, session)
      const rows = parseAwardRows(searchR.body)
      if (rows.length === 0) break

      for (const row of rows.slice(0, 10)) {
        if (!row.tenderId || !row.pkgLotId) continue
        try {
          const detailR = await rawRequest('GET',
            `/resources/common/ViewAwardedContracts.jsp?pkgLotId=${row.pkgLotId}&tenderid=${row.tenderId}`,
            null, session)
          const fields = parseLabelValuePairs(detailR.body)
          allAwards.push({ ...row, deep: fields })
        } catch (e) {
          allAwards.push({ ...row, deep: null, error: e.message })
        }
      }
    }

    return {
      keyword,
      totalDetailedAwards: allAwards.length,
      awards: allAwards,
      _source: 'authenticated',
    }
  }

  return { error: 'Provide tenderId+pkgLotId for single award, or keyword for batch' }
}

async function handleDeepDebarment(query) {
  const session = await loginSession()
  const statuses = ['0', '1']
  const allRows = []

  for (const status of statuses) {
    for (let p = 1; p <= 3; p++) {
      const r = await rawRequest('POST', '/InitDebarment', {
        action: 'getDebarListCommon',
        searchFor: 'company',
        keyword: query.keyword || '',
        statusTab: status,
        pageNo: String(p),
        size: '20',
        fromDate: '',
        toDate: '',
      }, session)

      const re = /<tr[^>]*class='bgColor[^']*'[^>]*>([\s\S]*?)<\/tr>/gi
      let m
      while ((m = re.exec(r.body)) !== null) {
        const cells = []
        const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
        let cm
        while ((cm = cellRe.exec(m[1])) !== null) cells.push(strip(cm[1]))
        if (cells.length < 4) continue
        const sl = parseInt(cells[0])
        if (isNaN(sl)) continue
        allRows.push({
          sl, companyName: cells[1], country: cells[2],
          address: cells[3], reason: cells[4] || '',
          debarmentPeriod: cells[5] || '', responsibleOrg: cells[6] || '',
          details: cells[7] || '',
          status: status === '0' ? 'Active' : 'Expired',
        })
      }
    }
  }

  return {
    debarredTenderers: allRows,
    totalRecords: allRows.length,
    active: allRows.filter(r => r.status === 'Active').length,
    expired: allRows.filter(r => r.status === 'Expired').length,
    _source: 'authenticated',
  }
}

async function handleProjectTracker(query) {
  const { keyword, pages = '2' } = query
  if (!keyword) return { error: 'keyword required' }

  const session = await loginSession()
  const pageCount = Math.min(parseInt(pages) || 2, 3)
  const projects = {}

  for (let p = 1; p <= pageCount; p++) {
    const searchR = await rawRequest('POST', '/SearchNoaServlet', {
      keyword, pageNo: String(p), size: '50',
    }, session)
    const rows = parseAwardRows(searchR.body)
    if (rows.length === 0) break

    for (const row of rows.slice(0, 15)) {
      if (!row.tenderId || !row.pkgLotId) continue
      try {
        const r = await rawRequest('GET',
          `/resources/common/ViewAwardedContracts.jsp?pkgLotId=${row.pkgLotId}&tenderid=${row.tenderId}`,
          null, session)
        const fields = parseLabelValuePairs(r.body)
        const projectCode = fields['Project/Program Code (if applicable)'] || 'Unknown'
        const projectName = fields['Project/Program Name (if applicable)'] || 'Unknown'
        const key = projectCode !== 'Unknown' ? projectCode : projectName

        if (!projects[key]) {
          projects[key] = {
            projectCode,
            projectName,
            ministry: fields['Ministry/Division'] || row.ministry,
            agency: fields['Agency'] || '',
            awards: [],
            totalValue: 0,
            contractors: new Set(),
            districts: new Set(),
          }
        }

        const value = parseFloat((fields['Contract Price'] || '0').replace(/[^0-9.]/g, '')) || row.contractValueCrore * 10000000
        projects[key].awards.push({
          tenderId: row.tenderId,
          description: row.description,
          winnerName: fields['Name of the Economic Operator (Supplier/Contractor/Service Provider/Consultant)'] || row.winnerName,
          tendererId: fields['Tenderer ID of the Economic Operator (If any)'] || '',
          contractPrice: value,
          awardDate: fields['Date of Notification of Award'] || row.awardDate,
          signingDate: fields['Date of Contract Signing'] || '',
          completionDate: fields['Expected Date of Contract Completion'] || '',
          procMethod: fields['Procurement Method (National/Internation)'] || '',
          budgetSource: fields['Budget and Source of Funds'] || '',
          devPartner: fields['Development Partner (if applicable)'] || '',
          location: fields['Location of Delivery/Works/Service Delivery'] || '',
          officer: fields['Name of Authorised Officer'] || '',
        })
        projects[key].totalValue += value
        projects[key].contractors.add(row.winnerName)
        projects[key].districts.add(row.district)
      } catch (e) { /* skip */ }
    }
  }

  const projectList = Object.values(projects).map(p => ({
    ...p,
    contractors: [...p.contractors],
    districts: [...p.districts],
    awardCount: p.awards.length,
    uniqueContractors: p.contractors.size,
  })).sort((a, b) => b.totalValue - a.totalValue)

  return {
    keyword,
    totalProjects: projectList.length,
    projects: projectList,
    _source: 'authenticated',
  }
}

async function handleOfficerTracker(query) {
  const { keyword, pages = '2' } = query
  if (!keyword) return { error: 'keyword required' }

  const session = await loginSession()
  const pageCount = Math.min(parseInt(pages) || 2, 3)
  const officers = {}

  for (let p = 1; p <= pageCount; p++) {
    const searchR = await rawRequest('POST', '/SearchNoaServlet', {
      keyword, pageNo: String(p), size: '50',
    }, session)
    const rows = parseAwardRows(searchR.body)
    if (rows.length === 0) break

    for (const row of rows.slice(0, 15)) {
      if (!row.tenderId || !row.pkgLotId) continue
      try {
        const r = await rawRequest('GET',
          `/resources/common/ViewAwardedContracts.jsp?pkgLotId=${row.pkgLotId}&tenderid=${row.tenderId}`,
          null, session)
        const fields = parseLabelValuePairs(r.body)
        const officerName = fields['Name of Authorised Officer']
        if (!officerName) continue

        const key = officerName.toUpperCase()
        if (!officers[key]) {
          officers[key] = {
            name: officerName,
            designation: fields['Designation of Authorised Officer'] || '',
            pe: fields['Procuring Entity Name'] || row.procuringEntity,
            district: row.district,
            awards: [],
            totalValue: 0,
            contractors: new Set(),
          }
        }

        const value = parseFloat((fields['Contract Price'] || '0').replace(/[^0-9.]/g, '')) || row.contractValueCrore * 10000000
        officers[key].awards.push({
          tenderId: row.tenderId,
          description: row.description,
          winnerName: row.winnerName,
          contractPrice: value,
          awardDate: row.awardDate,
        })
        officers[key].totalValue += value
        officers[key].contractors.add(row.winnerName)
      } catch (e) { /* skip */ }
    }
  }

  const officerList = Object.values(officers).map(o => ({
    ...o,
    contractors: [...o.contractors],
    awardCount: o.awards.length,
    uniqueContractors: o.contractors.size,
    favoritism: o.contractors.size === 1 && o.awards.length > 2 ? 'HIGH' :
      o.contractors.size <= 2 && o.awards.length > 3 ? 'MODERATE' : 'LOW',
  })).sort((a, b) => b.awardCount - a.awardCount)

  return {
    keyword,
    totalOfficers: officerList.length,
    officers: officerList,
    flagged: officerList.filter(o => o.favoritism !== 'LOW').length,
    _source: 'authenticated',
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
      case 'deep-award': result = await handleDeepAward(query); break
      case 'deep-debarment': result = await handleDeepDebarment(query); break
      case 'project-tracker': result = await handleProjectTracker(query); break
      case 'officer-tracker': result = await handleOfficerTracker(query); break
      default: return res.status(400).json({ error: 'Invalid action. Use: deep-award, deep-debarment, project-tracker, officer-tracker' })
    }
    if (result.error) return res.status(400).json(result)
    return res.json(result)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
