import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let cache = null;

function loadData() {
  if (cache) return cache;
  const raw = fs.readFileSync(path.join(__dirname, 'awards-intel.json'), 'utf8');
  cache = JSON.parse(raw);
  return cache;
}

function matchScore(record, keywords) {
  let score = 0;
  const text = `${record.p} ${record.w} ${record.k} ${record.m} ${record.e}`.toLowerCase();
  for (const kw of keywords) {
    if (text.includes(kw.toLowerCase())) score++;
  }
  return score;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { mode, keyword, winner, ministry, district, minValue, maxValue, limit = '50' } = req.query;

  try {
    const data = loadData();
    let results = data;

    if (keyword) {
      const kws = keyword.toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
      results = results.filter(r => {
        const text = `${r.p} ${r.k} ${r.w} ${r.m} ${r.af}`.toLowerCase();
        return kws.some(k => text.includes(k));
      });
    }

    if (winner) {
      const w = winner.toLowerCase();
      results = results.filter(r => r.w.toLowerCase().includes(w));
    }

    if (ministry) {
      const m = ministry.toLowerCase();
      results = results.filter(r => r.m.toLowerCase().includes(m));
    }

    if (district) {
      const d = district.toLowerCase();
      results = results.filter(r => r.d.toLowerCase().includes(d));
    }

    if (minValue) results = results.filter(r => r.v >= parseFloat(minValue));
    if (maxValue) results = results.filter(r => r.v <= parseFloat(maxValue));

    if (mode === 'similar') {
      const kws = (keyword || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
      results = data
        .map(r => ({ ...r, _score: matchScore(r, kws) }))
        .filter(r => r._score > 0)
        .sort((a, b) => b._score - a._score);
    }

    if (mode === 'rate') {
      const vals = results.map(r => r.v).filter(v => v > 0).sort((a, b) => a - b);
      const n = vals.length;
      if (n === 0) return res.json({ count: 0 });

      const median = n % 2 === 0 ? (vals[n / 2 - 1] + vals[n / 2]) / 2 : vals[Math.floor(n / 2)];
      const avg = vals.reduce((s, v) => s + v, 0) / n;
      const p25 = vals[Math.floor(n * 0.25)];
      const p75 = vals[Math.floor(n * 0.75)];
      const min = vals[0];
      const max = vals[n - 1];

      const winners = {};
      for (const r of results) {
        if (!winners[r.w]) winners[r.w] = { name: r.w, wins: 0, totalValue: 0, avgValue: 0 };
        winners[r.w].wins++;
        winners[r.w].totalValue += r.v;
      }
      for (const w of Object.values(winners)) w.avgValue = Math.round(w.totalValue / w.wins);
      const topWinners = Object.values(winners).sort((a, b) => b.wins - a.wins).slice(0, 15);

      return res.json({
        count: n,
        min, max, avg: Math.round(avg), median: Math.round(median),
        p25: Math.round(p25), p75: Math.round(p75),
        suggestedLow: Math.round(p25 * 0.95),
        suggestedHigh: Math.round(p75 * 1.02),
        topWinners,
        methods: countField(results, 'pm'),
        districts: countField(results, 'd'),
      });
    }

    if (mode === 'predict') {
      const winners = {};
      for (const r of results) {
        if (!winners[r.w]) winners[r.w] = { name: r.w, wins: 0, totalValue: 0, avgValue: 0, methods: {}, districts: {}, keywords: {} };
        const w = winners[r.w];
        w.wins++;
        w.totalValue += r.v;
        w.methods[r.pm] = (w.methods[r.pm] || 0) + 1;
        w.districts[r.d] = (w.districts[r.d] || 0) + 1;
        w.keywords[r.k] = (w.keywords[r.k] || 0) + 1;
      }

      const totalContracts = results.length;
      const predictions = Object.values(winners)
        .map(w => {
          w.avgValue = Math.round(w.totalValue / w.wins);
          w.winRate = Math.round((w.wins / totalContracts) * 10000) / 100;
          let score = w.wins * 10;
          if (ministry) {
            const mLower = ministry.toLowerCase();
            const mWins = results.filter(r => r.w === w.name && r.m.toLowerCase().includes(mLower)).length;
            score += mWins * 20;
          }
          if (district) {
            const dLower = district.toLowerCase();
            const dWins = results.filter(r => r.w === w.name && r.d.toLowerCase().includes(dLower)).length;
            score += dWins * 15;
          }
          w.score = score;
          return w;
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 20);

      return res.json({ totalContracts, predictions });
    }

    if (mode === 'competitor') {
      const w = (winner || '').toLowerCase();
      const companyRecords = results.filter(r => r.w.toLowerCase().includes(w));
      const summary = {
        name: companyRecords[0]?.w || winner,
        totalWins: companyRecords.length,
        totalValue: companyRecords.reduce((s, r) => s + r.v, 0),
        avgValue: 0,
        methods: countField(companyRecords, 'pm'),
        districts: countField(companyRecords, 'd'),
        keywords: countField(companyRecords, 'k'),
        recentContracts: companyRecords.slice(0, 20),
      };
      summary.avgValue = summary.totalWins ? Math.round(summary.totalValue / summary.totalWins) : 0;
      return res.json(summary);
    }

    const lim = Math.min(parseInt(limit), 200);
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1200');
    return res.json({ results: results.slice(0, lim), total: results.length });
  } catch (err) {
    return res.status(500).json({ error: 'Intelligence query failed', message: err.message });
  }
};

function countField(arr, field) {
  const counts = {};
  for (const r of arr) {
    const val = r[field] || 'Unknown';
    counts[val] = (counts[val] || 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, count]) => ({ name, count }));
}
