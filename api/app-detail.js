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

function extractField(html, label) {
  const re = new RegExp(label + '[\\s\\S]*?<td[^>]*>([\\s\\S]*?)</td>', 'i')
  const m = html.match(re)
  return m ? m[1].replace(/<[^>]*>/g, '').trim() : ''
}

function parseLots(html) {
  const lotsSection = html.match(/Lot Details[\s\S]*?<table[\s\S]*?<\/table>/i)
  if (!lotsSection) return []
  const lots = []
  const re = /<tr[^>]*class="bgColor[^"]*"[^>]*>([\s\S]*?)<\/tr>/gi
  let m
  while ((m = re.exec(lotsSection[0])) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let cm
    while ((cm = cellRe.exec(m[1])) !== null) cells.push(cm[1].replace(/<[^>]*>/g, '').trim())
    if (cells.length >= 5) {
      lots.push({
        lotNo: cells[0],
        description: cells[1],
        quantity: parseFloat(cells[2]) || 0,
        unit: cells[3],
        estimatedCost: parseFloat(cells[4]) || 0,
      })
    }
  }
  return lots
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  const { appId, pkgId } = req.query
  if (!appId || !pkgId) return res.status(400).json({ error: 'appId and pkgId required' })

  try {
    const html = await fetchGET(`/resources/common/ViewPackageDetail.jsp?appId=${appId}&pkgId=${pkgId}&pkgType=Package&from=home`)

    const detail = {
      appId, pkgId,
      ministry: extractField(html, 'Ministry'),
      division: extractField(html, 'Division'),
      organization: extractField(html, 'Organization'),
      peOffice: extractField(html, 'PE Office and Code'),
      budgetType: extractField(html, 'Budget Type'),
      financialYear: extractField(html, 'Financial Year'),
      projectName: extractField(html, 'Project Name'),
      procuringEntity: extractField(html, 'Procuring Entity'),
      district: extractField(html, 'District'),
      procurementNature: extractField(html, 'Procurement Nature'),
      typeOfEmergency: extractField(html, 'Type of Emergency'),
      packageNo: extractField(html, 'Package No'),
      packageDescription: extractField(html, 'Package Description'),
      category: extractField(html, 'Category'),
      approvingAuthority: extractField(html, 'Approving Authority'),
      procurementMethod: extractField(html, 'Procurement Method'),
      procurementType: extractField(html, 'Procurement Type'),
      packageType: extractField(html, 'Package Type'),
      sourceOfFund: extractField(html, 'Source of Fund'),
      developmentPartners: extractField(html, 'Development Partners'),
      lots: parseLots(html),
      estimatedCost: parseFloat(extractField(html, 'Package Estimated Cost')) || 0,
      dates: {
        advertisement: extractField(html, 'Expected Date of Advertisement'),
        submission: extractField(html, 'Expected Date of submission'),
        opening: extractField(html, 'Expected Date of Opening'),
        evaluationReport: extractField(html, 'Expected Date of Submission of Evaluation'),
        approvalForAward: extractField(html, 'Expected Date of Approval for Award'),
        noa: extractField(html, 'Expected Date of Issuance of the NOA'),
        signing: extractField(html, 'Expected Date of Signing'),
        completion: extractField(html, 'Expected Date of Completion'),
      },
      totalTimeToSigning: parseInt(extractField(html, 'Total Time to Contract Signing')) || 0,
      signedBy: (html.match(/Electronically Signed By\s*:\s*(.*?)<\/td>/i) || [])[1]?.trim() || '',
    }

    return res.json(detail)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
