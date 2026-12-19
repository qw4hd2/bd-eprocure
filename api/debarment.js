import https from 'https'

const EGP_IP = '131.186.50.80'
const EGP_HOST = 'www.eprocure.gov.bd'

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

function parseDebarment(html) {
  const rows = []
  const re = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let m
  while ((m = re.exec(html)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let cm
    while ((cm = cellRe.exec(m[1])) !== null) cells.push(cm[1].replace(/<[^>]*>/g, '').trim())
    if (cells.length >= 4) {
      const sl = parseInt(cells[0])
      if (isNaN(sl)) continue
      rows.push({
        sl,
        companyName: cells[1] || '',
        reason: cells[2] || '',
        debarmentDate: cells[3] || '',
        expiryDate: cells[4] || '',
        district: cells[5] || '',
      })
    }
  }
  return rows
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  try {
    const html = await fetchPOST('/InitDebarment', {
      dtFrom: '01/01/2020', dtTo: '31/12/2026'
    })

    if (!html || html.length < 50) {
      const pageHtml = await fetchGET('/resources/common/DebarmentRpt.jsp')
      return res.json({ debarredTenderers: [], note: 'Debarment data requires specific search parameters', rawLength: pageHtml.length })
    }

    const debarredTenderers = parseDebarment(html)
    return res.json({ debarredTenderers, totalRecords: debarredTenderers.length })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
