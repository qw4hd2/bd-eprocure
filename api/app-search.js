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

function parseAPPList(html) {
  const rows = []
  const re = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let m
  while ((m = re.exec(html)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let cm
    while ((cm = cellRe.exec(m[1])) !== null) cells.push(cm[1])
    if (cells.length < 5) continue

    const ministry = cells[0]?.replace(/<[^>]*>/g, '').trim()
    const division = cells[1]?.replace(/<[^>]*>/g, '').trim()
    const organization = cells[2]?.replace(/<[^>]*>/g, '').trim()
    const projectName = cells[3]?.replace(/<[^>]*>/g, '').trim()

    const linksCell = cells[4] || ''
    const linkMatch = linksCell.match(/officeId=(\d+)/)
    const officeId = linkMatch?.[1] || ''

    const budgetTypes = []
    if (linksCell.includes('bTypeId=1')) budgetTypes.push({ id: '1', label: 'DB' })
    if (linksCell.includes('bTypeId=2')) budgetTypes.push({ id: '2', label: 'OB' })
    if (linksCell.includes('bTypeId=3')) budgetTypes.push({ id: '3', label: 'OF' })

    rows.push({ ministry, division, organization, projectName, officeId, bTypeId: budgetTypes[0]?.id || '1', budgetTypes })
  }
  return rows
}

function parseAPPPackages(html) {
  const rows = []
  const re = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let m
  while ((m = re.exec(html)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let cm
    while ((cm = cellRe.exec(m[1])) !== null) cells.push(cm[1])
    if (cells.length < 5) continue

    const sl = cells[0]?.replace(/<[^>]*>/g, '').trim()
    if (!sl || isNaN(parseInt(sl))) continue

    const projectCode = cells[1]?.replace(/<[^>]*>/g, '').trim()

    const natureAndProject = cells[2]?.replace(/<[^>]*>/g, '').replace(/,\s*\n?\s*/, '|').trim()
    const [procurementNature, projectName] = (natureAndProject || '').split('|').map(s => s?.trim())

    const pkgRaw = cells[3] || ''
    const pkgText = pkgRaw.replace(/<[^>]*>/g, '').replace(/,\s*\n?\s*/, '|').trim()
    const [packageNo, packageDesc] = pkgText.split('|').map(s => s?.trim())

    const linkMatch = pkgRaw.match(/appId=(\d+)&pkgId=(\d+)/)
    const appId = linkMatch?.[1] || ''
    const pkgId = linkMatch?.[2] || ''

    const costAndMethod = cells[4]?.replace(/<[^>]*>/g, '').replace(/,\s*\n?\s*/, '|').trim()
    const [estimatedCostStr, procurementMethod] = (costAndMethod || '').split('|').map(s => s?.trim())
    const estimatedCost = parseFloat(estimatedCostStr) || 0

    rows.push({
      sl: parseInt(sl), projectCode, procurementNature, projectName,
      packageNo, packageDesc, appId, pkgId,
      estimatedCost, procurementMethod
    })
  }
  return rows
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  const { keyword, year, page = '1', size = '10', officeId, bTypeId } = req.query

  try {
    if (officeId && bTypeId) {
      const html = await fetchPOST('/SearchAPPServlet', {
        bTypeId, pageNo: page, office: officeId, action: 'advSearch', size, keyWord: keyword || 'null'
      })
      const packages = parseAPPPackages(html)
      const totalMatch = html.match(/id="totalPages"\s+value="(\d+)"/)
      const totalPages = totalMatch ? parseInt(totalMatch[1]) : 1
      return res.json({ packages, totalPages, page: parseInt(page) })
    }

    const html = await fetchPOST('/SearchAPPServlet', {
      action: 'Search', financialYear: year || '2025-2026', pageNo: page, size
    })
    const projects = parseAPPList(html)
    const totalMatch = html.match(/id="totalPages"\s+value="(\d+)"/)
    const totalPages = totalMatch ? parseInt(totalMatch[1]) : 1
    return res.json({ projects, totalPages, page: parseInt(page) })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
