import https from 'https'

const EGP_IP = '131.186.50.80'
const EGP_HOST = 'www.eprocure.gov.bd'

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
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

let cached = { session: null, ts: 0 }

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const username = process.env.EGP_USERNAME;
  const password = process.env.EGP_PASSWORD;
  if (!username || !password) {
    return res.status(500).json({ error: 'EGP credentials not configured' });
  }

  if (cached.session && Date.now() - cached.ts < 10 * 60 * 1000) {
    const check = await egpRequest('GET', '/Dashboard.jsp', null, `JSESSIONID=${cached.session}`);
    if (check.status !== 302 || !check.headers.location?.includes('Login')) {
      return res.json({ session: cached.session });
    }
  }

  try {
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
    if (!jsMatch) return res.status(401).json({ error: 'Login failed' });

    const verify = await egpRequest('GET', '/Dashboard.jsp', null, allCookies);
    if (verify.status === 302 && verify.headers.location?.includes('Login')) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    cached = { session: jsMatch[1], ts: Date.now() };
    return res.json({ session: jsMatch[1] });
  } catch (err) {
    return res.status(502).json({ error: 'e-GP connection failed', message: err.message });
  }
}
