const https = require('https');

const EGP_IP = '131.186.50.80';
const EGP_HOST = 'www.eprocure.gov.bd';

function fetchWithSession(path, params, sessionId) {
  return new Promise((resolve, reject) => {
    const qs = new URLSearchParams(params).toString();
    const fullPath = qs ? `${path}?${qs}` : path;
    const req = https.request({
      hostname: EGP_IP,
      port: 443,
      path: fullPath,
      method: 'GET',
      rejectUnauthorized: false,
      headers: {
        'Host': EGP_HOST,
        'Cookie': `JSESSIONID=${sessionId}`,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data, headers: res.headers }));
    });
    req.on('error', reject);
    req.end();
  });
}

function parseBidEvaluation(html) {
  const bidders = [];
  const tableMatch = html.match(/<table[^>]*>([\s\S]*?)<\/table>/gi) || [];

  for (const table of tableMatch) {
    const headerMatch = table.match(/<tr[^>]*>([\s\S]*?)<\/tr>/i);
    if (!headerMatch) continue;

    const headers = [];
    const thRegex = /<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi;
    let thMatch;
    while ((thMatch = thRegex.exec(headerMatch[1])) !== null) {
      headers.push(thMatch[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase());
    }

    const hasBidData = headers.some(h =>
      h.includes('bidder') || h.includes('tenderer') || h.includes('price') || h.includes('amount') || h.includes('read out')
    );
    if (!hasBidData) continue;

    const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let rowMatch;
    let isFirst = true;
    while ((rowMatch = rowRegex.exec(table)) !== null) {
      if (isFirst) { isFirst = false; continue; }

      const cells = [];
      const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
      let cellMatch;
      while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
        cells.push(cellMatch[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim());
      }

      if (cells.length < 2) continue;

      const bidder = { name: '', quotedPrice: '', correctedPrice: '', responsive: '', rank: '' };
      cells.forEach((val, i) => {
        const h = headers[i] || '';
        if (h.includes('name') || h.includes('bidder') || h.includes('tenderer')) bidder.name = val;
        else if (h.includes('quoted') || h.includes('read out') || h.includes('bid price')) bidder.quotedPrice = val;
        else if (h.includes('corrected') || h.includes('evaluated')) bidder.correctedPrice = val;
        else if (h.includes('responsive') || h.includes('status')) bidder.responsive = val;
        else if (h.includes('rank') || h.includes('position')) bidder.rank = val;
      });

      if (bidder.name) bidders.push(bidder);
    }
  }

  const ecMatch = html.match(/(?:official\s+)?estimated\s+cost[:\s]*([\d,]+\.?\d*)/i);
  const estimatedCost = ecMatch ? ecMatch[1].replace(/,/g, '') : '';

  const secMatch = html.match(/(?:tender|proposal)\s+security[:\s]*([\d,]+\.?\d*)/i);
  const securityAmount = secMatch ? secMatch[1].replace(/,/g, '') : '';

  return { bidders, estimatedCost, securityAmount };
}

function parseDocPurchasers(html) {
  const purchasers = [];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let match;

  while ((match = rowRegex.exec(html)) !== null) {
    const cells = [];
    const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let cellMatch;
    while ((cellMatch = cellRegex.exec(match[1])) !== null) {
      cells.push(cellMatch[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim());
    }
    if (cells.length >= 3 && /^\d+$/.test(cells[0])) {
      purchasers.push({
        sl: parseInt(cells[0]),
        name: cells[1],
        purchaseDate: cells[2],
        tendererId: cells[3] || '',
      });
    }
  }

  return purchasers;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { tenderId, pkgLotId, mode = 'bids' } = req.query;
  const sessionId = req.headers['x-egp-session'] || req.query.session;

  if (!tenderId) return res.status(400).json({ error: 'Missing tenderId' });
  if (!sessionId) return res.status(401).json({ error: 'Missing session. Set x-egp-session header or session query param.' });

  try {
    if (mode === 'purchasers') {
      const { body, status } = await fetchWithSession(
        '/resources/common/ViewDocPurchasers.jsp',
        { tenderId },
        sessionId
      );
      if (status === 302 || body.includes('Login.jsp')) {
        return res.status(401).json({ error: 'Session expired — re-login needed' });
      }
      return res.json({ purchasers: parseDocPurchasers(body) });
    }

    const { body, status } = await fetchWithSession(
      '/resources/common/ViewBidEvaluation.jsp',
      { tenderId },
      sessionId
    );

    if (status === 302 || body.includes('Login.jsp')) {
      return res.status(401).json({ error: 'Session expired — re-login needed' });
    }

    const result = parseBidEvaluation(body);
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.json(result);
  } catch (err) {
    return res.status(502).json({ error: 'Failed to fetch from e-GP', message: err.message });
  }
};
