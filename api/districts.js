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

let cachedDistricts = null

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=172800')

  if (cachedDistricts) return res.json({ districts: cachedDistricts })

  try {
    const html = await fetchPOST('/ComboServlet', { objectId: '136', funName: 'stateComboNOA' })
    const districts = []
    const re = /<option\s+value='([^']+)'>([^<]+)<\/option>/gi
    let m
    while ((m = re.exec(html)) !== null) {
      if (m[1].trim()) districts.push({ value: m[1].trim(), label: m[2].trim() })
    }
    cachedDistricts = districts
    return res.json({ districts })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
