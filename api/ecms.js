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

function parseECMS(html) {
  const rows = []
  const re = /<tr[^>]*class='bgColor[^']*'[^>]*>([\s\S]*?)<\/tr>/gi
  let m
  while ((m = re.exec(html)) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let cm
    while ((cm = cellRe.exec(m[1])) !== null) cells.push(cm[1])
    if (cells.length < 8) continue

    const sl = parseInt(cells[0]?.replace(/<[^>]*>/g, '').trim())
    if (isNaN(sl)) continue

    const orgParts = cells[1]?.replace(/<[^>]*>/g, '').split(',').map(s => s.trim()).filter(Boolean)
    const typeInfo = cells[2]?.replace(/<[^>]*>/g, '').split(',').map(s => s.trim()).filter(Boolean)

    const contractCell = cells[3] || ''
    const detailLink = contractCell.match(/Id=(\d+)/)
    const contractDesc = contractCell.replace(/<[^>]*>/g, '').trim()

    const contractor = cells[4]?.replace(/<[^>]*>/g, '').trim()
    const tendererId = cells[5]?.replace(/<[^>]*>/g, '').trim()
    const certNo = cells[6]?.replace(/<[^>]*>/g, '').trim()
    const contractAmount = parseFloat(cells[7]?.replace(/<[^>]*>/g, '').trim()) || 0

    const dateCell = cells[8]?.replace(/<[^>]*>/g, '').trim() || ''
    const dates = dateCell.split(/\s+/).filter(s => s.match(/\d{2}-\w{3}-\d{4}/))

    const status = cells[9]?.replace(/<[^>]*>/g, '').trim() || ''

    rows.push({
      sl,
      division: orgParts[0] || '',
      organization: orgParts[1] || '',
      office: orgParts[2] || '',
      procurementNature: typeInfo[0] || '',
      procurementType: typeInfo[1] || '',
      procurementMethod: typeInfo[2] || '',
      contractDescription: contractDesc.substring(0, 300),
      detailId: detailLink?.[1] || '',
      contractor,
      tendererId,
      certificateNo: certNo,
      contractAmount,
      startDate: dates[0] || '',
      endDate: dates[1] || '',
      status,
    })
  }

  const totalMatch = html.match(/id="totalPages"\s+value="(\d+)"/)
  const totalPages = totalMatch ? parseInt(totalMatch[1]) : 1

  return { rows, totalPages }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  const { keyword, contractor, page = '1', size = '20', district } = req.query

  try {
    const html = await fetchPOST('/AdvSearcheCMSServlet', {
      action: 'geteCMSList',
      keyword: keyword || '',
      expCertNo: '',
      officeId: '',
      contractAwardTo: contractor || '',
      contractStartDtFrom: '', contractStartDtTo: '',
      contractEndDtFrom: '', contractEndDtTo: '',
      departmentId: '', tenderId: '',
      contractAmount: '',
      procurementMethod: '', procurementNature: '',
      contAwrdSearchOpt: '', exCertSearchOpt: '',
      exCertificateNo: '', tendererId: '',
      procType: '',
      pageNo: page, size,
    })

    const { rows, totalPages } = parseECMS(html)
    return res.json({ contracts: rows, totalPages, page: parseInt(page), totalRecords: rows.length })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
