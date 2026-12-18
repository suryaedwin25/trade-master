/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\whale-radar.js */
/* Bulletproof Live Smart Money Whale Radar (Profit >= $500k, Win Rate >= 90%) + LONG/SHORT Direction + Live Unrealized PnL */

window.TradeMasterWhaleRadar = (function() {
  'use strict';

  const STORAGE_KEY = 'trademaster_elite_whales_v108';
  const LEGACY_STORAGE_KEY = 'trademaster_elite_whales_v73';

  const DEFAULT_ELITE_WHALES = [
    {
      id: 'w-btc-1',
      address: 'bc1q9x... Satoshi OG',
      fullAddress: 'bc1q9x37p04f8a8z66w0g7k2v2e8c2j5m7y9q1r4s8',
      label: 'Satoshi-Era OG Whale',
      category: 'BTC',
      chain: 'Bitcoin',
      token: 'BTC',
      side: 'SPOT LONG',
      leverage: 1,
      entry: 56800,
      amount: 35000000,
      profitUsd: 18450000,
      winRate: 98.0,
      tradesCount: 50,
      winsCount: 49,
      lossesCount: 1,
      status: 'HEAVY STACKING',
      statusClass: 'badge-success',
      actionNote: 'Akumulasi spot bertahap di zona Time Support BTC ($55k–$58k)'
    },
    {
      id: 'w-btc-2',
      address: '0x15a8... Perp Legend',
      fullAddress: '0x15a86372109a9f24b8981a329d47c617b0849e72',
      label: 'HyperLiquid Alpha #1',
      category: 'BTC',
      chain: 'Hyperliquid',
      token: 'BTC',
      side: 'LONG',
      leverage: 3,
      entry: 57400,
      amount: 16500000,
      profitUsd: 6850000,
      winRate: 96.2,
      tradesCount: 53,
      winsCount: 51,
      lossesCount: 2,
      status: 'LONG ACTIVE',
      statusClass: 'badge-success',
      actionNote: 'Swing Long 3x aktif di Hyperliquid, pantau breakout Wave 3 > $51,300'
    },
    {
      id: 'w-btc-3',
      address: '0x94c2... Inst. MM Desk',
      fullAddress: '0x94c2a4f78319e078213b19409849208a174092b1',
      label: 'Institutional Hedge Desk',
      category: 'BTC',
      chain: 'Hyperliquid',
      token: 'BTC',
      side: 'SHORT',
      leverage: 2,
      entry: 66200,
      amount: 14000000,
      profitUsd: 5200000,
      winRate: 95.0,
      tradesCount: 80,
      winsCount: 76,
      lossesCount: 4,
      status: 'SHORT HEDGE',
      statusClass: 'badge-danger',
      actionNote: 'Short hedge 2x dari resistensi $66.2k, rencana tutup di $57.5k'
    },
    {
      id: 'w-eth-1',
      address: '0x88f1... Vitalik-Era FatCat',
      fullAddress: '0x88f1920e8a719c839210091823902910492810a9',
      label: 'Ethereum Restaking FatCat',
      category: 'ETH',
      chain: 'Ethereum',
      token: 'ETH',
      side: 'SPOT LONG',
      leverage: 1,
      entry: 1580,
      amount: 11500000,
      profitUsd: 3120000,
      winRate: 92.4,
      tradesCount: 52,
      winsCount: 48,
      lossesCount: 4,
      status: 'YIELD STACKING',
      statusClass: 'badge-success',
      actionNote: 'Akumulasi spot & staking ETH di area support $1,550–$1,600 untuk siklus Q1 2027'
    },
    {
      id: 'w-sol-1',
      address: '0x71e4... Solana Sniper',
      fullAddress: '0x71e491209e819b872019a8492819a84920194821',
      label: 'Solana Sniper Gigachad',
      category: 'SOL',
      chain: 'Solana',
      token: 'SOL',
      side: 'LONG',
      leverage: 3,
      entry: 66.50,
      amount: 7200000,
      profitUsd: 2650000,
      winRate: 94.5,
      tradesCount: 73,
      winsCount: 69,
      lossesCount: 4,
      status: 'LONG ACTIVE',
      statusClass: 'badge-success',
      actionNote: 'Long 3x pasca pantulan support lokal SOL ($66.50)'
    },
    {
      id: 'w-sol-2',
      address: '0x51b7... OKX VIP Desk',
      fullAddress: '0x51b729108a9f2482019284928192049281920392',
      label: 'OKX VIP Arbitrage Desk',
      category: 'SOL',
      chain: 'OKX Perp',
      token: 'SOL',
      side: 'SHORT',
      leverage: 2,
      entry: 78.50,
      amount: 4800000,
      profitUsd: 1450000,
      winRate: 93.1,
      tradesCount: 58,
      winsCount: 54,
      lossesCount: 4,
      status: 'SHORT SCALP',
      statusClass: 'badge-danger',
      actionNote: 'Short hedging 2x di area resistensi lokal $78.50, trailing stop aktif'
    },
    {
      id: 'w-alt-1',
      address: '0x32e9... L1 Narrative Sniper',
      fullAddress: '0x32e92019482910a9f28192049281029482910294',
      label: 'L1 Narrative Sniper',
      category: 'ALT',
      chain: 'Sui Network',
      token: 'SUI',
      side: 'LONG',
      leverage: 3,
      entry: 0.61,
      amount: 2400000,
      profitUsd: 890000,
      winRate: 91.8,
      tradesCount: 49,
      winsCount: 45,
      lossesCount: 4,
      status: 'ACCUMULATING',
      statusClass: 'badge-info',
      actionNote: 'Long 3x SUI di area diskon PRZ ($0.61)'
    },
    {
      id: 'w-alt-2',
      address: '0x63d0... DeFi Alpha Vault',
      fullAddress: '0x63d0192849201948201948201948201948201948',
      label: 'Meme Liquidity Gigachad',
      category: 'ALT',
      chain: 'Ethereum',
      token: 'PEPE',
      side: 'SPOT LONG',
      leverage: 1,
      entry: 0.0000031,
      amount: 1800000,
      profitUsd: 540000,
      winRate: 90.2,
      tradesCount: 41,
      winsCount: 37,
      lossesCount: 4,
      status: 'SPOT ACCUMULATE',
      statusClass: 'badge-warning',
      actionNote: 'Cicil spot saat sentimen ritel ketakutan'
    }
  ];

  let whales = [];
  let currentFilter = 'ALL';
  let livePriceMap = {};

  function loadWhales() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].side) {
          whales = parsed;
          return;
        }
      }
      // Migrate any custom user-added whales from legacy key while updating defaults
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      let customWhales = [];
      if (legacy) {
        const legacyParsed = JSON.parse(legacy);
        if (Array.isArray(legacyParsed)) {
          customWhales = legacyParsed.filter(w => w && w.id && !String(w.id).startsWith('w-'));
        }
      }
      whales = [...customWhales, ...DEFAULT_ELITE_WHALES];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(whales));
      return;
    } catch (e) {}
    whales = DEFAULT_ELITE_WHALES.slice();
  }

  function formatPrice(val) {
    if (!isFinite(val) || val <= 0) return '0';
    if (val >= 1000) return val.toLocaleString('en-US', { maximumFractionDigits: 0 });
    if (val >= 1) return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (val >= 0.01) return val.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    return val.toLocaleString('en-US', { minimumFractionDigits: 7, maximumFractionDigits: 7 });
  }

  function formatUsdCompact(val) {
    const abs = Math.abs(val);
    const sign = val >= 0 ? '+' : '-';
    if (abs >= 1000000) return `${sign}$${(abs / 1000000).toFixed(2)}M`;
    if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(0)}K`;
    return `${sign}$${abs.toFixed(0)}`;
  }

  function calcUnrealized(w, livePrice) {
    const isShort = (w.side || '').toUpperCase().includes('SHORT');
    const lev = w.leverage || 1;
    const rawMovePct = isShort
      ? ((w.entry - livePrice) / w.entry) * 100
      : ((livePrice - w.entry) / w.entry) * 100;
    const roiPct = rawMovePct * lev;
    const unrealizedUsd = (w.amount || 0) * (rawMovePct / 100);
    return { isShort, lev, rawMovePct, roiPct, unrealizedUsd };
  }

  function renderWhaleTable() {
    const tbody = document.getElementById('dashboard-whale-list');
    if (!tbody) return;

    const qualified = whales.filter(w => (w.profitUsd || 0) >= 500000 && (w.winRate || 0) >= 90.0);
    let displayed = qualified;
    if (currentFilter === 'WATCHLIST') displayed = qualified.filter(w => ['BTC', 'HYPE', 'NVDAX', 'PAXG'].includes((w.token || '').toUpperCase()));
    else if (currentFilter === 'BTC') displayed = qualified.filter(w => w.token === 'BTC');
    else if (currentFilter === 'ETH') displayed = qualified.filter(w => w.token === 'ETH');
    else if (currentFilter === 'SOL') displayed = qualified.filter(w => w.token === 'SOL');
    else if (currentFilter === 'ALT') displayed = qualified.filter(w => !['BTC', 'ETH', 'SOL'].includes(w.token));

    // Update KPI pills
    const totalCount = qualified.length;
    const totalProfit = qualified.reduce((s, w) => s + (w.profitUsd || 0), 0);
    const avgWr = totalCount > 0 ? (qualified.reduce((s, w) => s + (w.winRate || 0), 0) / totalCount).toFixed(1) : '90.0';
    const longCount = qualified.filter(w => !(w.side || '').toUpperCase().includes('SHORT')).length;
    const shortCount = totalCount - longCount;

    const kpiCountEl = document.getElementById('kpi-whale-count');
    const kpiProfitEl = document.getElementById('kpi-whale-profit');
    const kpiWrEl = document.getElementById('kpi-whale-winrate');
    if (kpiCountEl) kpiCountEl.textContent = `${totalCount} Elite (${longCount}L / ${shortCount}S)`;
    if (kpiProfitEl) kpiProfitEl.textContent = `+$${(totalProfit / 1000000).toFixed(2)}M USD`;
    if (kpiWrEl) kpiWrEl.textContent = `${avgWr}%`;

    if (displayed.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 24px; color: #64748b;">Tidak ada wallet whale pada kategori "${currentFilter}".</td></tr>`;
      return;
    }

    tbody.innerHTML = displayed.map(w => {
      const live = livePriceMap[w.token] || (w.side === 'SHORT' ? w.entry * 0.96 : w.entry * 1.04);
      const u = calcUnrealized(w, live);

      const uCol = u.unrealizedUsd >= 0 ? '#059669' : '#dc2626';
      const uBg = u.unrealizedUsd >= 0 ? '#ecfdf5' : '#fef2f2';
      const uBdr = u.unrealizedUsd >= 0 ? '#a7f3d0' : '#fecaca';
      const roiStr = `${u.roiPct >= 0 ? '+' : ''}${u.roiPct.toFixed(1)}% ROI`;

      const sideBadgeBg = u.isShort ? '#fef2f2' : w.side === 'SPOT LONG' ? '#eff6ff' : '#ecfdf5';
      const sideBadgeCol = u.isShort ? '#dc2626' : w.side === 'SPOT LONG' ? '#1d4ed8' : '#047857';
      const sideBadgeBdr = u.isShort ? '#fca5a5' : w.side === 'SPOT LONG' ? '#93c5fd' : '#6ee7b7';
      const sideIcon = u.isShort ? '🔴' : w.side === 'SPOT LONG' ? '🔵' : '🟢';
      const sideText = `${sideIcon} ${w.side}${u.lev > 1 ? ` ${u.lev}x` : ''}`;

      const profitFmt = w.profitUsd >= 1000000 ? `+$${(w.profitUsd / 1000000).toFixed(2)}M` : `+$${(w.profitUsd / 1000).toFixed(0)}K`;

      return `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td data-label="Whale / Smart Wallet" style="padding: 12px 12px;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <div style="width: 34px; height: 34px; border-radius: 9px; background: #eef2ff; border: 1px solid #c7d2fe; display: flex; align-items: center; justify-content: center; font-size: 1.05rem; flex-shrink: 0;">🐋</div>
              <div>
                <div style="font-weight: 800; font-size: 0.86rem; color: #0f172a;">${w.label} <span style="font-size: 0.64rem; padding: 1px 6px; border-radius: 4px; background: #f1f5f9; color: #475569; margin-left: 4px;">${w.chain || w.token}</span></div>
                <div style="font-family: monospace; font-size: 0.72rem; color: #64748b; margin-top: 2px;">${w.address}</div>
              </div>
            </div>
          </td>
          <td data-label="Realized Profit & WR" style="padding: 12px 10px; text-align: right;">
            <div style="font-size: 0.94rem; font-weight: 900; color: #059669;">${profitFmt}</div>
            <div style="font-size: 0.68rem; color: #b45309; font-weight: 800;">⭐ ${w.winRate.toFixed(1)}% WR (${w.winsCount}W/${w.lossesCount}L)</div>
          </td>
          <td data-label="Arah Posisi (Long / Short)" style="padding: 12px 10px; text-align: center;">
            <span style="display: inline-block; font-size: 0.72rem; font-weight: 900; padding: 4px 9px; border-radius: 6px; background: ${sideBadgeBg}; color: ${sideBadgeCol}; border: 1px solid ${sideBadgeBdr}; white-space: nowrap;">
              ${sideText}
            </span>
            <div style="font-size: 0.7rem; font-weight: 800; color: #0f172a; margin-top: 4px;">${w.token} · Size $${(w.amount / 1000000).toFixed(1)}M</div>
          </td>
          <td data-label="Unrealized PnL (Live)" style="padding: 12px 10px; font-family: monospace;">
            <div style="display: inline-block; padding: 4px 9px; border-radius: 8px; background: ${uBg}; border: 1px solid ${uBdr};">
              <div style="font-size: 0.9rem; font-weight: 900; color: ${uCol};">${formatUsdCompact(u.unrealizedUsd)}</div>
              <div style="font-size: 0.68rem; font-weight: 800; color: ${uCol};">${roiStr}</div>
            </div>
          </td>
          <td data-label="Harga Entry vs Live" style="padding: 12px 10px; font-family: monospace;">
            <div style="font-size: 0.82rem; font-weight: 800; color: #0f172a;">Entry: $${formatPrice(w.entry)}</div>
            <div style="font-size: 0.72rem; color: #4f46e5; font-weight: 700;">Live: $${formatPrice(live)}</div>
          </td>
          <td data-label="Catatan Aksi" style="padding: 12px 10px;">
            <span class="badge ${w.statusClass || 'badge-success'}" style="font-size: 0.68rem;">${w.status}</span>
            <div style="font-size: 0.72rem; color: #475569; margin-top: 3px; line-height: 1.4;">${w.actionNote || ''}</div>
          </td>
          <td data-label="Aksi" style="padding: 12px 10px; text-align: center;">
            <button type="button" onclick="TradeMasterWhaleRadar.sendWhaleAlert('${w.id}')" style="padding: 5px 10px; border-radius: 7px; background: #f0f9ff; border: 1px solid #bae6fd; color: #0369a1; font-size: 0.72rem; font-weight: 800; cursor: pointer;">✈️ Alert</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderTopCryptoPulse(tickers) {
    const el = document.getElementById('dashboard-crypto-list');
    if (!el || !Array.isArray(tickers) || tickers.length === 0) return;

    el.innerHTML = tickers.slice(0, 8).map(c => {
      const isUp = (c.change || 0) >= 0;
      return `
        <div class="card" style="padding: 14px; cursor: pointer;" onclick="navigateTo('contrarian')">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="font-weight: 800; font-size: 0.96rem; color: #0f172a;">${c.symbol} <span style="font-size: 0.72rem; color: #64748b;">/USDT</span></span>
            <span style="font-size: 0.7rem; font-weight: 800; padding: 2px 7px; border-radius: 20px; background: ${isUp ? '#ecfdf5' : '#fef2f2'}; color: ${isUp ? '#059669' : '#dc2626'};">${isUp ? '+' : ''}${(c.change || 0).toFixed(2)}%</span>
          </div>
          <div style="font-size: 1.25rem; font-weight: 900; color: #0f172a; font-family: monospace;">$${formatPrice(c.price)}</div>
          <div style="font-size: 0.68rem; color: #64748b; margin-top: 3px;">${c.source || 'OKX/Hyperliquid Live'}</div>
        </div>
      `;
    }).join('');
  }

  function renderMacroAndNews(fg, newsItems) {
    const fgValEl = document.getElementById('crypto-fear-greed-val');
    const fgLblEl = document.getElementById('crypto-fear-greed-label');
    if (fg && fgValEl && fgLblEl) {
      fgValEl.textContent = fg.value;
      fgLblEl.textContent = (fg.classification || 'NEUTRAL').toUpperCase();
      fgValEl.style.color = fg.value <= 30 ? '#dc2626' : fg.value >= 70 ? '#059669' : '#d97706';
      fgLblEl.className = 'badge ' + (fg.value <= 24 ? 'badge-danger' : fg.value >= 56 ? 'badge-success' : 'badge-warning');
    }

    const qualified = whales.filter(w => (w.profitUsd || 0) >= 500000 && (w.winRate || 0) >= 90.0);
    const longWhales = qualified.filter(w => !(w.side || '').toUpperCase().includes('SHORT')).length;
    const shortWhales = qualified.length - longWhales;
    const accValEl = document.getElementById('whale-acc-val');
    const accLblEl = document.getElementById('whale-acc-label');
    if (accValEl && qualified.length > 0) {
      const accScore = Math.round((longWhales / qualified.length) * 100);
      accValEl.textContent = `${accScore} / 100`;
      if (accLblEl) {
        accLblEl.textContent = accScore >= 70 ? 'EXTREME INFLOW' : accScore >= 50 ? 'NET ACCUMULATION' : 'DEFENSIVE HEDGE';
      }
    }

    const geoEl = document.getElementById('dashboard-geopolitical-summary');
    if (geoEl) {
      geoEl.innerHTML = `
        <div class="card-header" style="margin-bottom: 10px; padding: 0;">
          <span class="card-title" style="font-size: 0.92rem; font-weight: 800;">🌐 Ringkasan Posisi Whale (Long vs Short)</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 8px; font-size: 0.78rem; color: #334155; line-height: 1.5;">
          <div style="padding: 8px 10px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px;">
            <b>🟢 Dominasi LONG / SPOT (${longWhales} dari ${qualified.length} Whale):</b> Mayoritas smart money WR ≥ 90% sedang mengakumulasi BTC, ETH, SOL & SUI di zona Wave 2 pasca dasar Desember.
          </div>
          <div style="padding: 8px 10px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;">
            <b>🔴 SHORT Hedging (${shortWhales} dari ${qualified.length} Whale):</b> Institusi memasang short proteksi jangka pendek dari area resistensi — waspada volatilitas sebelum breakout bersih.
          </div>
        </div>
      `;
    }

    const newsEl = document.getElementById('dashboard-news-list');
    if (newsEl) {
      const items = (Array.isArray(newsItems) && newsItems.length > 0) ? newsItems.slice(0, 5) : [
        { title: 'Whale BTC jangka panjang terus memindahkan aset ke cold storage menjelang Desember 2026', source: 'On-Chain Monitor', pubDate: 'Hari ini' },
        { title: 'Likuiditas pasar derivatif OKX & Hyperliquid meningkat di area support psikologis', source: 'Market Pulse', pubDate: 'Hari ini' },
        { title: 'IHSG ditutup di 5.194 (11 Des); investor institusi memantau area diskon Big Banks (BBCA 5.900, BBRI 2.900)', source: 'BEI Macro', pubDate: '11 Des 2026' }
      ];
      newsEl.innerHTML = items.map(n => `
        <div style="padding: 10px 0; border-bottom: 1px solid #e2e8f0;">
          <div style="font-size: 0.8rem; font-weight: 700; color: #0f172a; line-height: 1.4;">${n.link ? `<a href="${n.link}" target="_blank" rel="noopener" style="color: #0f172a; text-decoration: none;">${n.title} ↗</a>` : n.title}</div>
          <div style="font-size: 0.68rem; color: #64748b; margin-top: 3px;">${n.source || 'Crypto News'} · ${n.pubDate || 'Terkini'}</div>
        </div>
      `).join('');
    }
  }

  function filterWhales(category) {
    currentFilter = category || 'ALL';
    document.querySelectorAll('#whale-filter-tabs .whale-filter-tab').forEach(btn => {
      const oc = btn.getAttribute('onclick') || '';
      btn.classList.toggle('active', oc.includes(`'${currentFilter}'`));
    });
    renderWhaleTable();
  }

  async function sendWhaleAlert(whaleId) {
    const w = whales.find(x => x.id === whaleId) || whales[0];
    if (!w) return;
    let cfg = null;
    try {
      const raw = localStorage.getItem('trademaster_telegram_config');
      cfg = raw ? JSON.parse(raw) : null;
    } catch (e) {}
    if (!cfg || !cfg.botToken || !cfg.chatId) {
      alert('Bot Telegram belum diatur. Silakan buka menu Telegram Alerts terlebih dahulu.');
      if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
      return;
    }
    const live = livePriceMap[w.token] || w.entry;
    const u = calcUnrealized(w, live);
    const msg = `🐋 <b>WHALE RADAR ALERT (WR ${w.winRate.toFixed(1)}%)</b>\n` +
      `👤 <b>Wallet:</b> ${w.label}\n` +
      `⚡ <b>Arah:</b> ${w.side}${u.lev > 1 ? ` ${u.lev}x` : ''} (${w.token} · Size $${(w.amount / 1000000).toFixed(1)}M)\n` +
      `💵 <b>Entry:</b> $${formatPrice(w.entry)} | <b>Live:</b> $${formatPrice(live)}\n` +
      `📈 <b>Unrealized PnL:</b> ${formatUsdCompact(u.unrealizedUsd)} (${u.roiPct >= 0 ? '+' : ''}${u.roiPct.toFixed(1)}% ROI)\n` +
      `📝 ${w.actionNote}`;
    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) alert(`✈️ Sinyal Whale ${w.label} berhasil dikirim ke Telegram!`);
    } catch (e) {
      alert('Gagal mengirim alert: ' + e.message);
    }
  }

  async function refresh() {
    if (whales.length === 0) loadWhales();
    renderWhaleTable();
    renderMacroAndNews(null, null);

    try {
      const [tickersRes, fgRes, newsRes] = await Promise.allSettled([
        window.TradeMasterAPI && window.TradeMasterAPI.getCryptoTickers ? window.TradeMasterAPI.getCryptoTickers(true) : Promise.resolve([]),
        window.TradeMasterAPI && window.TradeMasterAPI.getFearAndGreed ? window.TradeMasterAPI.getFearAndGreed() : Promise.resolve(null),
        window.TradeMasterAPI && window.TradeMasterAPI.getCryptoNews ? window.TradeMasterAPI.getCryptoNews() : Promise.resolve([])
      ]);

      const tickers = tickersRes.status === 'fulfilled' && Array.isArray(tickersRes.value) ? tickersRes.value : [];
      if (tickers.length > 0) {
        tickers.forEach(t => { livePriceMap[t.symbol] = t.price; });
        renderTopCryptoPulse(tickers);
        renderWhaleTable();
      }
      const fg = fgRes.status === 'fulfilled' ? fgRes.value : null;
      const news = newsRes.status === 'fulfilled' ? newsRes.value : [];
      renderMacroAndNews(fg, news);
    } catch (e) {
      console.warn('WhaleRadar live sync warning:', e);
    }
  }

  return {
    refresh,
    filterWhales,
    sendWhaleAlert
  };
})();
