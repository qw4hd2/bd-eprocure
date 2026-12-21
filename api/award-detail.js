import https from 'https';

const EGP_IP = '131.186.50.80';
const EGP_HOST = 'www.eprocure.gov.bd';

function fetchGET(path) {
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: EGP_IP, port: 443, path, method: 'GET', rejectUnauthorized: false,
      headers: { 'Host': EGP_HOST, 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => resolve(d)); });
    req.on('error', reject);
    req.end();
  });
}

function strip(s) { return s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); }

function parseBeneficialOwnership(html) {
  const owners = []
  const boSection = html.match(/Beneficial\s*Ownership[\s\S]*?<table[^>]*>([\s\S]*?)<\/table>/i)
  if (!boSection) return owners
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let m
  while ((m = rowRe.exec(boSection[1])) !== null) {
    const cells = []
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let cm
    while ((cm = cellRe.exec(m[1])) !== null) cells.push(strip(cm[1]))
    if (cells.length >= 3) {
      const sl = parseInt(cells[0])
      if (!isNaN(sl)) {
        owners.push({
          name: cells[1] || '',
          designation: cells[2] || '',
          ownership: cells[3] || '',
        })
      }
    }
  }
  return owners
}

function parseAwardDetail(html) {
  const data = {};
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/g;
  let match;
  while ((match = rowRegex.exec(html)) !== null) {
    const cells = [];
    const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/g;
    let cm;
    while ((cm = cellRegex.exec(match[1])) !== null) cells.push(strip(cm[1]));
    if (cells.length >= 2 && cells[0]) {
      const key = cells[0].replace(/\s*:\s*$/, '').trim();
      if (key && key.length < 200) data[key] = cells[1];
    }
  }

  return {
    ministry: data['Ministry/Division'] || '',
    agency: data['Agency'] || '',
    procuringEntity: data['Procuring Entity Name'] || '',
    district: data['Procuring Entity District'] || '',
    procurementMethod: data['Procurement Method (National/International)'] || '',
    budgetSource: data['Budget and Source of Funds'] || '',
    developmentPartner: data['Development Partner (if applicable)'] || '',
    packageNo: data['Tender/Proposal Package No.'] || '',
    packageName: data['Tender/Proposal Package Name'] || '',
    advertisedDate: data['Date of Advertisement'] || '',
    noaDate: data['Date of Notification of Award'] || '',
    contractSignedDate: data['Date of Contract Signing'] || '',
    contractStartDate: data['Proposed Date of Contract Start'] || '',
    contractEndDate: data['Proposed Date of Contract Completion'] || '',
    tendersSold: parseInt(data['No. of Tenders/Proposals Sold']) || 0,
    tendersReceived: parseInt(data['No. of Tenders/Proposals Received']) || 0,
    tendersResponsive: parseInt(data['Tenders/Proposals Responsive']) || 0,
    contractNo: data['Contract No'] || '',
    contractPrice: parseFloat((data['Contract Price'] || '0').replace(/[^0-9.]/g, '')) || 0,
    contractPriceRaw: data['Contract Price'] || '',
    winnerName: data['Name of Supplier/Contractor/Consultant'] || data['Name of the Economic Operator (Supplier/Contractor/Service Provider/Consultant)'] || '',
    winnerAddress: data['Location of Supplier/Contractor/Consultant'] || '',
    deliveryLocation: data['Location of Delivery/Works/Service Delivery'] || '',
    authorizedOfficer: data['Name of Authorised Officer'] || '',
    officerDesignation: data['Designation of Authorised Officer'] || '',
    beneficialOwnership: parseBeneficialOwnership(html),
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { pkgLotId, tenderId } = req.query;
  if (!pkgLotId || !tenderId) return res.status(400).json({ error: 'Missing pkgLotId and tenderId' });

  try {
    const html = await fetchGET(`/resources/common/ViewAwardedContracts.jsp?pkgLotId=${pkgLotId}&tenderid=${tenderId}`);
    const detail = parseAwardDetail(html);
    detail.tenderId = tenderId;
    detail.pkgLotId = pkgLotId;

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200');
    return res.status(200).json(detail);
  } catch (err) {
    return res.status(502).json({ error: 'Failed to fetch award detail', message: err.message });
  }
}
