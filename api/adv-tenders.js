import https from 'https'

const EGP_IP = '131.186.50.80'
const EGP_HOST = 'www.eprocure.gov.bd'

function fetchPOST(path, body) {
  const data = new URLSearchParams(body).toString();
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: EGP_IP, port: 443, path, method: 'POST', rejectUnauthorized: false,
      headers: { 'Host': EGP_HOST, 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(data), 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => resolve(d)); });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function parseTenderRows(html) {
  const rows = [];
  const re = /<tr[^>]*class='bgColor[^']*'[^>]*>([\s\S]*?)<\/tr>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const cells = [];
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let cm;
    while ((cm = cellRe.exec(m[1])) !== null) cells.push(cm[1]);
    if (cells.length < 5) continue;

    const sl = parseInt(cells[0]?.replace(/<[^>]*>/g, '').trim());
    if (isNaN(sl)) continue;

    const idCell = cells[1]?.replace(/<[^>]*>/g, '').trim() || '';
    const idParts = idCell.split(',').map(s => s.trim());
    const tenderId = idParts[0] || '';
    const refNo = idParts[1] || '';
    const status = idParts[2] || '';

    const descCell = cells[2] || '';
    const tenderIdMatch = descCell.match(/value="(\d+)"/);
    const description = descCell.replace(/<[^>]*>/g, '').trim().replace(/^(Goods|Works|Services),?\s*/i, '');
    const type = descCell.match(/^(Goods|Works|Services)/i)?.[1] || '';

    const orgCell = cells[3]?.replace(/<[^>]*>/g, '').trim() || '';
    const orgParts = orgCell.split(',').map(s => s.trim()).filter(Boolean);

    const methodCell = cells[4]?.replace(/<[^>]*>/g, '').trim() || '';
    const methodParts = methodCell.split(',').map(s => s.trim()).filter(Boolean);

    const dateCell = cells[5]?.replace(/<[^>]*>/g, '').trim() || '';
    const dates = dateCell.split(',').map(s => s.trim()).filter(Boolean);

    rows.push({
      sl,
      tenderId: tenderIdMatch?.[1] || tenderId,
      refNo,
      status,
      type,
      description: description.slice(0, 300),
      ministry: orgParts[0] || '',
      organization: orgParts[1] || '',
      office: orgParts[2] || '',
      procurementNature: methodParts[0] || '',
      procurementMethod: methodParts[1] || '',
      publishDate: dates[0] || '',
      closingDate: dates[1] || '',
    });
  }

  const totalMatch = html.match(/id="totalPages"\s+value="(\d+)"/);
  const totalPages = totalMatch ? parseInt(totalMatch[1]) : 1;
  return { rows, totalPages };
}

const METHOD_CODE = { OTM: '1', LTM: '2', DPM: '3', RFQL: '4', RFP: '5' }
const NATURE_CODE = { Goods: '1', Works: '2', Services: '3' }

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const {
    keyword = '', page = '1', size = '20',
    pubFrom, pubTo, closeFrom, closeTo,
    procMethod = '0', procNature = '', procType = '',
    budgetType = '', departmentId = '', office = '',
    tenderId = '0', refNo = '', h = 't'
  } = req.query;

  try {
    const body = {
      funName: 'AllTenders',
      keyword,
      pageNo: page,
      size,
      pubDtFrm: pubFrom || '',
      pubDtTo: pubTo || '',
      closeDtFrm: closeFrom || '',
      closeDtTo: closeTo || '',
      procMethod: METHOD_CODE[procMethod] || procMethod,
      procNature: NATURE_CODE[procNature] || procNature,
      procType,
      budgetType,
      departmentId,
      office,
      tenderId,
      refNo,
      viewType: '',
      cpvCategory: '',
      h,
    };

    const html = await fetchPOST('/TenderDetailsServlet', body);
    const { rows, totalPages } = parseTenderRows(html);

    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
    return res.json({ tenders: rows, totalPages, page: parseInt(page) });
  } catch (err) {
    return res.status(500).json({ error: 'Advanced search failed', message: err.message });
  }
};
