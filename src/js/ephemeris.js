/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\ephemeris.js */
/* Pure-JS Astronomical Planetary Ephemeris Engine (Geocentric Ecliptic Longitudes, Zodiac Signs, Major Aspects & Ingresses) */

window.TradeMasterEphemeris = (function() {
  'use strict';

  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;

  const ZODIAC = [
    { name: 'Aries', symbol: '♈' },
    { name: 'Taurus', symbol: '♉' },
    { name: 'Gemini', symbol: '♊' },
    { name: 'Cancer', symbol: '♋' },
    { name: 'Leo', symbol: '♌' },
    { name: 'Virgo', symbol: '♍' },
    { name: 'Libra', symbol: '♎' },
    { name: 'Scorpio', symbol: '♏' },
    { name: 'Sagittarius', symbol: '♐' },
    { name: 'Capricorn', symbol: '♑' },
    { name: 'Aquarius', symbol: '♒' },
    { name: 'Pisces', symbol: '♓' }
  ];

  // Simplified J2000 Keplerian orbital elements (Paul Schlyter / NASA JPL approximations, accurate ~0.5°–1.5°)
  const PLANET_ELEMENTS = {
    Mercury: { N0: 48.3313, Nd: 3.24587e-5, i0: 7.0047, id: 5.00e-8, w0: 29.1241, wd: 1.01444e-5, a: 0.387098, e0: 0.205635, ed: 5.59e-10, M0: 168.6562, Md: 4.0923344368, emoji: '☿️' },
    Venus:   { N0: 76.6799, Nd: 2.46590e-5, i0: 3.3946, id: 2.75e-8, w0: 54.8910, wd: 1.38374e-5, a: 0.723330, e0: 0.006773, ed: -1.302e-9, M0: 48.0052,  Md: 1.6021302244, emoji: '♀️' },
    Mars:    { N0: 49.5574, Nd: 2.11081e-5, i0: 1.8497, id: -1.78e-8, w0: 286.5016, wd: 2.92961e-5, a: 1.523688, e0: 0.093405, ed: 2.516e-9, M0: 18.6021,  Md: 0.5240207766, emoji: '♂️' },
    Jupiter: { N0: 100.4542, Nd: 2.76854e-5, i0: 1.3030, id: -1.557e-7, w0: 273.8777, wd: 1.64505e-5, a: 5.20256, e0: 0.048498, ed: 4.469e-9, M0: 19.8950,  Md: 0.0830853001, emoji: '♃' },
    Saturn:  { N0: 113.6634, Nd: 2.38980e-5, i0: 2.4886, id: -1.081e-7, w0: 339.3939, wd: 2.97661e-5, a: 9.55475, e0: 0.055546, ed: -9.499e-9, M0: 316.9670, Md: 0.0334442282, emoji: '♄' }
  };

  function normDeg(deg) {
    return ((deg % 360) + 360) % 360;
  }

  // Days since J2000.0 (2000-01-01 12:00 UTC -> Schlyter d = days from 1999-12-31 00:00 UTC)
  function daysSinceEpoch(date) {
    const ref = Date.UTC(1999, 11, 31, 0, 0, 0);
    return (date.getTime() - ref) / 86400000;
  }

  function getSunHelioEarthPos(d) {
    const w = 282.9404 + 4.70935e-5 * d;
    const e = 0.016709 - 1.151e-9 * d;
    const M = normDeg(356.0470 + 0.9856002585 * d);
    const E = M + RAD2DEG * e * Math.sin(M * DEG2RAD) * (1 + e * Math.cos(M * DEG2RAD));
    const xv = Math.cos(E * DEG2RAD) - e;
    const yv = Math.sqrt(1 - e * e) * Math.sin(E * DEG2RAD);
    const v = Math.atan2(yv, xv) * RAD2DEG;
    const r = Math.sqrt(xv * xv + yv * yv);
    const lonsun = normDeg(v + w);
    return {
      sunLon: lonsun,
      xs: r * Math.cos(lonsun * DEG2RAD),
      ys: r * Math.sin(lonsun * DEG2RAD)
    };
  }

  function getPlanetGeocentricLon(name, d, sunObj) {
    const el = PLANET_ELEMENTS[name];
    const N = normDeg(el.N0 + el.Nd * d);
    const i = el.i0 + el.id * d;
    const w = normDeg(el.w0 + el.wd * d);
    const a = el.a;
    const e = el.e0 + el.ed * d;
    const M = normDeg(el.M0 + el.Md * d);

    // Solve Kepler's equation (2 iterations)
    let E = M + RAD2DEG * e * Math.sin(M * DEG2RAD) * (1 + e * Math.cos(M * DEG2RAD));
    for (let k = 0; k < 2; k++) {
      E = E - (E - RAD2DEG * e * Math.sin(E * DEG2RAD) - M) / (1 - e * Math.cos(E * DEG2RAD));
    }

    const xv = a * (Math.cos(E * DEG2RAD) - e);
    const yv = a * (Math.sqrt(1 - e * e) * Math.sin(E * DEG2RAD));
    const v = Math.atan2(yv, xv) * RAD2DEG;
    const r = Math.sqrt(xv * xv + yv * yv);

    const vw = (v + w) * DEG2RAD;
    const Nr = N * DEG2RAD;
    const ir = i * DEG2RAD;

    const xh = r * (Math.cos(Nr) * Math.cos(vw) - Math.sin(Nr) * Math.sin(vw) * Math.cos(ir));
    const yh = r * (Math.sin(Nr) * Math.cos(vw) + Math.cos(Nr) * Math.sin(vw) * Math.cos(ir));

    // Geocentric coordinates = heliocentric planet + geocentric sun
    const xg = xh + sunObj.xs;
    const yg = yh + sunObj.ys;
    return normDeg(Math.atan2(yg, xg) * RAD2DEG);
  }

  function formatZodiac(lon) {
    const idx = Math.floor(lon / 30) % 12;
    const deg = (lon % 30).toFixed(1);
    return {
      sign: ZODIAC[idx].name,
      symbol: ZODIAC[idx].symbol,
      degree: deg,
      text: `${ZODIAC[idx].symbol} ${ZODIAC[idx].name} ${deg}°`
    };
  }

  function signedAngleDelta(lon2, lon1) {
    let diff = (lon2 - lon1) % 360;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff;
  }

  function getPlanetSpeed(name, d) {
    const sunPrev = getSunHelioEarthPos(d - 0.5);
    const sunNext = getSunHelioEarthPos(d + 0.5);
    const lonPrev = getPlanetGeocentricLon(name, d - 0.5, sunPrev);
    const lonNext = getPlanetGeocentricLon(name, d + 0.5, sunNext);
    return signedAngleDelta(lonNext, lonPrev); // deg/day
  }

  function getAllPositions(date = new Date()) {
    const d = daysSinceEpoch(date);
    const sunObj = getSunHelioEarthPos(d);

    const positions = [
      {
        name: 'Sun',
        emoji: '☀️',
        lon: sunObj.sunLon,
        speed: 0.9856,
        isRetrograde: false,
        isStationary: false,
        motionLabel: 'Direct',
        zodiac: formatZodiac(sunObj.sunLon)
      }
    ];

    ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].forEach(p => {
      const lon = getPlanetGeocentricLon(p, d, sunObj);
      const speed = getPlanetSpeed(p, d);
      const isStationary = Math.abs(speed) < 0.06;
      const isRetrograde = speed < 0;
      const motionLabel = isStationary ? '⚡ Stationary' : isRetrograde ? '℞ Retrograde' : 'Direct';
      positions.push({
        name: p,
        emoji: PLANET_ELEMENTS[p].emoji,
        lon,
        speed: Number(speed.toFixed(3)),
        isRetrograde,
        isStationary,
        motionLabel,
        zodiac: formatZodiac(lon)
      });
    });

    return positions;
  }

  function getMercuryMotion(date = new Date()) {
    const d = daysSinceEpoch(date);
    const sunObj = getSunHelioEarthPos(d);
    const lon = getPlanetGeocentricLon('Mercury', d, sunObj);
    const speed = getPlanetSpeed('Mercury', d);
    return {
      lon,
      zodiac: formatZodiac(lon),
      speed: Number(speed.toFixed(3)),
      isRetrograde: speed < 0,
      isStationary: Math.abs(speed) < 0.08
    };
  }

  function angleDiff(a, b) {
    let diff = Math.abs(a - b) % 360;
    if (diff > 180) diff = 360 - diff;
    return diff;
  }

  const MAJOR_ASPECTS = [
    { name: 'Conjunction', angle: 0, symbol: '☌', bias: 'REVERSAL', impact: 'Titik Balik Energi Baru', color: '#4f46e5', bg: '#eef2ff' },
    { name: 'Square', angle: 90, symbol: '□', bias: 'VOLATILE', impact: 'Tekanan & Volatilitas Tajam', color: '#dc2626', bg: '#fef2f2' },
    { name: 'Trine', angle: 120, symbol: '△', bias: 'BULLISH', impact: 'Harmoni & Aliran Tren Naik', color: '#059669', bg: '#ecfdf5' },
    { name: 'Opposition', angle: 180, symbol: '☍', bias: 'REVERSAL', impact: 'Puncak Ketegangan (Top/Bottom)', color: '#d97706', bg: '#fffbeb' }
  ];

  // Translate planet pair + aspect into actionable crypto/BTC price impact analysis
  function getPriceActionAnalysis(p1Name, p2Name, asp) {
    const pairSet = new Set([p1Name, p2Name]);
    const hasSaturn = pairSet.has('Saturn');
    const hasJupiter = pairSet.has('Jupiter');
    const hasMars = pairSet.has('Mars');
    const hasVenus = pairSet.has('Venus');

    if (asp.name === 'Trine') {
      if (hasJupiter || hasVenus) {
        return '🟢 Dampak Harga: Sentimen optimis & likuiditas mengalir masuk. Cocok untuk HOLD posisi long atau ikuti breakout naik.';
      }
      return '🟢 Dampak Harga: Pergerakan tren cenderung mulus tanpa banyak jebakan (minim whipsaw).';
    }
    if (asp.name === 'Square') {
      if (hasSaturn) {
        return '🔴 Dampak Harga: Tekanan jual / tertahan resistensi kuat (efek rem Saturnus). Rawan koreksi atau retest support — jangan FOMO beli di pucuk!';
      }
      if (hasMars) {
        return '🔴 Dampak Harga: Lonjakan volatilitas agresif & rawan stop-hunt (sapu likuidasi long/short). Pakai leverage rendah atau tunggu candle close.';
      }
      return '🔴 Dampak Harga: Tarik-menarik kuat pembeli vs penjual. Biasanya memicu ayunan harga tajam (swing) di sekitar tanggal ini.';
    }
    if (asp.name === 'Opposition') {
      return '🟠 Dampak Harga: Puncak ketegangan pasar! Sering menandai akhir sebuah dorongan (puncak reli / dasar koreksi) — siapkan aksi reversal atau Take Profit.';
    }
    // Conjunction
    if (hasJupiter || hasVenus) {
      return '🟣 Dampak Harga: Awal siklus baru bernuansa positif — perhatikan sinyal pantulan naik (Time Support) tepat di tanggal ini.';
    }
    if (hasSaturn || hasMars) {
      return '🟣 Dampak Harga: Energi pemicu tren besar! Jika harga sedang di bawah (oversold), sering menjadi pemicu pembalikan tajam; waspada spike volatilitas.';
    }
    return '🟣 Dampak Harga: Titik temu siklus — potensi perubahan arah tren dalam ±2 hari dari tanggal ini.';
  }

  const _aspectRangeCache = new Map();

  // Scan exact planetary aspects over any date range (e.g., all the way to Dec 31, 2027!)
  function getAspectsInRange(startDate = new Date(), endDate = new Date(2027, 11, 31), maxResults = 40) {
    const startKey = startDate.toISOString().slice(0, 10);
    const endKey = endDate.toISOString().slice(0, 10);
    const cacheKey = `${startKey}:${endKey}:${maxResults}`;
    if (_aspectRangeCache.has(cacheKey)) {
      return _aspectRangeCache.get(cacheKey);
    }

    const events = [];
    const activeClusters = {};
    const startMidnight = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate(), 12, 0, 0);
    const endMidnight = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 12, 0, 0);
    const totalDays = Math.max(1, Math.ceil((endMidnight.getTime() - startMidnight.getTime()) / 86400000));
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    for (let offset = 0; offset <= totalDays; offset++) {
      const checkDate = new Date(startMidnight.getTime() + offset * 86400000);
      const pos = getAllPositions(checkDate);

      for (let i = 0; i < pos.length; i++) {
        for (let j = i + 1; j < pos.length; j++) {
          const p1 = pos[i];
          const p2 = pos[j];
          // For long-range (>60 days), skip only ultra-frequent Mercury-Sun / Mercury-Venus noise while keeping Mercury-Outer Planet signals
          if (totalDays > 60 && ((p1.name === 'Mercury' && (p2.name === 'Sun' || p2.name === 'Venus')) || (p2.name === 'Mercury' && (p1.name === 'Sun' || p1.name === 'Venus')))) continue;

          const diff = angleDiff(p1.lon, p2.lon);
          for (const asp of MAJOR_ASPECTS) {
            const orb = Math.abs(diff - asp.angle);
            if (orb <= 1.15) {
              const key = `${p1.name}-${p2.name}-${asp.name}`;
              const checkDayStart = new Date(checkDate.getFullYear(), checkDate.getMonth(), checkDate.getDate());
              const daysAway = Math.round((checkDayStart.getTime() - todayStart.getTime()) / 86400000);
              const candidate = {
                date: checkDate,
                daysAway,
                pair: `${p1.emoji} ${p1.name} ${asp.symbol} ${p2.emoji} ${p2.name}`,
                aspectName: `${asp.name} (${asp.angle}°)`,
                bias: asp.bias,
                orb: orb.toFixed(1),
                orbNum: orb,
                impact: asp.impact,
                priceAnalysis: getPriceActionAnalysis(p1.name, p2.name, asp),
                color: asp.color,
                bg: asp.bg
              };

              const existing = activeClusters[key];
              if (!existing || (offset - existing.offset) >= 25) {
                const idx = events.length;
                events.push(candidate);
                activeClusters[key] = { offset, orbNum: orb, idx };
              } else if (orb < existing.orbNum) {
                // Keep the tightest exact orb day within the active aspect window (e.g., Dec 10 Mercury Square Mars 0.5°)
                events[existing.idx] = candidate;
                existing.offset = offset;
                existing.orbNum = orb;
              }
            }
          }
        }
      }
    }

    events.sort((a, b) => a.date.getTime() - b.date.getTime());
    const sliced = events.slice(0, maxResults);
    if (_aspectRangeCache.size > 24) _aspectRangeCache.clear();
    _aspectRangeCache.set(cacheKey, sliced);
    return sliced;
  }

  function getUpcomingAspects(startDate = new Date(), daysAhead = 35) {
    const endDate = new Date(startDate.getTime() + daysAhead * 86400000);
    return getAspectsInRange(startDate, endDate, 12);
  }

  function formatDaysAwayLabel(daysAway) {
    if (daysAway === 0) return 'Hari Ini';
    if (daysAway > 0) return `H-${daysAway}`;
    return `H+${Math.abs(daysAway)}`;
  }

  function getNextTriggerSummary(date = new Date()) {
    const upcoming = getUpcomingAspects(date, 45);
    const nextEvt = upcoming.find(a => a.daysAway >= 0) || upcoming[0];
    if (!nextEvt) {
      return { text: 'Pantau jendela Lunar Astronacci', daysAway: null, bias: 'REVERSAL' };
    }
    const dStr = nextEvt.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    const hTag = formatDaysAwayLabel(nextEvt.daysAway);
    return {
      text: `${nextEvt.pair} ${nextEvt.aspectName} (${dStr}, ${hTag})`,
      daysAway: nextEvt.daysAway,
      bias: nextEvt.bias,
      impact: nextEvt.impact
    };
  }

  // Planetary risk/timing signal for unified Crypto + Indo Stock portfolio management
  function getPortfolioTimingSignal(date = new Date()) {
    const mercury = getMercuryMotion(date);
    const trigger = getNextTriggerSummary(date);
    const isNearWindow = trigger.daysAway !== null && trigger.daysAway >= 0 && trigger.daysAway <= 5;
    let posture = 'DISIPLIN HOLD & CICIL';
    let tone = 'info';
    let advice = `Jendela terdekat: ${trigger.text}. Pertahankan porsi kas untuk buy-on-weakness.`;

    if (mercury.isRetrograde || mercury.isStationary) {
      posture = 'WASPADA WHIPSAW (MERCURY ℞)';
      tone = 'warn';
      advice = `Mercury ${mercury.isStationary ? 'Stationary' : 'Retrograde'} di ${mercury.zodiac.text}: kurangi leverage & hindari kejar pucuk di Crypto maupun Big Caps BEI.`;
    } else if (isNearWindow && trigger.bias === 'VOLATILE') {
      posture = 'JENDELA VOLATILITAS DEKAT';
      tone = 'warn';
      advice = `${trigger.text} sudah dekat — siapkan SL/trailing stop agar floating profit tetap aman.`;
    } else if (isNearWindow && trigger.bias === 'BULLISH') {
      posture = 'HARMONI TREN NAIK';
      tone = 'bull';
      advice = `${trigger.text} mendukung aliran tren positif untuk Crypto & Big Caps BEI.`;
    } else if (isNearWindow) {
      posture = 'JENDELA REVERSAL DEKAT';
      tone = 'info';
      advice = `${trigger.text} — pantau area beli PRZ untuk akumulasi terukur.`;
    }

    return {
      posture,
      tone,
      advice,
      triggerText: trigger.text,
      mercuryRetrograde: mercury.isRetrograde || mercury.isStationary
    };
  }

  // Unified valuation & floating PnL calculator across Crypto (USD) and Saham BEI (IDR/Lot)
  function computePortfolioMetrics(positions = [], cryptoPriceMap = {}, idxStockMap = {}, usdIdrRate = 16300) {
    const fx = (isFinite(Number(usdIdrRate)) && Number(usdIdrRate) > 1000) ? Number(usdIdrRate) : 16300;
    const rows = [];
    let totalCostIdr = 0;
    let totalValueIdr = 0;
    let cryptoValueIdr = 0;
    let cryptoCostIdr = 0;
    let idxValueIdr = 0;
    let idxCostIdr = 0;
    let winnersCount = 0;
    let losersCount = 0;

    (Array.isArray(positions) ? positions : []).forEach((pos) => {
      if (!pos || !pos.symbol) return;
      const marketType = pos.marketType === 'IDX' ? 'IDX' : 'CRYPTO';
      const symbol = String(pos.symbol).trim().toUpperCase();
      const qty = Number(pos.qty) || 0;
      const avgPrice = Number(pos.avgPrice) || 0;
      if (qty <= 0 || avgPrice <= 0) return;

      if (marketType === 'IDX') {
        const shares = qty * 100; // 1 lot BEI = 100 lembar
        const stockInfo = idxStockMap[symbol];
        const livePrice = (stockInfo && stockInfo.price > 0) ? Number(stockInfo.price) : avgPrice;
        const isLive = Boolean(stockInfo && stockInfo.price > 0);
        const costIdr = shares * avgPrice;
        const valueIdr = shares * livePrice;
        const pnlIdr = valueIdr - costIdr;
        const pnlPct = costIdr > 0 ? (pnlIdr / costIdr) * 100 : 0;

        totalCostIdr += costIdr;
        totalValueIdr += valueIdr;
        idxCostIdr += costIdr;
        idxValueIdr += valueIdr;
        if (pnlIdr >= 0) winnersCount += 1;
        else losersCount += 1;

        rows.push({
          ...pos,
          marketType: 'IDX',
          symbol,
          displayName: symbol,
          qty,
          shares,
          avgPrice,
          livePrice,
          isLive,
          costIdr,
          valueIdr,
          pnlIdr,
          costUsd: costIdr / fx,
          valueUsd: valueIdr / fx,
          pnlUsd: pnlIdr / fx,
          pnlPct
        });
      } else {
        const normSym = (symbol === 'GOLD' || symbol === 'XAU') ? 'PAXG' : symbol;
        const liveCandidate = Number(cryptoPriceMap[normSym] || cryptoPriceMap[symbol] || 0);
        const livePrice = liveCandidate > 0 ? liveCandidate : avgPrice;
        const isLive = liveCandidate > 0;
        const costUsd = qty * avgPrice;
        const valueUsd = qty * livePrice;
        const pnlUsd = valueUsd - costUsd;
        const costIdr = costUsd * fx;
        const valueIdr = valueUsd * fx;
        const pnlIdr = pnlUsd * fx;
        const pnlPct = costUsd > 0 ? (pnlUsd / costUsd) * 100 : 0;

        totalCostIdr += costIdr;
        totalValueIdr += valueIdr;
        cryptoCostIdr += costIdr;
        cryptoValueIdr += valueIdr;
        if (pnlIdr >= 0) winnersCount += 1;
        else losersCount += 1;

        rows.push({
          ...pos,
          marketType: 'CRYPTO',
          symbol: normSym,
          displayName: normSym === 'PAXG' ? 'Gold (PAXG)' : normSym,
          qty,
          shares: qty,
          avgPrice,
          livePrice,
          isLive,
          costUsd,
          valueUsd,
          pnlUsd,
          costIdr,
          valueIdr,
          pnlIdr,
          pnlPct
        });
      }
    });

    const totalPnlIdr = totalValueIdr - totalCostIdr;
    const totalPnlPct = totalCostIdr > 0 ? (totalPnlIdr / totalCostIdr) * 100 : 0;
    const cryptoPnlIdr = cryptoValueIdr - cryptoCostIdr;
    const idxPnlIdr = idxValueIdr - idxCostIdr;
    const cryptoSharePct = totalValueIdr > 0 ? (cryptoValueIdr / totalValueIdr) * 100 : 0;
    const idxSharePct = totalValueIdr > 0 ? (idxValueIdr / totalValueIdr) * 100 : 0;

    return {
      rows,
      usdIdrRate: fx,
      totalCostIdr,
      totalValueIdr,
      totalPnlIdr,
      totalPnlPct,
      totalCostUsd: totalCostIdr / fx,
      totalValueUsd: totalValueIdr / fx,
      totalPnlUsd: totalPnlIdr / fx,
      cryptoValueIdr,
      cryptoPnlIdr,
      cryptoSharePct,
      idxValueIdr,
      idxPnlIdr,
      idxSharePct,
      winnersCount,
      losersCount
    };
  }

  function getCycleWindowConfluence(date = new Date()) {
    const mercury = getMercuryMotion(date);
    const upcoming = getUpcomingAspects(date, 21);
    const reversalOrVolatile = upcoming.filter(a => a.daysAway >= 0 && a.daysAway <= 10 && (a.bias === 'REVERSAL' || a.bias === 'VOLATILE' || a.bias === 'BULLISH'));
    const nextEvt = upcoming.find(a => a.daysAway >= 0) || upcoming[0] || null;
    const hasNearTrigger = Boolean(mercury.isStationary || mercury.isRetrograde || reversalOrVolatile.length > 0);
    return {
      hasNearTrigger,
      mercuryStationary: mercury.isStationary,
      mercuryRetrograde: mercury.isRetrograde,
      nearAspectCount: reversalOrVolatile.length,
      nextAspectBias: nextEvt ? nextEvt.bias : 'REVERSAL',
      nextAspectImpact: nextEvt ? nextEvt.impact : '',
      nextAspectText: nextEvt ? `${nextEvt.pair} ${nextEvt.aspectName} (${formatDaysAwayLabel(nextEvt.daysAway)})` : 'Siklus Lunar Aktif'
    };
  }

  function getWaveAstroTimeSync(waveCode = 'W2', date = new Date()) {
    const mercury = getMercuryMotion(date);
    const scanStart = new Date(date.getTime() - 2 * 86400000);
    const scanEnd = new Date(date.getTime() + 38 * 86400000);
    const windowAspects = getAspectsInRange(scanStart, scanEnd, 16);

    // Prioritize active ±2 day window first, then nearest upcoming aspect
    const activeWindow = windowAspects.filter(a => Math.abs(a.daysAway) <= 2);
    const futureAspects = windowAspects.filter(a => a.daysAway >= 0);

    let targetAspect = null;
    if (activeWindow.length > 0) {
      if (waveCode === 'W3' || waveCode === 'W5' || waveCode === 'WC') {
        targetAspect = activeWindow.find(a => a.bias === 'VOLATILE' || a.bias === 'REVERSAL') || activeWindow[0];
      } else {
        targetAspect = activeWindow[0];
      }
    } else if (futureAspects.length > 0) {
      if (waveCode === 'W5' || waveCode === 'WC') {
        targetAspect = futureAspects.find(a => a.bias === 'REVERSAL' || a.bias === 'VOLATILE') || futureAspects[0];
      } else {
        targetAspect = futureAspects[0];
      }
    } else {
      targetAspect = windowAspects[0] || null;
    }

    if (!targetAspect) {
      return {
        hasAspect: false,
        aspectPair: 'Siklus Lunar',
        aspectName: 'Lunar Window',
        shortTag: '🌙 Lunar Window',
        dateLabel: date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
        daysAway: 0,
        daysAwayLabel: 'Aktif',
        isActiveWindow: false,
        bias: 'REVERSAL',
        color: '#4f46e5',
        bg: '#eef2ff',
        syncHeadline: 'Pantau jendela Lunar & Mercury terdekat.',
        syncAdvice: 'Gunakan konfirmasi penutupan candle harian di zona PRZ sebelum entry.',
        mercuryRetrograde: mercury.isRetrograde || mercury.isStationary
      };
    }

    const dStr = targetAspect.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    const daysTag = formatDaysAwayLabel(targetAspect.daysAway);
    const isActiveWindow = Math.abs(targetAspect.daysAway) <= 2;

    let syncHeadline = '';
    let syncAdvice = '';
    if (waveCode === 'W3') {
      syncHeadline = `Titik jenuh / akselerasi Wave 3 tersinkron dengan ${targetAspect.pair} (${dStr}, ${daysTag})`;
      syncAdvice = isActiveWindow
        ? 'Jendela aspek aktif (±2 hari): waspadai spike volatilitas & potensi puncak sementara Wave 3 menuju pullback Wave 4.'
        : `Pantau potensi kelelahan impuls Wave 3 (1.618x) mendekati ${dStr} (${daysTag}) untuk amankan profit bertahap.`;
    } else if (waveCode === 'WC') {
      syncHeadline = `Titik jenuh koreksi Wave C mengarah ke ${targetAspect.pair} (${dStr}, ${daysTag})`;
      syncAdvice = isActiveWindow
        ? 'Jendela pembalikan aktif (±2 hari): cari sinyal kapitulasi / pantulan Wave C di area PRZ sebelum masuk Wave 1 baru.'
        : `Siapkan pantauan reversal bottom Wave C menjelang ${dStr} (${daysTag}); jangan kejar sebelum ada konfirmasi struktur.`;
    } else if (waveCode === 'W5') {
      syncHeadline = `Zona jenuh Wave 5 selaras dengan ${targetAspect.pair} (${dStr}, ${daysTag})`;
      syncAdvice = 'Potensi berakhirnya 5 gelombang naik sangat tinggi di sekitar tanggal aspek ini — prioritaskan Take Profit & waspadai koreksi A-B-C.';
    } else if (waveCode === 'W4') {
      syncHeadline = `Konsolidasi Wave 4 menuju pemicu ${targetAspect.pair} (${dStr}, ${daysTag})`;
      syncAdvice = 'Selama harga bertahan di atas puncak Wave 1, jendela aspek ini berpotensi memicu dorongan akhir Wave 5.';
    } else {
      syncHeadline = `Pemicu lanjutan Wave 2 → Wave 3 tersinkron dengan ${targetAspect.pair} (${dStr}, ${daysTag})`;
      syncAdvice = isActiveWindow
        ? 'Jendela waktu Astronacci sedang aktif (±2 hari): area PRZ Wave 2 menjadi titik akumulasi ideal sebelum konfirmasi Wave 3.'
        : `Perhatikan reaksi harga di Golden Pocket menjelang ${dStr} (${daysTag}) sebagai pemicu impuls Wave 3.`;
    }

    const cleanShortPair = targetAspect.pair.replace(/\s+/g, ' ').trim();
    return {
      hasAspect: true,
      aspectPair: targetAspect.pair,
      aspectName: targetAspect.aspectName,
      shortTag: `${cleanShortPair} (${dStr})`,
      date: targetAspect.date,
      dateLabel: dStr,
      daysAway: targetAspect.daysAway,
      daysAwayLabel: daysTag,
      isActiveWindow,
      orb: targetAspect.orb,
      bias: targetAspect.bias,
      color: targetAspect.color,
      bg: targetAspect.bg,
      impact: targetAspect.impact,
      syncHeadline,
      syncAdvice,
      mercuryRetrograde: mercury.isRetrograde || mercury.isStationary
    };
  }

  return {
    getAllPositions,
    getMercuryMotion,
    getUpcomingAspects,
    getAspectsInRange,
    getNextTriggerSummary,
    getPortfolioTimingSignal,
    getCycleWindowConfluence,
    getWaveAstroTimeSync,
    computePortfolioMetrics
  };
})();
