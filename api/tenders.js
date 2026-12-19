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

function parseTenders(html) {
  const tenders = [];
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
    if (cells.length < 6) continue;

    const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

    const idRaw = strip(cells[1]);
    const idParts = idRaw.split(',').map(s => s.trim());

    const idMatch = cells[2].match(/name="id"\s+value="(\d+)"/);
    const tenderId = idMatch ? idMatch[1] : idParts[0];

    const descMatch = cells[2].match(/<(?:span class="more"|p)>([\s\S]*?)<\/(?:span|p)>/);
    const description = descMatch ? strip(descMatch[1]) : strip(cells[2]);

    const orgText = strip(cells[3]);
    const orgParts = orgText.split(/,/).map(s => s.trim()).filter(Boolean);

    const methodText = strip(cells[4]);
    const dateText = strip(cells[5]);
    const dateParts = dateText.split(',').map(s => s.trim());

    const labelMatch = cells[1].match(/<label[^>]*>([\s\S]*?)<\/label>/);
    const status = labelMatch ? strip(labelMatch[1]) : 'Unknown';

    tenders.push({
      tenderId,
      refNo: idParts[1] || '',
      status,
      description,
      ministry: orgParts[0] || '',
      procuringEntity: orgParts.slice(1).join(', '),
      procurementMethod: methodText.split(',').pop()?.trim() || '',
      procurementType: methodText.split(',')[0]?.trim() || '',
      publishDate: dateParts[0] || '',
      closingDate: dateParts[1] || '',
    });
  }

  const totalMatch = html.match(/id="totalPages"\s+value="(\d+)"/);
  const totalRecords = totalMatch ? parseInt(totalMatch[1]) : 0;

  return { tenders, totalRecords };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { page = '1', size = '25', keyword = '' } = req.query;

  try {
    const html = await fetchFromEGP('/TenderDetailsServlet', {
      funName: 'AllTenders',
      keyword,
      pageNo: page,
      size,
      homeWSearch: 'homeWSearch',
      approve: 'false',
      h: 't',
    });

    const { tenders, totalRecords } = parseTenders(html);

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      tenders,
      totalRecords,
      page: parseInt(page),
      pageSize: parseInt(size),
      totalPages: Math.ceil(totalRecords / parseInt(size)),
    });
  } catch (err) {
    return res.status(502).json({ error: 'Failed to fetch from e-GP', message: err.message });
  }
};
