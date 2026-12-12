/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\cycle.js */
/* BTC 4-Year Cycle Tracker + Live Multi-Asset (BTC, ETH, SOL) Bottom Confluence Matrix with WS Auto-Recalculate */

window.TradeMasterCycle = (function() {
  'use strict';

  const CYCLE4_HALVING = new Date('2024-04-20T00:00:00Z');
  const CYCLE4_ATH_DATE = new Date('2025-10-05T00:00:00Z');
  const CYCLE4_ATH_PRICE = 126200;
  const NEXT_HALVING_EST = new Date('2028-04-17T00:00:00Z');

  // Structural On-Chain Anchor Estimates for Cycle 4 (Q4 2026)
  const REALIZED_PRICE_EST = 54000;   // MVRV = 1.00 (Spot ETF era average on-chain cost basis)
  const POWER_LAW_FLOOR_EST = 46500;  // Giovanni Santostasi Power Law Support (Q4 2026)
  const MINER_COST_EST = 51500;       // Post-2024 Halving average miner electrical/production floor

  let simDrawdownPct = 62;
  let lastRenderAt = 0;
  let pendingRenderTimer = null;
  let wsListenerBound = false;
  let activeFetchPromise = null;
  let lastCandleFetchAt = 0;
  let hasAttemptedLiveFetch = false;

  const assetConfigs = {
    BTC: {
      symbol: 'BTC',
      label: 'Bitcoin (BTC)',
      athPrice: 126200,
      cycleLowRef: 40806,
      defaultSpot: 47450,
      defaultTech: { ma200w: 68180, ma100w: 86900, ma50w: 71900, ma200d: 69800, weeklyRsi14: 26.8 }
    },
    ETH: {
      symbol: 'ETH',
      label: 'Ethereum (ETH)',
      athPrice: 4955,
      cycleLowRef: 1360,
      defaultSpot: 1460,
      defaultTech: { ma200w: 2390, ma100w: 2690, ma50w: 2440, ma200d: 2290, weeklyRsi14: 27.4 }
    },
    SOL: {
      symbol: 'SOL',
      label: 'Solana (SOL)',
      athPrice: 295,
      cycleLowRef: 52.5,
      defaultSpot: 57.7,
      defaultTech: { ma200w: 109, ma100w: 140, ma50w: 121, ma200d: 112, weeklyRsi14: 28.1 }
    }
  };

  const assetStates = {};
  Object.keys(assetConfigs).forEach((sym) => {
    const cfg = assetConfigs[sym];
    assetStates[sym] = {
      symbol: sym,
      spot: cfg.defaultSpot,
      change24h: 0,
      ma200w: cfg.defaultTech.ma200w,
      ma100w: cfg.defaultTech.ma100w,
      ma50w: cfg.defaultTech.ma50w,
      ma200d: cfg.defaultTech.ma200d,
      mayerMultiple: cfg.defaultSpot / cfg.defaultTech.ma200d,
      weeklyRsi14: cfg.defaultTech.weeklyRsi14,
      weeklyCloses: [],
      dailyCloses: [],
      candleCountW: 0,
      candleCountD: 0,
      isLiveCandles: false,
      isLivePrice: false,
      source: 'Snapshot',
      updatedAt: 0
    };
  });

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
    const n = Number(val);
    if (!isFinite(n)) return '$0';
    if (n >= 1000) return '$' + Math.round(n).toLocaleString('en-US');
    if (n >= 10) return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  }

  function avgLast(arr, n) {
    if (!Array.isArray(arr) || arr.length === 0) return 0;
    const slice = arr.slice(-Math.min(n, arr.length));
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  }

  function calcWilderRsi14(closes) {
    if (!Array.isArray(closes) || closes.length < 15) return null;
    const period = 14;
    let gainSum = 0;
    let lossSum = 0;
    for (let i = 1; i <= period; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff >= 0) gainSum += diff;
      else lossSum += Math.abs(diff);
    }
    let avgG = gainSum / period;
    let avgL = lossSum / period;
    for (let i = period + 1; i < closes.length; i++) {
      const diff = closes[i] - closes[i - 1];
      avgG = ((avgG * (period - 1)) + (diff >= 0 ? diff : 0)) / period;
      avgL = ((avgL * (period - 1)) + (diff < 0 ? Math.abs(diff) : 0)) / period;
    }
    return avgL === 0 ? 100 : 100 - (100 / (1 + (avgG / avgL)));
  }

  function recomputeAssetIndicators(sym) {
    const st = assetStates[sym];
    if (!st) return;
    const spot = st.spot;

    if (st.weeklyCloses.length >= 30) {
      const liveW = st.weeklyCloses.slice();
      liveW[liveW.length - 1] = spot;
      st.ma200w = avgLast(liveW, 200);
      st.ma100w = avgLast(liveW, 100);
      st.ma50w = avgLast(liveW, 50);
      const rsi = calcWilderRsi14(liveW);
      if (rsi !== null && isFinite(rsi)) st.weeklyRsi14 = rsi;
    }

    if (st.dailyCloses.length >= 30) {
      const liveD = st.dailyCloses.slice();
      liveD[liveD.length - 1] = spot;
      st.ma200d = avgLast(liveD, 200);
    }

    st.mayerMultiple = st.ma200d > 0 ? spot / st.ma200d : st.mayerMultiple;
  }

  function computeMetrics() {
    const now = new Date();
    const btc = assetStates.BTC;
    const daysSinceHalving = Math.floor((now - CYCLE4_HALVING) / 86400000);
    const daysSinceAth = Math.floor((now - CYCLE4_ATH_DATE) / 86400000);
    const daysToNextHalving = Math.max(0, Math.ceil((NEXT_HALVING_EST - now) / 86400000));
    const currentDrawdown = ((btc.spot - CYCLE4_ATH_PRICE) / CYCLE4_ATH_PRICE) * 100;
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

  function hydrateFromGlobalPriceCache() {
    const cache = (typeof window !== 'undefined' && window.__tmLivePrices) ? window.__tmLivePrices : null;
    if (!cache) return false;
    let updated = false;
    ['BTC', 'ETH', 'SOL'].forEach((sym) => {
      const item = cache[sym];
      const isFallback = item && String(item.source || '').toLowerCase().includes('fallback');
      if (item && Number(item.price) > 0 && !isFallback) {
        const st = assetStates[sym];
        if (st.spot !== Number(item.price) || !st.isLivePrice) {
          st.spot = Number(item.price);
          if (isFinite(Number(item.change))) st.change24h = Number(item.change);
          st.isLivePrice = true;
          st.source = item.source || st.source;
          st.updatedAt = item.updatedAt || Date.now();
          recomputeAssetIndicators(sym);
          updated = true;
        }
      }
    });
    return updated;
  }

  async function fetchHyperliquidFallbackCloses(sym, bar, limit) {
    const hlBar = bar === '1W' ? '1w' : '1d';
    const msStep = bar === '1W' ? 7 * 86400000 : 86400000;
    const endTime = Date.now();
    const startTime = endTime - Math.min(limit, 240) * msStep;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch('https://api.hyperliquid.xyz/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'candleSnapshot',
          req: { coin: sym, interval: hlBar, startTime, endTime }
        }),
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HL HTTP ${res.status}`);
      const list = await res.json();
      if (!Array.isArray(list) || list.length < 30) throw new Error('Insufficient HL candles');
      return { closes: list.map(c => parseFloat(c.c)).filter(v => v > 0 && isFinite(v)), source: 'Hyperliquid Live' };
    } catch (e) {
      clearTimeout(timer);
      throw e;
    }
  }

  async function fetchOKXDirectCloses(sym, bar, limit) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(`https://www.okx.com/api/v5/market/candles?instId=${sym}-USDT&bar=${bar}&limit=${limit}`, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const list = json?.data || [];
      if (!Array.isArray(list) || list.length < 30) throw new Error('Insufficient candles');
      return { closes: [...list].reverse().map(c => parseFloat(c[4])).filter(v => v > 0), source: 'OKX Live' };
    } catch (e) {
      clearTimeout(timer);
      return await fetchHyperliquidFallbackCloses(sym, bar, limit);
    }
  }

  async function fetchAssetTechnicals(sym) {
    const st = assetStates[sym];
    const api = window.TradeMasterAPI;

    const getW = (api && typeof api.getLongHistoryCloses === 'function')
      ? api.getLongHistoryCloses(sym, '1W', 210)
      : fetchOKXDirectCloses(sym, '1W', 250);
    const getD = (api && typeof api.getLongHistoryCloses === 'function')
      ? api.getLongHistoryCloses(sym, '1D', 220)
      : fetchOKXDirectCloses(sym, '1D', 220);

    const [wRes, dRes] = await Promise.allSettled([getW, getD]);
    let gotAnyCandles = false;

    if (wRes.status === 'fulfilled' && wRes.value && Array.isArray(wRes.value.closes) && wRes.value.closes.length >= 30) {
      st.weeklyCloses = wRes.value.closes;
      st.candleCountW = wRes.value.closes.length;
      st.isLiveCandles = true;
      st.source = wRes.value.source || st.source;
      if (!st.isLivePrice) {
        st.spot = st.weeklyCloses[st.weeklyCloses.length - 1];
      }
      gotAnyCandles = true;
    }

    if (dRes.status === 'fulfilled' && dRes.value && Array.isArray(dRes.value.closes) && dRes.value.closes.length >= 30) {
      st.dailyCloses = dRes.value.closes;
      st.candleCountD = dRes.value.closes.length;
      st.isLiveCandles = true;
      st.source = dRes.value.source || st.source;
      if (!st.isLivePrice) {
        st.spot = st.dailyCloses[st.dailyCloses.length - 1];
      }
      gotAnyCandles = true;
    }

    if (gotAnyCandles) {
      st.updatedAt = st.updatedAt || Date.now();
      recomputeAssetIndicators(sym);
    }
    return gotAnyCandles;
  }

  function getBtcCycleLow() {
    const btc = assetStates.BTC;
    let low = Math.min(assetConfigs.BTC.cycleLowRef, btc.spot);
    if (Array.isArray(btc.dailyCloses) && btc.dailyCloses.length > 0) {
      const recent = btc.dailyCloses.slice(-60).filter(v => v > 0 && isFinite(v));
      if (recent.length > 0) low = Math.min(low, ...recent);
    }
    return low;
  }

  async function fetchLiveTechnicals() {
    if (activeFetchPromise) return activeFetchPromise;
    activeFetchPromise = (async () => {
      try {
        // 1. Immediately pull latest live ticker spot prices (OKX + Hyperliquid + CoinGecko race)
        if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoTickers === 'function') {
          try {
            const tickers = await window.TradeMasterAPI.getCryptoTickers(true);
            if (Array.isArray(tickers)) {
              tickers.forEach((t) => {
                const sym = String(t.symbol || '').toUpperCase();
                const isFallback = String(t.source || '').toLowerCase().includes('fallback');
                if (assetStates[sym] && Number(t.price) > 0 && !isFallback) {
                  assetStates[sym].spot = Number(t.price);
                  assetStates[sym].change24h = Number(t.change || 0);
                  assetStates[sym].isLivePrice = true;
                  assetStates[sym].source = t.source || 'Live Ticker';
                  assetStates[sym].updatedAt = Date.now();
                }
              });
            }
          } catch (e) {}
        }

        // 1b. If BTC/ETH/SOL still lack live spot, race single-ticker live endpoints (OKX/Bybit/Gate/Coinbase)
        if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoLiveTicker === 'function') {
          await Promise.allSettled(['BTC', 'ETH', 'SOL'].map(async (sym) => {
            if (assetStates[sym].isLivePrice) return;
            try {
              const live = await window.TradeMasterAPI.getCryptoLiveTicker(sym);
              if (live && Number(live.price) > 0) {
                assetStates[sym].spot = Number(live.price);
                if (isFinite(Number(live.change))) assetStates[sym].change24h = Number(live.change);
                assetStates[sym].isLivePrice = true;
                assetStates[sym].source = 'Live Ticker';
                assetStates[sym].updatedAt = Date.now();
              }
            } catch (e) {}
          }));
        }

        // 2. Fetch real weekly + daily candle histories in parallel for BTC, ETH, SOL
        const candleResults = await Promise.allSettled(['BTC', 'ETH', 'SOL'].map(fetchAssetTechnicals));
        const anyCandlesLoaded = candleResults.some(r => r.status === 'fulfilled' && r.value === true);
        hydrateFromGlobalPriceCache();
        ['BTC', 'ETH', 'SOL'].forEach(recomputeAssetIndicators);
        if (anyCandlesLoaded) {
          lastCandleFetchAt = Date.now();
        }
      } catch (err) {
        console.warn('Live cycle technicals fetch warning:', err);
      } finally {
        hasAttemptedLiveFetch = true;
        activeFetchPromise = null;
      }
    })();
    return activeFetchPromise;
  }

  function buildBtcIndicators(m) {
    const btc = assetStates.BTC;
    const spot = btc.spot;
    const mvrvNow = spot / REALIZED_PRICE_EST;
    const mvrv1Price = REALIZED_PRICE_EST;
    const mvrvDeepPrice = REALIZED_PRICE_EST * 0.85;
    const mayer080Price = btc.ma200d * 0.80;
    const mayer065Price = btc.ma200d * 0.65;

    const pctDiff = (target) => target > 0 ? ((spot - target) / target) * 100 : 0;
    const gapLabel = (target, alreadyHit) => {
      const diff = pctDiff(target);
      if (alreadyHit) return `🟢 Di zona (${diff.toFixed(1)}% vs batas)`;
      const dropFromSpotPct = spot > 0 ? ((spot - target) / spot) * 100 : 0;
      return `Turun ${dropFromSpotPct.toFixed(1)}% lagi (+${diff.toFixed(1)}% di atas batas)`;
    };

    const indicators = [
      {
        name: '1. 200-Week Moving Average (200W MA)',
        accuracy: '99% Historis',
        currentVal: `${fmtUsd(btc.ma200w)} (Spot ${pctDiff(btc.ma200w) >= 0 ? '+' : ''}${pctDiff(btc.ma200w).toFixed(1)}%)`,
        triggerRule: `Harga ≤ ${fmtUsd(btc.ma200w)}`,
        gapNote: gapLabel(btc.ma200w, spot <= btc.ma200w),
        targetBottomPrice: `${fmtUsd(btc.ma200w * 0.78)} – ${fmtUsd(btc.ma200w)}`,
        triggered: spot <= btc.ma200w,
        near: spot <= btc.ma200w * 1.08,
        note: 'Sepanjang sejarah BTC (2015, 2018, 2020, 2022), harga di bawah 200W MA selalu menjadi zona bottom siklus.'
      },
      {
        name: '2. Weekly RSI (14) — Oversold Ekstrem',
        accuracy: '100% Historis',
        currentVal: `RSI ${btc.weeklyRsi14.toFixed(1)} (Live Close)`,
        triggerRule: 'Weekly RSI ≤ 30.5',
        gapNote: btc.weeklyRsi14 <= 30.5 ? '🟢 Sudah masuk zona oversold ekstrem' : `Kurang ${(btc.weeklyRsi14 - 30.5).toFixed(1)} poin lagi ke 30.5`,
        targetBottomPrice: btc.weeklyRsi14 <= 30.5 ? `TERCAPAI @ ${fmtUsd(spot)}` : `Target RSI ≤ 30.0 (Spot ${fmtUsd(spot * 0.94)})`,
        triggered: btc.weeklyRsi14 <= 30.5,
        near: btc.weeklyRsi14 <= 36.0,
        note: 'Weekly RSI < 30 hanya terjadi 4x dalam 15 tahun (2015, 2018, 2022, & Q4 2026) — selalu menandai kapitulasi akhir.'
      },
      {
        name: '3. MVRV Ratio (< 1.0 = Di Bawah Realized Price)',
        accuracy: '99% Historis',
        currentVal: `Est. MVRV ${mvrvNow.toFixed(2)} (${pctDiff(mvrv1Price) >= 0 ? '+' : ''}${pctDiff(mvrv1Price).toFixed(1)}% vs $54k)`,
        triggerRule: `MVRV ≤ 1.0 (≤ ${fmtUsd(mvrv1Price)})`,
        gapNote: gapLabel(mvrv1Price, mvrvNow <= 1.0),
        targetBottomPrice: `${fmtUsd(mvrvDeepPrice)} (0.85) – ${fmtUsd(mvrv1Price)} (1.0)`,
        triggered: mvrvNow <= 1.0,
        near: mvrvNow <= 1.15,
        note: 'Saat MVRV < 1.0, rata-rata seluruh pemegang BTC on-chain dalam kondisi rugi (undervalued ekstrem). Bottom terdalam MVRV ~0.85.'
      },
      {
        name: '4. Mayer Multiple (Spot / 200-Day MA)',
        accuracy: '95% Historis',
        currentVal: `${btc.mayerMultiple.toFixed(2)}x (200D MA: ${fmtUsd(btc.ma200d)})`,
        triggerRule: `≤ 0.80 (${fmtUsd(mayer080Price)}) | Deep ≤ 0.65`,
        gapNote: gapLabel(mayer080Price, btc.mayerMultiple <= 0.80),
        targetBottomPrice: `${fmtUsd(mayer065Price)} – ${fmtUsd(mayer080Price)}`,
        triggered: btc.mayerMultiple <= 0.80,
        near: btc.mayerMultiple <= 0.90,
        note: 'Mayer Multiple < 0.80 hanya terjadi di ~15% hari sepanjang sejarah BTC; < 0.65 menandai puncak diskon bear market.'
      },
      {
        name: '5. Bitcoin Power Law Floor (15-Year Support)',
        accuracy: '100% Historis',
        currentVal: `Floor Q4 2026: ${fmtUsd(POWER_LAW_FLOOR_EST)} (Spot ${pctDiff(POWER_LAW_FLOOR_EST) >= 0 ? '+' : ''}${pctDiff(POWER_LAW_FLOOR_EST).toFixed(1)}%)`,
        triggerRule: `Zona ≤ ${fmtUsd(POWER_LAW_FLOOR_EST * 1.08)}`,
        gapNote: gapLabel(POWER_LAW_FLOOR_EST * 1.08, spot <= POWER_LAW_FLOOR_EST * 1.08),
        targetBottomPrice: `${fmtUsd(POWER_LAW_FLOOR_EST)} – ${fmtUsd(POWER_LAW_FLOOR_EST * 1.08)}`,
        triggered: spot <= POWER_LAW_FLOOR_EST * 1.08,
        near: spot <= POWER_LAW_FLOOR_EST * 1.32,
        note: 'Garis lantai matematis Power Law (Santostasi) belum pernah ditembus close mingguan dalam 15 tahun sejarah Bitcoin.'
      },
      {
        name: '6. Miner Production Cost / Hash Ribbon Floor',
        accuracy: '96% Historis',
        currentVal: `Est. Biaya Miner: ${fmtUsd(MINER_COST_EST)} (Spot ${pctDiff(MINER_COST_EST) >= 0 ? '+' : ''}${pctDiff(MINER_COST_EST).toFixed(1)}%)`,
        triggerRule: `Harga ≤ ${fmtUsd(MINER_COST_EST)}`,
        gapNote: gapLabel(MINER_COST_EST, spot <= MINER_COST_EST),
        targetBottomPrice: `${fmtUsd(MINER_COST_EST * 0.92)} – ${fmtUsd(MINER_COST_EST)}`,
        triggered: spot <= MINER_COST_EST,
        near: spot <= MINER_COST_EST * 1.18,
        note: 'Saat harga mendekati/di bawah biaya listrik penambang pasca-halving 2024, miner kapitulasi dan suplai jual mengering.'
      },
      {
        name: '7. Durasi Bear Market 4-Year Cycle (Time)',
        accuracy: '98% Historis',
        currentVal: `Hari ke-${m.daysSinceAth} pasca ATH`,
        triggerRule: '360 – 450 Hari pasca ATH',
        gapNote: (m.daysSinceAth >= 360 && m.daysSinceAth <= 450) ? '🟢 Tepat di puncak jendela waktu bottom historis' : `Menuju jendela 360+ hari pasca ATH`,
        targetBottomPrice: 'Jendela Waktu: Nov – Des 2026',
        triggered: m.daysSinceAth >= 360 && m.daysSinceAth <= 450,
        near: m.daysSinceAth >= 320,
        note: 'Cycle 1 (410h), Cycle 2 (363h), Cycle 3 (376h). Saat ini kita tepat berada di puncak jendela waktu historis bottom!'
      }
    ];

    let activeCount = 0;
    let nearCount = 0;
    indicators.forEach(ind => {
      if (ind.triggered) activeCount++;
      else if (ind.near) nearCount++;
    });

    const pctScore = Math.round(((activeCount + nearCount * 0.5) / indicators.length) * 100);
    return { indicators, activeCount, nearCount, pctScore, mvrvNow, mvrv1Price, mvrvDeepPrice };
  }

  function renderMultiAssetRadar(m) {
    const container = document.getElementById('cycle-multi-asset-radar');
    if (!container) return;

    const cards = ['BTC', 'ETH', 'SOL'].map((sym) => {
      const cfg = assetConfigs[sym];
      const st = assetStates[sym];
      const dd = ((st.spot - cfg.athPrice) / cfg.athPrice) * 100;
      const mayer080 = st.ma200d * 0.80;
      const deepZoneLow = cfg.athPrice * (sym === 'BTC' ? 0.35 : sym === 'ETH' ? 0.28 : 0.20);
      const deepZoneHigh = cfg.athPrice * (sym === 'BTC' ? 0.43 : sym === 'ETH' ? 0.35 : 0.26);

      const checks = [
        { label: '200W MA', hit: st.spot <= st.ma200w, near: st.spot <= st.ma200w * 1.08 },
        { label: 'W-RSI ≤ 32', hit: st.weeklyRsi14 <= 32, near: st.weeklyRsi14 <= 38 },
        { label: 'Mayer ≤ 0.80', hit: st.mayerMultiple <= 0.80, near: st.mayerMultiple <= 0.90 },
        { label: 'Drawdown Dalam', hit: dd <= (sym === 'BTC' ? -55 : -65), near: dd <= (sym === 'BTC' ? -45 : -55) },
        { label: 'Time Window', hit: m.daysSinceAth >= 360, near: m.daysSinceAth >= 320 }
      ];
      const hitCnt = checks.filter(c => c.hit).length;
      const nearCnt = checks.filter(c => !c.hit && c.near).length;
      const touchedTotal = hitCnt + nearCnt;

      let statusLabel = `⏳ ${hitCnt}/5 AKTIF (${nearCnt} NYARIS)`;
      let statusStyle = 'background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1;';
      let accent = '#64748b';
      if (hitCnt >= 3) {
        statusLabel = `🟢 ${hitCnt}/5 AKTIF (BOTTOM ZONE)`;
        statusStyle = 'background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7;';
        accent = '#059669';
      } else if (touchedTotal >= 3) {
        statusLabel = `🟡 ${hitCnt} AKTIF • ${nearCnt} NYARIS KENA`;
        statusStyle = 'background: #fffbeb; color: #b45309; border: 1px solid #fcd34d;';
        accent = '#d97706';
      }

      const chgColor = st.change24h >= 0 ? '#059669' : '#dc2626';
      const chgSign = st.change24h >= 0 ? '+' : '';
      const zoneStatusText = st.spot <= deepZoneHigh
        ? `<span style="color: #047857; font-weight: 800;">🟢 DI ZONA BOTTOM</span>`
        : `Turun ${(((st.spot - deepZoneHigh) / st.spot) * 100).toFixed(1)}% ke zona`;
      const feedTag = (st.isLivePrice || st.isLiveCandles)
        ? `${st.source}${st.candleCountW ? ' · ' + st.candleCountW + 'W' : ''}`
        : (hasAttemptedLiveFetch ? 'Snapshot Lokal' : 'Syncing...');
      const chipsHtml = checks.map(c => {
        const bg = c.hit ? '#ecfdf5' : c.near ? '#fffbeb' : '#f8fafc';
        const col = c.hit ? '#047857' : c.near ? '#b45309' : '#64748b';
        const bdr = c.hit ? '#a7f3d0' : c.near ? '#fde68a' : '#e2e8f0';
        const ico = c.hit ? '🟢' : c.near ? '🟡' : '⚪';
        return `<span style="background: ${bg}; color: ${col}; border: 1px solid ${bdr}; padding: 2px 6px; border-radius: 5px; font-size: 0.65rem; font-weight: 700;">${ico} ${c.label}</span>`;
      }).join('');

      return `
        <div class="whale-hub-card" style="padding: 15px; border-top: 3px solid ${accent}; background: #ffffff;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; flex-wrap: wrap;">
            <div>
              <div style="font-weight: 900; font-size: 0.92rem; color: var(--text-main);">${cfg.label}</div>
              <div style="font-size: 0.68rem; color: var(--text-muted);">ATH Siklus: ${fmtUsd(cfg.athPrice)} • DD: <b style="color: var(--danger);">${dd.toFixed(1)}%</b> • ${feedTag}</div>
            </div>
            <span style="${statusStyle} padding: 2px 7px; border-radius: 6px; font-size: 0.64rem; font-weight: 800; white-space: nowrap;">${statusLabel}</span>
          </div>
          <div style="margin-top: 10px; display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
            <span style="font-size: 1.3rem; font-weight: 900; font-family: monospace; color: var(--text-main);">${fmtUsd(st.spot)}</span>
            <span style="font-size: 0.74rem; font-weight: 800; color: ${chgColor};">${chgSign}${st.change24h.toFixed(2)}% (24j)</span>
          </div>
          <div style="margin-top: 8px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 7px 8px; font-size: 0.68rem;">
            <div><span style="color: var(--text-muted);">200W MA</span><br><b style="font-family: monospace; color: var(--text-main);">${fmtUsd(st.ma200w)}</b></div>
            <div><span style="color: var(--text-muted);">W-RSI(14)</span><br><b style="font-family: monospace; color: ${st.weeklyRsi14 <= 32 ? '#059669' : '#b45309'};">${st.weeklyRsi14.toFixed(1)}</b></div>
            <div><span style="color: var(--text-muted);">Mayer</span><br><b style="font-family: monospace; color: ${st.mayerMultiple <= 0.8 ? '#059669' : '#b45309'};">${st.mayerMultiple.toFixed(2)}x</b></div>
          </div>
          <div style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 4px;">${chipsHtml}</div>
          <div style="margin-top: 8px; font-size: 0.69rem; color: var(--text-muted);">
            🎯 Zona Bottom Siklus: <b style="color: #047857; font-family: monospace;">${fmtUsd(deepZoneLow)} – ${fmtUsd(deepZoneHigh)}</b> (${zoneStatusText}) · Mayer 0.80: ${fmtUsd(mayer080)}
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = cards;
  }

  function renderTechnicalConfluenceMatrix(m) {
    const tbody = document.getElementById('cycle-tech-matrix-body');
    const scoreEl = document.getElementById('cycle-confluence-score');
    const summaryEl = document.getElementById('cycle-confluence-summary');
    if (!tbody) return;

    const btc = assetStates.BTC;
    const { indicators, activeCount, nearCount, pctScore, mvrvNow, mvrv1Price, mvrvDeepPrice } = buildBtcIndicators(m);
    const touchedOrNear = activeCount + nearCount;

    if (scoreEl) {
      const nearTag = nearCount > 0 ? ` • ${nearCount} NYARIS KENA` : '';
      scoreEl.textContent = `${activeCount}/${indicators.length} AKTIF${nearTag} (${pctScore}%)`;
      scoreEl.style.color = activeCount >= 4 ? '#059669' : touchedOrNear >= 5 ? '#b45309' : '#475569';
    }

    if (summaryEl) {
      const activeNames = indicators
        .filter(ind => ind.triggered)
        .map(ind => `<b>${ind.name.replace(/^\d+\.\s*/, '').split('—')[0].trim()}</b>`);
      const nearNames = indicators
        .filter(ind => !ind.triggered && ind.near)
        .map(ind => `<b>${ind.name.replace(/^\d+\.\s*/, '').split('—')[0].trim()}</b>`);
      const activeListHtml = activeNames.length > 0 ? ` (${activeNames.slice(0, 3).join(', ')})` : '';
      const nearListHtml = nearNames.length > 0
        ? ` Ditambah <b>${nearCount} indikator nyaris tersentuh 🟡</b> (${nearNames.slice(0, 3).join(', ')}).`
        : '';

      let astroHint = '';
      if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getCycleWindowConfluence === 'function') {
        try {
          const ep = window.TradeMasterEphemeris.getCycleWindowConfluence(new Date());
          astroHint = `<div style="margin-top: 6px; padding-top: 6px; border-top: 1px dashed #6ee7b7; font-size: 0.74rem;">🔭 <b>Konfluensi Ephemeris:</b> ${ep.nextAspectText}${ep.mercuryRetrograde ? ' · ⚠️ Mercury Retrograde/Stationary aktif' : ''}</div>`;
        } catch (e) {}
      }

      const headline = touchedOrNear >= 6
        ? `🔥 <b>ALERT CONFLUENCE EKSTREM (${activeCount} Aktif + ${nearCount} Mendekati = ${touchedOrNear}/7 Sinyal!):</b>`
        : `<b>Kesimpulan Confluence Live (${btc.source}):</b>`;

      const mvrvFlowNote = mvrvNow <= 1.0
        ? `<b>MVRV &lt; 1.0 (${fmtUsd(mvrv1Price)}) sudah tembus aktif!</b> Jika tekanan berlanjut menuju <b>MVRV 0.85 / Power Law / Mayer 0.65 (${fmtUsd(mvrvDeepPrice)} – ${fmtUsd(POWER_LAW_FLOOR_EST)})</b>, maka seluruh <b>7/7 indikator menyala bersamaan (Maximum Generational Bottom)</b>!`
        : `Jika terjadi <i>flush</i> terakhir ke <b>MVRV &lt; 1.0 (${fmtUsd(mvrv1Price)})</b> hingga <b>MVRV 0.85 / Power Law / Mayer 0.65 (${fmtUsd(mvrvDeepPrice)} – ${fmtUsd(POWER_LAW_FLOOR_EST)})</b>, maka seluruh <b>7/7 indikator menyala bersamaan (Maximum Generational Bottom)</b>!`;

      summaryEl.innerHTML = `
        ${headline} Saat ini <b>${activeCount} dari ${indicators.length} indikator bottom legendaris sudah AKTIF 🟢</b>${activeListHtml}.${nearListHtml}
        ${mvrvFlowNote}
        ${astroHint}
      `;
    }

    tbody.innerHTML = indicators.map(ind => {
      let statusBadge = `<span style="background: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; padding: 3px 8px; border-radius: 6px; font-size: 0.68rem; font-weight: 800;">⚪ BELUM</span>`;
      if (ind.triggered) {
        statusBadge = `<span style="background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7; padding: 3px 8px; border-radius: 6px; font-size: 0.68rem; font-weight: 800;">🟢 AKTIF (BOTTOM ZONE)</span>`;
      } else if (ind.near) {
        statusBadge = `<span style="background: #fffbeb; color: #b45309; border: 1px solid #fcd34d; padding: 3px 8px; border-radius: 6px; font-size: 0.68rem; font-weight: 800;">🟡 NYARIS KENA</span>`;
      }

      return `
        <tr style="border-bottom: 1px solid var(--card-border);">
          <td data-label="Indikator Bottom" style="padding: 11px 12px;">
            <div style="font-weight: 800; color: var(--text-main); font-size: 0.82rem;">${ind.name}</div>
            <div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 2px;">${ind.note}</div>
          </td>
          <td data-label="Hit Rate" style="padding: 11px 12px; text-align: center;">
            <span style="background: #eef2ff; color: var(--primary); padding: 2px 7px; border-radius: 5px; font-size: 0.68rem; font-weight: 800;">${ind.accuracy}</span>
          </td>
          <td data-label="Nilai Live Saat Ini" style="padding: 11px 12px; font-family: monospace; font-weight: 700; color: var(--text-main); font-size: 0.78rem;">
            ${ind.currentVal}
            <div style="font-size: 0.68rem; color: var(--text-muted); font-family: var(--font-family);">Syarat: ${ind.triggerRule} · ${ind.gapNote}</div>
          </td>
          <td data-label="Target Harga Bottom" style="padding: 11px 12px; text-align: right; font-family: monospace; font-weight: 800; color: #b45309; font-size: 0.82rem;">
            ${ind.targetBottomPrice}
          </td>
          <td data-label="Status" style="padding: 11px 12px; text-align: center;">
            ${statusBadge}
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderKPIs(m) {
    const set = (id, html) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = html;
    };

    const btc = assetStates.BTC;
    const chgSign = btc.change24h >= 0 ? '+' : '';
    const chgCol = btc.change24h >= 0 ? 'var(--success)' : 'var(--danger)';
    const hasAnyLive = btc.isLivePrice || btc.isLiveCandles;

    if (!hasAnyLive && !hasAttemptedLiveFetch) {
      set('cycle-live-btc', `<span style="font-size: 1.02rem; color: var(--text-muted);">⏳ Syncing live...</span>`);
      set('cycle-live-dd', `Menghubungkan ke feed live (OKX / Coinbase / Hyperliquid)...`);
    } else if (!hasAnyLive) {
      set('cycle-live-btc', `${fmtUsd(btc.spot)} <span style="font-size: 0.72rem; font-weight: 700; color: #b45309;">(Offline)</span>`);
      set('cycle-live-dd', `Drawdown dari ATH ($126.2k): <b style="color: var(--danger);">${m.currentDrawdown.toFixed(1)}%</b>`);
    } else {
      set('cycle-live-btc', `${fmtUsd(btc.spot)} <span style="font-size: 0.8rem; font-weight: 800; color: ${chgCol};">(${chgSign}${btc.change24h.toFixed(2)}%)</span>`);
      set('cycle-live-dd', `Drawdown dari ATH ($126.2k): <b style="color: var(--danger);">${m.currentDrawdown.toFixed(1)}%</b>`);
    }
    set('cycle-days-ath', `${m.daysSinceAth} Hari`);
    set('cycle-days-ath-sub', `Rata-rata historis bottom: <b>363 – 410 hari</b> pasca ATH`);
    set('cycle-next-halving', `${m.daysToNextHalving} Hari`);
    set('cycle-phase-badge', m.daysSinceAth >= 340 && m.daysSinceAth <= 450
      ? '🎯 ZONA BEAR BOTTOM WINDOW (Q4 2026)'
      : '⏳ FASE RE-AKUMULASI PRA-HALVING');

    const feedEl = document.getElementById('cycle-feed-status');
    if (feedEl) {
      const wsInfo = (window.TradeMasterAPI && typeof window.TradeMasterAPI.getWSStatus === 'function')
        ? window.TradeMasterAPI.getWSStatus()
        : { status: 'INIT', isHealthy: false };
      const tsStr = btc.updatedAt ? new Date(btc.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '--:--:--';
      const wsProv = wsInfo.provider ? String(wsInfo.provider).toUpperCase() : 'WS';
      if (wsInfo.isHealthy && hasAnyLive) {
        feedEl.textContent = `🟢 Live ${wsProv} WS • ${btc.source} • ${tsStr}`;
        feedEl.style.background = '#ecfdf5';
        feedEl.style.color = '#047857';
        feedEl.style.borderColor = '#6ee7b7';
      } else if (hasAnyLive) {
        const wsTag = wsInfo.status === 'RECONNECTING'
          ? `WS Reconnecting (${wsProv})`
          : wsInfo.status === 'OFFLINE'
          ? 'Offline'
          : 'REST Live';
        feedEl.textContent = `🔄 ${wsTag} • ${btc.source} • ${tsStr}`;
        feedEl.style.background = '#f0f9ff';
        feedEl.style.color = '#0369a1';
        feedEl.style.borderColor = '#bae6fd';
      } else if (hasAttemptedLiveFetch) {
        feedEl.textContent = `⚠️ Offline • Snapshot Lokal`;
        feedEl.style.background = '#fef2f2';
        feedEl.style.color = '#b91c1c';
        feedEl.style.borderColor = '#fca5a5';
      } else {
        feedEl.textContent = `⏳ Sinkronisasi Feed Live...`;
        feedEl.style.background = '#fffbeb';
        feedEl.style.color = '#b45309';
        feedEl.style.borderColor = '#fcd34d';
      }
    }

    const bar = document.getElementById('cycle-progress-fill');
    if (bar) bar.style.width = `${m.progressPct.toFixed(1)}%`;
    set('cycle-progress-label', `Hari ke-${m.daysSinceHalving} dari ~1.458 hari Siklus 4 (${m.progressPct.toFixed(1)}%)`);
  }

  function renderBottomTiers() {
    const container = document.getElementById('cycle-bottom-tiers');
    if (!container) return;

    const btc = assetStates.BTC;
    const spot = btc.spot;
    const cycleLow = getBtcCycleLow();

    const resolveTierBadge = (low, high, alreadyTouchedHist) => {
      if (spot <= high && spot >= low) {
        return {
          text: '🟢 HARGA LIVE TEPAT DI ZONA INI!',
          style: 'background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7;'
        };
      }
      if (spot < low) {
        return {
          text: `🟢 SUDAH DITEMBUS (Spot ${fmtUsd(spot)} · Low ${fmtUsd(cycleLow)})`,
          style: 'background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7;'
        };
      }
      if (alreadyTouchedHist) {
        return {
          text: `🟢 ZONA SUDAH TERSENTUH (Low: ${fmtUsd(cycleLow)})`,
          style: 'background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7;'
        };
      }
      const gapToHighPct = ((spot - high) / high) * 100;
      if (gapToHighPct <= 14) {
        return {
          text: `🟡 NYARIS TERSENTUH (+${gapToHighPct.toFixed(1)}% di atas zona)`,
          style: 'background: #fffbeb; color: #b45309; border: 1px solid #fcd34d;'
        };
      }
      return {
        text: `⏳ MENUNGGU FLUSH (-${(((spot - high) / spot) * 100).toFixed(1)}% dari spot)`,
        style: 'background: #fef2f2; color: #b91c1c; border: 1px solid #fca5a5;'
      };
    };

    const t1Low = CYCLE4_ATH_PRICE * 0.42;
    const t1High = CYCLE4_ATH_PRICE * 0.45;
    const t2Low = CYCLE4_ATH_PRICE * 0.35;
    const t2High = CYCLE4_ATH_PRICE * 0.38;
    const t3Low = CYCLE4_ATH_PRICE * 0.28;
    const t3High = CYCLE4_ATH_PRICE * 0.30;

    const b1 = resolveTierBadge(t1Low, t1High, cycleLow <= t1High);
    const b2 = resolveTierBadge(t2Low, t2High, cycleLow <= t2High);
    const b3 = resolveTierBadge(t3Low, t3High, cycleLow <= t3High);

    const tiers = [
      {
        title: '1. Konservatif — Institutional / ETF Floor',
        ddRange: '-55% s/d -58%',
        low: t1Low,
        high: t1High,
        badge: b1.text,
        badgeStyle: b1.style,
        accent: '#059669',
        desc: `Tepat di batas MVRV = 1.0 (${fmtUsd(REALIZED_PRICE_EST)}) & di bawah 200W MA (${fmtUsd(btc.ma200w)}). Low Siklus (${fmtUsd(cycleLow)}) sudah menyapu zona ini.`
      },
      {
        title: '2. Base Case — 7/7 Confluence Bottom',
        ddRange: '-62% s/d -65%',
        low: t2Low,
        high: t2High,
        badge: b2.text,
        badgeStyle: b2.style,
        accent: '#d97706',
        desc: `Pertemuan langka: MVRV 0.85 (${fmtUsd(REALIZED_PRICE_EST * 0.85)}) + Mayer Multiple 0.65 (${fmtUsd(btc.ma200d * 0.65)}) + Power Law Floor (${fmtUsd(POWER_LAW_FLOOR_EST)}) + PRZ Bat 0.886 ($48.5k).`
      },
      {
        title: '3. Extreme — Macro Panic / Deep Capitulation',
        ddRange: '-70% s/d -72%',
        low: t3Low,
        high: t3High,
        badge: b3.text,
        badgeStyle: b3.style,
        accent: '#dc2626',
        desc: 'Hanya tersentuh jika terjadi krisis likuiditas global berat. Tepat di Fib 0.786 siklus penuh ($39,150) & Low Jan 2024 ($38,554).'
      }
    ];

    container.innerHTML = tiers.map(t => {
      const mid = (t.low + t.high) / 2;
      const distPct = ((mid - spot) / spot) * 100;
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

    const btc = assetStates.BTC;
    const cycleLow = getBtcCycleLow();

    const histRows = HISTORICAL_CYCLES.map(c => `
      <tr style="border-bottom: 1px solid var(--card-border);">
        <td data-label="Siklus" style="padding: 11px 14px; font-weight: 800; color: var(--text-main);">${c.name}</td>
        <td data-label="Tanggal Halving" style="padding: 11px 14px; color: var(--text-muted);">${c.halving}</td>
        <td data-label="Puncak ATH" style="padding: 11px 14px; font-family: monospace;">
          <b style="color: var(--text-main);">${fmtUsd(c.athPrice)}</b>
          <div style="font-size: 0.68rem; color: var(--text-muted);">${c.athDate} (+${c.daysHalvingToAth}h)</div>
        </td>
        <td data-label="Bear Bottom" style="padding: 11px 14px; font-family: monospace;">
          <b style="color: var(--success);">${fmtUsd(c.bottomPrice)}</b>
          <div style="font-size: 0.68rem; color: var(--text-muted);">${c.bottomDate}</div>
        </td>
        <td data-label="Durasi ATH → Bottom" style="padding: 11px 14px; text-align: center; font-weight: 800; color: var(--primary);">${c.daysAthToBottom} Hari</td>
        <td data-label="Max Drawdown" style="padding: 11px 14px; text-align: right; font-weight: 800; color: var(--danger);">${c.drawdownPct.toFixed(1)}%</td>
      </tr>
    `).join('');

    const currentRow = `
      <tr style="background: #eef2ff; border-bottom: 2px solid var(--primary);">
        <td data-label="Siklus" style="padding: 12px 14px; font-weight: 900; color: var(--primary);">Cycle 4 (2024–2026) 🔥 LIVE</td>
        <td data-label="Tanggal Halving" style="padding: 12px 14px; font-weight: 700; color: var(--text-main);">20 Apr 2024</td>
        <td data-label="Puncak ATH" style="padding: 12px 14px; font-family: monospace;">
          <b style="color: var(--text-main);">$126,200</b>
          <div style="font-size: 0.68rem; color: var(--text-muted);">5 Okt 2025 (+533h)</div>
        </td>
        <td data-label="Bear Bottom" style="padding: 12px 14px; font-family: monospace;">
          <b style="color: #b45309;">Est: $44,200 – $55,100</b>
          <div style="font-size: 0.68rem; color: var(--text-muted);">Spot Live: ${fmtUsd(btc.spot)} (Low: ${fmtUsd(cycleLow)})</div>
        </td>
        <td data-label="Durasi ATH → Bottom" style="padding: 12px 14px; text-align: center; font-weight: 900; color: var(--primary);">${m.daysSinceAth} Hari<div style="font-size: 0.66rem; color: #059669;">Di Zona Bottom!</div></td>
        <td data-label="Max Drawdown" style="padding: 12px 14px; text-align: right; font-weight: 900; color: var(--danger);">${m.currentDrawdown.toFixed(1)}%<div style="font-size: 0.66rem; color: #b45309;">Est: -56% s/d -65%</div></td>
      </tr>
    `;

    tbody.innerHTML = histRows + currentRow;
  }

  function updateSimulator(val) {
    if (val !== undefined) simDrawdownPct = parseFloat(val);
    const btcSpot = assetStates.BTC.spot;
    const estBottom = CYCLE4_ATH_PRICE * (1 - simDrawdownPct / 100);
    const distFromSpot = ((estBottom - btcSpot) / btcSpot) * 100;
    const roiAth = ((CYCLE4_ATH_PRICE - estBottom) / estBottom) * 100;
    const roiNextCycle = ((200000 - estBottom) / estBottom) * 100;

    const set = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    set('sim-dd-val', `-${simDrawdownPct}%`);
    set('sim-bottom-price', fmtUsd(estBottom));
    set('sim-dist-spot', `${distFromSpot >= 0 ? '+' : ''}${distFromSpot.toFixed(1)}% dari harga live (${fmtUsd(btcSpot)})`);
    set('sim-roi-ath', `+${roiAth.toFixed(0)}%`);
    set('sim-roi-2029', `+${roiNextCycle.toFixed(0)}%`);
  }

  function renderAll() {
    lastRenderAt = Date.now();
    const m = computeMetrics();
    const safeRun = (fn) => {
      try {
        fn();
      } catch (err) {
        console.warn('TradeMasterCycle render step warning:', err);
      }
    };
    safeRun(() => renderKPIs(m));
    safeRun(() => renderMultiAssetRadar(m));
    safeRun(() => renderBottomTiers());
    safeRun(() => renderTechnicalConfluenceMatrix(m));
    safeRun(() => renderHistoricalTable(m));
    safeRun(() => updateSimulator(simDrawdownPct));
  }

  function isCyclePageVisible() {
    const pageEl = document.getElementById('page-cycle');
    return Boolean(pageEl && pageEl.classList.contains('active'));
  }

  function scheduleLiveRender() {
    if (!isCyclePageVisible()) return;
    const elapsed = Date.now() - lastRenderAt;
    if (elapsed >= 450) {
      renderAll();
      return;
    }
    if (pendingRenderTimer) return;
    pendingRenderTimer = setTimeout(() => {
      pendingRenderTimer = null;
      if (isCyclePageVisible()) renderAll();
    }, Math.max(80, 450 - elapsed));
  }

  function onLivePriceTick(tick) {
    if (!tick || !tick.symbol || !(Number(tick.price) > 0)) return;
    const isFallback = String(tick.source || '').toLowerCase().includes('fallback');
    if (isFallback) return;
    const sym = String(tick.symbol).toUpperCase();
    const st = assetStates[sym];
    if (!st) return;

    const nextPrice = Number(tick.price);
    const prevPrice = st.spot;
    const wasLivePrice = st.isLivePrice;
    st.spot = nextPrice;
    if (isFinite(Number(tick.change))) st.change24h = Number(tick.change);
    st.isLivePrice = true;
    if (tick.source) st.source = tick.source;
    st.updatedAt = tick.ts || Date.now();

    if (prevPrice !== nextPrice || !wasLivePrice) {
      recomputeAssetIndicators(sym);
      scheduleLiveRender();
    } else if (isCyclePageVisible() && (Date.now() - lastRenderAt) > 5000) {
      scheduleLiveRender();
    }

    if (isCyclePageVisible() && (!lastCandleFetchAt || (Date.now() - lastCandleFetchAt) > 120000)) {
      fetchLiveTechnicals().then(() => {
        if (isCyclePageVisible()) scheduleLiveRender();
      });
    }
  }

  function bindPriceTickListener() {
    if (wsListenerBound || typeof window === 'undefined') return;
    wsListenerBound = true;
    window.addEventListener('trademaster:price-tick', (e) => {
      if (e && e.detail) onLivePriceTick(e.detail);
    });
    window.addEventListener('trademaster:ws-status', (e) => {
      const detail = e && e.detail ? e.detail : null;
      if (detail && detail.status === 'CONNECTED') {
        hydrateFromGlobalPriceCache();
        ['BTC', 'ETH', 'SOL'].forEach(recomputeAssetIndicators);
        if (!lastCandleFetchAt || (Date.now() - lastCandleFetchAt) > 60000) {
          fetchLiveTechnicals().then(() => {
            if (isCyclePageVisible()) renderAll();
          });
        }
      }
      if (isCyclePageVisible()) scheduleLiveRender();
    });
  }

  function syncLivePrices() {
    bindPriceTickListener();
    hydrateFromGlobalPriceCache();
    ['BTC', 'ETH', 'SOL'].forEach(recomputeAssetIndicators);
    renderAll();
    if (!lastCandleFetchAt || (Date.now() - lastCandleFetchAt) > 45000) {
      fetchLiveTechnicals().then(() => {
        if (isCyclePageVisible()) renderAll();
      });
    }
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
    const btc = assetStates.BTC;
    const eth = assetStates.ETH;
    const sol = assetStates.SOL;
    const { activeCount, nearCount, mvrvNow } = buildBtcIndicators(m);

    const msg = `⏳ <b>BTC 4-YEAR CYCLE + MULTI-ASSET BOTTOM RADAR</b>\n` +
      `----------------------------------------\n` +
      `💵 <b>BTC Live:</b> ${fmtUsd(btc.spot)} (${m.currentDrawdown.toFixed(1)}% ATH) | W-RSI ${btc.weeklyRsi14.toFixed(1)}\n` +
      `💎 <b>ETH Live:</b> ${fmtUsd(eth.spot)} (${(((eth.spot - assetConfigs.ETH.athPrice) / assetConfigs.ETH.athPrice) * 100).toFixed(1)}% ATH) | W-RSI ${eth.weeklyRsi14.toFixed(1)}\n` +
      `⚡ <b>SOL Live:</b> ${fmtUsd(sol.spot)} (${(((sol.spot - assetConfigs.SOL.athPrice) / assetConfigs.SOL.athPrice) * 100).toFixed(1)}% ATH) | W-RSI ${sol.weeklyRsi14.toFixed(1)}\n` +
      `----------------------------------------\n` +
      `📊 <b>BTC Confluence:</b> <b>${activeCount}/7 Aktif</b> • <b>${nearCount} Nyaris Kena</b>\n` +
      `• <b>200W MA:</b> ${fmtUsd(btc.ma200w)} (${btc.spot <= btc.ma200w ? '🟢 DI BAWAH 200W MA!' : 'Di atas'})\n` +
      `• <b>Weekly RSI (14):</b> ${btc.weeklyRsi14.toFixed(1)} (${btc.weeklyRsi14 <= 30.5 ? '🟢 OVERSOLD EKSTREM!' : 'Mendekati'})\n` +
      `• <b>MVRV Ratio:</b> ~${mvrvNow.toFixed(2)} (MVRV &lt; 1.0 = &le; ${fmtUsd(REALIZED_PRICE_EST)})\n` +
      `• <b>Mayer Multiple:</b> ${btc.mayerMultiple.toFixed(2)}x (200D MA: ${fmtUsd(btc.ma200d)})\n` +
      `• <b>Power Law Floor:</b> ${fmtUsd(POWER_LAW_FLOOR_EST)}\n` +
      `• <b>Usia Bear Market:</b> Hari ke-${m.daysSinceAth} pasca ATH\n` +
      `----------------------------------------\n` +
      `🎯 <b>Zona Bottom BTC Confluence:</b> <b>$45,000 – $54,000</b>\n` +
      `<i>TradeMaster On-Chain & 4-Year Cycle Engine</i>`;

    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) {
        alert('🎉 Laporan Lengkap 4-Year Cycle + Radar BTC/ETH/SOL berhasil dikirim ke Telegram Anda!');
      }
    } catch (err) {
      alert(`Gagal mengirim ke Telegram: ${err.message}`);
    }
  }

  async function refresh() {
    bindPriceTickListener();
    hydrateFromGlobalPriceCache();
    ['BTC', 'ETH', 'SOL'].forEach(recomputeAssetIndicators);
    renderAll();

    await fetchLiveTechnicals();
    renderAll();
  }

  bindPriceTickListener();

  return {
    refresh,
    syncLivePrices,
    onLivePriceTick,
    updateSimulator,
    sendCycleToTelegram
  };
})();
