const https = require('https');

const EGP_IP = '131.186.50.80';
const EGP_HOST = 'www.eprocure.gov.bd';

function egpRequest(method, path, body, cookies) {
  return new Promise((resolve, reject) => {
    const postData = body ? new URLSearchParams(body).toString() : '';
    const headers = {
      'Host': EGP_HOST,
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    };
    if (cookies) headers['Cookie'] = cookies;
    if (method === 'POST') {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = https.request({
      hostname: EGP_IP, port: 443, path, method,
      rejectUnauthorized: false, headers,
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: data,
      }));
    });
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const { username, password, session } = req.body || {};

  try {
    if (session) {
      const check = await egpRequest('GET', '/Dashboard.jsp', null, `JSESSIONID=${session}`);
      if (check.status === 302 && check.headers.location?.includes('Login')) {
        return res.status(401).json({ error: 'Session expired' });
      }
      return res.json({ session, valid: true });
    }

    if (!username || !password) {
      return res.status(400).json({ error: 'username and password required' });
    }

    const loginPage = await egpRequest('GET', '/Login.jsp', null, null);
    const cookies = (loginPage.headers['set-cookie'] || []).map(c => c.split(';')[0]).join('; ');

    const loginRes = await egpRequest('POST', '/LoginServlet', {
      userName: username, password, langType: 'en',
    }, cookies);

    const allCookies = [
      cookies,
      ...(loginRes.headers['set-cookie'] || []).map(c => c.split(';')[0]),
    ].join('; ');

    const jsMatch = allCookies.match(/JSESSIONID=([^;]+)/);
    if (!jsMatch) {
      return res.status(401).json({ error: 'Login failed — no session created' });
    }

    const verify = await egpRequest('GET', '/Dashboard.jsp', null, allCookies);
    if (verify.status === 302 && verify.headers.location?.includes('Login')) {
      return res.status(401).json({ error: 'Login failed — invalid credentials' });
    }

    return res.json({ session: jsMatch[1], valid: true });
  } catch (err) {
    return res.status(502).json({ error: 'e-GP connection failed', message: err.message });
  }
};
