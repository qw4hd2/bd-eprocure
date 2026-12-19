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

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  const { keyword, page = '1', size = '10' } = req.query

  if (!keyword) return res.status(400).json({ error: 'keyword required' })

  try {
    const [awardsHtml, appHtml] = await Promise.all([
      fetchPOST('/SearchNoaServlet', { keyword, pageNo: page, size }),
      fetchPOST('/SearchAPPServlet', { action: 'Search', financialYear: '2025-2026', pageNo: '1', size: '50' }),
    ])

    const awards = []
    const awardRe = /<tr\s+class='(bgColor-white|bgColor-Green)'>([\s\S]*?)<\/tr>/g
    let m
    while ((m = awardRe.exec(awardsHtml)) !== null) {
      const cells = []
      const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/g
      let cm
      while ((cm = cellRe.exec(m[2])) !== null) cells.push(cm[1])
      if (cells.length < 8) continue

      const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
      const linkMatch = cells[2].match(/pkgLotId=(\d+)&tenderid=(\d+)/)
      const descMatch = cells[2].match(/<span class="more">([\s\S]*?)<\/span>/)

      awards.push({
        tenderId: linkMatch?.[2] || '',
        pkgLotId: linkMatch?.[1] || '',
        ministry: strip(cells[1]),
        description: descMatch ? strip(descMatch[1]) : strip(cells[2]),
        procuringEntity: strip(cells[3]),
        district: strip(cells[4]),
        awardDate: strip(cells[5]),
        winnerName: strip(cells[6]),
        contractValueCrore: parseFloat(strip(cells[7])) || 0,
        contractValueBDT: (parseFloat(strip(cells[7])) || 0) * 10000000,
      })
    }

    const detailPromises = awards.slice(0, 5).map(async (award) => {
      if (!award.pkgLotId || !award.tenderId) return award
      try {
        const html = await fetchGET(`/ViewAwardedContracts.jsp?pkgLotId=${award.pkgLotId}&tenderId=${award.tenderId}`)
        const priceMatch = html.match(/Contract\s*Price[\s\S]*?<td[^>]*>([\d,\.]+)<\/td>/i)
        if (priceMatch) award.exactContractPrice = parseFloat(priceMatch[1].replace(/,/g, ''))

        const soldMatch = html.match(/Tender[s]?\s*Sold[\s\S]*?<td[^>]*>(\d+)<\/td>/i)
        const recvMatch = html.match(/Tender[s]?\s*Received[\s\S]*?<td[^>]*>(\d+)<\/td>/i)
        if (soldMatch) award.tendersSold = parseInt(soldMatch[1])
        if (recvMatch) award.tendersReceived = parseInt(recvMatch[1])
      } catch {}
      return award
    })

    const enrichedAwards = await Promise.all(detailPromises)

    const comparisons = enrichedAwards.map(award => {
      const kw = keyword.toLowerCase()
      const desc = award.description.toLowerCase()
      return {
        ...award,
        estimatedCost: null,
        savings: null,
        savingsPercent: null,
        note: 'Cross-reference with Budget Plans to compare estimated vs actual cost',
      }
    })

    return res.json({
      comparisons,
      keyword,
      page: parseInt(page),
      totalAwards: awards.length,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
