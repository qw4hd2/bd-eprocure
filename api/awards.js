const https = require('https');

const EGP_IP = '131.186.50.80';
const EGP_HOST = 'www.eprocure.gov.bd';

function fetchFromEGP(path, body) {
  return new Promise((resolve, reject) => {
    const postData = new URLSearchParams(body).toString();
    const req = https.request({
      hostname: EGP_IP,
      port: 443,
      path,
      method: 'POST',
      rejectUnauthorized: false,
      headers: {
        'Host': EGP_HOST,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function parseAwards(html) {
  const awards = [];
  const rowRegex = /<tr\s+class='(bgColor-white|bgColor-Green)'>([\s\S]*?)<\/tr>/g;
  let match;

  while ((match = rowRegex.exec(html)) !== null) {
    const rowHtml = match[2];
    const cells = [];
    const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/g;
    let cellMatch;
    while ((cellMatch = cellRegex.exec(rowHtml)) !== null) {
      cells.push(cellMatch[1]);
    }
    if (cells.length < 8) continue;

    const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

    const linkMatch = cells[2].match(/href="([^"]+)"/);
    const href = linkMatch ? linkMatch[1] : '';
    const params = {};
    if (href.includes('?')) {
      new URLSearchParams(href.split('?')[1]).forEach((v, k) => params[k] = v);
    }

    const descMatch = cells[2].match(/<span class="more">([\s\S]*?)<\/span>/);

    awards.push({
      tenderId: params.tenderid || params.tenderId || '',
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
  const totalRecords = totalMatch ? parseInt(totalMatch[1]) : 0;

  return { awards, totalRecords };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { page = '1', size = '25', keyword = '' } = req.query;

  try {
    const html = await fetchFromEGP('/SearchNoaServlet', {
      keyword,
      pageNo: page,
      size,
    });

    const { awards, totalRecords } = parseAwards(html);

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      awards,
      totalRecords,
      page: parseInt(page),
      pageSize: parseInt(size),
      totalPages: Math.ceil(totalRecords / parseInt(size)),
    });
  } catch (err) {
    return res.status(502).json({ error: 'Failed to fetch from e-GP', message: err.message });
  }
};
