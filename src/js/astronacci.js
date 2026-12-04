/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\astronacci.js */
/* Gema Astronacci Style: Financial Astrology (Lunar & Mercury Cycles) + Fibonacci Time Cycles + Price Forecast */

window.TradeMasterAstronacci = (function() {
  'use strict';

  const SYNODIC_MONTH = 29.53058867;
  // Known New Moon reference epoch: Jan 6, 2000 18:14 UTC
  const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

  // Real Astronomical Mercury Retrograde Windows (2026-2027)
  const MERCURY_RETROGRADE_WINDOWS = [
    { start: '2026-02-26', end: '2026-03-20', sign: 'Pisces' },
    { start: '2026-06-29', end: '2026-07-23', sign: 'Cancer' },
    { start: '2026-10-24', end: '2026-11-13', sign: 'Scorpio' },
    { start: '2027-02-09', end: '2027-03-03', sign: 'Pisces / Aquarius' },
    { start: '2027-06-10', end: '2027-07-04', sign: 'Cancer / Gemini' },
    { start: '2027-10-07', end: '2027-10-28', sign: 'Scorpio / Libra' }
  ];

  // Real BTC Major Structural Pivots for Fibonacci Time Counting
  const BTC_PIVOTS = [
    { name: 'BTC Cycle ATH ($126,200)', date: '2025-10-05', type: 'HIGH' },
    { name: 'BTC 2026 Mid Low ($57,809)', date: '2026-06-28', type: 'LOW' },
    { name: 'BTC Nov 2026 Low ($55,134)', date: '2026-11-20', type: 'LOW' }
  ];

  const INITIAL_ASTRO_BATCH = (typeof window !== 'undefined' && window.innerWidth <= 768) ? 15 : 25;
  let latestForecasts = [];
  let filteredForecasts = [];
  let astroFilter = 'ALL';
  let astroSearch = '';
  let astroDisplayLimit = INITIAL_ASTRO_BATCH;
  let astroTableObserver = null;
  const ASTRO_MAJOR_SET = new Set(['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'AVAX', 'DOT', 'LINK', 'SUI', 'TON', 'PAXG', 'XAUT', 'HYPE', 'TAO']);

  function formatPrice(val) {
    if (!isFinite(val) || val <= 0) return '0';
    if (val >= 1000) return val.toLocaleString('en-US', { maximumFractionDigits: 0 });
    if (val >= 10) return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (val >= 0.1) return val.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    return val.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 7 });
  }

  function formatDateID(dateObj) {
    return dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function getLunarInfo(now = new Date()) {
    const diffDays = (now.getTime() - KNOWN_NEW_MOON_MS) / 86400000;
    const cycleAge = ((diffDays % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
    const phaseRatio = cycleAge / SYNODIC_MONTH; // 0 = New Moon, 0.5 = Full Moon
    const illumination = Math.round(((1 - Math.cos(2 * Math.PI * phaseRatio)) / 2) * 100);

    let phaseName = 'Waxing Crescent';
    let emoji = '🌒';
    let tradingBias = 'Fase Awal Tren — Pantau Konfirmasi Struktur';

    if (cycleAge < 1.85 || cycleAge > 27.68) {
      phaseName = 'New Moon (Bulan Baru)';
      emoji = '🌑';
      tradingBias = '🔥 HIGH REVERSAL WINDOW (+/- 2 Hari): Potensi Swing Bottom / Awal Tren Baru';
    } else if (cycleAge < 7.38) {
      phaseName = 'Waxing Crescent';
      emoji = '🌒';
      tradingBias = 'Momentum Bertumbuh — Ikuti Arah Breakout Pasca New Moon';
    } else if (cycleAge < 11.07) {
      phaseName = 'First Quarter';
      emoji = '🌓';
      tradingBias = 'Zona Uji Tren (Mid-Cycle Pullback / Continuation)';
    } else if (cycleAge < 13.5) {
      phaseName = 'Waxing Gibbous';
      emoji = '🌔';
      tradingBias = 'Mendekati Full Moon — Waspada Volatilitas & Profit Taking';
    } else if (cycleAge < 16.2) {
      phaseName = 'Full Moon (Bulan Purnama)';
      emoji = '🌕';
      tradingBias = '🔥 HIGH REVERSAL WINDOW (+/- 2 Hari): Puncak Emosi Pasar / Potensi Swing Top atau Exhaustion';
    } else if (cycleAge < 22.15) {
      phaseName = 'Waning Gibbous';
      emoji = '🌖';
      tradingBias = 'Fase Distribusi / Koreksi Sehat Pasca Full Moon';
    } else if (cycleAge < 25.8) {
      phaseName = 'Last Quarter';
      emoji = '🌗';
      tradingBias = 'Zona Konsolidasi — Persiapan Menuju Siklus New Moon Berikutnya';
    } else {
      phaseName = 'Waning Crescent';
      emoji = '🌘';
      tradingBias = 'Fase Akhir Siklus — Siapkan Jaring Menjelang New Moon Window';
    }

    const daysToNewMoon = cycleAge < 0.5 ? 0 : (SYNODIC_MONTH - cycleAge);
    const daysToFullMoon = cycleAge <= (SYNODIC_MONTH / 2)
      ? (SYNODIC_MONTH / 2) - cycleAge
      : (SYNODIC_MONTH * 1.5) - cycleAge;

    const nextNewMoonDate = new Date(now.getTime() + daysToNewMoon * 86400000);
    const nextFullMoonDate = new Date(now.getTime() + daysToFullMoon * 86400000);

    return {
      cycleAge: cycleAge.toFixed(1),
      illumination,
      phaseName,
      emoji,
      tradingBias,
      daysToNewMoon: Math.round(daysToNewMoon),
      daysToFullMoon: Math.round(daysToFullMoon),
      nextNewMoonDate,
      nextFullMoonDate
    };
  }

  function getMercuryStatus(now = new Date()) {
    const todayMs = now.getTime();
    // Cross-verify with live orbital velocity from TradeMasterEphemeris (Astronacci Stationary = strongest reversal!)
    const liveMotion = (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getMercuryMotion === 'function')
      ? window.TradeMasterEphemeris.getMercuryMotion(now)
      : null;

    if (liveMotion && liveMotion.isStationary) {
      return {
        isRetrograde: true,
        isStationary: true,
        label: `⚡ MERCURY STATIONARY (${liveMotion.zodiac.sign})`,
        detail: `Kecepatan orbit ${liveMotion.speed}°/hari — titik belok paling kuat dalam Astronacci (±2 hari). Hindari kejar breakout!`,
        color: '#dc2626',
        bg: '#fef2f2',
        border: '#fca5a5'
      };
    }

    for (const w of MERCURY_RETROGRADE_WINDOWS) {
      const s = new Date(w.start + 'T00:00:00Z').getTime();
      const e = new Date(w.end + 'T23:59:59Z').getTime();
      if (todayMs >= s && todayMs <= e) {
        const daysLeft = Math.ceil((e - todayMs) / 86400000);
        return {
          isRetrograde: true,
          label: `⚠️ RETROGRADE AKTIF (${w.sign})`,
          detail: `Berakhir ${formatDateID(new Date(e))} (${daysLeft} hari lagi). Waspada false breakout & whipsaw!`,
          color: '#dc2626',
          bg: '#fef2f2',
          border: '#fca5a5'
        };
      }
      if (s > todayMs) {
        const daysUntil = Math.ceil((s - todayMs) / 86400000);
        const speedNote = liveMotion ? ` · Orbit ${liveMotion.zodiac.text} (${liveMotion.speed > 0 ? '+' : ''}${liveMotion.speed}°/h)` : '';
        return {
          isRetrograde: false,
          label: `🟢 MERCURY DIRECT (Tren Bersih)`,
          detail: `Retrograde berikutnya: ${formatDateID(new Date(s))} (${daysUntil} hari lagi di ${w.sign})${speedNote}.`,
          color: '#059669',
          bg: '#ecfdf5',
          border: '#6ee7b7'
        };
      }
    }
    return {
      isRetrograde: false,
      label: '🟢 MERCURY DIRECT',
      detail: 'Kondisi siklus planet kondusif untuk tren bersih.',
      color: '#059669',
      bg: '#ecfdf5',
      border: '#6ee7b7'
    };
  }

  function getUpcomingFibTimeClusters(now = new Date()) {
    // Authentic Astronacci Fibonacci Time sequence (Gema Goeyardi)
    const fibDays = [21, 34, 55, 89, 144, 233, 377, 610];
    const results = [];
    const todayMs = now.getTime();

    BTC_PIVOTS.forEach(pivot => {
      const pivotMs = new Date(pivot.date + 'T00:00:00Z').getTime();
      const elapsedDays = Math.floor((todayMs - pivotMs) / 86400000);

      fibDays.forEach(fd => {
        const targetMs = pivotMs + fd * 86400000;
        const deltaDays = Math.round((targetMs - todayMs) / 86400000);
        if (deltaDays >= -5 && deltaDays <= 90) {
          results.push({
            pivotName: pivot.name,
            fibNumber: fd,
            targetDate: new Date(targetMs),
            deltaDays,
            elapsedDays
          });
        }
      });
    });

    results.sort((a, b) => a.deltaDays - b.deltaDays);
    return results.slice(0, 4);
  }

  function renderAstroHeader(lunar, mercury, fibClusters) {
    const elLunar = document.getElementById('astro-lunar-card');
    if (elLunar) {
      elLunar.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.72rem; font-weight: 800; color: var(--primary); text-transform: uppercase;">Lunar Cycle (Fase Bulan)</span>
          <span style="font-size: 1.5rem;">${lunar.emoji}</span>
        </div>
        <div style="font-size: 1.05rem; font-weight: 800; color: var(--text-main); margin-top: 4px;">${lunar.phaseName} (${lunar.illumination}%)</div>
        <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 4px; line-height: 1.4;">${lunar.tradingBias}</div>
        <div style="display: flex; gap: 8px; margin-top: 8px; font-size: 0.7rem; flex-wrap: wrap;">
          <span style="background: #f1f5f9; padding: 3px 8px; border-radius: 6px; color: var(--text-main);">🌑 New Moon: <b>${formatDateID(lunar.nextNewMoonDate)}</b> (${lunar.daysToNewMoon}h)</span>
          <span style="background: #fffbeb; padding: 3px 8px; border-radius: 6px; color: #b45309;">🌕 Full Moon: <b>${formatDateID(lunar.nextFullMoonDate)}</b> (${lunar.daysToFullMoon}h)</span>
        </div>
      `;
    }

    const elMercury = document.getElementById('astro-mercury-card');
    if (elMercury) {
      elMercury.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.72rem; font-weight: 800; color: ${mercury.color}; text-transform: uppercase;">Mercury Retrograde Radar</span>
          <span style="font-size: 1.3rem;">☿️</span>
        </div>
        <div style="font-size: 1rem; font-weight: 800; color: ${mercury.color}; margin-top: 6px;">${mercury.label}</div>
        <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 6px; line-height: 1.45;">${mercury.detail}</div>
        <div style="margin-top: 8px; font-size: 0.68rem; color: var(--text-muted); background: ${mercury.bg}; border: 1px solid ${mercury.border}; padding: 6px 8px; border-radius: 6px;">
          <b>Aturan Astronacci:</b> Saat Mercury Retrograde, hindari mengejar breakout; fokus pada <i>reversal</i> & <i>take profit</i> cepat.
        </div>
      `;
    }

    const elFibTime = document.getElementById('astro-fibtime-card');
    if (elFibTime) {
      const itemsHtml = fibClusters.length > 0
        ? fibClusters.map(c => {
            const isNow = Math.abs(c.deltaDays) <= 3;
            const badgeColor = isNow ? '#dc2626' : '#4f46e5';
            const badgeBg = isNow ? '#fef2f2' : '#eef2ff';
            const timeTag = c.deltaDays === 0 ? 'HARI INI 🔥' : c.deltaDays > 0 ? `+${c.deltaDays} hari lagi` : `${Math.abs(c.deltaDays)} hari lalu`;
            return `
              <div style="display: flex; justify-content: space-between; align-items: center; padding: 6px 8px; border-radius: 6px; background: ${badgeBg}; margin-top: 6px; font-size: 0.72rem;">
                <div>
                  <b style="color: ${badgeColor};">Fib ${c.fibNumber} Hari</b> dari ${c.pivotName}
                </div>
                <div style="text-align: right; font-weight: 800; color: ${badgeColor};">
                  ${formatDateID(c.targetDate)} <span style="font-weight: 600;">(${timeTag})</span>
                </div>
              </div>
            `;
          }).join('')
        : `<div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 6px;">Menghitung siklus Fibonacci Time berikutnya...</div>`;

      elFibTime.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.72rem; font-weight: 800; color: #b45309; text-transform: uppercase;">Eye of Future — Fibonacci Time Cluster</span>
          <span style="font-size: 1.3rem;">⏳</span>
        </div>
        <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 4px;">Jendela tanggal pembalikan tren (<i>Time Forecast</i>) dihitung dari puncak/dasar utama BTC:</div>
        ${itemsHtml}
      `;
    }
  }

  function buildDynamicAstroForecast(ticker, lunar, fibClusters) {
    const live = ticker.price;
    const chg = ticker.change || 0;
    const nextWindowDate = lunar.daysToNewMoon <= lunar.daysToFullMoon
      ? `🌑 ${formatDateID(lunar.nextNewMoonDate)} (±2h)`
      : `🌕 ${formatDateID(lunar.nextFullMoonDate)} (±2h)`;
    const nearestFib = fibClusters[0]
      ? `Fib ${fibClusters[0].fibNumber}d (${formatDateID(fibClusters[0].targetDate)})`
      : nextWindowDate;

    // Align Price Zone & Asymmetric RRR 1:10 (Arist MD Harmonic PRZ) with Astronacci Elliott Wave & Time Window
    const rangePct = ticker.high && ticker.low && live > 0
      ? Math.max(0.025, Math.min(0.12, (ticker.high - ticker.low) / live))
      : 0.045;

    let wave = 'Wave 2 / 4 Retracement (PRZ 0.786)';
    let bias = 'BUY ON REVERSAL WINDOW';
    let biasType = 'BUY';
    let entryMult = 1 - Math.max(0.032, rangePct * 0.72);
    let slMult = entryMult * (1 - Math.max(0.018, rangePct * 0.32));
    let rrrRatio = 10;

    if (chg >= 6.0) {
      wave = 'Wave 5 Blow-Off (Bearish Crab 1.618)';
      bias = 'TAKE PROFIT / SHORT WINDOW';
      biasType = 'SELL';
      entryMult = 1 + Math.max(0.04, rangePct * 0.65);
      slMult = entryMult * (1 + Math.max(0.02, rangePct * 0.32));
      rrrRatio = 10;
    } else if (chg >= 2.5) {
      wave = 'Wave 3 Impulse (Tunggu Pullback 0.618)';
      bias = 'HOLD / WAIT PULLBACK';
      biasType = 'BUY';
      entryMult = 1 - Math.max(0.035, rangePct * 0.75);
      slMult = entryMult * (1 - Math.max(0.018, rangePct * 0.32));
      rrrRatio = 10;
    } else if (chg <= -4.5) {
      wave = 'Wave C Ending Diagonal (PRZ 0.886 Bat)';
      bias = 'STRONG BUY AT TIME CLUSTER';
      biasType = 'BUY';
      entryMult = 1 - Math.max(0.024, rangePct * 0.48);
      slMult = entryMult * (1 - Math.max(0.018, rangePct * 0.30));
      rrrRatio = 12;
    }

    const entryPrice = live * entryMult;
    const slPrice = live * slMult;
    const riskDist = Math.abs(entryPrice - slPrice);
    const zoneLow = biasType === 'SELL' ? entryPrice * 0.992 : entryPrice * 0.988;
    const zoneHigh = biasType === 'SELL' ? entryPrice * 1.012 : entryPrice * 1.008;
    const tp1 = biasType === 'SELL'
      ? Math.max(entryPrice - riskDist * 4, entryPrice * 0.35)
      : entryPrice + riskDist * 4;
    const tp2 = biasType === 'SELL'
      ? Math.max(entryPrice - riskDist * rrrRatio, entryPrice * 0.15)
      : entryPrice + riskDist * rrrRatio;

    const timeWindow = ticker.symbol === 'BTC' ? `${nearestFib} & ${nextWindowDate}` : nextWindowDate;

    return {
      symbol: ticker.symbol,
      name: ticker.pair || `${ticker.symbol}USDT`,
      live,
      change: chg,
      wave,
      bias,
      biasType,
      timeWindow,
      zoneLow,
      zoneHigh,
      tp1,
      tp2,
      sl: slPrice,
      rrrRatio,
      isMajor: ASTRO_MAJOR_SET.has(ticker.symbol)
    };
  }

  function applyAstroFiltersAndRender() {
    const q = astroSearch.trim().toUpperCase();
    filteredForecasts = latestForecasts.filter(f => {
      if (q && !f.symbol.includes(q)) return false;
      if (astroFilter === 'BUY') return f.biasType === 'BUY';
      if (astroFilter === 'SELL') return f.biasType === 'SELL';
      if (astroFilter === 'MAJOR') return f.isMajor;
      return true;
    });

    const countEl = document.getElementById('astro-asset-count');
    if (countEl) {
      countEl.textContent = `${filteredForecasts.length} dari ${latestForecasts.length} Aset Live`;
    }

    const tbody = document.getElementById('astro-forecast-body');
    if (!tbody) return;

    if (filteredForecasts.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="padding: 24px; text-align: center; color: var(--text-muted);">Tidak ada aset yang cocok dengan pencarian "<b>${astroSearch}</b>".</td></tr>`;
      return;
    }

    const visible = filteredForecasts.slice(0, astroDisplayLimit);
    let html = visible.map((f) => {
      const origIdx = latestForecasts.indexOf(f);
      const isSell = f.biasType === 'SELL';
      const badgeStyle = isSell
        ? 'background: #fef2f2; border: 1px solid #fca5a5; color: #b91c1c;'
        : 'background: #ecfdf5; border: 1px solid #6ee7b7; color: #047857;';
      const chgColor = f.change >= 0 ? 'var(--success)' : 'var(--danger)';
      const chgSign = f.change >= 0 ? '+' : '';

      return `
        <tr style="border-bottom: 1px solid var(--card-border);">
          <td data-label="Aset & Live Spot" style="padding: 10px 12px;">
            <div style="font-weight: 800; color: var(--text-main); font-size: 0.88rem; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
              <span>${f.symbol}</span>
              <span style="font-size: 0.7rem; font-weight: 700; color: ${chgColor};">${chgSign}${f.change.toFixed(2)}%</span>
            </div>
            <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 2px;">Live: <b style="color: var(--text-main); font-variant-numeric: tabular-nums;">$${formatPrice(f.live)}</b></div>
          </td>
          <td data-label="Elliott Wave & Bias" style="padding: 10px 12px;">
            <div style="font-weight: 700; color: var(--primary); font-size: 0.78rem;">${f.wave}</div>
            <span style="display: inline-block; margin-top: 3px; ${badgeStyle} padding: 2px 7px; border-radius: 5px; font-size: 0.66rem; font-weight: 800;">${f.bias}</span>
          </td>
          <td data-label="Time Reversal Window" style="padding: 10px 12px;">
            <div style="font-weight: 700; color: #b45309; font-size: 0.78rem;">${f.timeWindow}</div>
            <div style="font-size: 0.68rem; color: var(--text-muted); margin-top: 2px;">Jendela Time Reversal (±2 Hari)</div>
          </td>
          <td data-label="Price Buy Zone & Invalidasi" style="padding: 10px 12px; text-align: right; font-family: monospace;">
            <div style="font-weight: 800; color: var(--text-main); font-size: 0.84rem;">$${formatPrice(f.zoneLow)} – $${formatPrice(f.zoneHigh)}</div>
            <div style="font-size: 0.7rem; color: var(--danger); font-weight: 700;">SL: $${formatPrice(f.sl)}</div>
          </td>
          <td data-label="Target TP1 / TP2 (Arist RRR)" style="padding: 10px 12px; text-align: right; font-family: monospace;">
            <div style="font-weight: 700; color: var(--success); font-size: 0.8rem;">TP1 (1:4): $${formatPrice(f.tp1)}</div>
            <div style="font-size: 0.72rem; color: #047857; font-weight: 800;">TP2 (1:${f.rrrRatio || 10}): $${formatPrice(f.tp2)}</div>
          </td>
          <td data-label="Analisa & Telegram" style="padding: 10px 12px; text-align: center;">
            <div style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap;">
              <button type="button" onclick="TradeMasterAstronacci.openReal90DayAnalysis('${f.symbol}')" style="padding: 6px 10px; font-size: 0.72rem; font-weight: 700; border-radius: 6px; background: #eef2ff; border: 1px solid var(--primary); color: var(--primary); cursor: pointer;" title="Analisa 90 Candle Harian Asli (Swing High/Low + Fib + RSI)">
                🔬 90H Live
              </button>
              <button type="button" onclick="TradeMasterAstronacci.sendToTelegram(${origIdx})" style="padding: 6px 10px; font-size: 0.72rem; font-weight: 700; border-radius: 6px; background: #f0f9ff; border: 1px solid #0284c7; color: #0369a1; cursor: pointer;" title="Kirim Alert ke Telegram">
                ✈️ Alert
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    if (filteredForecasts.length > astroDisplayLimit) {
      html += `
        <tr id="astro-show-more-row">
          <td colspan="6" style="padding: 14px; text-align: center;">
            <button type="button" onclick="TradeMasterAstronacci.showMore()" style="padding: 8px 18px; border-radius: 8px; background: #f1f5f9; border: 1px solid #cbd5e1; color: var(--text-main); font-weight: 700; font-size: 0.78rem; cursor: pointer;">
              ⬇️ Tampilkan Lebih Banyak (${filteredForecasts.length - astroDisplayLimit} aset tersisa)
            </button>
          </td>
        </tr>
      `;
    }

    tbody.innerHTML = html;

    if (astroTableObserver) {
      astroTableObserver.disconnect();
      astroTableObserver = null;
    }
    const moreRow = document.getElementById('astro-show-more-row');
    if (moreRow && typeof IntersectionObserver !== 'undefined') {
      astroTableObserver = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting)) {
          astroTableObserver.disconnect();
          astroTableObserver = null;
          showMore();
        }
      }, { rootMargin: '220px' });
      astroTableObserver.observe(moreRow);
    }
  }

  function setFilter(key, btnEl) {
    astroFilter = key;
    astroDisplayLimit = INITIAL_ASTRO_BATCH;
    document.querySelectorAll('.astro-filter-btn').forEach(b => {
      b.style.background = '#f1f5f9';
      b.style.color = '#475569';
      b.style.borderColor = '#e2e8f0';
    });
    if (btnEl) {
      btnEl.style.background = 'var(--primary)';
      btnEl.style.color = '#ffffff';
      btnEl.style.borderColor = 'var(--primary)';
    }
    applyAstroFiltersAndRender();
  }

  function setSearch(val) {
    astroSearch = val || '';
    astroDisplayLimit = 50;
    applyAstroFiltersAndRender();
  }

  function showMore() {
    astroDisplayLimit += (typeof window !== 'undefined' && window.innerWidth <= 768) ? 25 : 40;
    applyAstroFiltersAndRender();
  }

  function renderForecastTable(tickers, lunar, fibClusters) {
    latestForecasts = (tickers || []).map(t => buildDynamicAstroForecast(t, lunar, fibClusters));
    applyAstroFiltersAndRender();
  }

  async function sendToTelegram(index) {
    const f = latestForecasts[index];
    if (!f) return;

    let cfg = null;
    try {
      const raw = localStorage.getItem('trademaster_telegram_config');
      cfg = raw ? JSON.parse(raw) : null;
    } catch (e) {}

    if (!cfg || !cfg.botToken || !cfg.chatId) {
      alert('Bot Telegram belum dikonfigurasi. Silakan buka menu Telegram Alerts di sidebar kiri terlebih dahulu.');
      if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
      return;
    }

    const msg = `🌙 <b>ASTRONACCI TIME & PRICE FORECAST</b>\n` +
      `----------------------------------------\n` +
      `💎 <b>Aset:</b> ${f.symbol} (${f.name})\n` +
      `💵 <b>Harga Live:</b> $${formatPrice(f.live)}\n` +
      `🌊 <b>Struktur Elliott Wave:</b> ${f.wave}\n` +
      `⏳ <b>Time Reversal Window:</b> ${f.timeWindow}\n` +
      `🎯 <b>Price Buy Zone:</b> $${formatPrice(f.zoneLow)} – $${formatPrice(f.zoneHigh)}\n` +
      `🛑 <b>Invalidasi (SL):</b> $${formatPrice(f.sl)}\n` +
      `🏆 <b>Target TP1 / TP2:</b> $${formatPrice(f.tp1)} / $${formatPrice(f.tp2)}\n` +
      `----------------------------------------\n` +
      `<i>Price + Time = Precision Reversal (Astronacci Method)</i>`;

    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) {
        alert(`🎉 Forecast Astronacci ${f.symbol} berhasil dikirim ke Telegram Anda!`);
      }
    } catch (err) {
      alert(`Gagal mengirim ke Telegram: ${err.message}`);
    }
  }

  function renderBtcTimeSupportRoadmap(btcPrice, now = new Date()) {
    const container = document.getElementById('astro-btc-reversal-roadmap');
    const topBadge = document.getElementById('top-btc-reversal-badge');
    const heroPriceEl = document.getElementById('astro-hero-btc-price');

    if (heroPriceEl && btcPrice > 0) {
      let zoneTag = '';
      if (btcPrice <= 48500) zoneTag = ' · 🟢 DEEP BOTTOM ZONE';
      else if (btcPrice <= 57300) zoneTag = ' · 🟢 BUY ZONE (9 DES)';
      else if (btcPrice <= 60500) zoneTag = ' · 🟡 NYARIS BUY ZONE';
      heroPriceEl.textContent = `$${formatPrice(btcPrice)}${zoneTag}`;
    }

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const daysTo = (isoDate) => Math.round((new Date(isoDate + 'T00:00:00').getTime() - todayStart) / 86400000);

    // Pull REAL planetary aspects (Nov 2026 - Dec 2027) from Ephemeris to auto-sync & cross-verify each BTC milestone!
    let allAspects = [];
    if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getAspectsInRange === 'function') {
      try {
        allAspects = window.TradeMasterEphemeris.getAspectsInRange(
          new Date('2026-11-20T00:00:00Z'),
          new Date('2027-12-31T23:59:59Z'),
          140
        );
      } catch (e) {
        allAspects = [];
      }
    }

    const milestones = [
      {
        exactDate: '28 Nov 2026',
        iso: '2026-11-28',
        startIso: '2026-11-24',
        endIso: '2026-12-02',
        biasDir: 'REVERSAL',
        windowText: '27 – 29 Nov',
        badge: 'Uji Dasar Awal',
        accent: '#4f46e5',
        bg: '#eef2ff',
        reversalPrice: '$57,300 – $58,500',
        reversalPriceShort: '$57.3k–$58.5k',
        supportPrice: '$55,000',
        plainAction: '<b>Jika bertahan di atas $57,300:</b> tekanan jual mulai berhenti.<br><b>Jika jebol &lt; $55,000:</b> harga masih akan cari dasar baru sampai 9 Des.'
      },
      {
        exactDate: '9 Des 2026 ⭐',
        iso: '2026-12-09',
        startIso: '2026-12-04',
        endIso: '2026-12-14',
        biasDir: 'BULLISH',
        windowText: '6 – 11 Des (Bulan Baru + FOMC The Fed)',
        badge: 'TANGGAL UTAMA BELI',
        accent: '#059669',
        bg: '#ecfdf5',
        reversalPrice: '$55,100 – $57,300',
        reversalPriceShort: '$55.1k–$57.3k',
        supportPrice: '$53,800',
        plainAction: '<b>Konfluensi New Moon + Rapat FOMC The Fed (9–10 Des)!</b> Jika memantul di sini / tembus &gt; $65,400: tren turun selesai, mulai reli naik!<br><b>Jika jebol &lt; $53,800:</b> tunda beli, tunggu bawah di <b>$46,500 – $48,500</b>.'
      },
      {
        exactDate: '24 Des 2026',
        iso: '2026-12-24',
        startIso: '2026-12-19',
        endIso: '2026-12-29',
        biasDir: 'REVERSAL',
        windowText: '21 – 26 Des (Purnama)',
        badge: 'Target Ambil Profit',
        accent: '#d97706',
        bg: '#fffbeb',
        reversalPrice: '$68,550 – $71,700',
        reversalPriceShort: '$68.5k–$71.7k',
        supportPrice: '$60,000',
        plainAction: '<b>Jika harga sudah naik ke sini:</b> waktunya <b>Take Profit bertahap</b> (rawan koreksi tipis).<br><b>Jika justru turun di awal Des:</b> tanggal ini jadi <b>Bottom Terakhir ($46.5k–$48.5k)</b>.'
      },
      {
        exactDate: '7 Jan 2027',
        iso: '2027-01-07',
        startIso: '2027-01-01',
        endIso: '2027-01-14',
        biasDir: 'BULLISH',
        windowText: '1 – 9 Jan 2027',
        badge: 'Reli Awal Tahun',
        accent: '#0284c7',
        bg: '#f0f9ff',
        reversalPrice: '$76,000 – $85,000',
        reversalPriceShort: '$76k–$85k',
        supportPrice: '$65,400',
        plainAction: '<b>Selama bertahan di atas $65,400:</b> tren naik Januari berlanjut kuat (pola historis pasca Bear Des selalu hijau).'
      },
      {
        exactDate: '9 Feb – 3 Mar 2027',
        iso: '2027-02-09',
        startIso: '2027-02-05',
        endIso: '2027-03-07',
        biasDir: 'VOLATILE',
        windowText: 'Mercury Retrograde Q1',
        badge: '⚠️ Koreksi Sehat / Dip',
        accent: '#dc2626',
        bg: '#fef2f2',
        reversalPrice: '$68,000 – $74,000',
        reversalPriceShort: '$68k–$74k',
        supportPrice: '$62,000',
        plainAction: '<b>Mercury Retrograde aktif:</b> rawan false breakout & pullback sehat. <b>Aksi:</b> jangan kejar pucuk, cicil beli ulang di $68k–$74k.'
      },
      {
        exactDate: '21 Mar – 6 Apr 2027',
        iso: '2027-03-21',
        startIso: '2027-03-17',
        endIso: '2027-04-11',
        biasDir: 'BULLISH',
        windowText: 'Spring Equinox + New Moon',
        badge: '🚀 Gelombang Naik Q2',
        accent: '#059669',
        bg: '#ecfdf5',
        reversalPrice: '$88,000 – $98,000',
        reversalPriceShort: '$88k–$98k',
        supportPrice: '$72,000',
        plainAction: '<b>Tren bersih pasca Retrograde:</b> dorongan lanjutan Q2 2027 menuju area psikologis $90k–$98k.'
      },
      {
        exactDate: '10 Jun – 4 Jul 2027',
        iso: '2027-06-10',
        startIso: '2027-06-06',
        endIso: '2027-07-08',
        biasDir: 'VOLATILE',
        windowText: 'Mercury Retrograde Q2 + Solstice',
        badge: '⚠️ Konsolidasi Tengah Tahun',
        accent: '#d97706',
        bg: '#fffbeb',
        reversalPrice: '$80,000 – $88,000',
        reversalPriceShort: '$80k–$88k',
        supportPrice: '$74,000',
        plainAction: '<b>Fase istirahat tengah tahun:</b> pasar cenderung sideways/koreksi wajar. Selama bertahan > $74k, struktur bullish 2027 sangat kuat.'
      },
      {
        exactDate: '7 – 28 Okt 2027',
        iso: '2027-10-07',
        startIso: '2027-10-03',
        endIso: '2027-11-01',
        biasDir: 'REVERSAL',
        windowText: 'Mercury Retrograde Q4',
        badge: '⭐ Golden Dip Pra-Halving',
        accent: '#4f46e5',
        bg: '#eef2ff',
        reversalPrice: '$90,000 – $102,000',
        reversalPriceShort: '$90k–$102k',
        supportPrice: '$84,000',
        plainAction: '<b>Guncangan terakhir 6 bulan sebelum Halving April 2028!</b> Kesempatan akumulasi besar terakhir sebelum fase akselerasi.'
      },
      {
        exactDate: 'Desember 2027 🚀',
        iso: '2027-12-21',
        startIso: '2027-12-01',
        endIso: '2027-12-31',
        biasDir: 'BULLISH',
        windowText: 'Winter Solstice + Pre-Halving',
        badge: '🏆 Target Uji Ulang ATH',
        accent: '#059669',
        bg: '#ecfdf5',
        reversalPrice: '$115,000 – $126,200+',
        reversalPriceShort: '$115k–$126k+',
        supportPrice: '$95,000',
        plainAction: '<b>Reli Pra-Halving (4 bulan menuju Halving Apr 2028):</b> BTC diproyeksikan menguji ulang ATH $126,200 sebelum memasuki Supercycle 2028–2029!'
      }
    ];

    // Update Topbar Pill with nearest upcoming reversal date + exact reversal price
    const nextUpcoming = milestones.find(m => daysTo(m.iso) >= 0) || milestones[1];
    if (topBadge && nextUpcoming) {
      const d = daysTo(nextUpcoming.iso);
      const tag = d === 0 ? 'HARI INI 🔥' : `H-${d}`;
      topBadge.innerHTML = `<span style="font-size: 0.85rem;">⏳</span><span>BTC Reversal: <b>${nextUpcoming.exactDate.replace(' ⭐', '')}</b> (${tag}) @ <b>${nextUpcoming.reversalPriceShort}</b></span>`;
    }

    if (!container) return;

    container.innerHTML = milestones.map((m, idx) => {
      const d = daysTo(m.iso);
      let countdownHtml = '';
      if (d === 0) {
        countdownHtml = `<span style="background: #dc2626; color: #fff; padding: 2px 8px; border-radius: 999px; font-size: 0.68rem; font-weight: 800;">🔥 HARI INI</span>`;
      } else if (d > 0) {
        countdownHtml = `<span style="background: ${m.accent}; color: #fff; padding: 2px 8px; border-radius: 999px; font-size: 0.68rem; font-weight: 800;">H-${d} Hari Lagi</span>`;
      } else {
        countdownHtml = `<span style="background: #e2e8f0; color: #64748b; padding: 2px 8px; border-radius: 999px; font-size: 0.68rem; font-weight: 700;">Lewat ${Math.abs(d)}h</span>`;
      }

      // Cross-match real planetary aspects falling inside this milestone window
      const sMs = new Date(m.startIso + 'T00:00:00Z').getTime();
      const eMs = new Date(m.endIso + 'T23:59:59Z').getTime();
      const matchedAspects = allAspects.filter(ev => {
        const t = ev.date.getTime();
        return t >= sMs && t <= eMs;
      });

      let syncHtml = '';
      if (matchedAspects.length > 0) {
        const hasAligned = matchedAspects.some(ev =>
          (m.biasDir === 'BULLISH' && (ev.bias === 'BULLISH' || ev.bias === 'REVERSAL')) ||
          (m.biasDir === 'VOLATILE' && (ev.bias === 'VOLATILE' || ev.bias === 'REVERSAL')) ||
          (m.biasDir === 'REVERSAL')
        );
        const pillText = hasAligned
          ? `✅ ALIGN EPHEMERIS (${matchedAspects.length} Aspek)`
          : `⚡ KONFLUENSI PLANET (${matchedAspects.length} Aspek)`;
        const pillBg = hasAligned ? '#ecfdf5' : '#fffbeb';
        const pillCol = hasAligned ? '#047857' : '#b45309';
        const pillBdr = hasAligned ? '#a7f3d0' : '#fcd34d';

        const chips = matchedAspects.slice(0, 3).map(ev => {
          const dStr = ev.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
          return `<span style="display: inline-block; background: ${ev.bg}; color: ${ev.color}; border: 1px solid ${ev.color}33; padding: 2px 6px; border-radius: 5px; font-size: 0.68rem; font-weight: 700; margin: 2px 4px 2px 0;">${ev.pair} (${dStr})</span>`;
        }).join('');

        syncHtml = `
          <div style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed #e2e8f0;">
            <span style="display: inline-block; background: ${pillBg}; color: ${pillCol}; border: 1px solid ${pillBdr}; padding: 2px 7px; border-radius: 6px; font-size: 0.67rem; font-weight: 800; margin-bottom: 4px;">${pillText}</span>
            <div style="line-height: 1.5;">${chips}</div>
          </div>
        `;
      } else {
        syncHtml = `
          <div style="margin-top: 8px; padding-top: 6px; border-top: 1px dashed #e2e8f0; font-size: 0.69rem; color: #64748b;">
            🌙 <i>Penggerak utama: Siklus Bulan / Mercury / Fib Time (tanpa aspek besar Sun–Saturn di jendela ini).</i>
          </div>
        `;
      }

      const rowBg = (nextUpcoming && m.iso === nextUpcoming.iso) ? 'background: #f0fdf4;' : 'background: #ffffff;';

      return `
        <tr style="border-bottom: 1px solid #e2e8f0; ${rowBg}">
          <td data-label="Tanggal Penting" style="padding: 14px 16px; white-space: nowrap;">
            <div style="font-size: 1rem; font-weight: 900; color: ${m.accent};">${m.exactDate}</div>
            <div style="margin-top: 4px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
              ${countdownHtml}
              <span style="font-size: 0.72rem; color: var(--text-muted);">${m.windowText}</span>
            </div>
          </td>
          <td data-label="Status Sinyal" style="padding: 14px 16px;">
            <span style="display: inline-block; background: ${m.bg}; color: ${m.accent}; padding: 4px 10px; border-radius: 6px; font-size: 0.74rem; font-weight: 800; white-space: nowrap;">${m.badge}</span>
          </td>
          <td data-label="Target & Support BTC" style="padding: 14px 16px; font-family: monospace; white-space: nowrap;">
            <div style="font-size: 0.96rem; font-weight: 900; color: #0f172a;">🎯 ${m.reversalPrice}</div>
            <div style="font-size: 0.74rem; font-weight: 700; color: #b91c1c; margin-top: 3px;">🛡️ Support: ${m.supportPrice}</div>
          </td>
          <td data-label="Aksi & Sinkronisasi Planet" style="padding: 14px 16px; font-size: 0.8rem; color: #334155; line-height: 1.55;">
            <div>${m.plainAction}</div>
            ${syncHtml}
          </td>
        </tr>
      `;
    }).join('');
  }

  async function sendBtcRoadmapToTelegram() {
    let cfg = null;
    try {
      const raw = localStorage.getItem('trademaster_telegram_config');
      cfg = raw ? JSON.parse(raw) : null;
    } catch (e) {}

    if (!cfg || !cfg.botToken || !cfg.chatId) {
      alert('Bot Telegram belum dikonfigurasi. Silakan buka menu Telegram Alerts di sidebar kiri terlebih dahulu.');
      if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
      return;
    }

    const msg = `🌙 <b>KALENDER TIME SUPPORT & REVERSAL BTC (METODE GEMA ASTRONACCI)</b>\n` +
      `----------------------------------------\n` +
      `⚡ <b>28 Nov 2026:</b> Early Time Support (Fib 55d + Fib 418d)\n` +
      `🎯 <b>6 – 9 Des 2026 ⭐ (PRIMARY REVERSAL):</b> New Moon 9 Des + Fib 161d + Mercury Direct\n` +
      `   • Buy Zone: <b>$55,100 – $57,300</b> (SL $53,800)\n` +
      `   • Konfirmasi Breakout: <b>&gt; $65,400</b>\n` +
      `🔥 <b>21 – 24 Des 2026 (TIME RESISTANCE):</b> Winter Solstice + Full Moon\n` +
      `   • Target Naik: <b>TP1 $68,550 → TP2 $71,700</b>\n` +
      `🚀 <b>1 – 7 Jan 2027:</b> Q1 Impulse Window (Target $76k–$85k+)\n` +
      `----------------------------------------\n` +
      `<i>TradeMaster Astronacci Eye of Future</i>`;

    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) {
        alert('🎉 Kalender Tanggal Reversal BTC (Astronacci) berhasil dikirim ke Telegram Anda!');
      }
    } catch (err) {
      alert(`Gagal mengirim ke Telegram: ${err.message}`);
    }
  }

  let currentEphemerisHorizon = 'ALL_2027';

  function setEphemerisHorizon(horizonKey, btnEl) {
    currentEphemerisHorizon = horizonKey;
    document.querySelectorAll('.ephem-horizon-btn').forEach(b => {
      b.style.background = '#f1f5f9';
      b.style.color = '#475569';
      b.style.borderColor = '#e2e8f0';
    });
    if (btnEl) {
      btnEl.style.background = 'var(--primary)';
      btnEl.style.color = '#ffffff';
      btnEl.style.borderColor = 'var(--primary)';
    }
    renderPlanetaryEphemeris(new Date());
  }

  function renderPlanetaryEphemeris(now = new Date()) {
    const posEl = document.getElementById('astro-ephemeris-positions');
    const aspEl = document.getElementById('astro-ephemeris-aspects');
    const summaryEl = document.getElementById('astro-ephemeris-summary');
    if (!window.TradeMasterEphemeris) return;

    const positions = window.TradeMasterEphemeris.getAllPositions(now);

    let startRange = now;
    let endRange = new Date(2027, 11, 31);
    let rangeLabel = 'Nov 2026 – Des 2027';

    if (currentEphemerisHorizon === '35D') {
      endRange = new Date(now.getTime() + 35 * 86400000);
      rangeLabel = '35 Hari ke Depan';
    } else if (currentEphemerisHorizon === 'Q1_2027') {
      startRange = new Date(2027, 0, 1); endRange = new Date(2027, 2, 31); rangeLabel = 'Q1 2027 (Jan–Mar)';
    } else if (currentEphemerisHorizon === 'Q2_2027') {
      startRange = new Date(2027, 3, 1); endRange = new Date(2027, 5, 30); rangeLabel = 'Q2 2027 (Apr–Jun)';
    } else if (currentEphemerisHorizon === 'Q3_2027') {
      startRange = new Date(2027, 6, 1); endRange = new Date(2027, 8, 30); rangeLabel = 'Q3 2027 (Jul–Sep)';
    } else if (currentEphemerisHorizon === 'Q4_2027') {
      startRange = new Date(2027, 9, 1); endRange = new Date(2027, 11, 31); rangeLabel = 'Q4 2027 (Okt–Des)';
    }

    const aspects = window.TradeMasterEphemeris.getAspectsInRange
      ? window.TradeMasterEphemeris.getAspectsInRange(startRange, endRange, 36)
      : window.TradeMasterEphemeris.getUpcomingAspects(now, 35);

    if (summaryEl) {
      const bullCount = aspects.filter(a => a.bias === 'BULLISH').length;
      const volCount = aspects.filter(a => a.bias === 'VOLATILE').length;
      const revCount = aspects.filter(a => a.bias === 'REVERSAL').length;
      const nextEvt = aspects.find(a => a.daysAway >= 0) || aspects[0];

      let verdict = `Periode <b>${rangeLabel}</b> mencatat <b>${bullCount} aspek Bullish (Trine)</b>, <b>${volCount} aspek Volatil (Square)</b>, dan <b>${revCount} aspek Titik Balik (Conjunction/Opposition)</b>.`;
      if (volCount > bullCount) {
        verdict += ` Dominan volatilitas tinggi → strategi terbaik: <b>hindari FOMO di puncak, cicil beli saat koreksi di area Support!</b>`;
      } else if (bullCount >= volCount && bullCount > 0) {
        verdict += ` Aspek harmoni cukup dominan → mendukung kelanjutan tren naik jangka menengah hingga akhir 2027.`;
      }

      summaryEl.innerHTML = `
        <div style="font-weight: 800; color: #0f172a; margin-bottom: 4px;">📡 Analisa &amp; Kesimpulan Ephemeris (${rangeLabel}):</div>
        <div style="line-height: 1.5; color: #334155;">
          ${verdict}
          ${nextEvt ? `<br><b>⚡ Pemicu Terdekat:</b> <span style="color: ${nextEvt.color}; font-weight: 800;">${nextEvt.pair} (${nextEvt.aspectName})</span> pada <b>${formatDateID(nextEvt.date)}</b> (${nextEvt.daysAway === 0 ? 'HARI INI' : nextEvt.daysAway > 0 ? 'H-' + nextEvt.daysAway : 'Lewat'}).` : ''}
        </div>
        <div style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed #cbd5e1; font-size: 0.74rem; color: #475569;">
          <b>📘 Cara Pakai:</b> 🟢 <b>Trine</b> = aman hold / tren naik mulus • 🔴 <b>Square</b> = rawan koreksi/shakeout (siapkan jaring beli bawah) • 🟠 <b>Opposition / 🟣 Conjunction</b> = potensi titik balik tren (±2 hari).
        </div>
      `;
    }

    if (posEl) {
      posEl.innerHTML = positions.map(p => {
        const motionBadge = p.isStationary
          ? `<span style="font-size: 0.62rem; font-weight: 800; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; padding: 1px 5px; border-radius: 4px; margin-left: 4px;">⚡ STAT</span>`
          : p.isRetrograde
          ? `<span style="font-size: 0.62rem; font-weight: 800; color: #b45309; background: #fffbeb; border: 1px solid #fcd34d; padding: 1px 5px; border-radius: 4px; margin-left: 4px;">℞ RETRO</span>`
          : '';
        return `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; gap: 6px;">
          <div style="font-weight: 800; font-size: 0.8rem; color: var(--text-main);">${p.emoji} ${p.name}${motionBadge}</div>
          <div style="font-family: monospace; font-size: 0.75rem; font-weight: 700; color: var(--primary); text-align: right;">${p.zodiac.text}</div>
        </div>
      `;
      }).join('');
    }

    if (aspEl) {
      if (aspects.length === 0) {
        aspEl.innerHTML = `<div style="font-size: 0.8rem; color: var(--text-muted); padding: 12px;">Tidak ada aspek mayor ekstrem pada periode ini.</div>`;
      } else {
        aspEl.innerHTML = aspects.map(a => {
          const dayTag = a.daysAway === 0 ? '🔥 HARI INI' : a.daysAway > 0 ? `${formatDateID(a.date)} (H-${a.daysAway})` : `${formatDateID(a.date)}`;
          return `
            <div style="padding: 11px 14px; border-radius: 10px; background: ${a.bg}; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 4px;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
                <div style="font-weight: 800; font-size: 0.82rem; color: ${a.color};">${a.pair} — ${a.aspectName}</div>
                <span style="background: #ffffff; color: ${a.color}; border: 1px solid #cbd5e1; padding: 2px 9px; border-radius: 999px; font-size: 0.7rem; font-weight: 800; white-space: nowrap;">${dayTag}</span>
              </div>
              <div style="font-size: 0.75rem; color: #1e293b; line-height: 1.45;">${a.priceAnalysis || a.impact}</div>
            </div>
          `;
        }).join('');
      }
    }
  }

  async function openReal90DayAnalysis(symbol) {
    const modal = document.getElementById('modal-coin-90d-analysis');
    const titleEl = document.getElementById('modal-90d-title');
    const bodyEl = document.getElementById('modal-90d-body');
    if (!modal || !bodyEl) return;

    if (titleEl) titleEl.textContent = `🔬 Analisa 90 Hari Asli — ${symbol}/USDT`;
    bodyEl.innerHTML = `<div style="padding: 28px; text-align: center; color: var(--text-muted); font-size: 0.85rem;">⏳ Menarik 90 candle harian asli ${symbol} dari bursa live...</div>`;
    modal.style.display = 'flex';

    try {
      const candles = await window.TradeMasterAPI.getCryptoChartData(symbol, '1d', 90);
      if (!Array.isArray(candles) || candles.length < 15) throw new Error('Data candle tidak cukup.');

      const spot = candles[candles.length - 1].close;
      let hi90 = candles[0], lo90 = candles[0];
      candles.forEach(c => {
        if (c.high > hi90.high) hi90 = c;
        if (c.low < lo90.low) lo90 = c;
      });

      const rng = Math.max(hi90.high - lo90.low, spot * 0.01);
      const fib382 = lo90.low + rng * 0.382;
      const fib500 = lo90.low + rng * 0.500;
      const fib618 = lo90.low + rng * 0.618;
      // Arist MD Harmonic PRZ Retracements from 90D High -> Low (0.786 Gartley / 0.886 Bat)
      const prz786 = hi90.high - rng * 0.786;
      const prz886 = hi90.high - rng * 0.886;
      const buyLow = Math.min(prz886, lo90.low * 1.02);
      const buyHigh = Math.max(prz786, lo90.low * 1.04);
      const slPrice = lo90.low * 0.978; // Tight Arist MD stop loss (~2.2% below 90D swing low)
      const riskDist = Math.max(prz886 - slPrice, spot * 0.015);
      const tpArist10 = prz886 + riskDist * 10;

      // Astronacci Time Window (Lunar + Nearest Planetary Aspect)
      const now = new Date();
      const lunarNow = getLunarInfo(now);
      const nextMoonTxt = lunarNow.daysToNewMoon <= lunarNow.daysToFullMoon
        ? `🌑 New Moon ${formatDateID(lunarNow.nextNewMoonDate)} (H-${lunarNow.daysToNewMoon})`
        : `🌕 Full Moon ${formatDateID(lunarNow.nextFullMoonDate)} (H-${lunarNow.daysToFullMoon})`;
      let nextAspectTxt = 'Pantau Lunar Window (±2 hari)';
      if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getUpcomingAspects === 'function') {
        const up = window.TradeMasterEphemeris.getUpcomingAspects(now, 35);
        if (up && up.length > 0) {
          nextAspectTxt = `${up[0].pair} ${up[0].aspectName} (${formatDateID(up[0].date)})`;
        }
      }

      // Daily RSI(14)
      let gains = 0, losses = 0;
      const start = Math.max(1, candles.length - 14);
      const cnt = candles.length - start;
      for (let i = start; i < candles.length; i++) {
        const diff = candles[i].close - candles[i - 1].close;
        if (diff > 0) gains += diff; else losses += Math.abs(diff);
      }
      const rsi14 = losses === 0 ? 100 : 100 - (100 / (1 + (gains / cnt) / (losses / cnt)));
      const rsiLabel = rsi14 <= 32 ? '🟢 Oversold (Area Murah / Siap Pantul)' : rsi14 >= 68 ? '🔴 Overbought (Rawan Koreksi)' : '🟡 Netral / Konsolidasi';

      const hiDate = formatDateID(new Date(hi90.time * 1000));
      const loDate = formatDateID(new Date(lo90.time * 1000));

      bodyEl.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 10px; margin-bottom: 12px;">
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px;">
            <div style="font-size: 0.66rem; color: var(--text-muted); font-weight: 700;">HARGA LIVE</div>
            <div style="font-size: 1.15rem; font-weight: 900; color: var(--text-main); font-family: monospace;">$${formatPrice(spot)}</div>
          </div>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px;">
            <div style="font-size: 0.66rem; color: var(--text-muted); font-weight: 700;">HIGH 90H (${hiDate})</div>
            <div style="font-size: 1.02rem; font-weight: 800; color: var(--success); font-family: monospace;">$${formatPrice(hi90.high)}</div>
          </div>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px;">
            <div style="font-size: 0.66rem; color: var(--text-muted); font-weight: 700;">LOW 90H (${loDate})</div>
            <div style="font-size: 1.02rem; font-weight: 800; color: var(--danger); font-family: monospace;">$${formatPrice(lo90.low)}</div>
          </div>
        </div>

        <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; font-size: 0.78rem; color: #0c4a6e; line-height: 1.5;">
          <div><b>Daily RSI (14):</b> <b>${rsi14.toFixed(1)}</b> — ${rsiLabel}</div>
          <div style="margin-top: 3px;"><b>🌙 Astronacci Time Window:</b> ${nextMoonTxt} · <b>Planet:</b> ${nextAspectTxt}</div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 10px; font-size: 0.8rem;">
          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 12px;">
            <div style="font-weight: 800; color: #047857;">🎯 Zona Mancing Arist MD (Harmonic PRZ 0.786 – 0.886):</div>
            <div style="font-family: monospace; font-size: 0.96rem; font-weight: 900; color: #064e3b; margin-top: 4px;">$${formatPrice(buyLow)} – $${formatPrice(buyHigh)}</div>
            <div style="color: #065f46; font-size: 0.73rem; margin-top: 3px;">Gartley 0.786 ($${formatPrice(prz786)}) &amp; Bat 0.886 ($${formatPrice(prz886)}) dari swing 90 hari asli.</div>
          </div>
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 12px;">
            <div style="font-weight: 800; color: #b91c1c;">🛡️ Stop Loss Ketat ("Umpan" Arist MD): <span style="font-family: monospace; font-size: 0.94rem;">$${formatPrice(slPrice)}</span></div>
            <div style="color: #7f1d1d; font-size: 0.73rem; margin-top: 3px;">Jarak SL ketat di bawah Low 90H. Jika jebol close harian, pantulan dianggap gagal (cut loss disiplin).</div>
          </div>
          <div style="background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 10px; padding: 12px;">
            <div style="font-weight: 800; color: #3730a3;">🚀 Target Profit Astronacci (Fib) &amp; Arist MD (Asymmetric 1:10):</div>
            <div style="color: #312e81; font-size: 0.77rem; margin-top: 4px; font-family: monospace; line-height: 1.55;">
              • Konfirmasi Naik (Fib 0.382): <b>$${formatPrice(fib382)}</b><br>
              • TP1 Konservatif (Fib 0.500 / 0.618): <b>$${formatPrice(fib500)}</b> / <b>$${formatPrice(fib618)}</b><br>
              • 🏆 TP Asimetris Arist MD (RRR 1:10): <b>$${formatPrice(tpArist10)}</b> <span style="font-family: var(--font-family); font-size: 0.7rem;">(BEP WR: 9.1%)</span>
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      bodyEl.innerHTML = `<div style="padding: 20px; color: #b91c1c; font-size: 0.84rem;">❌ Gagal memuat candle 90 hari untuk ${symbol}: ${err.message}</div>`;
    }
  }

  function closeReal90DayModal() {
    const modal = document.getElementById('modal-coin-90d-analysis');
    if (modal) modal.style.display = 'none';
  }

  let latestBtcGoldCorr = null;

  function pearsonCorrelation(xs, ys) {
    const n = Math.min(xs.length, ys.length);
    if (n < 2) return 0;
    let mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
      const ax = xs[i] - mx;
      const ay = ys[i] - my;
      num += ax * ay;
      dx += ax * ax;
      dy += ay * ay;
    }
    const den = Math.sqrt(dx * dy);
    return den === 0 ? 0 : num / den;
  }

  function calcStdDev(arr) {
    if (!arr || arr.length < 2) return 0;
    const m = arr.reduce((a, b) => a + b, 0) / arr.length;
    const v = arr.reduce((s, x) => s + Math.pow(x - m, 2), 0) / (arr.length - 1);
    return Math.sqrt(v);
  }

  function calcRsi14(closes) {
    if (!closes || closes.length < 15) return 50;
    let gains = 0, losses = 0;
    for (let i = 1; i <= 14; i++) {
      const d = closes[i] - closes[i - 1];
      if (d >= 0) gains += d; else losses -= d;
    }
    let avgG = gains / 14;
    let avgL = losses / 14;
    for (let i = 15; i < closes.length; i++) {
      const d = closes[i] - closes[i - 1];
      avgG = (avgG * 13 + (d > 0 ? d : 0)) / 14;
      avgL = (avgL * 13 + (d < 0 ? -d : 0)) / 14;
    }
    if (avgL === 0) return 100;
    return 100 - (100 / (1 + avgG / avgL));
  }

  async function computeBtcGoldCorrelation(forceFresh = false) {
    if (!forceFresh && latestBtcGoldCorr && (Date.now() - latestBtcGoldCorr.computedAt) < 120000) {
      return latestBtcGoldCorr;
    }
    if (!window.TradeMasterAPI || typeof window.TradeMasterAPI.getCryptoChartData !== 'function') {
      return null;
    }
    const [btcCandles, paxgCandles] = await Promise.all([
      window.TradeMasterAPI.getCryptoChartData('BTC', '1d', 180),
      window.TradeMasterAPI.getCryptoChartData('PAXG', '1d', 180)
    ]);
    if (!Array.isArray(btcCandles) || !Array.isArray(paxgCandles) || btcCandles.length < 30 || paxgCandles.length < 30) {
      throw new Error('Data candle harian BTC/PAXG belum mencukupi.');
    }

    const btcMap = new Map();
    btcCandles.forEach(c => { btcMap.set(Math.floor(c.time / 86400), c); });
    const paxgMap = new Map();
    paxgCandles.forEach(c => { paxgMap.set(Math.floor(c.time / 86400), c); });

    const commonDays = Array.from(btcMap.keys()).filter(d => paxgMap.has(d)).sort((a, b) => a - b);
    if (commonDays.length < 30) throw new Error('Data hari selaras BTC vs PAXG < 30 hari.');

    const btcCloses = commonDays.map(d => btcMap.get(d).close);
    const paxgCloses = commonDays.map(d => paxgMap.get(d).close);
    const ratios = commonDays.map((_, i) => btcCloses[i] / Math.max(1, paxgCloses[i]));

    const btcRets = [];
    const paxgRets = [];
    for (let i = 1; i < commonDays.length; i++) {
      btcRets.push((btcCloses[i] - btcCloses[i - 1]) / btcCloses[i - 1]);
      paxgRets.push((paxgCloses[i] - paxgCloses[i - 1]) / paxgCloses[i - 1]);
    }

    const winCorr = (w) => {
      const k = Math.min(w, btcRets.length);
      return pearsonCorrelation(btcRets.slice(-k), paxgRets.slice(-k));
    };
    const winPerf = (arr, w) => {
      const idx = Math.max(0, arr.length - 1 - w);
      return ((arr[arr.length - 1] / arr[idx]) - 1) * 100;
    };

    const corr7 = winCorr(7);
    const corr14 = winCorr(14);
    const corr30 = winCorr(30);
    const corr60 = winCorr(60);
    const corr90 = winCorr(90);
    const priceCorr30 = pearsonCorrelation(btcCloses.slice(-30), paxgCloses.slice(-30));
    const priceCorr90 = pearsonCorrelation(btcCloses.slice(-Math.min(90, btcCloses.length)), paxgCloses.slice(-Math.min(90, paxgCloses.length)));

    const btcRet7 = winPerf(btcCloses, 7);
    const paxgRet7 = winPerf(paxgCloses, 7);
    const btcRet30 = winPerf(btcCloses, 30);
    const paxgRet30 = winPerf(paxgCloses, 30);
    const btcRet90 = winPerf(btcCloses, Math.min(90, btcCloses.length - 1));
    const paxgRet90 = winPerf(paxgCloses, Math.min(90, paxgCloses.length - 1));

    const r30Btc = btcRets.slice(-30);
    const r30Paxg = paxgRets.slice(-30);
    const volBtc30 = calcStdDev(r30Btc) * Math.sqrt(365) * 100;
    const volPaxg30 = calcStdDev(r30Paxg) * Math.sqrt(365) * 100;
    const leadPaxgToBtc30 = pearsonCorrelation(r30Paxg.slice(0, -1), r30Btc.slice(1));
    const leadBtcToPaxg30 = pearsonCorrelation(r30Btc.slice(0, -1), r30Paxg.slice(1));

    const ratioNow = ratios[ratios.length - 1];
    const ratio90Slice = ratios.slice(-Math.min(90, ratios.length));
    const ratio90Min = Math.min(...ratio90Slice);
    const ratio90Max = Math.max(...ratio90Slice);
    const ratioRange = Math.max(0.01, ratio90Max - ratio90Min);
    const ratioPct = Math.round(((ratioNow - ratio90Min) / ratioRange) * 100);

    const btcSpot = btcCloses[btcCloses.length - 1];
    const paxgSpot = paxgCloses[paxgCloses.length - 1];
    const btcRsi = calcRsi14(btcCloses);
    const paxgRsi = calcRsi14(paxgCloses);

    const now = new Date();
    const lunar = getLunarInfo(now);
    const nearestAspects = (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getUpcomingAspects === 'function')
      ? window.TradeMasterEphemeris.getUpcomingAspects(now, 16).slice(0, 3)
      : [];

    // Safe-haven regime interpretation
    let regimeLabel = 'Transisi / Dekorelasi';
    let regimeColor = '#d97706';
    let regimeBg = '#fffbeb';
    let regimeBdr = '#fcd34d';
    let flowSummary = '';

    if (corr30 >= 0.45) {
      regimeLabel = 'Korelasi Positif Kuat (Likuiditas Global Sinkron)';
      regimeColor = '#4f46e5';
      regimeBg = '#eef2ff';
      regimeBdr = '#c7d2fe';
      flowSummary = `Return harian BTC & Gold (PAXG) bergerak searah kuat (30H <b>r = ${corr30 >= 0 ? '+' : ''}${corr30.toFixed(2)}</b>, 7H <b>r = ${corr7 >= 0 ? '+' : ''}${corr7.toFixed(2)}</b>). Artinya keduanya sama-sama dipengaruhi oleh arus likuiditas USD/global — bukan rotasi berlawanan murni.`;
    } else if (corr30 <= -0.30) {
      regimeLabel = 'Korelasi Negatif (Rotasi Safe-Haven Klasik)';
      regimeColor = '#dc2626';
      regimeBg = '#fef2f2';
      regimeBdr = '#fecaca';
      flowSummary = `BTC & Gold bergerak berlawanan arah (30H <b>r = ${corr30.toFixed(2)}</b>). Dana safe-haven aktif berpindah antar kelas aset.`;
    } else {
      flowSummary = `Korelasi 30H sedang berada di zona transisi (<b>r = ${corr30 >= 0 ? '+' : ''}${corr30.toFixed(2)}</b>), menandakan pasar mulai memilah aset berisiko vs lindung nilai.`;
    }

    let divergenceNote = '';
    if (paxgRet7 > btcRet7 + 1.5 && ratioPct <= 25) {
      divergenceNote = `Namun secara performa 7 hari terakhir, <b>Gold (${paxgRet7 >= 0 ? '+' : ''}${paxgRet7.toFixed(1)}%) lebih tangguh dari BTC (${btcRet7 >= 0 ? '+' : ''}${btcRet7.toFixed(1)}%)</b> hingga menekan rasio BTC/PAXG ke <b>${ratioNow.toFixed(2)} oz</b> (persentil <b>${ratioPct}%</b> dari rentang 90H). Secara historis, posisi rasio di dasar 90H memberi ruang pantulan (catch-up beta) lebih tinggi ke BTC begitu jendela <b>New Moon ${formatDateID(lunar.nextNewMoonDate)} (H-${lunar.daysToNewMoon})</b> memicu pembalikan.`;
    } else if (btcRet7 > paxgRet7 + 1.5) {
      divergenceNote = `Dalam 7 hari terakhir <b>BTC (${btcRet7 >= 0 ? '+' : ''}${btcRet7.toFixed(1)}%) mulai memimpin reli atas Gold (${paxgRet7 >= 0 ? '+' : ''}${paxgRet7.toFixed(1)}%)</b> (rasio <b>${ratioNow.toFixed(2)} oz</b>, persentil ${ratioPct}% 90H) — sinyal awal kembalinya risk-appetite menjelang New Moon.`;
    } else {
      divergenceNote = `Performa 7H relatif berimbang (BTC <b>${btcRet7 >= 0 ? '+' : ''}${btcRet7.toFixed(1)}%</b> vs Gold <b>${paxgRet7 >= 0 ? '+' : ''}${paxgRet7.toFixed(1)}%</b>) dengan rasio di <b>${ratioNow.toFixed(2)} oz</b> (persentil ${ratioPct}% dari 90H).`;
    }

    latestBtcGoldCorr = {
      computedAt: Date.now(),
      daysAligned: commonDays.length,
      btcSpot,
      paxgSpot,
      btcRsi,
      paxgRsi,
      corr7,
      corr14,
      corr30,
      corr60,
      corr90,
      priceCorr30,
      priceCorr90,
      btcRet7,
      paxgRet7,
      btcRet30,
      paxgRet30,
      btcRet90,
      paxgRet90,
      volBtc30,
      volPaxg30,
      leadPaxgToBtc30,
      leadBtcToPaxg30,
      ratioNow,
      ratio90Min,
      ratio90Max,
      ratioPct,
      lunar,
      nearestAspects,
      regimeLabel,
      regimeColor,
      regimeBg,
      regimeBdr,
      flowSummary,
      divergenceNote
    };
    return latestBtcGoldCorr;
  }

  function renderBtcGoldCorrelationCard(c) {
    const el = document.getElementById('astro-btc-gold-corr-card');
    if (!el || !c) return;
    const fmtR = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;
    const fmtPct = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
    const aspectChips = (c.nearestAspects || []).map(a => {
      const dStr = a.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      return `<span style="display:inline-block;background:${a.bg};color:${a.color};border:1px solid ${a.color}33;padding:2px 8px;border-radius:6px;font-size:0.7rem;font-weight:700;">${dStr}: ${a.pair} (${a.aspectName})</span>`;
    }).join(' ');

    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:1.25rem;">⚖️</span>
            <h3 style="font-size:1.05rem;font-weight:900;color:var(--text-main);margin:0;">Riset Korelasi Live: BTC vs Gold (PAXG) Menjelang New Moon</h3>
            <span style="background:${c.regimeBg};color:${c.regimeColor};border:1px solid ${c.regimeBdr};padding:3px 9px;border-radius:999px;font-size:0.7rem;font-weight:800;">${c.daysAligned}D Candle Asli</span>
          </div>
          <p style="font-size:0.76rem;color:var(--text-muted);margin:4px 0 0 0;">
            Mengukur korelasi return Pearson, rasio BTC/Gold (oz), volatilitas, dan arah arus safe-haven menuju <b>🌑 New Moon ${formatDateID(c.lunar.nextNewMoonDate)} (H-${c.lunar.daysToNewMoon})</b>.
          </p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" onclick="TradeMasterAstronacci.sendBtcGoldCorrelationToTelegram()" style="padding:6px 12px;border-radius:8px;background:#f0f9ff;border:1px solid #0284c7;color:#0369a1;font-size:0.74rem;font-weight:700;cursor:pointer;">✈️ Kirim Riset</button>
          <button type="button" onclick="TradeMasterAstronacci.refreshBtcGoldCorrelation(true)" style="padding:6px 12px;border-radius:8px;background:#ffffff;border:1px solid #cbd5e1;color:var(--text-main);font-size:0.74rem;font-weight:700;cursor:pointer;">🔄 Refresh</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));gap:10px;margin-bottom:14px;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;">
          <div style="font-size:0.68rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;">Korelasi Return 7H / 14H</div>
          <div style="font-size:1.25rem;font-weight:900;color:#4f46e5;font-family:monospace;margin:4px 0;">${fmtR(c.corr7)} <span style="font-size:0.85rem;color:#64748b;">/ ${fmtR(c.corr14)}</span></div>
          <div style="font-size:0.71rem;color:#475569;">Jangka pendek (${c.corr7 >= 0.6 ? 'sangat serempak' : c.corr7 >= 0.2 ? 'searah moderat' : 'menyebar'})</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;">
          <div style="font-size:0.68rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;">Korelasi Return 30H / 90H</div>
          <div style="font-size:1.25rem;font-weight:900;color:#0f172a;font-family:monospace;margin:4px 0;">${fmtR(c.corr30)} <span style="font-size:0.85rem;color:#64748b;">/ ${fmtR(c.corr90)}</span></div>
          <div style="font-size:0.71rem;color:#475569;">Korelasi harga 60–90H: <b>${fmtR(c.priceCorr90)}</b></div>
        </div>
        <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px;">
          <div style="font-size:0.68rem;font-weight:800;color:#b45309;text-transform:uppercase;">Rasio BTC / Gold (PAXG)</div>
          <div style="font-size:1.25rem;font-weight:900;color:#92400e;font-family:monospace;margin:4px 0;">${c.ratioNow.toFixed(2)} oz</div>
          <div style="font-size:0.71rem;color:#78350f;">Range 90H: ${c.ratio90Min.toFixed(2)}–${c.ratio90Max.toFixed(2)} oz (<b>Posisi ${c.ratioPct}%</b>)</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;">
          <div style="font-size:0.68rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;">Performa 7H &amp; RSI(14)</div>
          <div style="font-size:0.88rem;font-weight:800;font-family:monospace;margin:4px 0;color:#0f172a;">BTC ${fmtPct(c.btcRet7)} <span style="color:#64748b;">(RSI ${c.btcRsi.toFixed(0)})</span></div>
          <div style="font-size:0.84rem;font-weight:800;font-family:monospace;color:#b45309;">PAXG ${fmtPct(c.paxgRet7)} <span style="color:#64748b;">(RSI ${c.paxgRsi.toFixed(0)})</span></div>
        </div>
      </div>

      <div style="background:${c.regimeBg};border:1px solid ${c.regimeBdr};border-radius:10px;padding:12px 14px;font-size:0.8rem;color:#1e293b;line-height:1.55;">
        <div style="font-weight:800;color:${c.regimeColor};margin-bottom:4px;">📌 Kesimpulan Arus Safe-Haven: ${c.regimeLabel}</div>
        <div>${c.flowSummary}</div>
        <div style="margin-top:6px;">${c.divergenceNote}</div>
        <div style="margin-top:8px;padding-top:8px;border-top:1px dashed ${c.regimeBdr};display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <span style="font-size:0.71rem;font-weight:800;color:#334155;">🪐 Jendela Menuju New Moon:</span>
          ${aspectChips || '<span style="font-size:0.71rem;color:#64748b;">Pantau New Moon ±2 hari</span>'}
        </div>
      </div>
    `;
  }

  async function refreshBtcGoldCorrelation(forceFresh = false) {
    const el = document.getElementById('astro-btc-gold-corr-card');
    try {
      const corr = await computeBtcGoldCorrelation(forceFresh);
      if (corr) renderBtcGoldCorrelationCard(corr);
    } catch (err) {
      if (el) {
        el.innerHTML = `<div style="font-size:0.8rem;color:#b91c1c;">⚠️ Gagal memuat riset korelasi BTC vs PAXG: ${err.message}</div>`;
      }
    }
  }

  async function sendBtcGoldCorrelationToTelegram() {
    let cfg = null;
    try {
      const raw = localStorage.getItem('trademaster_telegram_config');
      cfg = raw ? JSON.parse(raw) : null;
    } catch (e) {}
    if (!cfg || !cfg.botToken || !cfg.chatId) {
      alert('Bot Telegram belum dikonfigurasi. Silakan buka menu Telegram Alerts terlebih dahulu.');
      if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
      return;
    }
    const c = await computeBtcGoldCorrelation(false);
    if (!c) return;
    const fmtR = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;
    const fmtPct = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
    const msg = `⚖️ <b>RISET KORELASI BTC vs GOLD (PAXG) — NEW MOON ${formatDateID(c.lunar.nextNewMoonDate)}</b>\n` +
      `----------------------------------------\n` +
      `• <b>BTC:</b> $${formatPrice(c.btcSpot)} (7H ${fmtPct(c.btcRet7)} | 30H ${fmtPct(c.btcRet30)} | RSI ${c.btcRsi.toFixed(1)})\n` +
      `• <b>Gold (PAXG):</b> $${formatPrice(c.paxgSpot)} (7H ${fmtPct(c.paxgRet7)} | 30H ${fmtPct(c.paxgRet30)} | RSI ${c.paxgRsi.toFixed(1)})\n` +
      `• <b>Korelasi Return (Pearson r):</b> 7H <b>${fmtR(c.corr7)}</b> | 14H <b>${fmtR(c.corr14)}</b> | 30H <b>${fmtR(c.corr30)}</b> | 90H <b>${fmtR(c.corr90)}</b>\n` +
      `• <b>Rasio BTC/PAXG:</b> <b>${c.ratioNow.toFixed(2)} oz</b> (Range 90H: ${c.ratio90Min.toFixed(2)}–${c.ratio90Max.toFixed(2)} oz · Posisi ${c.ratioPct}%)\n` +
      `• <b>Volatilitas 30H:</b> BTC ${c.volBtc30.toFixed(1)}% vs PAXG ${c.volPaxg30.toFixed(1)}%\n` +
      `----------------------------------------\n` +
      `<b>Kesimpulan:</b> ${c.regimeLabel} (H-${c.lunar.daysToNewMoon} menuju New Moon).`;
    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) alert('🎉 Riset Korelasi BTC vs Gold (PAXG) berhasil dikirim ke Telegram!');
    } catch (err) {
      alert(`Gagal kirim Telegram: ${err.message}`);
    }
  }

  let astroTickBound = false;
  let lastAstroTickRenderAt = 0;

  function onLivePriceTick(tick) {
    if (!tick || !tick.symbol || !(Number(tick.price) > 0)) return;
    const sym = String(tick.symbol).toUpperCase();
    const price = Number(tick.price);

    if (sym === 'BTC') {
      const heroPriceEl = document.getElementById('astro-hero-btc-price');
      if (heroPriceEl) {
        let zoneTag = '';
        if (price <= 48500) zoneTag = ' · 🟢 DEEP BOTTOM ZONE';
        else if (price <= 57300) zoneTag = ' · 🟢 BUY ZONE (9 DES)';
        else if (price <= 60500) zoneTag = ' · 🟡 NYARIS BUY ZONE';
        heroPriceEl.textContent = `$${formatPrice(price)}${zoneTag}`;
      }
    }

    if (Array.isArray(lastKnownCryptoTickers) && lastKnownCryptoTickers.length > 0) {
      const existing = lastKnownCryptoTickers.find(t => (t.symbol || '').toUpperCase() === sym);
      if (existing) {
        existing.price = price;
        if (isFinite(Number(tick.change))) existing.change = Number(tick.change);
      }
    }

    if (Array.isArray(latestForecasts) && latestForecasts.length > 0) {
      const idx = latestForecasts.findIndex(x => x.symbol === sym);
      if (idx >= 0) {
        const prev = latestForecasts[idx];
        const prevLive = Number(prev.live || 0);
        const nextChg = isFinite(Number(tick.change)) ? Number(tick.change) : prev.change;
        const pctMove = prevLive > 0 ? Math.abs(price - prevLive) / prevLive : 1;
        if (pctMove >= 0.0025 || Math.abs(nextChg - (prev.change || 0)) >= 0.8) {
          const now = new Date();
          const updated = buildDynamicAstroForecast({
            symbol: sym,
            pair: prev.name,
            price,
            change: nextChg,
            high: isFinite(Number(tick.high)) && Number(tick.high) > 0 ? Number(tick.high) : prev.high,
            low: isFinite(Number(tick.low)) && Number(tick.low) > 0 ? Number(tick.low) : prev.low
          }, getLunarInfo(now), getUpcomingFibTimeClusters(now));
          latestForecasts[idx] = { ...prev, ...updated };
        } else {
          prev.live = price;
          prev.change = nextChg;
        }
      }
    }

    // Re-render visible Astro table/portfolio at most every 2.5s when tab is active
    const astroSec = document.getElementById('combo-section-astro');
    const contrarianPage = document.getElementById('page-contrarian');
    const isVisible = Boolean(contrarianPage && contrarianPage.classList.contains('active') && astroSec && astroSec.style.display !== 'none');
    if (isVisible && (Date.now() - lastAstroTickRenderAt) > 2500) {
      lastAstroTickRenderAt = Date.now();
      if (latestForecasts.length > 0) applyAstroFiltersAndRender();
      renderPortfolioSummary();
    }
  }

  function bindAstroLiveTickListener() {
    if (astroTickBound || typeof window === 'undefined') return;
    astroTickBound = true;
    window.addEventListener('trademaster:price-tick', (e) => {
      if (e && e.detail) onLivePriceTick(e.detail);
    });
  }

  async function refresh() {
    bindAstroLiveTickListener();
    const now = new Date();
    const lunar = getLunarInfo(now);
    const mercury = getMercuryStatus(now);
    const fibClusters = getUpcomingFibTimeClusters(now);
    const cachedBtc = (typeof window !== 'undefined' && window.__tmLivePrices && window.__tmLivePrices.BTC && window.__tmLivePrices.BTC.price > 0 && !String(window.__tmLivePrices.BTC.source || '').toLowerCase().includes('fallback'))
      ? window.__tmLivePrices.BTC.price
      : 0;

    // Render BTC Time Support Calendar, Planetary Ephemeris, Portfolio & astronomical cards immediately (0ms!)
    renderBtcTimeSupportRoadmap(cachedBtc, now);
    renderAstroHeader(lunar, mercury, fibClusters);
    renderPlanetaryEphemeris(now);
    renderPortfolioSummary();
    refreshBtcGoldCorrelation(false);

    // Fetch ALL 150+ live non-Binance crypto prices (~160ms via OKX / Hyperliquid)
    let tickers = [];
    try {
      if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getAllCryptoTickers === 'function') {
        tickers = await window.TradeMasterAPI.getAllCryptoTickers(150);
      } else if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoTickers === 'function') {
        tickers = await window.TradeMasterAPI.getCryptoTickers(true);
      }
    } catch (e) {}

    let btc = (tickers || []).find(t => t.symbol === 'BTC');
    if ((!btc || !(btc.price > 0)) && window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoLiveTicker === 'function') {
      try {
        const liveBtc = await window.TradeMasterAPI.getCryptoLiveTicker('BTC');
        if (liveBtc && liveBtc.price > 0) btc = liveBtc;
      } catch (e) {}
    }
    if (btc && btc.price > 0) {
      renderBtcTimeSupportRoadmap(btc.price, now);
    } else if (cachedBtc > 0) {
      renderBtcTimeSupportRoadmap(cachedBtc, now);
    }
    renderForecastTable(tickers, lunar, fibClusters);
    renderPortfolioSummary(tickers);
  }

  // ==================== PERSONAL PORTFOLIO PnL SUMMARY (CRYPTO + INDO STOCK ANALYSIS) ====================
  const PORTFOLIO_STORAGE_KEY = 'trademaster_personal_portfolio_v1';
  const PORTFOLIO_FX_KEY = 'trademaster_portfolio_usdidr_v1';
  let portfolioFilter = 'ALL'; // 'ALL' | 'CRYPTO' | 'IDX'
  let portfolioFormOpen = false;
  let lastKnownCryptoTickers = [];

  function loadPortfolioPositions() {
    try {
      const raw = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {}
    // Seed 3 starter positions (Crypto + BEI) so user sees unified floating PnL immediately on 1st visit
    const starter = [
      { id: 'pf-btc-starter', marketType: 'CRYPTO', symbol: 'BTC', qty: 0.08, avgPrice: 57300, note: 'Cicil Time Support 9 Des' },
      { id: 'pf-hype-starter', marketType: 'CRYPTO', symbol: 'HYPE', qty: 18, avgPrice: 58.0, note: 'Swing Katalis ETF' },
      { id: 'pf-bbca-starter', marketType: 'IDX', symbol: 'BBCA', qty: 10, avgPrice: 5850, note: '10 Lot Big Bank BEI' }
    ];
    savePortfolioPositions(starter);
    return starter;
  }

  function savePortfolioPositions(list) {
    try {
      localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify((list || []).slice(0, 50)));
    } catch (e) {}
  }

  function getPortfolioFxRate() {
    try {
      const val = parseFloat(localStorage.getItem(PORTFOLIO_FX_KEY));
      if (isFinite(val) && val > 1000) return val;
    } catch (e) {}
    return 16300;
  }

  function setPortfolioFxRate(rate) {
    const val = parseFloat(rate);
    if (!isFinite(val) || val < 1000) return;
    try { localStorage.setItem(PORTFOLIO_FX_KEY, String(Math.round(val))); } catch (e) {}
    renderPortfolioSummary();
  }

  function fmtIdrCompact(val) {
    const num = Number(val) || 0;
    const sign = num < 0 ? '-' : '';
    const abs = Math.abs(num);
    if (abs >= 1e9) return `${sign}Rp ${(abs / 1e9).toFixed(2)}M`;
    if (abs >= 1e6) return `${sign}Rp ${(abs / 1e6).toFixed(2)}jt`;
    return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
  }

  function fmtUsdSigned(val) {
    const num = Number(val) || 0;
    const sign = num > 0 ? '+' : num < 0 ? '-' : '';
    const abs = Math.abs(num);
    if (abs >= 1000) return `${sign}$${abs.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
    return `${sign}$${abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function collectPortfolioPriceMaps(tickersOverride) {
    if (Array.isArray(tickersOverride) && tickersOverride.length > 0) {
      lastKnownCryptoTickers = tickersOverride;
    }
    const cryptoPriceMap = {};
    (latestForecasts || []).forEach(f => {
      const px = Number(f && (f.live || f.spot));
      if (f && f.symbol && px > 0) cryptoPriceMap[f.symbol.toUpperCase()] = px;
    });
    (lastKnownCryptoTickers || []).forEach(t => {
      if (t && t.symbol && t.price > 0) cryptoPriceMap[t.symbol.toUpperCase()] = t.price;
    });
    // Fallback quick snapshot from DOM sidebar watchlist if API not yet fetched
    if (Object.keys(cryptoPriceMap).length === 0) {
      const domMap = { BTC: 'sidebar-watch-btc', ETH: 'sidebar-watch-eth', SOL: 'sidebar-watch-sol', HYPE: 'sidebar-watch-hype', TAO: 'sidebar-watch-tao', PAXG: 'sidebar-watch-paxg' };
      Object.entries(domMap).forEach(([sym, elId]) => {
        const txt = document.getElementById(elId)?.textContent || '';
        const m = txt.match(/\$([0-9,]+(?:\.[0-9]+)?)/);
        if (m) {
          const parsed = parseFloat(m[1].replace(/,/g, ''));
          if (isFinite(parsed) && parsed > 0) cryptoPriceMap[sym] = parsed;
        }
      });
    }

    const idxStockMap = {};
    if (window.TradeMasterIDX && typeof window.TradeMasterIDX.getLiveSnapshot === 'function') {
      const snap = window.TradeMasterIDX.getLiveSnapshot();
      (snap && Array.isArray(snap.stocks) ? snap.stocks : []).forEach(s => {
        if (s && s.code && s.price > 0) idxStockMap[s.code.toUpperCase()] = s;
      });
    }
    return { cryptoPriceMap, idxStockMap };
  }

  function buildPortfolioSummaryHtml(scope, summary, timing) {
    const allRows = summary.rows || [];
    const filteredRows = allRows.filter(r => portfolioFilter === 'ALL' || r.marketType === portfolioFilter);
    const cryptoCount = allRows.filter(r => r.marketType === 'CRYPTO').length;
    const idxCount = allRows.filter(r => r.marketType === 'IDX').length;

    const pnlUp = summary.totalPnlIdr >= 0;
    const pnlColor = pnlUp ? '#047857' : '#b91c1c';
    const pnlBg = pnlUp ? '#ecfdf5' : '#fef2f2';
    const pnlBdr = pnlUp ? '#a7f3d0' : '#fecaca';
    const pnlSign = pnlUp ? '+' : '';

    const timingToneStyle = timing.tone === 'bull'
      ? 'background:#ecfdf5;border:1px solid #a7f3d0;color:#047857;'
      : timing.tone === 'warn'
        ? 'background:#fffbeb;border:1px solid #fde68a;color:#b45309;'
        : 'background:#eef2ff;border:1px solid #c7d2fe;color:#4338ca;';

    const rowsHtml = filteredRows.length === 0
      ? `<div style="padding:14px;text-align:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;font-size:0.76rem;color:#64748b;">Belum ada posisi di filter ini. Ketuk <b>+ Tambah Posisi</b> untuk mencatat aset Crypto atau Saham BEI Anda.</div>`
      : filteredRows.map(r => {
          const isUp = r.pnlIdr >= 0;
          const badgeCls = r.marketType === 'IDX' ? 'background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;' : 'background:#eef2ff;color:#4338ca;border:1px solid #c7d2fe;';
          const qtyLabel = r.marketType === 'IDX' ? `${r.qty} Lot (${r.shares.toLocaleString('id-ID')} lbr)` : `${r.qty} ${r.symbol}`;
          const avgLabel = r.marketType === 'IDX' ? `Rp ${Math.round(r.avgPrice).toLocaleString('id-ID')}` : `$${formatPrice(r.avgPrice)}`;
          const liveLabel = r.marketType === 'IDX' ? `Rp ${Math.round(r.livePrice).toLocaleString('id-ID')}` : `$${formatPrice(r.livePrice)}`;
          const valueSub = r.marketType === 'IDX'
            ? `${fmtIdrCompact(r.valueIdr)}`
            : `${fmtIdrCompact(r.valueIdr)} · $${r.valueUsd >= 1000 ? Math.round(r.valueUsd).toLocaleString('en-US') : r.valueUsd.toFixed(1)}`;
          return `
            <div class="tm-portfolio-row">
              <div style="min-width:0;flex:1 1 160px;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span style="font-weight:900;font-size:0.88rem;color:#0f172a;">${r.displayName}</span>
                  <span style="font-size:0.62rem;font-weight:800;padding:1px 6px;border-radius:5px;${badgeCls}">${r.marketType === 'IDX' ? '🇮🇩 BEI' : '₿ CRYPTO'}</span>
                  <span style="font-size:0.68rem;font-weight:700;color:#475569;">${qtyLabel}</span>
                </div>
                <div style="font-size:0.71rem;color:#64748b;margin-top:3px;">
                  Avg <b>${avgLabel}</b> → Live <b style="color:#0f172a;">${liveLabel}</b> · Nilai <b>${valueSub}</b>
                </div>
                ${r.note ? `<div style="font-size:0.67rem;color:#64748b;margin-top:2px;">📝 ${String(r.note).replace(/</g, '&lt;')}</div>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <div style="text-align:right;">
                  <div style="font-size:0.84rem;font-weight:900;color:${isUp ? '#047857' : '#b91c1c'};font-family:monospace;">
                    ${isUp ? '+' : ''}${fmtIdrCompact(r.pnlIdr)}
                  </div>
                  <div style="font-size:0.68rem;font-weight:800;color:${isUp ? '#059669' : '#dc2626'};">
                    ${isUp ? '+' : ''}${r.pnlPct.toFixed(2)}% (${fmtUsdSigned(r.pnlUsd)})
                  </div>
                </div>
                <button type="button" onclick="TradeMasterAstronacci.removePortfolioPosition('${r.id}')" title="Hapus posisi" style="padding:5px 8px;border-radius:7px;border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;font-size:0.7rem;font-weight:800;cursor:pointer;">✕</button>
              </div>
            </div>
          `;
        }).join('');

    const quickChips = scope === 'idx'
      ? [
          { t: 'IDX', s: 'BBCA', lbl: '🇮🇩 BBCA' },
          { t: 'IDX', s: 'BBRI', lbl: '🇮🇩 BBRI' },
          { t: 'IDX', s: 'BMRI', lbl: '🇮🇩 BMRI' },
          { t: 'IDX', s: 'TLKM', lbl: '🇮🇩 TLKM' },
          { t: 'CRYPTO', s: 'BTC', lbl: '₿ BTC' },
          { t: 'CRYPTO', s: 'PAXG', lbl: '🥇 Gold' }
        ]
      : [
          { t: 'CRYPTO', s: 'BTC', lbl: '₿ BTC' },
          { t: 'CRYPTO', s: 'HYPE', lbl: '⚡ HYPE' },
          { t: 'CRYPTO', s: 'TAO', lbl: '🧠 TAO' },
          { t: 'CRYPTO', s: 'PAXG', lbl: '🥇 Gold' },
          { t: 'IDX', s: 'BBCA', lbl: '🇮🇩 BBCA' },
          { t: 'IDX', s: 'BBRI', lbl: '🇮🇩 BBRI' }
        ];

    const formHtml = portfolioFormOpen ? `
      <form onsubmit="event.preventDefault(); TradeMasterAstronacci.addPortfolioFromForm('${scope}');" class="tm-portfolio-form-box">
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
          ${quickChips.map(c => `
            <button type="button" onclick="TradeMasterAstronacci.prefillPortfolioChip('${scope}','${c.t}','${c.s}')" class="tm-symbol-chip" style="font-size:0.7rem;padding:4px 9px;">${c.lbl}</button>
          `).join('')}
        </div>
        <div class="tm-portfolio-form-grid">
          <select id="pf-type-${scope}" onchange="TradeMasterAstronacci.onPortfolioTypeChange('${scope}')" class="select-asset" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-weight:700;background:#fff;color:#0f172a;font-size:0.78rem;">
            <option value="CRYPTO" ${scope !== 'idx' ? 'selected' : ''}>₿ Crypto (USD)</option>
            <option value="IDX" ${scope === 'idx' ? 'selected' : ''}>🇮🇩 Saham BEI (Lot / Rp)</option>
          </select>
          <input type="text" id="pf-symbol-${scope}" placeholder="${scope === 'idx' ? 'Kode (BBCA)' : 'Koin (BTC)'}" value="${scope === 'idx' ? 'BBCA' : 'BTC'}" required class="select-asset" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-weight:800;text-transform:uppercase;background:#fff;color:#0f172a;font-size:0.78rem;">
          <input type="number" step="any" id="pf-qty-${scope}" placeholder="${scope === 'idx' ? 'Jml Lot' : 'Jml Koin'}" required class="select-asset" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-family:monospace;font-weight:700;background:#fff;color:#0f172a;font-size:0.78rem;">
          <input type="number" step="any" id="pf-avg-${scope}" placeholder="${scope === 'idx' ? 'Avg Beli (Rp)' : 'Avg Beli ($)'}" required class="select-asset" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-family:monospace;font-weight:700;background:#fff;color:#0f172a;font-size:0.78rem;">
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
          <input type="text" id="pf-note-${scope}" placeholder="Catatan posisi (opsional, misal: Cicil Time Support)" class="select-asset" style="flex:1 1 160px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:0.76rem;">
          <button type="submit" class="btn btn-primary" style="padding:8px 14px;border-radius:8px;font-weight:800;font-size:0.76rem;cursor:pointer;">💾 Simpan Posisi</button>
        </div>
      </form>
    ` : '';

    return `
      <div class="whale-hub-card tm-portfolio-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:1.25rem;">💼</span>
              <h3 style="font-size:1.05rem;font-weight:900;color:var(--text-main);margin:0;">Ringkasan Portfolio PnL Pribadi</h3>
              <span style="font-size:0.66rem;font-weight:800;padding:3px 8px;border-radius:999px;${timingToneStyle}">${timing.posture}</span>
            </div>
            <p style="font-size:0.74rem;color:var(--text-muted);margin:3px 0 0 0;">
              Posisi berjalan &amp; floating PnL terpadu <b>Crypto (USD) + Saham BEI (Rp/Lot)</b> dalam 1 layar HP · Kurs 1 USD = Rp ${summary.usdIdrRate.toLocaleString('id-ID')}
            </p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <button type="button" onclick="TradeMasterAstronacci.togglePortfolioForm()" class="tm-pill-btn active" style="height:30px;font-size:0.72rem;padding:0 11px;">
              ${portfolioFormOpen ? '✕ Tutup Form' : '+ Tambah Posisi'}
            </button>
            <button type="button" onclick="TradeMasterAstronacci.sendPortfolioSummaryToTelegram()" class="tm-pill-btn" style="height:30px;font-size:0.72rem;padding:0 11px;background:#f0f9ff;border-color:#bae6fd;color:#0369a1;">
              ✈️ Telegram
            </button>
          </div>
        </div>

        <div class="tm-portfolio-kpis">
          <div class="tm-pf-kpi">
            <div class="tm-pf-kpi-lbl">Total Nilai Berjalan</div>
            <div class="tm-pf-kpi-val">${fmtIdrCompact(summary.totalValueIdr)}</div>
            <div class="tm-pf-kpi-sub">≈ $${summary.totalValueUsd >= 1000 ? Math.round(summary.totalValueUsd).toLocaleString('en-US') : summary.totalValueUsd.toFixed(1)} USD · ${allRows.length} Aset</div>
          </div>
          <div class="tm-pf-kpi" style="background:${pnlBg};border-color:${pnlBdr};">
            <div class="tm-pf-kpi-lbl" style="color:${pnlColor};">Floating PnL Terpadu</div>
            <div class="tm-pf-kpi-val" style="color:${pnlColor};">${pnlSign}${fmtIdrCompact(summary.totalPnlIdr)}</div>
            <div class="tm-pf-kpi-sub" style="color:${pnlColor};">${pnlSign}${summary.totalPnlPct.toFixed(2)}% (${fmtUsdSigned(summary.totalPnlUsd)})</div>
          </div>
          <div class="tm-pf-kpi">
            <div class="tm-pf-kpi-lbl">₿ Crypto (${summary.cryptoSharePct.toFixed(0)}%)</div>
            <div class="tm-pf-kpi-val">${fmtIdrCompact(summary.cryptoValueIdr)}</div>
            <div class="tm-pf-kpi-sub" style="color:${summary.cryptoPnlIdr >= 0 ? '#047857' : '#b91c1c'};">PnL ${summary.cryptoPnlIdr >= 0 ? '+' : ''}${fmtIdrCompact(summary.cryptoPnlIdr)}</div>
          </div>
          <div class="tm-pf-kpi">
            <div class="tm-pf-kpi-lbl">🇮🇩 Saham BEI (${summary.idxSharePct.toFixed(0)}%)</div>
            <div class="tm-pf-kpi-val">${fmtIdrCompact(summary.idxValueIdr)}</div>
            <div class="tm-pf-kpi-sub" style="color:${summary.idxPnlIdr >= 0 ? '#047857' : '#b91c1c'};">PnL ${summary.idxPnlIdr >= 0 ? '+' : ''}${fmtIdrCompact(summary.idxPnlIdr)}</div>
          </div>
        </div>

        <div style="margin:10px 0;">
          <div style="display:flex;height:8px;border-radius:999px;overflow:hidden;background:#e2e8f0;">
            <div style="width:${summary.cryptoSharePct.toFixed(1)}%;background:#4f46e5;"></div>
            <div style="width:${summary.idxSharePct.toFixed(1)}%;background:#059669;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.68rem;color:#475569;margin-top:4px;gap:8px;flex-wrap:wrap;">
            <span>🟣 Crypto ${summary.cryptoSharePct.toFixed(0)}% · 🟢 Saham BEI ${summary.idxSharePct.toFixed(0)}%</span>
            <span>🪐 ${timing.advice}</span>
          </div>
        </div>

        ${formHtml}

        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin:10px 0 8px 0;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" onclick="TradeMasterAstronacci.setPortfolioFilter('ALL')" class="tm-pill-btn ${portfolioFilter === 'ALL' ? 'active' : ''}" style="height:27px;font-size:0.7rem;padding:0 10px;">Semua (${allRows.length})</button>
            <button type="button" onclick="TradeMasterAstronacci.setPortfolioFilter('CRYPTO')" class="tm-pill-btn ${portfolioFilter === 'CRYPTO' ? 'active' : ''}" style="height:27px;font-size:0.7rem;padding:0 10px;">₿ Crypto (${cryptoCount})</button>
            <button type="button" onclick="TradeMasterAstronacci.setPortfolioFilter('IDX')" class="tm-pill-btn ${portfolioFilter === 'IDX' ? 'active' : ''}" style="height:27px;font-size:0.7rem;padding:0 10px;">🇮🇩 Saham BEI (${idxCount})</button>
          </div>
          <button type="button" onclick="TradeMasterAstronacci.promptFxRate()" style="font-size:0.68rem;font-weight:700;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;padding:4px 8px;cursor:pointer;">💱 Kurs Rp ${summary.usdIdrRate.toLocaleString('id-ID')}</button>
        </div>

        <div class="tm-portfolio-list">${rowsHtml}</div>
      </div>
    `;
  }

  function renderPortfolioSummary(tickersOverride = null) {
    const astroEl = document.getElementById('astro-portfolio-pnl-widget');
    const idxEl = document.getElementById('idx-portfolio-pnl-widget');
    if (!astroEl && !idxEl) return;

    const positions = loadPortfolioPositions();
    const { cryptoPriceMap, idxStockMap } = collectPortfolioPriceMaps(tickersOverride);
    const fx = getPortfolioFxRate();

    const summary = (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.computePortfolioMetrics === 'function')
      ? window.TradeMasterEphemeris.computePortfolioMetrics(positions, cryptoPriceMap, idxStockMap, fx)
      : { rows: [], usdIdrRate: fx, totalCostIdr: 0, totalValueIdr: 0, totalPnlIdr: 0, totalPnlPct: 0, totalValueUsd: 0, totalPnlUsd: 0, cryptoValueIdr: 0, cryptoPnlIdr: 0, cryptoSharePct: 0, idxValueIdr: 0, idxPnlIdr: 0, idxSharePct: 0 };

    const timing = (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getPortfolioTimingSignal === 'function')
      ? window.TradeMasterEphemeris.getPortfolioTimingSignal(new Date())
      : { posture: 'DISIPLIN HOLD', tone: 'info', advice: 'Pantau Time Support Astronacci.' };

    if (astroEl) astroEl.innerHTML = buildPortfolioSummaryHtml('astro', summary, timing);
    if (idxEl) idxEl.innerHTML = buildPortfolioSummaryHtml('idx', summary, timing);
  }

  function togglePortfolioForm() {
    portfolioFormOpen = !portfolioFormOpen;
    renderPortfolioSummary();
  }

  function setPortfolioFilter(filter) {
    portfolioFilter = filter || 'ALL';
    renderPortfolioSummary();
  }

  function onPortfolioTypeChange(scope) {
    const typeEl = document.getElementById(`pf-type-${scope}`);
    const symEl = document.getElementById(`pf-symbol-${scope}`);
    const qtyEl = document.getElementById(`pf-qty-${scope}`);
    const avgEl = document.getElementById(`pf-avg-${scope}`);
    const isIdx = typeEl && typeEl.value === 'IDX';
    if (symEl) symEl.placeholder = isIdx ? 'Kode (BBCA)' : 'Koin (BTC)';
    if (qtyEl) qtyEl.placeholder = isIdx ? 'Jml Lot' : 'Jml Koin';
    if (avgEl) avgEl.placeholder = isIdx ? 'Avg Beli (Rp)' : 'Avg Beli ($)';
  }

  function prefillPortfolioChip(scope, marketType, symbol) {
    const typeEl = document.getElementById(`pf-type-${scope}`);
    const symEl = document.getElementById(`pf-symbol-${scope}`);
    const avgEl = document.getElementById(`pf-avg-${scope}`);
    if (typeEl) typeEl.value = marketType;
    if (symEl) symEl.value = symbol;
    onPortfolioTypeChange(scope);
    const { cryptoPriceMap, idxStockMap } = collectPortfolioPriceMaps();
    if (avgEl) {
      if (marketType === 'IDX' && idxStockMap[symbol]) {
        avgEl.value = Math.round(idxStockMap[symbol].price);
      } else if (marketType === 'CRYPTO' && cryptoPriceMap[symbol]) {
        const px = cryptoPriceMap[symbol];
        avgEl.value = px >= 100 ? Math.round(px) : Number(px.toFixed(2));
      }
    }
  }

  function addPortfolioFromForm(scope) {
    const marketType = document.getElementById(`pf-type-${scope}`)?.value === 'IDX' ? 'IDX' : 'CRYPTO';
    const rawSym = (document.getElementById(`pf-symbol-${scope}`)?.value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const symbol = (marketType === 'CRYPTO' && (rawSym === 'GOLD' || rawSym === 'XAU')) ? 'PAXG' : rawSym;
    const qty = parseFloat(document.getElementById(`pf-qty-${scope}`)?.value);
    const avgPrice = parseFloat(document.getElementById(`pf-avg-${scope}`)?.value);
    const note = (document.getElementById(`pf-note-${scope}`)?.value || '').trim();

    if (!symbol || !isFinite(qty) || qty <= 0 || !isFinite(avgPrice) || avgPrice <= 0) {
      alert('Harap isi kode aset, jumlah, dan harga beli rata-rata yang valid.');
      return;
    }

    const list = loadPortfolioPositions();
    const existingIdx = list.findIndex(p => p.marketType === marketType && p.symbol === symbol);
    if (existingIdx >= 0) {
      // Weighted average merge if user already holds the same asset
      const cur = list[existingIdx];
      const totalQty = (Number(cur.qty) || 0) + qty;
      const weightedAvg = (((Number(cur.qty) || 0) * (Number(cur.avgPrice) || 0)) + (qty * avgPrice)) / totalQty;
      list[existingIdx] = { ...cur, qty: Number(totalQty.toFixed(6)), avgPrice: Number(weightedAvg.toFixed(4)), note: note || cur.note };
    } else {
      list.unshift({
        id: `pf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        marketType,
        symbol,
        qty,
        avgPrice,
        note
      });
    }
    savePortfolioPositions(list);
    portfolioFormOpen = false;
    renderPortfolioSummary();
  }

  function removePortfolioPosition(id) {
    const list = loadPortfolioPositions().filter(p => p.id !== id);
    savePortfolioPositions(list);
    renderPortfolioSummary();
  }

  function promptFxRate() {
    const cur = getPortfolioFxRate();
    const input = prompt('Masukkan kurs USD → IDR (Rp) untuk valuasi portfolio terpadu:', String(cur));
    if (input !== null) setPortfolioFxRate(input);
  }

  async function sendPortfolioSummaryToTelegram() {
    let cfg = null;
    try {
      const raw = localStorage.getItem('trademaster_telegram_config');
      cfg = raw ? JSON.parse(raw) : null;
    } catch (e) {}
    if (!cfg || !cfg.botToken || !cfg.chatId) {
      alert('Bot Telegram belum dikonfigurasi. Silakan buka menu Telegram Alerts terlebih dahulu.');
      if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
      return;
    }

    const positions = loadPortfolioPositions();
    const { cryptoPriceMap, idxStockMap } = collectPortfolioPriceMaps();
    const fx = getPortfolioFxRate();
    const summary = window.TradeMasterEphemeris.computePortfolioMetrics(positions, cryptoPriceMap, idxStockMap, fx);
    const timing = window.TradeMasterEphemeris.getPortfolioTimingSignal(new Date());
    const sign = summary.totalPnlIdr >= 0 ? '+' : '';

    const topLines = summary.rows.slice(0, 8).map(r => {
      const up = r.pnlIdr >= 0 ? '+' : '';
      return `• <b>${r.displayName}</b> (${r.marketType === 'IDX' ? r.qty + ' Lot' : r.qty}): ${up}${fmtIdrCompact(r.pnlIdr)} (${up}${r.pnlPct.toFixed(1)}%)`;
    }).join('\n');

    const msg = `💼 <b>RINGKASAN PORTFOLIO PnL TERPADU (CRYPTO + BEI)</b>\n` +
      `----------------------------------------\n` +
      `💰 <b>Nilai Total:</b> ${fmtIdrCompact(summary.totalValueIdr)} (≈ $${Math.round(summary.totalValueUsd).toLocaleString('en-US')})\n` +
      `📈 <b>Floating PnL:</b> <b>${sign}${fmtIdrCompact(summary.totalPnlIdr)} (${sign}${summary.totalPnlPct.toFixed(2)}%)</b>\n` +
      `• Crypto (${summary.cryptoSharePct.toFixed(0)}%): ${fmtIdrCompact(summary.cryptoValueIdr)}\n` +
      `• Saham BEI (${summary.idxSharePct.toFixed(0)}%): ${fmtIdrCompact(summary.idxValueIdr)}\n` +
      `----------------------------------------\n` +
      `${topLines || '• Belum ada posisi'}\n` +
      `----------------------------------------\n` +
      `🪐 <b>Timing Ephemeris:</b> ${timing.posture}\n` +
      `🕒 <i>${new Date().toLocaleTimeString('id-ID')} WIB</i>`;

    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg, {
        category: 'PORTFOLIO',
        title: 'Ringkasan Portfolio PnL',
        priority: 'HIGH'
      });
      if (res && res.success) alert('🎉 Ringkasan Portfolio PnL berhasil dikirim ke Telegram!');
    } catch (err) {
      alert(`Gagal kirim Telegram: ${err.message}`);
    }
  }

  function roundAlertPrice(val) {
    if (!isFinite(val) || val <= 0) return 0;
    if (val >= 1000) return Math.round(val / 50) * 50;
    if (val >= 100) return Math.round(val);
    if (val >= 10) return Number(val.toFixed(2));
    return Number(val.toFixed(4));
  }

  function getCoreWatchlistAlertPresets(tickers = []) {
    const now = new Date();
    const lunar = getLunarInfo(now);
    const timeTag = lunar.daysToNewMoon <= lunar.daysToFullMoon
      ? `New Moon ${formatDateID(lunar.nextNewMoonDate)}`
      : `Full Moon ${formatDateID(lunar.nextFullMoonDate)}`;

    let aspectHint = timeTag;
    if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getNextTriggerSummary === 'function') {
      const trig = window.TradeMasterEphemeris.getNextTriggerSummary(now);
      if (trig && trig.text) aspectHint = trig.text;
    }

    const findPx = (sym, fallback) => {
      const tk = Array.isArray(tickers) ? tickers.find(t => (t.symbol || '').toUpperCase() === sym) : null;
      if (tk && tk.price > 0) return tk.price;
      const cached = (typeof window !== 'undefined' && window.__tmLivePrices && window.__tmLivePrices[sym]) ? window.__tmLivePrices[sym].price : 0;
      return cached > 0 ? cached : fallback;
    };

    const btcPx = findPx('BTC', 52024);
    const hypePx = findPx('HYPE', 62.0);
    const taoPx = findPx('TAO', 179.0);
    const paxgPx = findPx('PAXG', 3680);

    // BTC uses the primary Astronacci Time Support 9 Des zones when live price is in range, otherwise dynamically scales to -4.5% PRZ
    const btcBuyTarget = (btcPx > 57800 && btcPx < 68000) ? 57300 : roundAlertPrice(btcPx * 0.955);
    const btcBreakTarget = (btcPx >= 55000 && btcPx < 64500) ? 65400 : roundAlertPrice(btcPx * 1.055);
    const hypeBuyTarget = roundAlertPrice(hypePx * 0.935);
    const taoBuyTarget = roundAlertPrice(taoPx * 0.93);
    const paxgBuyTarget = roundAlertPrice(paxgPx * 0.972);

    return [
      {
        id: 'core-btc-buy',
        symbol: 'BTC',
        displayName: 'BTC',
        condition: 'LTE',
        targetPrice: btcBuyTarget,
        note: `Area Beli Utama BTC (Time Support 9 Des · ${timeTag})`,
        coreAsset: true,
        autoCalibrated: true
      },
      {
        id: 'core-btc-breakout',
        symbol: 'BTC',
        displayName: 'BTC',
        condition: 'GTE',
        targetPrice: btcBreakTarget,
        note: `Konfirmasi Breakout BTC (${aspectHint})`,
        coreAsset: true,
        autoCalibrated: true
      },
      {
        id: 'core-hype-buy',
        symbol: 'HYPE',
        displayName: 'HYPE',
        condition: 'LTE',
        targetPrice: hypeBuyTarget,
        note: `Zona Beli PRZ HYPE (-6.5% dari spot · ${timeTag})`,
        coreAsset: true,
        autoCalibrated: true
      },
      {
        id: 'core-tao-buy',
        symbol: 'TAO',
        displayName: 'TAO',
        condition: 'LTE',
        targetPrice: taoBuyTarget,
        note: `Area Akumulasi Subnet AI TAO (-7% dari spot · ${timeTag})`,
        coreAsset: true,
        autoCalibrated: true
      },
      {
        id: 'core-paxg-buy',
        symbol: 'PAXG',
        displayName: 'Gold (PAXG)',
        condition: 'LTE',
        targetPrice: paxgBuyTarget,
        note: `Area Diskon Emas / Hedge Gold (-2.8% dari spot · ${timeTag})`,
        coreAsset: true,
        autoCalibrated: true
      }
    ];
  }

  bindAstroLiveTickListener();

  return {
    refresh,
    setFilter,
    setSearch,
    showMore,
    sendToTelegram,
    sendBtcRoadmapToTelegram,
    openReal90DayAnalysis,
    closeReal90DayModal,
    setEphemerisHorizon,
    getLunarInfo,
    getCoreWatchlistAlertPresets,
    computeBtcGoldCorrelation,
    refreshBtcGoldCorrelation,
    sendBtcGoldCorrelationToTelegram,
    renderPortfolioSummary,
    togglePortfolioForm,
    setPortfolioFilter,
    onPortfolioTypeChange,
    prefillPortfolioChip,
    addPortfolioFromForm,
    removePortfolioPosition,
    promptFxRate,
    sendPortfolioSummaryToTelegram
  };
})();
