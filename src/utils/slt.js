export function calculateSLT(estimatedCost, bids) {
  if (!estimatedCost || !bids.length) return null;

  const ec = parseFloat(estimatedCost);
  if (isNaN(ec) || ec <= 0) return null;

  const processed = bids
    .map((bid, i) => {
      const price = parseFloat(bid.price);
      if (isNaN(price) || price <= 0) return null;

      const deviationFromEC = ((price - ec) / ec) * 100;
      const isAboveEC = price > ec;
      const isAbnormallyLow = price < ec * 0.8;

      return {
        ...bid,
        index: i + 1,
        price,
        deviationFromEC: Math.round(deviationFromEC * 100) / 100,
        isAboveEC,
        isAbnormallyLow,
        responsive: bid.responsive !== false && bid.responsive !== 'No',
      };
    })
    .filter(Boolean);

  processed.sort((a, b) => a.price - b.price);

  const responsiveBids = processed.filter(b => b.responsive);
  const avgBidPrice = processed.reduce((sum, b) => sum + b.price, 0) / processed.length;
  const responsiveAvg = responsiveBids.length
    ? responsiveBids.reduce((sum, b) => sum + b.price, 0) / responsiveBids.length
    : 0;

  const slt = responsiveBids.find(b => !b.isAbnormallyLow) || responsiveBids[0] || null;

  let rank = 1;
  for (const b of processed) {
    b.rank = rank++;
    b.isSLT = slt && b.price === slt.price && b.name === slt.name;
  }

  const savings = slt ? ec - slt.price : 0;
  const savingsPercent = slt ? ((ec - slt.price) / ec) * 100 : 0;

  return {
    estimatedCost: ec,
    bidCount: processed.length,
    responsiveCount: responsiveBids.length,
    avgBidPrice: Math.round(avgBidPrice * 100) / 100,
    responsiveAvgPrice: Math.round(responsiveAvg * 100) / 100,
    slt: slt ? {
      name: slt.name,
      price: slt.price,
      deviation: slt.deviationFromEC,
      savings: Math.round(savings * 100) / 100,
      savingsPercent: Math.round(savingsPercent * 100) / 100,
    } : null,
    bids: processed,
    abnormallyLowCount: processed.filter(b => b.isAbnormallyLow).length,
    aboveECCount: processed.filter(b => b.isAboveEC).length,
  };
}

export function formatBDT(amount) {
  if (typeof amount !== 'number') amount = parseFloat(amount);
  if (isNaN(amount)) return '—';

  if (amount >= 10000000) return `৳${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `৳${(amount / 100000).toFixed(2)} Lac`;
  return `৳${amount.toLocaleString('en-BD')}`;
}

export function parseBDT(str) {
  if (!str) return 0;
  const cleaned = str.replace(/[৳,\s]/g, '').replace(/Cr$/i, '');
  return parseFloat(cleaned) || 0;
}
