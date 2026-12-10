/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\contrarian.js */
/* Contrarian Reversal, Harmonic PRZ Scanner (ALL 150+ Live Crypto Assets) & Asymmetric RRR (1:10+) Engine (Arist MD Style) */

window.TradeMasterContrarian = (function () {
  'use strict';

  const MAJOR_SET = new Set(['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'AVAX', 'DOT', 'LINK', 'TRX', 'TON', 'SUI', 'LTC', 'BCH', 'PAXG', 'XAUT']);
  const MEME_AI_SET = new Set(['DOGE', 'SHIB', 'PEPE', 'WIF', 'BONK', 'FLOKI', 'PENGU', 'TRUMP', 'FARTCOIN', 'POPCAT', 'NEIRO', 'FET', 'RENDER', 'TAO', 'WLD', 'NEAR', 'VIRTUAL', 'AI16Z', 'VVV']);

  const INITIAL_ROW_BATCH = (typeof window !== 'undefined' && window.innerWidth <= 768) ? 15 : 25;
  let allSetups = [];
  let filteredSetups = [];
  let currentFilter = 'ALL';
  let currentSearch = '';
  let displayLimit = INITIAL_ROW_BATCH;
  let tableObserver = null;

  const JOURNAL_STORAGE_KEY = 'trademaster_trading_journal_v1';
  const PRECHECK_DRAFT_KEY = 'trademaster_precheck_draft_v1';
  let journalFilter = 'ALL';
  let confluenceState = { trend: false, prz: false, time: false, rrr: true };
  let rrrAutoValid = true;
  let precheckToastTimer = null;

  let calcState = {
    symbol: 'BTC',
    direction: 'LONG',
    capital: 10000,
    riskPercent: 1.0,
    entry: 60000,
    stopLoss: 58800,
    rrrTarget: 10,
    pattern: '',
    confluenceHint: ''
  };

  function formatPrice(val) {
    if (!isFinite(val) || val <= 0) return '0';
    if (val >= 1000) return val.toLocaleString('en-US', { maximumFractionDigits: 0 });
    if (val >= 10) return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (val >= 0.1) return val.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    return val.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 7 });
  }

  function formatVol(volUsd) {
    if (!volUsd || volUsd <= 0) return '-';
    if (volUsd >= 1e9) return `$${(volUsd / 1e9).toFixed(2)}B`;
    if (volUsd >= 1e6) return `$${(volUsd / 1e6).toFixed(1)}M`;
    if (volUsd >= 1e3) return `$${(volUsd / 1e3).toFixed(0)}K`;
    return `$${volUsd.toFixed(0)}`;
  }

  // Dynamically compute Harmonic PRZ & Contrarian Crowd Signal from live 24h change & range
  function buildDynamicSetup(ticker) {
    const live = ticker.price;
    const chg = ticker.change || 0;
    const rangePct = ticker.high && ticker.low && live > 0
      ? Math.max(0.025, Math.min(0.14, (ticker.high - ticker.low) / live))
      : 0.045;

    let direction = 'LONG';
    let pattern = 'Bullish Gartley (0.786 Fib)';
    let crowdState = 'Konsolidasi / Ritel Ragu';
    let contrarianAction = 'Sabar Mancing di PRZ 0.786 (Umpan Kecil)';
    let confluence = '0.786 XA + Demand Retest';
    let entryMult = 1 - Math.max(0.032, rangePct * 0.75);
    let slMult = entryMult * (1 - Math.max(0.018, rangePct * 0.35));
    let rrr = 10;

    if (chg >= 7.0) {
      // Parabolic pump -> Contrarian SHORT Top Reversal
      direction = 'SHORT';
      pattern = 'Bearish Crab (1.618 Fib)';
      crowdState = `🔥 FOMO Ekstrem (+${chg.toFixed(1)}%) — Potensi Exit Liquidity`;
      contrarianAction = 'Anti-Konsensus: Tunggu Exhaustion / Short di PRZ Atas';
      confluence = '1.618 XA Extension + Overbought Blow-off';
      entryMult = 1 + Math.max(0.045, rangePct * 0.65);
      slMult = entryMult * (1 + Math.max(0.022, rangePct * 0.32));
      rrr = 10;
    } else if (chg >= 3.0) {
      // Strong green -> Bearish Butterfly watch
      direction = 'SHORT';
      pattern = 'Bearish Butterfly (1.272 Fib)';
      crowdState = `Euforia Ritel (+${chg.toFixed(1)}%) — Jangan Kejar Pucuk`;
      contrarianAction = 'Siapkan Jaring Top Reversal di PRZ 1.272';
      confluence = '1.272 XA + Supply Rejection Zone';
      entryMult = 1 + Math.max(0.04, rangePct * 0.7);
      slMult = entryMult * (1 + Math.max(0.02, rangePct * 0.32));
      rrr = 10;
    } else if (chg <= -5.0) {
      // Heavy dump / panic -> Deep Crab Bottom Fishing
      direction = 'LONG';
      pattern = 'Bullish Deep Crab (1.618 Fib)';
      crowdState = `🩸 Panic Sell (${chg.toFixed(1)}%) — Kapitulasi Ritel`;
      contrarianAction = 'ZONA MANCING BOTTOM EKSTREM (High Asymmetric 1:12)';
      confluence = '1.618 Deep Extension + Likuidasi Long Sweep';
      entryMult = 1 - Math.max(0.025, rangePct * 0.45);
      slMult = entryMult * (1 - Math.max(0.02, rangePct * 0.32));
      rrr = 12;
    } else if (chg <= -1.5) {
      // Pullback / Fear -> Bullish Bat 0.886
      direction = 'LONG';
      pattern = 'Bullish Bat (0.886 Fib)';
      crowdState = `Ketakutan / Shakeout (${chg.toFixed(1)}%)`;
      contrarianAction = 'Pasang Umpan Kecil di PRZ 0.886 (Bottom Fishing)';
      confluence = 'D-Leg 0.886 XA + Stop Hunt Cluster';
      entryMult = 1 - Math.max(0.03, rangePct * 0.6);
      slMult = entryMult * (1 - Math.max(0.018, rangePct * 0.32));
      rrr = 12;
    }

    const entry = live * entryMult;
    const sl = live * slMult;
    const riskDist = Math.abs(entry - sl);
    const tp = direction === 'LONG'
      ? entry + (riskDist * rrr)
      : Math.max(entry - (riskDist * rrr), entry * 0.15);
    const distToPrzPct = ((entry - live) / live) * 100;
    const slPct = (riskDist / entry) * 100;

    return {
      symbol: ticker.symbol,
      live,
      change: chg,
      volumeUsd: ticker.volumeUsd || 0,
      source: ticker.source || 'Live',
      direction,
      pattern,
      crowdState,
      contrarianAction,
      confluence,
      entry,
      sl,
      tp,
      rrr,
      distToPrzPct,
      slPct,
      isMajor: MAJOR_SET.has(ticker.symbol),
      isMemeAi: MEME_AI_SET.has(ticker.symbol)
    };
  }

  function applyFiltersAndRender() {
    const q = currentSearch.trim().toUpperCase();
    filteredSetups = allSetups.filter(s => {
      if (q && !s.symbol.includes(q)) return false;
      if (currentFilter === 'LONG') return s.direction === 'LONG';
      if (currentFilter === 'SHORT') return s.direction === 'SHORT';
      if (currentFilter === 'MAJOR') return s.isMajor;
      if (currentFilter === 'MEME') return s.isMemeAi;
      return true;
    });

    const countEl = document.getElementById('contrarian-asset-count');
    if (countEl) {
      countEl.textContent = `${filteredSetups.length} dari ${allSetups.length} Aset Live`;
    }

    renderScannerTable();
  }

  function setFilter(filterKey, btnEl) {
    currentFilter = filterKey;
    displayLimit = INITIAL_ROW_BATCH;
    document.querySelectorAll('.contrarian-filter-btn').forEach(b => {
      b.style.background = '#f1f5f9';
      b.style.color = '#475569';
      b.style.borderColor = '#e2e8f0';
    });
    if (btnEl) {
      btnEl.style.background = 'var(--primary)';
      btnEl.style.color = '#ffffff';
      btnEl.style.borderColor = 'var(--primary)';
    }
    applyFiltersAndRender();
  }

  function setSearch(val) {
    currentSearch = val || '';
    displayLimit = 50;
    applyFiltersAndRender();
  }

  function focusSymbol(sym) {
    const clean = String(sym || '').trim().toUpperCase();
    const searchInp = document.getElementById('contrarian-search-input');
    if (searchInp) searchInp.value = clean;
    const allBtn = document.querySelector('.contrarian-filter-btn');
    setFilter('ALL', allBtn || null);
    setSearch(clean);
    if (clean && Array.isArray(allSetups) && allSetups.length > 0) {
      const idx = allSetups.findIndex(s => s.symbol === clean);
      if (idx >= 0) {
        const s = allSetups[idx];
        calcState.symbol = s.symbol;
        calcState.direction = s.direction;
        calcState.entry = Number(s.entry.toFixed(s.entry >= 100 ? 0 : 4));
        calcState.stopLoss = Number(s.sl.toFixed(s.sl >= 100 ? 0 : 4));
        calcState.rrrTarget = s.rrr;
        calcState.pattern = s.pattern || '';
        calcState.confluenceHint = s.confluence || '';
        syncCalculatorInputs();
        calculateRRR();
      }
      const scanTable = document.getElementById('contrarian-scanner-body');
      if (scanTable) {
        scanTable.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  function showMore() {
    displayLimit += 50;
    renderScannerTable();
  }

  function renderScannerTable() {
    const tbody = document.getElementById('contrarian-scanner-body');
    if (!tbody) return;

    if (filteredSetups.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="padding: 24px; text-align: center; color: var(--text-muted);">Tidak ada aset yang cocok dengan pencarian "<b>${currentSearch}</b>".</td></tr>`;
      return;
    }

    const visible = filteredSetups.slice(0, displayLimit);
    let rowsHtml = visible.map((s) => {
      const origIdx = allSetups.indexOf(s);
      const isLong = s.direction === 'LONG';
      const dirBadge = isLong
        ? `<span style="background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7; padding: 3px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 800;">🟢 LONG</span>`
        : `<span style="background: #fef2f2; color: #b91c1c; border: 1px solid #fca5a5; padding: 3px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 800;">🔴 SHORT</span>`;

      const chgColor = s.change >= 0 ? 'var(--success)' : 'var(--danger)';
      const chgSign = s.change >= 0 ? '+' : '';
      const distColor = Math.abs(s.distToPrzPct) <= 4 ? '#059669' : '#b45309';
      const distSign = s.distToPrzPct > 0 ? '+' : '';

      return `
        <tr style="border-bottom: 1px solid var(--card-border);">
          <td data-label="Aset & Live Spot" style="padding: 10px 12px;">
            <div style="font-weight: 800; color: var(--text-main); font-size: 0.88rem; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
              <span>${s.symbol}</span>
              <span style="font-size: 0.7rem; font-weight: 700; color: ${chgColor};">${chgSign}${s.change.toFixed(2)}%</span>
            </div>
            <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 2px;">
              Spot: <b style="color: var(--text-main); font-variant-numeric: tabular-nums;">$${formatPrice(s.live)}</b> • Vol: ${formatVol(s.volumeUsd)}
            </div>
          </td>
          <td data-label="Pola Harmonic & Confluence" style="padding: 10px 12px;">
            <div style="font-weight: 700; color: var(--primary); font-size: 0.78rem;">${s.pattern}</div>
            <div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 2px;">${s.confluence}</div>
          </td>
          <td data-label="Arah Mancing" style="padding: 10px 12px; text-align: center;">
            ${dirBadge}
          </td>
          <td data-label="Zona PRZ (Entry)" style="padding: 10px 12px; text-align: right; font-family: monospace;">
            <div style="font-weight: 800; color: var(--text-main); font-size: 0.85rem;">$${formatPrice(s.entry)}</div>
            <div style="font-size: 0.7rem; color: ${distColor}; font-weight: 600;">${distSign}${s.distToPrzPct.toFixed(1)}% dari spot</div>
          </td>
          <td data-label="SL Ketat & Target TP" style="padding: 10px 12px; text-align: right; font-family: monospace;">
            <div style="font-weight: 700; color: var(--danger); font-size: 0.78rem;">SL: $${formatPrice(s.sl)}</div>
            <div style="font-size: 0.74rem; color: var(--success); font-weight: 700;">TP (1:${s.rrr}): $${formatPrice(s.tp)}</div>
          </td>
          <td data-label="Sentimen & Aksi Kontrarian" style="padding: 10px 12px;">
            <div style="font-size: 0.74rem; font-weight: 700; color: #b45309;">${s.crowdState}</div>
            <div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 2px;">${s.contrarianAction}</div>
          </td>
          <td data-label="Aksi Cepat" style="padding: 10px 12px; text-align: center;">
            <div style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap;">
              <button type="button" onclick="TradeMasterContrarian.loadToCalculator(${origIdx})" style="padding: 6px 10px; font-size: 0.72rem; font-weight: 700; border-radius: 6px; background: #eef2ff; border: 1px solid var(--primary); color: var(--primary); cursor: pointer;">
                📐 Hitung RRR
              </button>
              <button type="button" onclick="TradeMasterContrarian.createPriceAlertFromSetup(${origIdx})" style="padding: 6px 10px; font-size: 0.72rem; font-weight: 700; border-radius: 6px; background: #ecfdf5; border: 1px solid #10b981; color: #047857; cursor: pointer;" title="Pasang Price Alert Otomatis di level PRZ ini">
                🔔 Pasang Alert
              </button>
              <button type="button" onclick="TradeMasterContrarian.sendSetupToTelegram(${origIdx})" style="padding: 6px 10px; font-size: 0.72rem; font-weight: 700; border-radius: 6px; background: #f0f9ff; border: 1px solid #0284c7; color: #0369a1; cursor: pointer;" title="Kirim Setup ke Telegram">
                ✈️ Kirim TG
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    if (filteredSetups.length > displayLimit) {
      rowsHtml += `
        <tr id="contrarian-show-more-row">
          <td colspan="7" style="padding: 14px; text-align: center;">
            <button type="button" onclick="TradeMasterContrarian.showMore()" style="padding: 8px 18px; border-radius: 8px; background: #f1f5f9; border: 1px solid #cbd5e1; color: var(--text-main); font-weight: 700; font-size: 0.78rem; cursor: pointer;">
              ⬇️ Tampilkan Lebih Banyak (${filteredSetups.length - displayLimit} aset tersisa)
            </button>
          </td>
        </tr>
      `;
    }

    tbody.innerHTML = rowsHtml;

    if (tableObserver) {
      tableObserver.disconnect();
      tableObserver = null;
    }
    const moreRow = document.getElementById('contrarian-show-more-row');
    if (moreRow && typeof IntersectionObserver !== 'undefined') {
      tableObserver = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting)) {
          tableObserver.disconnect();
          tableObserver = null;
          showMore();
        }
      }, { rootMargin: '220px' });
      tableObserver.observe(moreRow);
    }
  }

  function loadToCalculator(index) {
    const setup = allSetups[index];
    if (!setup) return;

    const dec = setup.entry >= 100 ? 0 : setup.entry >= 1 ? 3 : 6;
    calcState.symbol = setup.symbol;
    calcState.direction = setup.direction;
    calcState.entry = Number(setup.entry.toFixed(dec));
    calcState.stopLoss = Number(setup.sl.toFixed(dec));
    calcState.rrrTarget = setup.rrr;
    calcState.pattern = setup.pattern || '';
    calcState.confluenceHint = setup.confluence || '';

    syncCalculatorInputs();
    calculateRRR();
    showPrecheckToast(`📐 Setup ${setup.symbol}/USDT (${setup.pattern}) dimuat. Cek 4 konfluensi sebelum eksekusi.`);

    const calcCard = document.getElementById('contrarian-rrr-calculator');
    if (calcCard) {
      calcCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function syncCalculatorInputs() {
    const elAsset = document.getElementById('rrr-asset-label');
    const elDir = document.getElementById('rrr-direction');
    const elCap = document.getElementById('rrr-capital');
    const elRisk = document.getElementById('rrr-risk-pct');
    const elEntry = document.getElementById('rrr-entry');
    const elSl = document.getElementById('rrr-sl');
    const elTarget = document.getElementById('rrr-ratio');

    if (elAsset) elAsset.textContent = calcState.symbol;
    if (elDir) elDir.value = calcState.direction;
    if (elCap) elCap.value = calcState.capital;
    if (elRisk) elRisk.value = calcState.riskPercent;
    if (elEntry) elEntry.value = calcState.entry;
    if (elSl) elSl.value = calcState.stopLoss;
    if (elTarget) elTarget.value = calcState.rrrTarget;

    document.querySelectorAll('.rrr-preset-btn').forEach(btn => {
      const val = parseFloat(btn.getAttribute('data-rrr'));
      if (val === Number(calcState.rrrTarget)) {
        btn.style.background = 'var(--primary)';
        btn.style.color = '#ffffff';
        btn.style.borderColor = 'var(--primary)';
      } else {
        btn.style.background = '#f1f5f9';
        btn.style.color = '#475569';
        btn.style.borderColor = '#e2e8f0';
      }
    });
  }

  function setRRRPreset(ratio) {
    calcState.rrrTarget = ratio;
    const elTarget = document.getElementById('rrr-ratio');
    if (elTarget) elTarget.value = ratio;
    syncCalculatorInputs();
    calculateRRR();
  }

  function calculateRRR() {
    const dir = (document.getElementById('rrr-direction')?.value || 'LONG').toUpperCase();
    const capital = parseFloat(document.getElementById('rrr-capital')?.value) || 0;
    const riskPct = parseFloat(document.getElementById('rrr-risk-pct')?.value) || 1;
    const entry = parseFloat(document.getElementById('rrr-entry')?.value) || 0;
    const sl = parseFloat(document.getElementById('rrr-sl')?.value) || 0;
    const rrr = parseFloat(document.getElementById('rrr-ratio')?.value) || 10;

    calcState = { ...calcState, direction: dir, capital, riskPercent: riskPct, entry, stopLoss: sl, rrrTarget: rrr };

    const errBox = document.getElementById('rrr-calc-error');
    const riskUsd = capital * (riskPct / 100);
    const priceRiskDist = dir === 'LONG' ? (entry - sl) : (sl - entry);

    if (entry <= 0 || sl <= 0 || priceRiskDist <= 0) {
      rrrAutoValid = false;
      confluenceState.rrr = false;
      renderConfluenceUI();
      if (errBox) {
        errBox.style.display = 'block';
        errBox.innerHTML = dir === 'LONG'
          ? '⚠️ Untuk posisi <b>LONG</b>, harga Stop Loss harus lebih rendah daripada Harga Entry.'
          : '⚠️ Untuk posisi <b>SHORT</b>, harga Stop Loss harus lebih tinggi daripada Harga Entry.';
      }
      return;
    }

    if (errBox) errBox.style.display = 'none';
    rrrAutoValid = rrr >= 3;
    confluenceState.rrr = rrrAutoValid;
    renderConfluenceUI();

    const slDistPct = (priceRiskDist / entry) * 100;
    const units = riskUsd / priceRiskDist;
    const positionValueUsd = units * entry;
    const tpPrice = dir === 'LONG'
      ? entry + (priceRiskDist * rrr)
      : Math.max(0, entry - (priceRiskDist * rrr));
    const rewardUsd = riskUsd * rrr;
    const rewardEquityPct = riskPct * rrr;
    const breakevenWinRate = (100 / (1 + rrr)).toFixed(1);
    const maxConsecutiveLossesCovered = Math.floor(rrr);

    const setTxt = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setTxt('res-risk-usd', `-$${riskUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })}`);
    setTxt('res-risk-sub', `${riskPct}% modal | Jarak SL: ${slDistPct.toFixed(2)}%`);
    setTxt('res-reward-usd', `+$${rewardUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })}`);
    setTxt('res-reward-sub', `+${rewardEquityPct.toFixed(1)}% pertumbuhan modal (1:${rrr})`);
    setTxt('res-tp-price', `$${formatPrice(tpPrice)}`);
    setTxt('res-pos-size', `$${positionValueUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })} (${units >= 1 ? units.toFixed(2) : units.toFixed(5)} ${calcState.symbol})`);
    setTxt('res-bep-wr', `${breakevenWinRate}%`);
    const dd5Pct = (1 - Math.pow(Math.max(0, 1 - riskPct / 100), 5)) * 100;
    const dd10Pct = (1 - Math.pow(Math.max(0, 1 - riskPct / 100), 10)) * 100;
    const dd5Usd = riskUsd * 5;
    const dd10Usd = riskUsd * 10;
    setTxt(
      'res-bep-note',
      `Cukup 1x profit untuk menutup ${maxConsecutiveLossesCovered}x SL beruntun! · Stress-Test: 5x SL -$${dd5Usd.toLocaleString('en-US', { maximumFractionDigits: 0 })} (-${dd5Pct.toFixed(1)}%) · 10x SL -$${dd10Usd.toLocaleString('en-US', { maximumFractionDigits: 0 })} (-${dd10Pct.toFixed(1)}%)`
    );

    const riskBar = document.getElementById('rrr-bar-risk');
    const rewardBar = document.getElementById('rrr-bar-reward');
    if (riskBar && rewardBar) {
      const riskWidth = Math.max(6, Math.min(35, (1 / (1 + rrr)) * 100));
      riskBar.style.width = `${riskWidth}%`;
      rewardBar.style.width = `${100 - riskWidth}%`;
      riskBar.textContent = `1R`;
      rewardBar.textContent = `${rrr}R (Ikan Besar 🐋)`;
    }
  }

  async function sendSetupToTelegram(index) {
    const s = allSetups[index];
    if (!s) return;

    let cfg = null;
    try {
      const raw = localStorage.getItem('trademaster_telegram_config');
      cfg = raw ? JSON.parse(raw) : null;
    } catch (e) { }

    if (!cfg || !cfg.botToken || !cfg.chatId) {
      alert('Bot Telegram belum dikonfigurasi. Silakan buka menu Telegram Alerts di sidebar kiri terlebih dahulu.');
      if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
      return;
    }

    const msg = `🎯 <b>CONTRARIAN HARMONIC PRZ SETUP (ALA ARIST MD)</b>\n` +
      `----------------------------------------\n` +
      `💎 <b>Aset:</b> ${s.symbol}/USDT\n` +
      `📐 <b>Pola:</b> ${s.pattern}\n` +
      `⚡ <b>Arah:</b> ${s.direction === 'LONG' ? '🟢 LONG (Bottom Fishing)' : '🔴 SHORT (Top Reversal)'}\n` +
      `💵 <b>Harga Live:</b> $${formatPrice(s.live)} (${s.change >= 0 ? '+' : ''}${s.change.toFixed(2)}%)\n` +
      `🎯 <b>Zona PRZ (Entry):</b> $${formatPrice(s.entry)}\n` +
      `🛑 <b>Stop Loss Ketat:</b> $${formatPrice(s.sl)} (${s.slPct.toFixed(2)}%)\n` +
      `🏆 <b>Target TP (RRR 1:${s.rrr}):</b> $${formatPrice(s.tp)}\n` +
      `🧠 <b>Psikologi Crowd:</b> ${s.crowdState}\n` +
      `----------------------------------------\n` +
      `<i>Filosofi Mancing: Umpan kecil, target asimetris 1:${s.rrr}.</i>`;

    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) {
        alert(`🎉 Setup Contrarian ${s.symbol} (${s.pattern}) berhasil dikirim ke Telegram Anda!`);
      }
    } catch (err) {
      alert(`Gagal mengirim ke Telegram: ${err.message}`);
    }
  }

  function createPriceAlertFromSetup(index) {
    const s = allSetups[index];
    if (!s) return;
    if (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.addAlert === 'function') {
      const dec = s.entry >= 100 ? 0 : s.entry >= 1 ? 2 : 5;
      const targetPrice = Number(s.entry.toFixed(dec));
      const cond = s.direction === 'LONG' ? 'LTE' : 'GTE';
      window.TradeMasterAlerts.addAlert({
        symbol: s.symbol,
        condition: cond,
        targetPrice,
        note: `${s.pattern} (SL $${formatPrice(s.sl)}, RRR 1:${s.rrr})`
      });
    } else {
      alert('Modul Price Alert sedang disiapkan. Coba beberapa detik lagi.');
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadJournal() {
    try {
      const raw = localStorage.getItem(JOURNAL_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveJournal(entries) {
    try {
      localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify((entries || []).slice(0, 200)));
    } catch (e) {}
  }

  function renderJournal() {
    const kpiEl = document.getElementById('tj-kpi-grid');
    const listEl = document.getElementById('tj-entries-list');
    if (!kpiEl || !listEl) return;

    const entries = loadJournal();
    const closed = entries.filter(e => e.status === 'WIN' || e.status === 'LOSS' || e.status === 'BEP');
    const wins = closed.filter(e => e.status === 'WIN');
    const losses = closed.filter(e => e.status === 'LOSS');
    const openCount = entries.filter(e => e.status === 'OPEN').length;
    const winRate = closed.length > 0 ? (wins.length / closed.length) * 100 : 0;
    const totalPnl = closed.reduce((acc, e) => acc + (Number(e.pnlUsd) || 0), 0);
    const avgR = closed.length > 0
      ? closed.reduce((acc, e) => acc + (Number(e.rMultiple) || 0), 0) / closed.length
      : 0;

    kpiEl.innerHTML = `
      <div class="tj-kpi-box">
        <div class="tj-kpi-lbl">Total Trade</div>
        <div class="tj-kpi-val">${entries.length} <span style="font-size:0.72rem;color:#64748b;font-weight:700;">(${openCount} Open)</span></div>
      </div>
      <div class="tj-kpi-box">
        <div class="tj-kpi-lbl">Win Rate Aktual</div>
        <div class="tj-kpi-val" style="color:${winRate >= 10 ? '#047857' : '#0f172a'};">${winRate.toFixed(1)}% <span style="font-size:0.7rem;color:#64748b;font-weight:700;">(${wins.length}W/${losses.length}L)</span></div>
      </div>
      <div class="tj-kpi-box">
        <div class="tj-kpi-lbl">Realized PnL</div>
        <div class="tj-kpi-val" style="color:${totalPnl >= 0 ? '#047857' : '#dc2626'};">${totalPnl >= 0 ? '+' : '-'}$${Math.abs(totalPnl).toLocaleString('en-US', { maximumFractionDigits: 2 })}</div>
      </div>
      <div class="tj-kpi-box">
        <div class="tj-kpi-lbl">Rata-rata R</div>
        <div class="tj-kpi-val" style="color:${avgR >= 0 ? '#4f46e5' : '#dc2626'};">${avgR >= 0 ? '+' : ''}${avgR.toFixed(2)}R</div>
      </div>
    `;

    document.querySelectorAll('.tj-filter-btn').forEach(btn => {
      const f = btn.getAttribute('data-filter');
      btn.classList.toggle('active', f === journalFilter);
    });

    const filtered = entries.filter(e => {
      if (journalFilter === 'OPEN') return e.status === 'OPEN';
      if (journalFilter === 'WIN') return e.status === 'WIN';
      if (journalFilter === 'LOSS') return e.status === 'LOSS';
      return true;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<div style="padding:18px;text-align:center;color:#64748b;font-size:0.78rem;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;">Belum ada catatan trade di filter ini. Klik <b>"📒 Catat Setup Ini ke Journal"</b> dari Kalkulator RRR di atas untuk mulai melacak Win Rate &amp; PnL!</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(item => {
      const isWin = item.status === 'WIN';
      const isLoss = item.status === 'LOSS';
      const isBep = item.status === 'BEP';
      const isOpen = item.status === 'OPEN';
      const badgeCls = isWin ? 'tm-badge-bull' : isLoss ? 'tm-badge-bear' : isBep ? 'tm-badge-info' : 'tm-badge-warn';
      const badgeTxt = isWin ? `✅ WIN (+${item.rMultiple}R)` : isLoss ? `❌ LOSS (-1R)` : isBep ? `⚖️ BEP (0R)` : `⏳ OPEN`;
      const pnlTxt = isOpen
        ? `Risiko: -$${Number(item.riskUsd || 0).toFixed(0)} · Target: +$${Number((item.riskUsd || 0) * (item.rrr || 10)).toFixed(0)}`
        : `${item.pnlUsd >= 0 ? '+' : '-'}$${Math.abs(Number(item.pnlUsd || 0)).toLocaleString('en-US', { maximumFractionDigits: 2 })} (${item.rMultiple >= 0 ? '+' : ''}${Number(item.rMultiple || 0).toFixed(1)}R)`;

      const cfScore = item.confluence && typeof item.confluence.score === 'number' ? item.confluence.score : null;
      const cfBadge = cfScore !== null
        ? `<span class="tj-confluence-pill ${cfScore >= 4 ? 'full' : 'partial'}">${cfScore >= 4 ? '✅' : '⚠️'} ${cfScore}/4 Konfluensi</span>`
        : '';
      const scenarioHtml = (item.scenarioPlan || item.scenarioInvalidation)
        ? `<div class="tj-scenario-box">
            ${item.scenarioPlan ? `<div><b>📝 Skenario:</b> ${escapeHtml(item.scenarioPlan)}</div>` : ''}
            ${item.scenarioInvalidation ? `<div style="color:#b91c1c;"><b>🚫 Batal jika:</b> ${escapeHtml(item.scenarioInvalidation)}</div>` : ''}
          </div>`
        : '';

      return `
        <div class="tj-entry-row">
          <div style="flex:1;min-width:190px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
              <span style="font-weight:900;font-size:0.86rem;color:#0f172a;">${escapeHtml(item.symbol)}/USDT</span>
              <span class="tm-badge ${item.direction === 'LONG' ? 'tm-badge-bull' : 'tm-badge-bear'}" style="font-size:0.64rem;padding:2px 7px;">${escapeHtml(item.direction)}</span>
              <span class="tm-badge ${badgeCls}" style="font-size:0.64rem;padding:2px 7px;">${badgeTxt}</span>
              ${cfBadge}
              <span style="font-size:0.68rem;color:#94a3b8;font-weight:600;">${escapeHtml(item.createdAt || '')}</span>
            </div>
            <div style="font-size:0.75rem;color:#334155;font-family:monospace;font-weight:700;">
              Entry: $${formatPrice(item.entry)} · SL: $${formatPrice(item.sl)} · TP (1:${item.rrr}): $${formatPrice(item.tp)}
            </div>
            <div style="font-size:0.73rem;margin-top:3px;font-weight:700;color:${isWin ? '#047857' : isLoss ? '#dc2626' : '#475569'};">
              ${pnlTxt}${item.note ? ` · <span style="font-weight:500;color:#64748b;">${escapeHtml(item.note)}</span>` : ''}
            </div>
            ${scenarioHtml}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            ${isOpen ? `
              <button type="button" onclick="TradeMasterContrarian.closeJournalTrade('${item.id}', 'WIN')" class="tj-act-btn win" title="Tandai kena Take Profit">✅ Win</button>
              <button type="button" onclick="TradeMasterContrarian.closeJournalTrade('${item.id}', 'LOSS')" class="tj-act-btn loss" title="Tandai kena Stop Loss">❌ Loss</button>
              <button type="button" onclick="TradeMasterContrarian.closeJournalTrade('${item.id}', 'BEP')" class="tj-act-btn" title="Tutup Impas (Break Even)">⚖️ BEP</button>
            ` : `
              <button type="button" onclick="TradeMasterContrarian.closeJournalTrade('${item.id}', 'OPEN')" class="tj-act-btn" title="Buka kembali">↩️ Open</button>
            `}
            <button type="button" onclick="TradeMasterContrarian.deleteJournalEntry('${item.id}')" class="tj-act-btn" style="color:#94a3b8;" title="Hapus catatan">✕</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function getConfluenceScore() {
    return ['trend', 'prz', 'time', 'rrr'].filter(k => Boolean(confluenceState[k])).length;
  }

  function loadPrecheckDraft() {
    try {
      const raw = localStorage.getItem(PRECHECK_DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (d.checks && typeof d.checks === 'object') {
          confluenceState.trend = Boolean(d.checks.trend);
          confluenceState.prz = Boolean(d.checks.prz);
          confluenceState.time = Boolean(d.checks.time);
        }
        const planEl = document.getElementById('tj-scenario-plan');
        const invEl = document.getElementById('tj-scenario-invalidation');
        const noteEl = document.getElementById('tj-quick-note');
        if (planEl && typeof d.plan === 'string' && !planEl.value) planEl.value = d.plan;
        if (invEl && typeof d.invalidation === 'string' && !invEl.value) invEl.value = d.invalidation;
        if (noteEl && typeof d.note === 'string' && !noteEl.value) noteEl.value = d.note;
      }
    } catch (e) {}
  }

  function showPrecheckToast(message, isWarn = false) {
    const el = document.getElementById('cf-feedback-toast');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('warn', Boolean(isWarn));
    el.style.display = 'block';
    if (precheckToastTimer) clearTimeout(precheckToastTimer);
    precheckToastTimer = setTimeout(() => {
      el.style.display = 'none';
    }, 5200);
  }

  function savePrecheckDraft() {
    try {
      const planEl = document.getElementById('tj-scenario-plan');
      const invEl = document.getElementById('tj-scenario-invalidation');
      const noteEl = document.getElementById('tj-quick-note');
      localStorage.setItem(PRECHECK_DRAFT_KEY, JSON.stringify({
        checks: { trend: confluenceState.trend, prz: confluenceState.prz, time: confluenceState.time },
        plan: planEl ? planEl.value : '',
        invalidation: invEl ? invEl.value : '',
        note: noteEl ? noteEl.value : ''
      }));
      const draftBadge = document.getElementById('cf-draft-status');
      if (draftBadge) draftBadge.textContent = '✓ Draft tersimpan';
    } catch (e) {}
  }

  function getAstronacciTimeChipText() {
    try {
      if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getWaveAstroTimeSync === 'function') {
        const sync = window.TradeMasterEphemeris.getWaveAstroTimeSync('W2', new Date());
        if (sync && sync.hasAspect && sync.isActiveWindow) {
          return `🪐 ${sync.shortTag}`;
        }
      }
      if (window.TradeMasterAstronacci && typeof window.TradeMasterAstronacci.getLunarInfo === 'function') {
        const lunar = window.TradeMasterAstronacci.getLunarInfo();
        if (lunar) {
          if (lunar.daysToNewMoon <= 2 || (lunar.phaseName || '').includes('New Moon')) {
            return '🌑 New Moon Window';
          }
          if (lunar.daysToFullMoon <= 2 || (lunar.phaseName || '').includes('Full Moon')) {
            return '🌕 Full Moon Window';
          }
          return `🌑 New Moon ${lunar.daysToNewMoon}h lagi`;
        }
      }
    } catch (e) {}
    return '⏳ 9–15 Des';
  }

  function renderConfluenceUI() {
    const keys = ['trend', 'prz', 'time', 'rrr'];
    const labels = {
      trend: 'Tren & Struktur',
      prz: 'Zona PRZ',
      time: 'Time Support',
      rrr: 'RRR ≥ 1:3'
    };

    keys.forEach(k => {
      const checked = Boolean(confluenceState[k]);
      const btn = document.querySelector(`.cf-check-item[data-cf="${k}"]`);
      const box = document.getElementById(`cf-box-${k}`);
      if (btn) {
        btn.classList.toggle('checked', checked);
        btn.setAttribute('aria-pressed', checked ? 'true' : 'false');
      }
      if (box) box.textContent = checked ? '☑' : '☐';
    });

    const ctxEl = document.getElementById('cf-order-context');
    if (ctxEl) {
      const sym = (calcState.symbol || 'BTC').toUpperCase();
      const dir = (calcState.direction || 'LONG').toUpperCase();
      const entry = Number(calcState.entry) || 0;
      const sl = Number(calcState.stopLoss) || 0;
      const rrr = Number(calcState.rrrTarget) || 10;
      const capital = Number(calcState.capital) || 10000;
      const riskPct = Number(calcState.riskPercent) || 1;
      const riskUsd = capital * (riskPct / 100);
      const dist = dir === 'LONG' ? (entry - sl) : (sl - entry);
      const tp = dist > 0 ? (dir === 'LONG' ? entry + (dist * rrr) : Math.max(0, entry - (dist * rrr))) : 0;
      const patternBadge = calcState.pattern ? `<span class="cf-ctx-pattern">${escapeHtml(calcState.pattern)}</span>` : '';
      ctxEl.innerHTML = `<span>📌 Setup Aktif: <b>${escapeHtml(sym)}/USDT · ${escapeHtml(dir)}</b></span>` +
        patternBadge +
        `<span class="cf-ctx-sep">•</span>` +
        `<span>Entry <b>$${formatPrice(entry)}</b> · SL <b>$${formatPrice(sl)}</b> · TP <b>${tp > 0 ? '$' + formatPrice(tp) : '-'}</b> · Risk <b>-$${riskUsd.toFixed(0)}</b> (${riskPct}%)</span>`;
    }

    const timeChip = document.getElementById('cf-time-live-chip');
    if (timeChip) {
      timeChip.textContent = getAstronacciTimeChipText();
    }

    const rrrChip = document.getElementById('cf-rrr-live-chip');
    const rrrVal = Number(calcState.rrrTarget) || 10;
    if (rrrChip) {
      rrrChip.textContent = rrrAutoValid ? `1:${rrrVal} ✅` : `1:${rrrVal} ⚠️`;
      rrrChip.classList.toggle('warn', !rrrAutoValid);
    }

    const score = getConfluenceScore();
    const missing = keys.filter(k => !confluenceState[k]).map(k => labels[k]);

    const badge = document.getElementById('cf-score-badge');
    if (badge) {
      badge.classList.remove('is-ready', 'is-wait', 'is-fomo');
      if (score >= 4) {
        badge.classList.add('is-ready');
        badge.textContent = '🟢 4/4 SIAP EKSEKUSI';
      } else if (score >= 2) {
        badge.classList.add('is-wait');
        badge.textContent = `🟡 ${score}/4 PANTAU KETAT`;
      } else {
        badge.classList.add('is-fomo');
        badge.textContent = `🔴 ${score}/4 RAWAN FOMO`;
      }
    }

    const hint = document.getElementById('cf-status-hint');
    if (hint) {
      hint.classList.toggle('ready', score >= 4);
      if (score >= 4) {
        hint.innerHTML = '✅ <b>4/4 Konfluensi Terpenuhi!</b> Setup lolos filter anti-FOMO. Pastikan SL ketat terpasang sebelum eksekusi.';
      } else {
        hint.innerHTML = `⏳ Kurang <b>${4 - score} syarat</b> (${missing.join(', ')}). Tahan FOMO sampai konfluensi lengkap.`;
      }
    }

    const logBtn = document.getElementById('cf-log-btn');
    if (logBtn) {
      logBtn.classList.toggle('ready', score >= 4);
      logBtn.textContent = score >= 4 ? '📒 Eksekusi & Catat (4/4 ✅)' : `📒 Catat ke Journal (${score}/4)`;
    }
  }

  function toggleConfluence(key) {
    if (!Object.prototype.hasOwnProperty.call(confluenceState, key)) return;
    if (key === 'rrr' && !rrrAutoValid) {
      alert('Atur Harga Entry, Stop Loss yang valid, dan Target RRR minimal 1:3 di kalkulator terlebih dahulu.');
      return;
    }
    confluenceState[key] = !confluenceState[key];
    savePrecheckDraft();
    renderConfluenceUI();
  }

  function applyScenarioTemplate(templateKey) {
    calculateRRR();
    const sym = (calcState.symbol || 'BTC').toUpperCase();
    const dir = (calcState.direction || 'LONG').toUpperCase();
    const entry = Number(calcState.entry) || 0;
    const sl = Number(calcState.stopLoss) || 0;
    const rrr = Number(calcState.rrrTarget) || 10;
    const riskPct = Number(calcState.riskPercent) || 1;
    const dist = dir === 'LONG' ? (entry - sl) : (sl - entry);
    const tp = dist > 0 ? (dir === 'LONG' ? entry + (dist * rrr) : Math.max(0, entry - (dist * rrr))) : entry;
    const entryStr = `$${formatPrice(entry)}`;
    const slStr = `$${formatPrice(sl)}`;
    const tpStr = `$${formatPrice(tp)}`;
    const dirTxt = dir === 'LONG' ? 'pantulan naik (LONG)' : 'penolakan turun (SHORT)';

    let plan = '';
    let invalidation = '';
    if (templateKey === 'sweep') {
      plan = `Antri ${dir} ${sym} setelah stop-hunt / liquidity sweep di ${entryStr}, hold target TP ${tpStr} (1:${rrr}).`;
      invalidation = `Setup batal & wajib Cut Loss jika candle 4H tutup melewati ${slStr}.`;
    } else if (templateKey === 'dca') {
      plan = `Cicil bertahap di zona PRZ ${entryStr} (total risiko tetap ${riskPct}% modal), target swing ${tpStr}.`;
      invalidation = `Hentikan cicilan & cut loss penuh jika harga jebol ${slStr} (no average down).`;
    } else {
      plan = `Tunggu konfirmasi ${dirTxt} ${sym} di PRZ ${entryStr} dekat Time Support Astronacci → TP ${tpStr} (1:${rrr}).`;
      invalidation = `Batal total jika harga tutup di luar SL ketat ${slStr}; tunggu jaring berikutnya.`;
    }

    const planEl = document.getElementById('tj-scenario-plan');
    const invEl = document.getElementById('tj-scenario-invalidation');
    if (planEl) planEl.value = plan;
    if (invEl) invEl.value = invalidation;
    savePrecheckDraft();
    showPrecheckToast(`✨ Template skenario ${sym} (${dir}) diterapkan. Cek ulang 4 syarat konfluensi di atas.`);
  }

  function resetConfluenceForm() {
    confluenceState.trend = false;
    confluenceState.prz = false;
    confluenceState.time = false;
    confluenceState.rrr = rrrAutoValid;
    const planEl = document.getElementById('tj-scenario-plan');
    const invEl = document.getElementById('tj-scenario-invalidation');
    const noteEl = document.getElementById('tj-quick-note');
    if (planEl) planEl.value = '';
    if (invEl) invEl.value = '';
    if (noteEl) noteEl.value = '';
    const draftBadge = document.getElementById('cf-draft-status');
    if (draftBadge) draftBadge.textContent = '';
    try { localStorage.removeItem(PRECHECK_DRAFT_KEY); } catch (e) {}
    renderConfluenceUI();
    showPrecheckToast('↺ Form checklist & catatan skenario direset.', true);
  }

  function logCurrentToJournal() {
    calculateRRR();
    const dir = calcState.direction || 'LONG';
    const entry = Number(calcState.entry) || 0;
    const sl = Number(calcState.stopLoss) || 0;
    const rrr = Number(calcState.rrrTarget) || 10;
    const capital = Number(calcState.capital) || 10000;
    const riskPct = Number(calcState.riskPercent) || 1;
    const dist = dir === 'LONG' ? (entry - sl) : (sl - entry);
    if (entry <= 0 || sl <= 0 || dist <= 0) {
      alert('Pastikan Harga Entry & Stop Loss pada Kalkulator RRR sudah valid sebelum mencatat ke Journal.');
      return;
    }

    const planEl = document.getElementById('tj-scenario-plan');
    const invEl = document.getElementById('tj-scenario-invalidation');
    const noteEl = document.getElementById('tj-quick-note');
    const scenarioPlan = planEl ? planEl.value.trim() : '';
    const scenarioInvalidation = invEl ? invEl.value.trim() : '';
    const note = noteEl ? noteEl.value.trim() : '';

    const score = getConfluenceScore();
    if (score < 4 || !scenarioInvalidation) {
      const reasons = [];
      if (score < 4) reasons.push(`• Baru ${score}/4 syarat konfluensi terpenuhi (berisiko FOMO).`);
      if (!scenarioInvalidation) reasons.push('• Skenario Batal / Invalidasi (batas cut loss) belum ditulis.');
      const ok = confirm(`⚠️ Anti-FOMO Guard:\n${reasons.join('\n')}\n\nTetap catat order ini ke Trading Journal?`);
      if (!ok) return;
    }

    const tp = dir === 'LONG' ? entry + (dist * rrr) : Math.max(0, entry - (dist * rrr));
    const riskUsd = capital * (riskPct / 100);

    const entries = loadJournal();
    entries.unshift({
      id: 'tj_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      symbol: (calcState.symbol || 'BTC').toUpperCase(),
      direction: dir,
      entry,
      sl,
      tp,
      rrr,
      riskUsd,
      status: 'OPEN',
      pnlUsd: 0,
      rMultiple: 0,
      confluence: {
        trend: Boolean(confluenceState.trend),
        prz: Boolean(confluenceState.prz),
        time: Boolean(confluenceState.time),
        rrr: Boolean(confluenceState.rrr),
        score
      },
      scenarioPlan,
      scenarioInvalidation,
      note: note || (scenarioPlan ? '' : `Setup PRZ 1:${rrr} (Arist MD + Astronacci)`),
      createdAt: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) + ' ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    });
    saveJournal(entries);
    resetConfluenceForm();
    renderJournal();
    showPrecheckToast(`📒 Order ${calcState.symbol}/USDT (${score}/4 konfluensi) berhasil dicatat ke Trading Journal!`);
    const jEl = document.getElementById('contrarian-trading-journal');
    if (jEl) jEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function sendPlanToTelegram() {
    calculateRRR();
    const dir = calcState.direction || 'LONG';
    const entry = Number(calcState.entry) || 0;
    const sl = Number(calcState.stopLoss) || 0;
    const rrr = Number(calcState.rrrTarget) || 10;
    const capital = Number(calcState.capital) || 10000;
    const riskPct = Number(calcState.riskPercent) || 1;
    const dist = dir === 'LONG' ? (entry - sl) : (sl - entry);
    if (entry <= 0 || sl <= 0 || dist <= 0) {
      alert('Pastikan Harga Entry & Stop Loss valid sebelum mengirim rencana order ke Telegram.');
      return;
    }

    let cfg = null;
    try {
      const raw = localStorage.getItem('trademaster_telegram_config');
      cfg = raw ? JSON.parse(raw) : null;
    } catch (e) {}
    if (!cfg || !cfg.botToken || !cfg.chatId) {
      alert('Bot Telegram belum dikonfigurasi. Silakan setup di menu Telegram Alerts terlebih dahulu.');
      if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
      return;
    }

    const tp = dir === 'LONG' ? entry + (dist * rrr) : Math.max(0, entry - (dist * rrr));
    const riskUsd = capital * (riskPct / 100);
    const score = getConfluenceScore();
    const plan = document.getElementById('tj-scenario-plan')?.value.trim() || '-';
    const inv = document.getElementById('tj-scenario-invalidation')?.value.trim() || '-';
    const ck = (v) => (v ? '✅' : '⬜');

    const msg = `🛡️ <b>RENCANA ORDER &amp; CHECKLIST KONFLUENSI (${score}/4)</b>\n` +
      `----------------------------------------\n` +
      `💎 <b>Aset:</b> ${(calcState.symbol || 'BTC').toUpperCase()}/USDT (${dir})\n` +
      `🎯 <b>Entry PRZ:</b> $${formatPrice(entry)}\n` +
      `🛑 <b>SL Ketat:</b> $${formatPrice(sl)} (Risk: -$${riskUsd.toFixed(0)} / ${riskPct}%)\n` +
      `🏆 <b>Target TP (1:${rrr}):</b> $${formatPrice(tp)}\n\n` +
      `<b>Checklist Anti-FOMO:</b>\n` +
      `${ck(confluenceState.trend)} 1. Tren &amp; Struktur Valid\n` +
      `${ck(confluenceState.prz)} 2. Zona PRZ &amp; Likuiditas\n` +
      `${ck(confluenceState.time)} 3. Time Support Astronacci\n` +
      `${ck(confluenceState.rrr)} 4. RRR &amp; Risiko Disiplin (1:${rrr})\n\n` +
      `📝 <b>Skenario:</b> ${escapeHtml(plan)}\n` +
      `🚫 <b>Batal jika:</b> ${escapeHtml(inv)}`;

    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) {
        showPrecheckToast(`✈️ Rencana Order & Checklist ${calcState.symbol} (${score}/4) terkirim ke Telegram!`);
      }
    } catch (err) {
      alert(`Gagal mengirim ke Telegram: ${err.message}`);
    }
  }

  function closeJournalTrade(id, outcome) {
    const entries = loadJournal();
    const item = entries.find(e => e.id === id);
    if (!item) return;
    const risk = Number(item.riskUsd) || 100;
    const rrr = Number(item.rrr) || 10;
    item.status = outcome;
    if (outcome === 'WIN') {
      item.rMultiple = rrr;
      item.pnlUsd = Number((risk * rrr).toFixed(2));
    } else if (outcome === 'LOSS') {
      item.rMultiple = -1;
      item.pnlUsd = Number((-risk).toFixed(2));
    } else {
      item.rMultiple = 0;
      item.pnlUsd = 0;
    }
    item.closedAt = outcome === 'OPEN' ? '' : new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    saveJournal(entries);
    renderJournal();
  }

  function deleteJournalEntry(id) {
    saveJournal(loadJournal().filter(e => e.id !== id));
    renderJournal();
  }

  function setJournalFilter(filter) {
    journalFilter = filter || 'ALL';
    renderJournal();
  }

  function exportJournalCsv() {
    const entries = loadJournal();
    if (entries.length === 0) {
      alert('Belum ada catatan di Trading Journal untuk di-export.');
      return;
    }
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['ID', 'Tanggal', 'Aset', 'Arah', 'Entry', 'StopLoss', 'TakeProfit', 'TargetRRR', 'RiskUSD', 'Status', 'PnL_USD', 'R_Multiple', 'Konfluensi', 'Skenario_Utama', 'Batas_Batal', 'Catatan'];
    const rows = entries.map(e => [
      e.id, e.createdAt, e.symbol, e.direction, e.entry, e.sl, e.tp, e.rrr, e.riskUsd, e.status, e.pnlUsd, e.rMultiple,
      e.confluence && typeof e.confluence.score === 'number' ? `${e.confluence.score}/4` : '-',
      e.scenarioPlan || '',
      e.scenarioInvalidation || '',
      e.note || ''
    ].map(esc).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trademaster-journal-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function createAlertFromCalculator() {
    calculateRRR();
    const sym = (calcState.symbol || 'BTC').toUpperCase();
    const entry = Number(calcState.entry) || 0;
    const sl = Number(calcState.stopLoss) || 0;
    const rrr = Number(calcState.rrrTarget) || 10;
    const cond = (calcState.direction || 'LONG') === 'LONG' ? 'LTE' : 'GTE';
    if (entry <= 0) return;
    const score = getConfluenceScore();
    const inv = document.getElementById('tj-scenario-invalidation')?.value.trim() || '';
    const invSuffix = inv ? ` · Batal: ${inv.slice(0, 60)}` : '';
    if (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.addAlert === 'function') {
      window.TradeMasterAlerts.addAlert({
        symbol: sym,
        condition: cond,
        targetPrice: entry,
        note: `Entry RRR 1:${rrr} (SL $${formatPrice(sl)}) · Konfluensi ${score}/4${invSuffix}`
      });
      showPrecheckToast(
        score >= 4
          ? `🔔 Alert ${sym} di $${formatPrice(entry)} dipasang (4/4 Konfluensi siap!).`
          : `🔔 Alert ${sym} di $${formatPrice(entry)} dipasang (baru ${score}/4 konfluensi — tunggu 4/4 sebelum entry!).`,
        score < 4
      );
    } else {
      alert('Modul Price Alert sedang disiapkan.');
    }
  }

  async function refresh() {
    loadPrecheckDraft();
    renderConfluenceUI();
    renderJournal();
    if (window.TradeMasterMacroNews && typeof window.TradeMasterMacroNews.refreshCore4RS === 'function') {
      window.TradeMasterMacroNews.refreshCore4RS(false);
    }
    let tickers = [];
    try {
      if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getAllCryptoTickers === 'function') {
        tickers = await window.TradeMasterAPI.getAllCryptoTickers(150);
      } else if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoTickers === 'function') {
        tickers = await window.TradeMasterAPI.getCryptoTickers(true);
      }
    } catch (e) { }

    allSetups = (tickers || []).map(buildDynamicSetup);
    applyFiltersAndRender();

    const pendingSym = window.__tmPendingContrarianFocus;
    if (pendingSym) {
      window.__tmPendingContrarianFocus = '';
      focusSymbol(pendingSym);
      return;
    }

    // Initialize calculator with BTC (or first asset)
    const btcIdx = allSetups.findIndex(s => s.symbol === 'BTC');
    const first = allSetups[btcIdx >= 0 ? btcIdx : 0];
    if (first) {
      calcState.symbol = first.symbol;
      calcState.direction = first.direction;
      calcState.entry = Number(first.entry.toFixed(first.entry >= 100 ? 0 : 4));
      calcState.stopLoss = Number(first.sl.toFixed(first.sl >= 100 ? 0 : 4));
      calcState.rrrTarget = first.rrr;
      calcState.pattern = first.pattern || '';
      calcState.confluenceHint = first.confluence || '';
      syncCalculatorInputs();
      calculateRRR();
    }
  }

  return {
    refresh,
    refreshJournal: renderJournal,
    setFilter,
    setSearch,
    focusSymbol,
    showMore,
    loadToCalculator,
    setRRRPreset,
    calculateRRR,
    toggleConfluence,
    applyScenarioTemplate,
    savePrecheckDraft,
    resetConfluenceForm,
    sendPlanToTelegram,
    sendSetupToTelegram,
    createPriceAlertFromSetup,
    logCurrentToJournal,
    closeJournalTrade,
    deleteJournalEntry,
    setJournalFilter,
    exportJournalCsv,
    createAlertFromCalculator
  };
})();
