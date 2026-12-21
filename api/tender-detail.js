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

function fetchGET(path) {
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: EGP_IP,
      port: 443,
      path,
      method: 'GET',
      rejectUnauthorized: false,
      headers: {
        'Host': EGP_HOST,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.end();
  });
}

function parseKeyValue(html) {
  const data = {};
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/g;
  let match;
  while ((match = rowRegex.exec(html)) !== null) {
    const cells = [];
    const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/g;
    let cellMatch;
    while ((cellMatch = cellRegex.exec(match[1])) !== null) {
      cells.push(cellMatch[1].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim());
    }
    if (cells.length >= 2 && cells[0] && cells[1]) {
      const key = cells[0].replace(/\s*:\s*$/, '').trim();
      if (key) data[key] = cells[1];
    }
  }
  return data;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { id, pkgLotId } = req.query;
  if (!id) return res.status(400).json({ error: 'Missing tender id' });

  try {
    const result = { tenderId: id };

    // Fetch tender detail
    const tenderHtml = await fetchFromEGP('/resources/common/ViewTender.jsp', { id, h: 't' });
    const td = parseKeyValue(tenderHtml);

    result.ministry = td['Ministry'] || '';
    result.division = td['Division'] || '';
    result.organization = td['Organization'] || '';
    result.procuringEntity = td['Procuring Entity Name'] || '';
    result.district = td['Procuring Entity District'] || '';
    result.invitationRef = td['Invitation Reference No.'] || '';
    result.procurementMethod = td['Procurement Method'] || '';
    result.budgetType = td['Budget Type'] || '';
    result.sourceOfFunds = td['Source of Funds'] || '';
    result.publishDate = td['Scheduled Tender/Proposal Publication Date and Time'] || '';
    result.closingDate = td['Tender/Proposal     Closing Date and Time'] || td['Tender/Proposal Closing Date and Time'] || '';
    result.openingDate = td['Tender/Proposal    Opening Date and Time'] || td['Tender/Proposal Opening Date and Time'] || '';
    result.docPrice = td['Tender/Proposal Document Price (In BDT)'] || '';
    result.description = td['Brief Description of Goods and Related Service'] || td['Brief Description of Works and Related Service'] || '';
    result.status = td['Tender/Proposal Status'] || '';
    result.estimatedCost = td['Official Estimated Cost'] || td['Estimated Cost'] || '';
    result.securityAmount = td['Tender/Proposal Security'] || td['Tender Security'] || td['Security Amount'] || '';
    result.evaluationType = td['Evaluation Type'] || '';

    if (!result.estimatedCost && result.securityAmount) {
      const sec = parseFloat(result.securityAmount.replace(/[^0-9.]/g, ''));
      if (sec > 0) {
        result.estimatedBudgetLow = Math.round(sec / 0.03);
        result.estimatedBudgetHigh = Math.round(sec / 0.02);
        result.budgetMethod = 'back-calculated from security amount';
      }
    }

    // Fetch award detail if pkgLotId provided
    if (pkgLotId) {
      const awardHtml = await fetchGET(`/resources/common/ViewAwardedContracts.jsp?pkgLotId=${pkgLotId}&tenderid=${id}`);
      const ad = parseKeyValue(awardHtml);

      result.award = {
        contractPrice: ad['Contract Price'] || '',
        winnerName: ad['Name of the Economic Operator (Supplier/Contractor/Service Provider/Consultant)'] || '',
        tendererId: ad['Tenderer ID of the Economic Operator (If any)'] || '',
        awardDate: ad['Date of Notification of Award'] || '',
        contractDate: ad['Date of Contract Signing'] || '',
        completionDate: ad['Expected Date of Contract Completion'] || '',
      };
    }

    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json(result);
  } catch (err) {
    return res.status(502).json({ error: 'Failed to fetch from e-GP', message: err.message });
  }
};
