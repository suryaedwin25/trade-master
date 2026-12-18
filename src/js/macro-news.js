/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\macro-news.js */
/* TradeMaster v8.1 — Blockchain.news-Style Visual Crypto News & Global Macro Dashboard */

window.TradeMasterMacroNews = (function() {
  let activeFilter = 'ALL';
  let cachedNews = [];
  let core4RsData = null;
  let core4RsMode = 'RET7D'; // 'RET7D' | 'VS_BTC'
  let core4RsLoading = false;
  let state = {
    btcPrice: 52024,
    btcChange: -1.42,
    ethPrice: 1645,
    ethChange: -1.85,
    solPrice: 70.0,
    solChange: -1.65,
    btcDom: 58.4,
    priceSource: 'Syncing...',
    fngValue: 12,
    fngRaw: 'Extreme Fear',
    fngLive: false,
    fedRate: '3.75%–4.00%',
    dxyEst: '~103.7',
    us10yEst: '~4.93%',
    regimeLabel: 'WASPADA / EXTREME FEAR',
    regimeBadgeClass: 'tm-badge-warn'
  };

  const CURATED_FALLBACK_NEWS = [
    {
      title: 'Bitcoin Holds Near $58.9K Amid Spot ETF Volatility Ahead of December FOMC',
      link: 'https://cointelegraph.com',
      source: 'Cointelegraph',
      pubDate: 'Live Brief',
      image: '',
      snippet: 'BTC tests key $55.1K–$58.5K support zone as institutional Spot ETF flows fluctuate and traders brace for the December 9–10 Federal Reserve decision.'
    },
    {
      title: 'Federal Reserve Holds 3.75%–4.00% Target Range as Markets Price December FOMC Risk',
      link: 'https://www.coindesk.com',
      source: 'CoinDesk',
      pubDate: 'Live Brief',
      image: '',
      snippet: 'Following hotter PCE inflation near 3.8% YoY, traders watch whether the Fed signals a 25 bps hike or pause at the December 8–9 FOMC meeting.'
    },
    {
      title: 'US Dollar Index (DXY) Firms Near 103.7 While 10-Year Treasury Yield Approaches 4.93%',
      link: 'https://blockchain.news',
      source: 'Blockchain.News',
      pubDate: 'Live Brief',
      image: '',
      snippet: 'Elevated US10Y yields near 4.93% and a firmer DXY tighten near-term liquidity, keeping crypto sentiment in Extreme Fear around key cycle supports.'
    },
    {
      title: 'Ethereum Layer-2 TVL Hits New Monthly Peak as Institutional Staking Demand Accelerates',
      link: 'https://www.coindesk.com',
      source: 'CoinDesk',
      pubDate: 'Live Brief',
      image: '',
      snippet: 'Base, Arbitrum, and institutional ETH ETF staking proposals drive renewed developer activity and on-chain fee growth across the Ethereum ecosystem.'
    },
    {
      title: 'Solana & DeFi Ecosystem Volumes Surge as On-Chain DEX Activity Reaches Multi-Month High',
      link: 'https://blockchain.news',
      source: 'Blockchain.News',
      pubDate: 'Live Brief',
      image: '',
      snippet: 'High-throughput Layer-1 networks and perpetual DEX platforms attract fresh capital rotation from active institutional and retail traders.'
    },
    {
      title: 'Global M2 Money Supply Turns Positive Across Major Central Banks, Boosting Crypto Bull Case',
      link: 'https://cointelegraph.com',
      source: 'Macro Desk',
      pubDate: 'Live Brief',
      image: '',
      snippet: 'Synchronized liquidity injections from PBoC, ECB easing, and steady US Treasury operations correlate strongly with BTC 10-week lag rallies.'
    },
    {
      title: 'Crypto Market Volatility Alert: Derivatives Open Interest Climbs Ahead of US Non-Farm Payrolls (NFP)',
      link: 'https://www.coindesk.com',
      source: 'CoinDesk',
      pubDate: 'Live Brief',
      image: '',
      snippet: 'Funding rates and perpetual open interest rise sharply, increasing the probability of leveraged long/short liquidation wicks around macro data releases.'
    },
    {
      title: 'SEC & US Congress Advance Clearer Digital Asset Market Structure and Stablecoin Framework',
      link: 'https://blockchain.news',
      source: 'Blockchain.News',
      pubDate: 'Live Brief',
      image: '',
      snippet: 'Bipartisan stablecoin legislation and clearer custody guidelines open the door for traditional US banks and pension funds to allocate to crypto.'
    },
    {
      title: 'Geopolitical Tensions & Sovereign Debt Concerns Fuel Safe-Haven Rotation Into Gold and Bitcoin',
      link: 'https://www.coindesk.com',
      source: 'Macro Desk',
      pubDate: 'Live Brief',
      image: '',
      snippet: 'Investors increasingly pair physical gold with Bitcoin as a liquid non-sovereign hedge against fiscal deficits and currency debasement risks.'
    }
  ];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Crisp editorial 16:9 SVG illustration fallback so NO card ever shows a broken/blank image
  function buildEditorialCoverSvg(item) {
    const isBull = item.sentiment === 'BULLISH';
    const isBear = item.sentiment === 'BEARISH';

    const bg1 = item.isBtcEtf ? '#1e1b4b' : item.isMacro ? '#0f172a' : item.isAltDefi ? '#064e3b' : '#1e293b';
    const bg2 = item.isBtcEtf ? '#3730a3' : item.isMacro ? '#1e3a8a' : item.isAltDefi ? '#047857' : '#334155';
    const accent = isBull ? '#10b981' : isBear ? '#f43f5e' : '#6366f1';
    const glow = isBull ? '#34d399' : isBear ? '#fb7185' : '#818cf8';

    const badge = item.isBtcEtf
      ? 'BTC & ETF'
      : item.isMacro
      ? 'GLOBAL MACRO'
      : item.isAltDefi
      ? 'ALTCOIN & DEFI'
      : 'CRYPTO PULSE';
    const emblem = item.isBtcEtf ? '₿' : item.isMacro ? '🌐' : item.isAltDefi ? '⚡' : '📰';
    const srcLabel = String(item.source || 'TRADEMASTER NEWS').toUpperCase().slice(0, 22);
    const chartPath = isBull
      ? 'M20 265 L110 235 L185 245 L265 185 L345 198 L445 125 L535 135 L620 75'
      : isBear
      ? 'M20 110 L110 135 L185 125 L265 185 L345 170 L445 235 L535 220 L620 268'
      : 'M20 205 L110 175 L195 215 L285 155 L370 195 L465 145 L550 170 L620 138';

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.38"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#g)"/>
      <g stroke="rgba(255,255,255,0.07)" stroke-width="1">
        <line x1="0" y1="72" x2="640" y2="72"/>
        <line x1="0" y1="144" x2="640" y2="144"/>
        <line x1="0" y1="216" x2="640" y2="216"/>
        <line x1="0" y1="288" x2="640" y2="288"/>
        <line x1="160" y1="0" x2="160" y2="360"/>
        <line x1="320" y1="0" x2="320" y2="360"/>
        <line x1="480" y1="0" x2="480" y2="360"/>
      </g>
      <circle cx="510" cy="95" r="110" fill="${accent}" opacity="0.16"/>
      <circle cx="130" cy="285" r="95" fill="${glow}" opacity="0.12"/>
      <path d="${chartPath} L620 360 L20 360 Z" fill="url(#area)"/>
      <path d="${chartPath}" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="620" cy="${isBull ? 75 : isBear ? 268 : 138}" r="7" fill="#ffffff" stroke="${accent}" stroke-width="4"/>
      <rect x="28" y="26" width="166" height="34" rx="17" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.28)"/>
      <text x="111" y="48" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="14" font-weight="700">${badge}</text>
      <circle cx="540" cy="180" r="54" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
      <text x="540" y="198" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="46" font-weight="800">${emblem}</text>
      <text x="30" y="328" fill="rgba(255,255,255,0.82)" font-family="Arial,sans-serif" font-size="15" font-weight="700" letter-spacing="1.2">${srcLabel} · TRADEMASTER MEDIA</text>
    </svg>`;

    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function getFearGreedIndo(val) {
    const v = Number(val);
    if (v <= 24) return { label: 'Ketakutan Ekstrem', badge: 'tm-badge-bear', tip: 'Zona ketakutan tinggi — sering jadi area cicil beli (DCA) contrarian.' };
    if (v <= 44) return { label: 'Ketakutan (Fear)', badge: 'tm-badge-warn', tip: 'Pasar masih waspada — cocok pantau konfirmasi support.' };
    if (v <= 55) return { label: 'Netral (Seimbang)', badge: 'tm-badge-info', tip: 'Sentimen seimbang — tunggu katalis makro atau breakout volume.' };
    if (v <= 74) return { label: 'Serakah (Greed)', badge: 'tm-badge-bull', tip: 'Momentum bullish kuat — jaga trailing stop, hindari FOMO.' };
    return { label: 'Serakah Ekstrem', badge: 'tm-badge-warn', tip: 'Euforia tinggi — rawan koreksi sehat, amankan profit bertahap.' };
  }

  function getNextMacroCatalyst() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const candidates = [
      {
        name: 'US Non-Farm Payrolls (NFP)',
        shortName: 'US NFP Jobs',
        date: new Date(2026, 11, 4, 20, 30, 0),
        warning: 'Data tenaga kerja AS — rawan lonjakan volatilitas BTC 15 menit pasca rilis.'
      },
      {
        name: 'FOMC Rate Decision & Powell Speech',
        shortName: 'FOMC The Fed',
        date: new Date(2026, 11, 10, 2, 0, 0),
        warning: 'Keputusan suku bunga The Fed (berimpitan dengan New Moon 9 Des) — pemicu volatilitas tertinggi di BTC & DXY.'
      },
      {
        name: 'US CPI Inflation (Nov 2026)',
        shortName: 'US CPI Inflasi',
        date: new Date(2026, 11, 11, 20, 30, 0),
        warning: 'Inflasi lebih rendah dari konsensus = bullish crypto; lebih tinggi = tekanan jual.'
      },
      {
        name: 'US Non-Farm Payrolls (NFP)',
        shortName: 'US NFP Jobs',
        date: new Date(2027, 0, 8, 20, 30, 0),
        warning: 'Data tenaga kerja AS awal tahun — pantau reaksi DXY & US10Y.'
      },
      {
        name: 'US CPI Inflation (Des 2026)',
        shortName: 'US CPI Inflasi',
        date: new Date(2027, 0, 13, 20, 30, 0),
        warning: 'Data inflasi pembuka Q1 2027 — penggerak arah ekspektasi suku bunga Fed.'
      },
      {
        name: 'FOMC Rate Decision (Q1 2027)',
        shortName: 'FOMC The Fed',
        date: new Date(2027, 0, 28, 2, 0, 0),
        warning: 'Rapat perdana FOMC 2027 — pemicu volatilitas tajam di BTC & pasar obligasi.'
      }
    ];

    for (let offset = 3; offset <= 5; offset++) {
      const targetMonth = m + offset;
      const year = y + Math.floor(targetMonth / 12);
      const month = targetMonth % 12;

      const firstDay = new Date(year, month, 1);
      const firstFriDate = 1 + ((5 - firstDay.getDay() + 7) % 7);
      candidates.push({
        name: 'US Non-Farm Payrolls (NFP)',
        shortName: 'US NFP Jobs',
        date: new Date(year, month, firstFriDate, 19, 30, 0),
        warning: 'Data tenaga kerja AS — rawan lonjakan volatilitas BTC 15 menit pasca rilis.'
      });

      let cpiDay = 13;
      const cpiTest = new Date(year, month, cpiDay);
      if (cpiTest.getDay() === 0) cpiDay = 14;
      if (cpiTest.getDay() === 6) cpiDay = 12;
      candidates.push({
        name: 'US CPI Inflation (YoY / Core)',
        shortName: 'US CPI Inflasi',
        date: new Date(year, month, cpiDay, 19, 30, 0),
        warning: 'Inflasi lebih rendah dari konsensus = bullish crypto; lebih tinggi = tekanan jual.'
      });

      if ([0, 2, 4, 5, 6, 8, 10, 11].includes(month)) {
        let fomcDay = 18;
        const fomcTest = new Date(year, month, fomcDay);
        if (fomcTest.getDay() === 0) fomcDay = 19;
        if (fomcTest.getDay() === 6) fomcDay = 17;
        candidates.push({
          name: 'FOMC Rate Decision & Powell Speech',
          shortName: 'FOMC The Fed',
          date: new Date(year, month, fomcDay, 1, 0, 0),
          warning: 'Keputusan suku bunga The Fed — pemicu volatilitas tertinggi di BTC & DXY.'
        });
      }
    }

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const upcoming = candidates
      .filter(ev => ev.date.getTime() >= startOfToday)
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    const nextEv = upcoming[0] || candidates[0];
    const diffDays = Math.max(0, Math.ceil((nextEv.date.getTime() - now.getTime()) / 86400000));
    const dateStr = nextEv.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    const countdown = diffDays === 0 ? 'HARI INI' : `H-${diffDays} Hari`;

    return {
      ...nextEv,
      diffDays,
      countdown,
      dateStr
    };
  }

  function classifyNews(item) {
    const text = `${item.title || ''} ${item.snippet || ''} ${item.categories || ''}`.toLowerCase();

    const isBtcEtf = /(etf|blackrock|ibit|fidelity|fbtc|grayscale|bitcoin|btc|halving|microstrategy|strategy|treasury|institutional)/.test(text);
    const isMacro = /(fed|fomc|powell|cpi|pce|inflation|inflasi|rate|dxy|dollar|yield|treasury|nfp|payroll|m2|liquidity|recession|tariff|geopolit|war|oil|gold|ecb|boj|pboc|gdp|sec|congress|regulation)/.test(text);
    const isAltDefi = /(ethereum|eth|solana|sol|defi|layer-2|l2|arbitrum|base|dex|tvl|staking|altcoin|xrp|sui|avax|meme|stablecoin|nft|web3|ai token)/.test(text);
    const isWatchlistCore = /(bitcoin|\bbtc\b|hyperliquid|\bhype\b|nvidia|\bnvdax\b|\bnvda\b|\bgold\b|\bpaxg\b|\bxaut\b|\bemas\b|\bihsg\b|\bbbca\b|\bbbri\b|\bbmri\b)/.test(text);

    const bullHits = (text.match(/(inflow|surge|rally|bull|soar|approve|approval|cut|easing|expansion|adopt|accumulat|record high|ath|breakout|positive|lift|boost|rebound|institutional|clarity|framework|staking|grow|gain|peak)/g) || []).length;
    const bearHits = (text.match(/(outflow|crash|plunge|dump|bear|hack|exploit|ban|lawsuit|sue|hawkish|hike|recession|liquidat|selloff|sell-off|drop|fall|fear|slump|tariff|sanction|crackdown|warning|risk)/g) || []).length;

    let sentiment = 'VOLATILE';
    let badgeText = '🟡 VOLATILE';
    let badgeClass = 'tm-badge-warn';

    if (bullHits > bearHits) {
      sentiment = 'BULLISH';
      badgeText = '🟢 BULLISH';
      badgeClass = 'tm-badge-bull';
    } else if (bearHits > bullHits) {
      sentiment = 'BEARISH';
      badgeText = '🔴 BEARISH';
      badgeClass = 'tm-badge-bear';
    }

    const isHighImpact = isMacro || /(etf|blackrock|sec|fed|fomc|cpi|nfp|hack|billion|trillion|approval|rate|tariff|liquidation)/.test(text);

    let categoryLabel = '📰 Crypto News';
    if (isBtcEtf) categoryLabel = '₿ BTC & ETF';
    else if (isMacro) categoryLabel = '🌐 Makro & Kebijakan';
    else if (isAltDefi) categoryLabel = '⚡ Altcoin & DeFi';

    let impactId = 'Sentimen pasar bergerak dinamis; perhatikan reaksi harga BTC di area support/resistance harian.';
    if (/(etf|blackrock|ibit|inflow)/.test(text) && sentiment === 'BULLISH') {
      impactId = 'Aliran dana institusi masuk ke Spot ETF memperketat suplai BTC di bursa — mendukung tren naik.';
    } else if (/(etf|outflow)/.test(text) && sentiment === 'BEARISH') {
      impactId = 'Arus keluar dana Spot ETF menekan harga jangka pendek — pantau area support BTC sebelum entry.';
    } else if (/(fed|fomc|powell|rate|cpi|pce|inflation)/.test(text)) {
      impactId = sentiment === 'BULLISH'
        ? 'Ekspektasi pelonggaran suku bunga The Fed mendorong likuiditas masuk ke aset berisiko seperti Crypto.'
        : sentiment === 'BEARISH'
        ? 'Inflasi membandel atau nada hawkish The Fed menahan pemangkasan bunga — rawan koreksi BTC & altcoin.'
        : 'Pasar menunggu kepastian data inflasi/The Fed — siap-siap volatilitas dua arah (wick panjang) di BTC.';
    } else if (/(dxy|dollar|yield|treasury)/.test(text)) {
      impactId = sentiment === 'BULLISH'
        ? 'Pelemahan Dolar AS (DXY) & turunnya yield obligasi melonggarkan tekanan makro — angin segar bagi BTC.'
        : 'Penguatan DXY dan kenaikan yield US10Y menyedot likuiditas dari pasar kripto jangka pendek.';
    } else if (/(m2|liquidity|pboc|ecb|central bank)/.test(text)) {
      impactId = 'Ekspansi likuiditas global (M2) secara historis berkorelasi kuat dengan reli Bitcoin dalam 6–12 minggu.';
    } else if (/(sec|congress|regulat|stablecoin|framework|bank)/.test(text)) {
      impactId = sentiment === 'BEARISH'
        ? 'Ketidakpastian regulasi memicu kehati-hatian investor ritel & institusi pada altcoin tertentu.'
        : 'Kejelasan regulasi & aturan stablecoin membuka pintu masuk dana perbankan dan institusi ke ekosistem kripto.';
    } else if (/(hack|exploit|liquidat|open interest|nfp)/.test(text)) {
      impactId = 'Risiko likuidasi leverage dan fluktuasi tajam meningkat — kurangi leverage dan pasang Stop Loss disiplin.';
    } else if (/(ethereum|solana|defi|layer-2|tvl|staking)/.test(text)) {
      impactId = 'Kenaikan aktivitas on-chain & TVL ekosistem L1/L2 menandakan rotasi modal mulai melirik altcoin berkualitas.';
    } else if (/(geopolit|war|tariff|gold|safe-haven|debt)/.test(text)) {
      impactId = 'Ketegangan geopolitik sering memicu panik sesaat, namun jangka menengah memperkuat narasi BTC & Emas sebagai lindung nilai.';
    } else if (sentiment === 'BULLISH') {
      impactId = 'Katalis positif ini memperkuat minat beli dan kepercayaan pasar pada Bitcoin serta altcoin utama.';
    } else if (sentiment === 'BEARISH') {
      impactId = 'Berita negatif berpotensi memicu aksi ambil untung sesaat — disiplin jaga manajemen risiko.';
    }

    const enriched = {
      ...item,
      sentiment,
      badgeText,
      badgeClass,
      isHighImpact,
      isBtcEtf,
      isMacro,
      isAltDefi,
      isWatchlistCore,
      categoryLabel,
      impactId
    };
    enriched.fallbackImage = buildEditorialCoverSvg(enriched);
    enriched.resolvedImage = (item.image && /^https?:\/\//i.test(item.image)) ? item.image : enriched.fallbackImage;
    return enriched;
  }

  function renderKPIs() {
    const el = document.getElementById('macro-news-kpis');
    if (!el) return;

    const isUp = state.btcChange >= 0;
    const btcPriceStr = '$' + Math.round(state.btcPrice).toLocaleString('en-US');
    const btcChangeStr = `${isUp ? '+' : ''}${state.btcChange.toFixed(2)}%`;
    const fng = getFearGreedIndo(state.fngValue);
    const fngPct = Math.max(2, Math.min(98, Number(state.fngValue) || 50));
    const catalyst = getNextMacroCatalyst();

    el.innerHTML = `
      <div class="card news-kpi-compact">
        <div class="news-kpi-head">
          <span class="kpi-label">₿ Bitcoin Live</span>
          <span class="tm-badge ${isUp ? 'tm-badge-bull' : 'tm-badge-bear'}">${isUp ? '▲' : '▼'} ${btcChangeStr}</span>
        </div>
        <div>
          <div class="kpi-value">${btcPriceStr}</div>
          <div class="news-kpi-foot">
            <span>Dom: <b>${Number(state.btcDom).toFixed(1)}%</b></span>
            <span>${escapeHtml(state.priceSource)}</span>
          </div>
        </div>
      </div>

      <div class="card news-kpi-compact">
        <div class="news-kpi-head">
          <span class="kpi-label">🌡️ Fear & Greed</span>
          <span class="tm-badge ${fng.badge}">${fng.label}</span>
        </div>
        <div>
          <div style="display:flex; align-items:baseline; gap:6px;">
            <span class="kpi-value">${state.fngValue}</span>
            <span style="font-size:0.74rem; color:var(--text-muted); font-weight:600;">/ 100 ${state.fngLive ? '(Live)' : '(Est.)'}</span>
          </div>
          <div class="fng-gauge-wrap" title="Fear & Greed Index: ${state.fngValue}/100">
            <div class="fng-gauge-track">
              <div class="fng-gauge-marker" style="left: ${fngPct}%;"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="card news-kpi-compact">
        <div class="news-kpi-head">
          <span class="kpi-label">💧 Likuiditas Global</span>
          <span class="tm-badge ${state.regimeBadgeClass}">${state.regimeLabel}</span>
        </div>
        <div>
          <div class="kpi-value" style="font-size:1.25rem;">Fed ${state.fedRate}</div>
          <div class="news-kpi-foot">
            <span>DXY: <b>${state.dxyEst}</b></span>
            <span>US10Y: <b>${state.us10yEst}</b></span>
          </div>
        </div>
      </div>

      <div class="card news-kpi-compact">
        <div class="news-kpi-head">
          <span class="kpi-label">📅 Katalis Terdekat</span>
          <span class="tm-badge tm-badge-warn">⚡ ${catalyst.countdown}</span>
        </div>
        <div>
          <div style="font-family:var(--font-header); font-size:1rem; font-weight:800; color:var(--text-main); line-height:1.25;">${catalyst.shortName}</div>
          <div class="news-kpi-foot">
            <span>${catalyst.dateStr}</span>
            <span style="color:#b45309; font-weight:700;">Volatil</span>
          </div>
        </div>
      </div>
    `;
  }

  function getFilteredNews() {
    const sourceList = (cachedNews && cachedNews.length > 0) ? cachedNews : CURATED_FALLBACK_NEWS;
    const classified = sourceList.map(classifyNews);

    return classified.filter(item => {
      if (activeFilter === 'WATCHLIST') return item.isWatchlistCore;
      if (activeFilter === 'HIGH') return item.isHighImpact;
      if (activeFilter === 'BTC_ETF') return item.isBtcEtf;
      if (activeFilter === 'MACRO') return item.isMacro;
      if (activeFilter === 'ALT_DEFI') return item.isAltDefi;
      return true;
    });
  }

  function formatMiniPrice(val) {
    if (!isFinite(val) || val <= 0) return '$0';
    return val >= 1000
      ? '$' + Math.round(val).toLocaleString('en-US')
      : '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function renderHeroAndNews() {
    const heroEl = document.getElementById('macro-news-hero');
    const feedEl = document.getElementById('macro-news-feed');
    if (!feedEl) return;

    const filtered = getFilteredNews();

    if (filtered.length === 0) {
      if (heroEl) heroEl.innerHTML = '';
      feedEl.innerHTML = `
        <div class="card" style="grid-column: 1 / -1; text-align:center; padding:32px 20px; color:var(--text-muted);">
          <div style="font-size:1.5rem; margin-bottom:6px;">📰</div>
          <div style="font-weight:700; color:var(--text-main); margin-bottom:4px;">Belum ada berita pada filter ini</div>
          <div style="font-size:0.82rem;">Klik filter <b>Semua Berita</b> untuk melihat seluruh headline kripto & makro terbaru.</div>
        </div>
      `;
      return;
    }

    const showHero = filtered.length >= 2;
    const lead = showHero ? filtered[0] : null;
    const sideItems = showHero ? filtered.slice(1, 4) : [];
    const gridItems = showHero ? filtered.slice(4, 16) : filtered.slice(0, 12);

    if (heroEl && lead) {
      const miniCoins = [
        { sym: 'BTC', name: 'Bitcoin', price: state.btcPrice, chg: state.btcChange },
        { sym: 'ETH', name: 'Ethereum', price: state.ethPrice, chg: state.ethChange },
        { sym: 'SOL', name: 'Solana', price: state.solPrice, chg: state.solChange }
      ];

      heroEl.innerHTML = `
        <div class="news-hero-grid">
          <!-- Featured Lead Story (Blockchain.news Style Hero) -->
          <article class="card news-hero-card">
            <a href="${escapeHtml(lead.link || '#')}" target="_blank" rel="noopener noreferrer" class="news-hero-img-wrap">
              <img
                src="${escapeHtml(lead.resolvedImage)}"
                data-fallback="${escapeHtml(lead.fallbackImage)}"
                onerror="this.onerror=null;this.src=this.dataset.fallback;"
                alt="${escapeHtml(lead.title)}"
                class="news-hero-img"
                loading="eager"
                referrerpolicy="no-referrer"
              />
              <div class="news-hero-overlay-badges">
                <span class="tm-badge tm-badge-info" style="background:rgba(255,255,255,0.95);">${lead.categoryLabel}</span>
                <span class="tm-badge ${lead.badgeClass}" style="background:rgba(255,255,255,0.95);">${lead.badgeText}</span>
              </div>
              <span class="news-hero-featured-pill">🔥 HEADLINE UTAMA</span>
            </a>

            <div class="news-hero-body">
              <div class="news-card-meta">
                <span class="news-source-tag">${escapeHtml(lead.source || 'Crypto News')}</span>
                <span>•</span>
                <span>${escapeHtml(lead.pubDate || '')}</span>
                ${lead.isHighImpact ? '<span class="tm-badge tm-badge-warn" style="margin-left:auto;">⚡ HIGH IMPACT</span>' : ''}
              </div>

              <a href="${escapeHtml(lead.link || '#')}" target="_blank" rel="noopener noreferrer" class="news-hero-title">
                ${escapeHtml(lead.title)}
              </a>

              ${lead.snippet ? `<p class="news-hero-snippet">${escapeHtml(lead.snippet)}${lead.snippet.length >= 175 ? '...' : ''}</p>` : ''}

              <div class="news-impact-strip">
                <b>💡 Dampak ke Crypto:</b> ${escapeHtml(lead.impactId)}
              </div>

              <div class="news-hero-footer">
                <a href="${escapeHtml(lead.link || '#')}" target="_blank" rel="noopener noreferrer" class="tm-pill-btn active" style="text-decoration:none; height:32px; font-size:0.75rem;">
                  Baca Selengkapnya ↗
                </a>
                <button type="button" class="tm-pill-btn" style="height:32px; font-size:0.74rem;" onclick="navigateTo('contrarian')">
                  🎯 Cek Setup Harga
                </button>
              </div>
            </div>
          </article>

          <!-- Right Sidebar: Top 3 Visual Headlines + Live Market Pulse -->
          <div class="news-hero-sidebar">
            <div class="card news-side-panel">
              <div class="news-side-header">
                <span style="font-weight:800; font-size:0.92rem; color:var(--text-main);">⚡ Berita Pilihan Terbaru</span>
                <span style="font-size:0.7rem; font-weight:700; color:var(--primary);">LIVE FEED</span>
              </div>
              <div class="news-side-list">
                ${sideItems.map(item => `
                  <a href="${escapeHtml(item.link || '#')}" target="_blank" rel="noopener noreferrer" class="news-side-item">
                    <div class="news-side-thumb-wrap">
                      <img
                        src="${escapeHtml(item.resolvedImage)}"
                        data-fallback="${escapeHtml(item.fallbackImage)}"
                        onerror="this.onerror=null;this.src=this.dataset.fallback;"
                        alt="${escapeHtml(item.title)}"
                        class="news-side-thumb"
                        loading="lazy"
                        referrerpolicy="no-referrer"
                      />
                    </div>
                    <div class="news-side-info">
                      <div class="news-side-top">
                        <span class="tm-badge ${item.badgeClass}" style="padding:2px 7px; font-size:0.62rem;">${item.badgeText}</span>
                        <span class="news-side-time">${escapeHtml(item.source || '')}</span>
                      </div>
                      <div class="news-side-title">${escapeHtml(item.title)}</div>
                      <div class="news-side-impact">${escapeHtml(item.impactId)}</div>
                    </div>
                  </a>
                `).join('')}
              </div>
            </div>

            <!-- Live Market Watch Strip (Blockchain.news Sidebar Style) -->
            <div class="card news-market-mini">
              <div class="news-side-header" style="margin-bottom:10px;">
                <span style="font-weight:800; font-size:0.88rem; color:var(--text-main);">📈 Live Market Watch (OKX/HL)</span>
                <button type="button" onclick="navigateTo('contrarian')" style="background:none; border:none; color:var(--primary); font-size:0.72rem; font-weight:800; cursor:pointer;">Crypto Analysis →</button>
              </div>
              <div class="news-mini-coins">
                ${miniCoins.map(c => {
                  const up = c.chg >= 0;
                  return `
                    <div class="news-mini-coin-row" onclick="navigateTo('contrarian')">
                      <div style="display:flex; align-items:center; gap:8px;">
                        <span class="news-coin-badge">${c.sym}</span>
                        <div>
                          <div style="font-weight:800; font-size:0.8rem; color:var(--text-main);">${c.sym}/USDT</div>
                          <div style="font-size:0.68rem; color:var(--text-muted);">${c.name}</div>
                        </div>
                      </div>
                      <div style="text-align:right; font-variant-numeric:tabular-nums;">
                        <div style="font-weight:800; font-size:0.82rem; color:var(--text-main);">${formatMiniPrice(c.price)}</div>
                        <div style="font-size:0.68rem; font-weight:800; color:${up ? 'var(--success)' : 'var(--danger)'};">${up ? '▲ +' : '▼ '}${c.chg.toFixed(2)}%</div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (heroEl) {
      heroEl.innerHTML = '';
    }

    const cardsToShow = gridItems.length > 0 ? gridItems : filtered;
    feedEl.innerHTML = cardsToShow.map(item => `
      <article class="card news-media-card">
        <a href="${escapeHtml(item.link || '#')}" target="_blank" rel="noopener noreferrer" class="news-card-thumb-wrap">
          <img
            src="${escapeHtml(item.resolvedImage)}"
            data-fallback="${escapeHtml(item.fallbackImage)}"
            onerror="this.onerror=null;this.src=this.dataset.fallback;"
            alt="${escapeHtml(item.title)}"
            class="news-card-thumb"
            loading="lazy"
            referrerpolicy="no-referrer"
          />
          <div class="news-card-thumb-badges">
            <span class="tm-badge ${item.badgeClass}" style="background:rgba(255,255,255,0.95);">${item.badgeText}</span>
            ${item.isHighImpact ? '<span class="tm-badge tm-badge-info" style="background:rgba(255,255,255,0.95);">⚡ HIGH</span>' : ''}
          </div>
        </a>

        <div class="news-card-body">
          <div class="news-card-meta">
            <span class="news-source-tag">${escapeHtml(item.source || 'Crypto News')}</span>
            <span>•</span>
            <span>${escapeHtml(item.pubDate || '')}</span>
          </div>

          <a href="${escapeHtml(item.link || '#')}" target="_blank" rel="noopener noreferrer" class="news-card-title">
            ${escapeHtml(item.title)}
          </a>

          ${item.snippet ? `<p class="news-card-snippet">${escapeHtml(item.snippet)}${item.snippet.length >= 175 ? '...' : ''}</p>` : ''}

          <div class="news-impact-strip">
            <b>💡 Dampak:</b> ${escapeHtml(item.impactId)}
          </div>
        </div>
      </article>
    `).join('');
  }

  function renderDrivers() {
    const el = document.getElementById('macro-news-drivers');
    if (!el) return;

    const drivers = [
      {
        icon: '🏛️',
        title: 'Suku Bunga The Fed & Inflasi AS (CPI / PCE)',
        badge: 'HAWKISH WATCH',
        badgeClass: 'tm-badge-warn',
        metrics: 'Fed Funds Rate: 3.75%–4.00%  •  Rapat FOMC: 9–10 Des 2026',
        summary: 'Kebijakan suku bunga bank sentral AS menentukan biaya modal global dan selera risiko institusi.',
        causeEffect: 'Jika inflasi AS (CPI/PCE) kembali melandai dan Fed menahan suku bunga di 3.75%–4.00% → likuiditas berpeluang kembali ke Bitcoin & Altcoin (Bullish). Sebaliknya, kenaikan +25 bps atau nada hawkish di FOMC 9–10 Des bisa memicu tes ulang support bawah.'
      },
      {
        icon: '💵',
        title: 'Indeks Dolar AS (DXY) & Yield Obligasi US10Y',
        badge: 'KORELASI TERBALIK',
        badgeClass: 'tm-badge-info',
        metrics: 'DXY Est: ~103.7  •  US10Y Yield: ~4.93%',
        summary: 'Dolar AS dan imbal hasil obligasi AS yang tinggi menyedot likuiditas global, sedangkan pelemahan DXY/US10Y membuka ruang reli aset berisiko.',
        causeEffect: 'Yield US10Y di ~4.93% & DXY ~103.7 menjadi penahan jangka pendek bagi kripto. Begitu US10Y turun di bawah 4.6% dan DXY melemah di bawah 102 → modal kembali mengalir deras ke BTC, ETH, dan SOL.'
      },
      {
        icon: '🌊',
        title: 'Likuiditas Global (M2) & Arus Spot BTC/ETH ETF',
        badge: 'BULLISH STRUCTURAL',
        badgeClass: 'tm-badge-bull',
        metrics: 'Global M2: Ekspansi Bertahap  •  Spot ETF: Akumulasi Institusi',
        summary: 'Suplai uang global (M2) dan arus masuk bersih Spot ETF (BlackRock IBIT, Fidelity FBTC) adalah mesin utama tren jangka menengah.',
        causeEffect: 'Likuiditas M2 naik + Net Inflow Spot ETF positif berturut-turut → suplai BTC di bursa menipis dan memicu tren naik berkelanjutan. Outflow ETF beruntun biasanya menandai fase konsolidasi sehat.'
      },
      {
        icon: '🌍',
        title: 'Geopolitik & Regulasi Kripto Global',
        badge: 'EVENT-DRIVEN',
        badgeClass: 'tm-badge-warn',
        metrics: 'Fokus: Tarif Dagang, Konflik Regional & RUU Stablecoin AS',
        summary: 'Berita perang tarif, konflik geopolitik, atau kebijakan SEC/Kongres AS sering memicu reaksi harga instan.',
        causeEffect: 'Kejutan geopolitik negatif → sering memicu aksi jual panik sesaat (flash dip), lalu BTC & Emas dicari sebagai aset lindung nilai. Kepastian regulasi & adopsi perbankan menjadi bahan bakar reli jangka panjang.'
      }
    ];

    el.innerHTML = drivers.map(d => `
      <div class="card" style="display:flex; flex-direction:column; gap:12px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:1.35rem; line-height:1;">${d.icon}</span>
            <h3 style="font-size:0.98rem; font-weight:800; color:var(--text-main); margin:0; line-height:1.3;">${d.title}</h3>
          </div>
          <span class="tm-badge ${d.badgeClass}">${d.badge}</span>
        </div>
        <div style="font-size:0.75rem; font-weight:700; color:#475569; background:#f8fafc; border:1px solid var(--card-border); border-radius:8px; padding:7px 10px;">
          ${d.metrics}
        </div>
        <p style="font-size:0.83rem; color:var(--text-muted); line-height:1.5; margin:0;">
          ${d.summary}
        </p>
        <div style="background:#f8fafc; border-left:3px solid var(--primary); border-radius:0 10px 10px 0; padding:10px 12px; font-size:0.8rem; line-height:1.5; color:#1e293b;">
          <div style="font-size:0.68rem; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:var(--primary); margin-bottom:3px;">Sebab → Akibat ke Harga Crypto</div>
          ${d.causeEffect}
        </div>
      </div>
    `).join('');
  }

  function updateTimestamp(label) {
    const tsEl = document.getElementById('macro-news-updated');
    if (tsEl) {
      const nowStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      tsEl.textContent = label || `Update: ${nowStr} WIB`;
    }
  }

  function syncFilterButtons() {
    document.querySelectorAll('#macro-news-filters .tm-pill-btn').forEach(btn => {
      const key = btn.getAttribute('data-filter');
      btn.classList.toggle('active', key === activeFilter);
    });
  }

  function setFilter(filterKey) {
    activeFilter = filterKey || 'ALL';
    syncFilterButtons();
    renderHeroAndNews();
  }

  function formatCorePrice(val) {
    if (!isFinite(val) || val <= 0) return '—';
    if (val >= 1000) return '$' + Math.round(val).toLocaleString('en-US');
    if (val >= 10) return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 4 });
  }

  function buildMiniSparklineSvg(points, isUp) {
    if (!Array.isArray(points) || points.length < 2) {
      return '<svg width="54" height="18" viewBox="0 0 54 18" aria-hidden="true"><line x1="2" y1="9" x2="52" y2="9" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="2 2"/></svg>';
    }
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    const w = 54;
    const h = 18;
    const pad = 2.5;
    const coords = points.map((v, i) => {
      const x = pad + (i / (points.length - 1)) * (w - pad * 2);
      const y = (h - pad) - ((v - min) / range) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const last = coords[coords.length - 1].split(',');
    const stroke = isUp ? '#059669' : '#e11d48';
    return `<svg width="54" height="18" viewBox="0 0 54 18" aria-hidden="true"><polyline fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${coords.join(' ')}"/><circle cx="${last[0]}" cy="${last[1]}" r="2.2" fill="${stroke}"/></svg>`;
  }

  function renderCore4RelativeStrengthAll() {
    ['macro-news-core4-rs', 'contrarian-core4-rs'].forEach(id => {
      const el = document.getElementById(id);
      if (el) renderCore4RelativeStrengthInto(el);
    });
  }

  function renderCore4RelativeStrengthInto(el) {
    if (!el) return;
    const fmtPct = (v) => `${v >= 0 ? '+' : ''}${Number(v || 0).toFixed(1)}%`;

    if (!core4RsData || !Array.isArray(core4RsData.items)) {
      const placeholders = [
        { sym: 'BTC', icon: '₿', label: 'BTC' },
        { sym: 'HYPE', icon: '⚡', label: 'HYPE' },
        { sym: 'NVDAX', icon: '🟢', label: 'NVDAX' },
        { sym: 'PAXG', icon: '🥇', label: 'Gold' }
      ];
      el.innerHTML = `
        <div class="card tm-rs-card">
          <div class="tm-rs-head">
            <div>
              <h3 class="tm-rs-title">🏆 Kekuatan Relatif 7 Hari — 4 Aset Inti (Relative Strength)</h3>
              <p class="tm-rs-sub">Menghitung perbandingan performa 7 hari live (OKX / Hyperliquid)...</p>
            </div>
          </div>
          <div class="tm-rs-grid">
            ${placeholders.map((p, i) => `
              <div class="tm-rs-tile">
                <div class="tm-rs-tile-top">
                  <span class="tm-rs-rank">#${i + 1}</span>
                  <span class="tm-rs-asset">${p.icon} ${p.label}</span>
                </div>
                <div class="tm-rs-metric" style="color: var(--text-muted);">Memuat...</div>
                <div class="tm-rs-bar-track"><div class="tm-rs-bar-fill" style="width: 35%; background: #cbd5e1;"></div></div>
                <div class="tm-rs-tile-foot"><span>7H Candle Live</span><span>—</span></div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      return;
    }

    const data = core4RsData;
    const isVsBtc = core4RsMode === 'VS_BTC';
    const items = data.items;
    const leader = data.leader || items[0];

    el.innerHTML = `
      <div class="card tm-rs-card">
        <div class="tm-rs-head">
          <div style="min-width: 0;">
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <h3 class="tm-rs-title">🏆 Kekuatan Relatif 7 Hari — 4 Aset Inti</h3>
              <span class="tm-badge ${leader.ret7d >= 0 ? 'tm-badge-bull' : 'tm-badge-warn'}" style="font-size: 0.68rem;">
                👑 Leader: ${escapeHtml(leader.shortLabel)} (${fmtPct(leader.ret7d)})
              </span>
              <span class="tm-badge ${data.isLive ? 'tm-badge-info' : 'tm-badge-warn'}" style="font-size: 0.65rem;">
                ${data.isLive ? 'LIVE OKX/HL' : 'ESTIMASI'}
              </span>
            </div>
            <p class="tm-rs-sub">
              Perbandingan kinerja 7 hari antar <b>BTC, HYPE, NVDAX &amp; Gold (PAXG)</b> untuk melihat pemimpin tren minggu ini.
            </p>
          </div>
          <div class="tm-rs-controls">
            <button type="button" onclick="TradeMasterMacroNews.setCore4RsMode('RET7D')" class="tm-pill-btn ${!isVsBtc ? 'active' : ''}" style="height: 29px; font-size: 0.71rem; padding: 0 10px;">
              📊 % 7 Hari
            </button>
            <button type="button" onclick="TradeMasterMacroNews.setCore4RsMode('VS_BTC')" class="tm-pill-btn ${isVsBtc ? 'active' : ''}" style="height: 29px; font-size: 0.71rem; padding: 0 10px;">
              ⚖️ vs BTC
            </button>
            <button type="button" onclick="TradeMasterMacroNews.refreshCore4RS(true)" ${core4RsLoading ? 'disabled' : ''} class="tm-pill-btn" style="height: 29px; font-size: 0.71rem; padding: 0 10px;">
              ${core4RsLoading ? '⏳...' : '🔄 Refresh'}
            </button>
          </div>
        </div>

        <div class="tm-rs-grid">
          ${items.map((item) => {
            const isLeader = item.rank === 1;
            const isBtc = item.sym === 'BTC';
            const mainVal = isVsBtc ? item.rsVsBtc : item.ret7d;
            const isPos = mainVal >= 0;
            const mainStr = (isVsBtc && isBtc) ? 'Jangkar 0.0%' : fmtPct(mainVal);
            const mainColor = (isVsBtc && isBtc)
              ? '#4338ca'
              : (isPos ? '#047857' : '#be123c');

            const barFillColor = (isVsBtc && isBtc)
              ? '#6366f1'
              : (isPos
                  ? (isLeader ? 'linear-gradient(90deg, #10b981, #059669)' : '#10b981')
                  : '#f43f5e');

            const barWidth = isVsBtc
              ? (isBtc ? 50 : Math.max(16, Math.min(100, Math.round(50 + item.rsVsBtc * 2.5))))
              : item.barPct;

            return `
              <div class="tm-rs-tile ${isLeader ? 'is-leader' : ''}" onclick="TradeMasterMacroNews.inspectCoreAsset('${item.sym}')" title="Ketuk untuk cek setup PRZ ${escapeHtml(item.label)}">
                <div class="tm-rs-tile-top">
                  <div style="display: flex; align-items: center; gap: 5px; min-width: 0;">
                    <span class="tm-rs-rank ${isLeader ? 'is-leader' : ''}">#${item.rank}${isLeader ? ' 👑' : ''}</span>
                    <span class="tm-rs-asset" style="color: ${item.accent};">${item.icon} ${escapeHtml(item.shortLabel)}</span>
                  </div>
                  ${buildMiniSparklineSvg(item.sparkline, item.ret7d >= 0)}
                </div>

                <div class="tm-rs-metric-row">
                  <span class="tm-rs-metric" style="color: ${mainColor};">${mainStr}</span>
                  <span class="tm-rs-spot">${formatCorePrice(item.price)}</span>
                </div>

                <div class="tm-rs-bar-track" aria-label="Skor Relative Strength ${item.barPct}%">
                  <div class="tm-rs-bar-fill" style="width: ${barWidth}%; background: ${barFillColor};"></div>
                </div>

                <div class="tm-rs-tile-foot">
                  <span>${isVsBtc
                    ? `7H: <b style="color:${item.ret7d >= 0 ? '#047857' : '#be123c'};">${fmtPct(item.ret7d)}</b>`
                    : (isBtc ? '<b style="color:#4338ca;">Benchmark</b>' : `vs BTC: <b style="color:${item.rsVsBtc >= 0 ? '#047857' : '#be123c'};">${fmtPct(item.rsVsBtc)}</b>`)}</span>
                  <span>24J: <b style="color:${item.chg24h >= 0 ? '#047857' : '#be123c'};">${fmtPct(item.chg24h)}</b></span>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="tm-rs-insight">
          <div style="min-width: 0; flex: 1;">
            <b>📌 Tren Minggu Ini:</b> ${escapeHtml(data.summaryText)}
          </div>
          <div class="tm-rs-insight-meta">
            <span>Spread 7H: <b>${data.spread7d.toFixed(1)}%</b></span>
            <span>•</span>
            <span>${escapeHtml(data.updatedAt)}</span>
          </div>
        </div>
      </div>
    `;
  }

  function setCore4RsMode(mode) {
    core4RsMode = mode === 'VS_BTC' ? 'VS_BTC' : 'RET7D';
    renderCore4RelativeStrengthAll();
  }

  function inspectCoreAsset(sym) {
    const clean = String(sym || 'BTC').toUpperCase();
    window.__tmPendingContrarianFocus = clean;
    const contrarianPage = document.getElementById('page-contrarian');
    if (contrarianPage && contrarianPage.classList.contains('active')) {
      if (window.TradeMasterContrarian && typeof window.TradeMasterContrarian.focusSymbol === 'function') {
        window.TradeMasterContrarian.focusSymbol(clean);
      }
      return;
    }
    if (typeof window.navigateTo === 'function') {
      window.navigateTo('contrarian');
      setTimeout(() => {
        if (window.TradeMasterContrarian && typeof window.TradeMasterContrarian.focusSymbol === 'function') {
          window.TradeMasterContrarian.focusSymbol(clean);
        }
      }, 220);
    }
  }

  async function refreshCore4RS(forceFresh = false) {
    if (!window.TradeMasterAPI || typeof window.TradeMasterAPI.getCore4RelativeStrength7D !== 'function') {
      renderCore4RelativeStrengthAll();
      return null;
    }
    core4RsLoading = true;
    renderCore4RelativeStrengthAll();
    try {
      core4RsData = await window.TradeMasterAPI.getCore4RelativeStrength7D(forceFresh);
      return core4RsData;
    } catch (err) {
      console.warn('Core 4 RS 7D error:', err);
      return core4RsData;
    } finally {
      core4RsLoading = false;
      renderCore4RelativeStrengthAll();
    }
  }

  async function refresh() {
    // 0ms instant render first so page is never blank
    renderKPIs();
    renderCore4RelativeStrengthAll();
    syncFilterButtons();
    renderHeroAndNews();
    renderDrivers();

    if (!window.TradeMasterAPI) return;

    const btn = document.getElementById('btn-refresh-macro-news');
    if (btn) btn.style.opacity = '0.7';

    try {
      const [tickersRes, globalRes, fngRes, newsRes] = await Promise.allSettled([
        typeof window.TradeMasterAPI.getCryptoTickers === 'function'
          ? window.TradeMasterAPI.getCryptoTickers(true)
          : Promise.resolve([]),
        typeof window.TradeMasterAPI.getGlobalCryptoStats === 'function'
          ? window.TradeMasterAPI.getGlobalCryptoStats()
          : Promise.resolve(null),
        typeof window.TradeMasterAPI.getFearAndGreed === 'function'
          ? window.TradeMasterAPI.getFearAndGreed()
          : Promise.resolve(null),
        typeof window.TradeMasterAPI.getCryptoNews === 'function'
          ? window.TradeMasterAPI.getCryptoNews(true)
          : (typeof window.TradeMasterAPI.getGlobalNews === 'function'
              ? window.TradeMasterAPI.getGlobalNews(true)
              : Promise.resolve([])),
        refreshCore4RS(false)
      ]);

      if (tickersRes.status === 'fulfilled' && Array.isArray(tickersRes.value)) {
        const btc = tickersRes.value.find(t => t.symbol === 'BTC');
        const eth = tickersRes.value.find(t => t.symbol === 'ETH');
        const sol = tickersRes.value.find(t => t.symbol === 'SOL');
        if (btc && btc.price > 0) {
          state.btcPrice = btc.price;
          state.btcChange = Number(btc.change || 0);
          state.priceSource = btc.source || 'Live Feed';
        }
        if (eth && eth.price > 0) {
          state.ethPrice = eth.price;
          state.ethChange = Number(eth.change || 0);
        }
        if (sol && sol.price > 0) {
          state.solPrice = sol.price;
          state.solChange = Number(sol.change || 0);
        }
      }

      if (globalRes.status === 'fulfilled' && globalRes.value && globalRes.value.btcDominance) {
        state.btcDom = Number(globalRes.value.btcDominance);
      }

      if (fngRes.status === 'fulfilled' && fngRes.value && !isNaN(fngRes.value.value)) {
        state.fngValue = fngRes.value.value;
        state.fngRaw = fngRes.value.classification || 'Neutral';
        state.fngLive = true;
      }

      if (state.fngValue >= 58 && state.btcChange >= 0) {
        state.regimeLabel = 'RISK-ON AKTIF';
        state.regimeBadgeClass = 'tm-badge-bull';
      } else if (state.fngValue <= 30 && state.btcChange < -2) {
        state.regimeLabel = 'RISK-OFF / DEFENSIF';
        state.regimeBadgeClass = 'tm-badge-bear';
      } else {
        state.regimeLabel = 'TRANSISI → RISK-ON';
        state.regimeBadgeClass = 'tm-badge-info';
      }

      if (newsRes.status === 'fulfilled' && Array.isArray(newsRes.value) && newsRes.value.length > 0) {
        cachedNews = newsRes.value;
      } else if (cachedNews.length === 0) {
        cachedNews = CURATED_FALLBACK_NEWS;
      }

      renderKPIs();
      renderHeroAndNews();
      updateTimestamp();
    } catch (err) {
      console.warn('TradeMasterMacroNews live sync error:', err);
      updateTimestamp('Mode Fallback Aktif');
    } finally {
      if (btn) btn.style.opacity = '1';
    }
  }

  return {
    refresh,
    setFilter,
    refreshCore4RS,
    setCore4RsMode,
    inspectCoreAsset,
    renderCore4RelativeStrengthAll
  };
})();
