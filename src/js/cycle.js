/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\cycle.js */
/* BTC 4-Year Cycle Tracker & Diminishing Drawdown Bottom Estimator */

window.TradeMasterCycle = (function() {
  'use strict';

  const CYCLE4_HALVING = new Date('2024-04-20T00:00:00Z');
  const CYCLE4_ATH_DATE = new Date('2025-10-05T00:00:00Z');
  const CYCLE4_ATH_PRICE = 126200;
  const NEXT_HALVING_EST = new Date('2028-04-17T00:00:00Z');

  let liveBtcPrice = 60500;
  let simDrawdownPct = 62;

  const HISTORICAL_CYCLES = [
    {
      name: 'Cycle 1 (2012–2015)',
      halving: '28 Nov 2012',
      athDate: '30 Nov 2013',
      athPrice: 1163,
      daysHalvingToAth: 367,
      bottomDate: '14 Jan 2015',
      bottomPrice: 152,
      daysAthToBottom: 410,
      drawdownPct: -86.9
    },
    {
      name: 'Cycle 2 (2016–2018)',
      halving: '9 Jul 2016',
      athDate: '17 Des 2017',
      athPrice: 19783,
      daysHalvingToAth: 526,
      bottomDate: '15 Des 2018',
      bottomPrice: 3122,
      daysAthToBottom: 363,
      drawdownPct: -84.2
    },
    {
      name: 'Cycle 3 (2020–2022)',
      halving: '11 Mei 2020',
      athDate: '10 Nov 2021',
      athPrice: 69000,
      daysHalvingToAth: 547,
      bottomDate: '21 Nov 2022',
      bottomPrice: 15450,
      daysAthToBottom: 376,
      drawdownPct: -77.6
    }
  ];

  function fmtUsd(val) {
    return '$' + Math.round(val).toLocaleString('en-US');
  }

  function computeMetrics() {
    const now = new Date();
    const daysSinceHalving = Math.floor((now - CYCLE4_HALVING) / 86400000);
    const daysSinceAth = Math.floor((now - CYCLE4_ATH_DATE) / 86400000);
    const daysToNextHalving = Math.max(0, Math.ceil((NEXT_HALVING_EST - now) / 86400000));
    const currentDrawdown = ((liveBtcPrice - CYCLE4_ATH_PRICE) / CYCLE4_ATH_PRICE) * 100;
    const totalCycleDays = Math.floor((NEXT_HALVING_EST - CYCLE4_HALVING) / 86400000);
    const progressPct = Math.min(100, Math.max(0, (daysSinceHalving / totalCycleDays) * 100));

    return {
      daysSinceHalving,
      daysSinceAth,
      daysToNextHalving,
      currentDrawdown,
      progressPct
    };
  }

  function renderKPIs(m) {
    const set = (id, html) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = html;
    };

    set('cycle-live-btc', fmtUsd(liveBtcPrice));
    set('cycle-live-dd', `Drawdown dari ATH ($126.2k): <b style="color: var(--danger);">${m.currentDrawdown.toFixed(1)}%</b>`);
    set('cycle-days-ath', `${m.daysSinceAth} Hari`);
    set('cycle-days-ath-sub', `Rata-rata historis bottom: <b>363 – 410 hari</b> pasca ATH`);
    set('cycle-next-halving', `${m.daysToNextHalving} Hari`);
    set('cycle-phase-badge', m.daysSinceAth >= 340 && m.daysSinceAth <= 450
      ? '🎯 ZONA BEAR BOTTOM WINDOW (Q4 2026)'
      : '⏳ FASE RE-AKUMULASI PRA-HALVING');

    const bar = document.getElementById('cycle-progress-fill');
    if (bar) bar.style.width = `${m.progressPct.toFixed(1)}%`;
    set('cycle-progress-label', `Hari ke-${m.daysSinceHalving} dari ~1.458 hari Siklus 4 (${m.progressPct.toFixed(1)}%)`);
  }

  function renderBottomTiers() {
    const container = document.getElementById('cycle-bottom-tiers');
    if (!container) return;

    const tiers = [
      {
        title: '1. Konservatif — Institutional / ETF Floor',
        ddRange: '-55% s/d -58%',
        low: CYCLE4_ATH_PRICE * 0.42,
        high: CYCLE4_ATH_PRICE * 0.45,
        badge: 'SUDAH TERSENTUH (Low Nov: $55,134)',
        badgeStyle: 'background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7;',
        accent: '#059669',
        desc: 'Mencerminkan efek diminishing drawdown tajam akibat permintaan Spot ETF institusi. Low 20 Nov ($55,134 = -56.3%) berada tepat di zona ini.'
      },
      {
        title: '2. Base Case — 4-Year Cycle Diminishing Drawdown',
        ddRange: '-62% s/d -65%',
        low: CYCLE4_ATH_PRICE * 0.35,
        high: CYCLE4_ATH_PRICE * 0.38,
        badge: 'TARGET UTAMA SIKLUS 4 TAHUN',
        badgeStyle: 'background: #fffbeb; color: #b45309; border: 1px solid #fcd34d;',
        accent: '#d97706',
        desc: 'Ekstrapolasi penurunan drawdown historis (-86.9% → -84.2% → -77.6% → ~-63%). Selaras dengan PRZ Bullish Bat 0.886 ($48,500).'
      },
      {
        title: '3. Extreme — Macro Panic / Deep Capitulation',
        ddRange: '-70% s/d -72%',
        low: CYCLE4_ATH_PRICE * 0.28,
        high: CYCLE4_ATH_PRICE * 0.30,
        badge: 'WORST-CASE BLACK SWAN',
        badgeStyle: 'background: #fef2f2; color: #b91c1c; border: 1px solid #fca5a5;',
        accent: '#dc2626',
        desc: 'Hanya tersentuh jika terjadi krisis likuiditas global berat. Tepat di area Fib 0.786 siklus penuh ($39,150) & Low Januari 2024 ($38,554).'
      }
    ];

    container.innerHTML = tiers.map(t => {
      const mid = (t.low + t.high) / 2;
      const distPct = ((mid - liveBtcPrice) / liveBtcPrice) * 100;
      const distStr = distPct >= 0 ? `+${distPct.toFixed(1)}% di atas spot` : `${distPct.toFixed(1)}% dari spot saat ini`;
      const roiToAth = ((CYCLE4_ATH_PRICE - mid) / mid) * 100;

      return `
        <div class="whale-hub-card" style="padding: 18px; border-top: 3px solid ${t.accent};">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; flex-wrap: wrap;">
            <div style="font-weight: 800; font-size: 0.88rem; color: var(--text-main);">${t.title}</div>
            <span style="${t.badgeStyle} padding: 2px 7px; border-radius: 6px; font-size: 0.65rem; font-weight: 800;">${t.badge}</span>
          </div>
          <div style="margin-top: 10px; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap;">
            <span style="font-size: 1.35rem; font-weight: 900; color: ${t.accent}; font-family: monospace;">${fmtUsd(t.low)} – ${fmtUsd(t.high)}</span>
            <span style="font-size: 0.74rem; font-weight: 700; color: var(--text-muted);">(${t.ddRange})</span>
          </div>
          <div style="font-size: 0.72rem; color: var(--text-main); font-weight: 600; margin-top: 6px;">
            📍 Jarak: <b>${distStr}</b> • Potensi ROI balik ke ATH: <b style="color: var(--success);">+${roiToAth.toFixed(0)}%</b>
          </div>
          <p style="font-size: 0.72rem; color: var(--text-muted); margin-top: 8px; line-height: 1.45;">${t.desc}</p>
        </div>
      `;
    }).join('');
  }

  function renderHistoricalTable(m) {
    const tbody = document.getElementById('cycle-history-body');
    if (!tbody) return;

    const histRows = HISTORICAL_CYCLES.map(c => `
      <tr style="border-bottom: 1px solid var(--card-border);">
        <td style="padding: 11px 14px; font-weight: 800; color: var(--text-main);">${c.name}</td>
        <td style="padding: 11px 14px; color: var(--text-muted);">${c.halving}</td>
        <td style="padding: 11px 14px; font-family: monospace;">
          <b style="color: var(--text-main);">${fmtUsd(c.athPrice)}</b>
          <div style="font-size: 0.68rem; color: var(--text-muted);">${c.athDate} (+${c.daysHalvingToAth}h)</div>
        </td>
        <td style="padding: 11px 14px; font-family: monospace;">
          <b style="color: var(--success);">${fmtUsd(c.bottomPrice)}</b>
          <div style="font-size: 0.68rem; color: var(--text-muted);">${c.bottomDate}</div>
        </td>
        <td style="padding: 11px 14px; text-align: center; font-weight: 800; color: var(--primary);">${c.daysAthToBottom} Hari</td>
        <td style="padding: 11px 14px; text-align: right; font-weight: 800; color: var(--danger);">${c.drawdownPct.toFixed(1)}%</td>
      </tr>
    `).join('');

    const currentRow = `
      <tr style="background: #eef2ff; border-bottom: 2px solid var(--primary);">
        <td style="padding: 12px 14px; font-weight: 900; color: var(--primary);">Cycle 4 (2024–2026) 🔥 LIVE</td>
        <td style="padding: 12px 14px; font-weight: 700; color: var(--text-main);">20 Apr 2024</td>
        <td style="padding: 12px 14px; font-family: monospace;">
          <b style="color: var(--text-main);">$126,200</b>
          <div style="font-size: 0.68rem; color: var(--text-muted);">5 Okt 2025 (+533h)</div>
        </td>
        <td style="padding: 12px 14px; font-family: monospace;">
          <b style="color: #b45309;">Est: $44,200 – $55,100</b>
          <div style="font-size: 0.68rem; color: var(--text-muted);">Spot Live: ${fmtUsd(liveBtcPrice)} (Low Nov: $55,134)</div>
        </td>
        <td style="padding: 12px 14px; text-align: center; font-weight: 900; color: var(--primary);">${m.daysSinceAth} Hari<div style="font-size: 0.66rem; color: #059669;">Di Zona Bottom!</div></td>
        <td style="padding: 12px 14px; text-align: right; font-weight: 900; color: var(--danger);">${m.currentDrawdown.toFixed(1)}%<div style="font-size: 0.66rem; color: #b45309;">Est: -56% s/d -65%</div></td>
      </tr>
    `;

    tbody.innerHTML = histRows + currentRow;
  }

  function updateSimulator(val) {
    if (val !== undefined) simDrawdownPct = parseFloat(val);
    const estBottom = CYCLE4_ATH_PRICE * (1 - simDrawdownPct / 100);
    const distFromSpot = ((estBottom - liveBtcPrice) / liveBtcPrice) * 100;
    const roiAth = ((CYCLE4_ATH_PRICE - estBottom) / estBottom) * 100;
    const roiNextCycle = ((200000 - estBottom) / estBottom) * 100;

    const set = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    set('sim-dd-val', `-${simDrawdownPct}%`);
    set('sim-bottom-price', fmtUsd(estBottom));
    set('sim-dist-spot', `${distFromSpot >= 0 ? '+' : ''}${distFromSpot.toFixed(1)}% dari harga live (${fmtUsd(liveBtcPrice)})`);
    set('sim-roi-ath', `+${roiAth.toFixed(0)}%`);
    set('sim-roi-2029', `+${roiNextCycle.toFixed(0)}%`);
  }

  async function sendCycleToTelegram() {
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

    const m = computeMetrics();
    const simPrice = CYCLE4_ATH_PRICE * (1 - simDrawdownPct / 100);
    const msg = `⏳ <b>BTC 4-YEAR CYCLE & BOTTOM ESTIMATOR</b>\n` +
      `----------------------------------------\n` +
      `💵 <b>BTC Spot Live:</b> ${fmtUsd(liveBtcPrice)} (${m.currentDrawdown.toFixed(1)}% dari ATH)\n` +
      `📅 <b>Usia Bear Market:</b> Hari ke-${m.daysSinceAth} pasca ATH (Historis: 363–410 hari)\n` +
      `🎯 <b>Estimasi Bottom 4-Year Cycle:</b>\n` +
      `• ETF Floor (-55% s/d -58%): <b>$53,000 – $56,800</b>\n` +
      `• Base Case (-62% s/d -65%): <b>$44,200 – $48,000</b>\n` +
      `• Extreme (-70%): <b>$37,860</b>\n` +
      `📐 <b>Simulasi Aktif (-${simDrawdownPct}%):</b> ${fmtUsd(simPrice)}\n` +
      `⏳ <b>Countdown Next Halving (Apr 2028):</b> ${m.daysToNextHalving} hari lagi\n` +
      `----------------------------------------\n` +
      `<i>TradeMaster 4-Year Cycle Intelligence</i>`;

    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) {
        alert('🎉 Ringkasan BTC 4-Year Cycle berhasil dikirim ke Telegram Anda!');
      }
    } catch (err) {
      alert(`Gagal mengirim ke Telegram: ${err.message}`);
    }
  }

  async function refresh() {
    // Render immediately with current liveBtcPrice
    const m0 = computeMetrics();
    renderKPIs(m0);
    renderBottomTiers();
    renderHistoricalTable(m0);
    updateSimulator(simDrawdownPct);

    // Fetch fresh live BTC price (non-Binance OKX/Hyperliquid/CoinGecko)
    try {
      if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoTickers === 'function') {
        const tickers = await window.TradeMasterAPI.getCryptoTickers(true);
        const btc = (tickers || []).find(t => t.symbol === 'BTC');
        if (btc && btc.price > 0) {
          liveBtcPrice = btc.price;
          const m = computeMetrics();
          renderKPIs(m);
          renderBottomTiers();
          renderHistoricalTable(m);
          updateSimulator(simDrawdownPct);
        }
      }
    } catch (e) {}
  }

  return {
    refresh,
    updateSimulator,
    sendCycleToTelegram
  };
})();
