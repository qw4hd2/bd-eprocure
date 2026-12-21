import https from 'https';

const EGP_IP = '131.186.50.80';
const EGP_HOST = 'www.eprocure.gov.bd';

function fetchPOST(path, body) {
  return new Promise((resolve, reject) => {
    const postData = new URLSearchParams(body).toString();
    const req = https.request({
      hostname: EGP_IP, port: 443, path, method: 'POST', rejectUnauthorized: false,
      headers: {
        'Host': EGP_HOST, 'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => resolve(d)); });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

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

function parseAwards(html) {
  const awards = [];
  const rowRegex = /<tr\s+class='(bgColor-white|bgColor-Green)'>([\s\S]*?)<\/tr>/g;
  let match;
  while ((match = rowRegex.exec(html)) !== null) {
    const cells = [];
    const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/g;
    let cm;
    while ((cm = cellRegex.exec(match[2])) !== null) cells.push(cm[1]);
    if (cells.length < 8) continue;

    const linkMatch = cells[2].match(/href="([^"]+)"/);
    const href = linkMatch ? linkMatch[1] : '';
    const params = {};
    if (href.includes('?')) new URLSearchParams(href.split('?')[1]).forEach((v, k) => params[k] = v);

    const descMatch = cells[2].match(/<span class="more">([\s\S]*?)<\/span>/);
    awards.push({
      tenderId: params.tenderid || '',
      pkgLotId: params.pkgLotId || '',
      ministry: strip(cells[1]),
      description: descMatch ? strip(descMatch[1]) : strip(cells[2]),
      procuringEntity: strip(cells[3]),
      district: strip(cells[4]),
      awardDate: strip(cells[5]),
      winnerName: strip(cells[6]),
      contractValueCrore: parseFloat(strip(cells[7])) || 0,
    });
  }
  const totalMatch = html.match(/id="totalPages"\s+value="(\d+)"/);
  return { awards, totalRecords: totalMatch ? parseInt(totalMatch[1]) : 0 };
}

function parseAwardDetailQuick(html) {
  const data = {};
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/g;
  let m;
  while ((m = rowRegex.exec(html)) !== null) {
    const cells = [];
    const cr = /<td[^>]*>([\s\S]*?)<\/td>/g;
    let cm;
    while ((cm = cr.exec(m[1])) !== null) cells.push(strip(cm[1]));
    if (cells.length >= 2 && cells[0]) {
      const key = cells[0].replace(/\s*:\s*$/, '').trim();
      if (key && key.length < 200) data[key] = cells[1];
    }
  }
  return {
    tendersSold: parseInt(data['No. of Tenders/Proposals Sold']) || 0,
    tendersReceived: parseInt(data['No. of Tenders/Proposals Received']) || 0,
    tendersResponsive: parseInt(data['Tenders/Proposals Responsive']) || 0,
    contractPrice: parseFloat((data['Contract Price'] || '0').replace(/[^0-9.]/g, '')) || 0,
    winnerName: data['Name of Supplier/Contractor/Consultant'] || '',
    winnerAddress: data['Location of Supplier/Contractor/Consultant'] || '',
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { keyword = '', size = '20', details = 'false' } = req.query;
  if (!keyword) return res.status(400).json({ error: 'Missing keyword' });

  try {
    const html = await fetchPOST('/SearchNoaServlet', { keyword, pageNo: '1', size });
    const { awards, totalRecords } = parseAwards(html);

    if (details === 'true' && awards.length > 0) {
      const detailPromises = awards.slice(0, 10).map(a =>
        a.pkgLotId && a.tenderId
          ? fetchGET(`/resources/common/ViewAwardedContracts.jsp?pkgLotId=${a.pkgLotId}&tenderid=${a.tenderId}`)
              .then(parseAwardDetailQuick)
              .catch(() => null)
          : Promise.resolve(null)
      );
      const detailResults = await Promise.all(detailPromises);
      awards.slice(0, 10).forEach((a, i) => {
        if (detailResults[i]) Object.assign(a, detailResults[i]);
      });
    }

    const values = awards.filter(a => a.contractValueCrore > 0).map(a => a.contractValueCrore);
    const sorted = [...values].sort((a, b) => a - b);
    const stats = values.length > 0 ? {
      count: values.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      median: sorted[Math.floor(sorted.length / 2)],
      q1: sorted[Math.floor(sorted.length * 0.25)],
      q3: sorted[Math.floor(sorted.length * 0.75)],
      avg: values.reduce((s, v) => s + v, 0) / values.length,
    } : null;

    const contractors = {};
    for (const a of awards) {
      if (a.winnerName) {
        if (!contractors[a.winnerName]) contractors[a.winnerName] = { wins: 0, totalValue: 0 };
        contractors[a.winnerName].wins++;
        contractors[a.winnerName].totalValue += a.contractValueCrore;
      }
    }
    const topContractors = Object.entries(contractors)
      .map(([name, d]) => ({ name, ...d, avgValue: d.totalValue / d.wins }))
      .sort((a, b) => b.wins - a.wins)
      .slice(0, 10);

    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json({
      awards, totalRecords, stats, topContractors,
      query: keyword,
    });
  } catch (err) {
    return res.status(502).json({ error: 'Failed', message: err.message });
  }
}
