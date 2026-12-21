const https = require('https');

const EGP_IP = '131.186.50.80';
const EGP_HOST = 'www.eprocure.gov.bd';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { id } = req.query;
  if (!id) return res.status(400).json({ error: 'Missing tender id' });

  try {
    const pdfData = await new Promise((resolve, reject) => {
      const path = `/GeneratePdf?reqURL=http://www.eprocure.gov.bd/resources/common/ViewTender.jsp&reqQuery=null&folderName=TenderNotice&id=${encodeURIComponent(id)}`;
      const req2 = https.request({
        hostname: EGP_IP, port: 443, path, method: 'GET', rejectUnauthorized: false,
        headers: { 'Host': EGP_HOST, 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      }, (res2) => {
        const chunks = [];
        res2.on('data', c => chunks.push(c));
        res2.on('end', () => resolve({ buf: Buffer.concat(chunks), type: res2.headers['content-type'] }));
      });
      req2.on('error', reject);
      req2.end();
    });

    if (!pdfData.buf.length || !pdfData.buf.slice(0, 5).toString().startsWith('%PDF')) {
      return res.status(502).json({ error: 'e-GP did not return a valid PDF' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="tender-${id}.pdf"`);
    res.setHeader('Cache-Control', 's-maxage=3600');
    return res.send(pdfData.buf);
  } catch (err) {
    return res.status(502).json({ error: 'PDF generation failed', message: err.message });
  }
};
