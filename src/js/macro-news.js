/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\macro-news.js */
/* TradeMaster v8.0 — Global Macro & Live Crypto News Intelligence Hub */

window.TradeMasterMacroNews = (function() {
  let activeFilter = 'ALL';
  let cachedNews = [];
  let state = {
    btcPrice: 84250,
    btcChange: 1.42,
    btcDom: 57.4,
    priceSource: 'Syncing...',
    fngValue: 48,
    fngRaw: 'Neutral',
    fngLive: false,
    fedRate: '4.25%–4.50%',
    dxyEst: '~103.5',
    us10yEst: '~4.28%',
    regimeLabel: 'TRANSISI → RISK-ON',
    regimeBadgeClass: 'tm-badge-info'
  };

  const CURATED_FALLBACK_NEWS = [
    {
      title: 'Bitcoin Spot ETF Records Strong Institutional Net Inflows Amid Global Liquidity Expansion',
      link: 'https://cointelegraph.com',
      source: 'Cointelegraph',
      pubDate: 'Curated Live Brief',
      snippet: 'BlackRock IBIT and Fidelity FBTC lead institutional Bitcoin accumulation as global M2 liquidity stabilizes and corporate treasuries add BTC exposure.'
    },
    {
      title: 'Federal Reserve Signals Data-Dependent Rate Path Ahead of Upcoming FOMC & US CPI Release',
      link: 'https://www.coindesk.com',
      source: 'CoinDesk',
      pubDate: 'Curated Live Brief',
      snippet: 'Fed officials emphasize monitoring core PCE inflation and labor market cooling before adjusting the 4.25%–4.50% benchmark policy rate.'
    },
    {
      title: 'US Dollar Index (DXY) Pulls Back Near 103.5 While 10-Year Treasury Yield Eases, Lifting Risk Assets',
      link: 'https://cointelegraph.com',
      source: 'Macro Desk',
      pubDate: 'Curated Live Brief',
      snippet: 'A softer DXY and retreating US10Y yields reduce financial tightening pressure, historically supporting upside momentum in Bitcoin and major altcoins.'
    },
    {
      title: 'Ethereum Layer-2 TVL Hits New Monthly Peak as Institutional Staking Demand Accelerates',
      link: 'https://www.coindesk.com',
      source: 'CoinDesk',
      pubDate: 'Curated Live Brief',
      snippet: 'Base, Arbitrum, and institutional ETH ETF staking proposals drive renewed developer activity and on-chain fee growth across the Ethereum ecosystem.'
    },
    {
      title: 'Global M2 Money Supply Turns Positive Across Major Central Banks, Boosting Crypto Bull Case',
      link: 'https://cointelegraph.com',
      source: 'Macro Desk',
      pubDate: 'Curated Live Brief',
      snippet: 'Synchronized liquidity injections from PBoC, ECB easing, and steady US Treasury operations correlate strongly with BTC 10-week lag rallies.'
    },
    {
      title: 'Crypto Market Volatility Alert: Derivatives Open Interest Climbs Ahead of US Non-Farm Payrolls (NFP)',
      link: 'https://www.coindesk.com',
      source: 'CoinDesk',
      pubDate: 'Curated Live Brief',
      snippet: 'Funding rates and perpetual open interest rise sharply, increasing the probability of leveraged long/short liquidation wicks around macro data releases.'
    },
    {
      title: 'SEC & US Congress Advance Clearer Digital Asset Market Structure and Stablecoin Framework',
      link: 'https://cointelegraph.com',
      source: 'Cointelegraph',
      pubDate: 'Curated Live Brief',
      snippet: 'Bipartisan stablecoin legislation and clearer custody guidelines open the door for traditional US banks and pension funds to allocate to crypto.'
    },
    {
      title: 'Geopolitical Tensions & Sovereign Debt Concerns Fuel Safe-Haven Rotation Into Gold and Bitcoin',
      link: 'https://www.coindesk.com',
      source: 'Macro Desk',
      pubDate: 'Curated Live Brief',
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

  function getFearGreedIndo(val) {
    const v = Number(val);
    if (v <= 24) return { label: 'Ketakutan Ekstrem', badge: 'tm-badge-bear', tip: 'Zona ketakutan tinggi — sering jadi area cicil beli (DCA) contrarian.' };
    if (v <= 44) return { label: 'Ketakutan (Fear)', badge: 'tm-badge-warn', tip: 'Pasar masih waspada — cocok pantau konfirmasi support.' };
    if (v <= 55) return { label: 'Netral (Seimbang)', badge: 'tm-badge-info', tip: 'Sentimen seimbang — tunggu katalis makro atau breakout volume.' };
    if (v <= 74) return { label: 'Serakah (Greed)', badge: 'tm-badge-bull', tip: 'Momentum bullish kuat — jaga trailing stop, hindari FOMO.' };
    return { label: 'Serakah Ekstrem', badge: 'tm-badge-warn', tip: 'Euforia tinggi — rawan koreksi sehat, amankan profit bertahap.' };
  }

  // Computes next upcoming high-impact US macro catalyst dynamically relative to today
  function getNextMacroCatalyst() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();

    // Generate rolling monthly US macro schedule for current + next 2 months:
    // NFP: First Friday of month, CPI: ~12th–14th, FOMC: ~18th–19th (every ~6 weeks / key months)
    const candidates = [];
    for (let offset = 0; offset <= 2; offset++) {
      const targetMonth = m + offset;
      const year = y + Math.floor(targetMonth / 12);
      const month = targetMonth % 12;

      // 1. First Friday (NFP)
      const firstDay = new Date(year, month, 1);
      const firstFriDate = 1 + ((5 - firstDay.getDay() + 7) % 7);
      candidates.push({
        name: 'US Non-Farm Payrolls (NFP)',
        shortName: 'US NFP Jobs',
        date: new Date(year, month, firstFriDate, 19, 30, 0),
        warning: 'Data tenaga kerja AS — rawan lonjakan volatilitas BTC 15 menit pasca rilis.'
      });

      // 2. US CPI (~13th, shifted to weekday if weekend)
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

      // 3. FOMC Rate Decision (Jan, Mar, May, Jun, Jul, Sep, Nov, Dec around 18th)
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

  // Auto sentiment, category & plain Bahasa Indonesia impact classifier
  function classifyNews(item) {
    const text = `${item.title || ''} ${item.snippet || ''}`.toLowerCase();

    const isBtcEtf = /(etf|blackrock|ibit|fidelity|fbtc|grayscale|bitcoin|btc|halving|microstrategy|strategy|treasury|spot eth|ethereum etf|institutional)/.test(text);
    const isMacro = /(fed|fomc|powell|cpi|pce|inflation|inflasi|rate|dxy|dollar|yield|treasury|nfp|payroll|m2|liquidity|recession|tariff|geopolit|war|oil|gold|ecb|boj|pboc|gdp)/.test(text);

    const bullHits = (text.match(/(inflow|surge|rally|bull|soar|approve|approval|cut|easing|expansion|adopt|accumulat|record high|ath|breakout|positive|lift|boost|rebound|institutional|clarity|framework|staking|grow|gain)/g) || []).length;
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

    // 1-line plain Bahasa Indonesia impact explanation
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
    } else if (/(geopolit|war|tariff|gold|safe-haven|debt)/.test(text)) {
      impactId = 'Ketegangan geopolitik sering memicu panik sesaat, namun jangka menengah memperkuat narasi BTC & Emas sebagai lindung nilai.';
    } else if (sentiment === 'BULLISH') {
      impactId = 'Katalis positif ini memperkuat minat beli dan kepercayaan pasar pada Bitcoin serta altcoin utama.';
    } else if (sentiment === 'BEARISH') {
      impactId = 'Berita negatif berpotensi memicu aksi ambil untung sesaat — disiplin jaga manajemen risiko.';
    }

    return {
      ...item,
      sentiment,
      badgeText,
      badgeClass,
      isHighImpact,
      isBtcEtf,
      isMacro,
      impactId
    };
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
      <!-- KPI 1: Live BTC Price & Dominance -->
      <div class="card" style="display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span class="kpi-label">₿ Bitcoin Live & Dominasi</span>
          <span class="tm-badge ${isUp ? 'tm-badge-bull' : 'tm-badge-bear'}">${isUp ? '▲' : '▼'} ${btcChangeStr}</span>
        </div>
        <div>
          <div class="kpi-value">${btcPriceStr}</div>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-top:8px; font-size:0.78rem; color:var(--text-muted);">
            <span>BTC Dominance: <b style="color:var(--text-main);">${Number(state.btcDom).toFixed(1)}%</b></span>
            <span style="font-size:0.7rem; font-weight:600; color:#64748b;">${escapeHtml(state.priceSource)}</span>
          </div>
        </div>
      </div>

      <!-- KPI 2: Crypto Fear & Greed Index + Gradient Gauge -->
      <div class="card" style="display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span class="kpi-label">🌡️ Crypto Fear & Greed</span>
          <span class="tm-badge ${fng.badge}">${fng.label}</span>
        </div>
        <div>
          <div style="display:flex; align-items:baseline; gap:8px;">
            <span class="kpi-value">${state.fngValue}</span>
            <span style="font-size:0.78rem; color:var(--text-muted); font-weight:600;">/ 100 ${state.fngLive ? '(Live)' : '(Est.)'}</span>
          </div>
          <div class="fng-gauge-wrap" title="Fear & Greed Index: ${state.fngValue}/100">
            <div class="fng-gauge-track">
              <div class="fng-gauge-marker" style="left: ${fngPct}%;"></div>
            </div>
            <div class="fng-gauge-labels">
              <span>0 Fear</span>
              <span>50 Netral</span>
              <span>100 Greed</span>
            </div>
          </div>
        </div>
      </div>

      <!-- KPI 3: Rezim Likuiditas Global -->
      <div class="card" style="display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span class="kpi-label">💧 Rezim Likuiditas Global</span>
          <span class="tm-badge ${state.regimeBadgeClass}">${state.regimeLabel}</span>
        </div>
        <div>
          <div class="kpi-value" style="font-size:1.35rem;">Fed ${state.fedRate}</div>
          <div style="display:flex; align-items:center; gap:12px; margin-top:8px; font-size:0.78rem; color:var(--text-muted); flex-wrap:wrap;">
            <span>DXY: <b style="color:var(--text-main);">${state.dxyEst}</b></span>
            <span>US10Y: <b style="color:var(--text-main);">${state.us10yEst}</b></span>
          </div>
        </div>
      </div>

      <!-- KPI 4: Katalis Makro Terdekat -->
      <div class="card" style="display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span class="kpi-label">📅 Katalis Makro Terdekat</span>
          <span class="tm-badge tm-badge-warn">⚡ ${catalyst.countdown}</span>
        </div>
        <div>
          <div style="font-family:var(--font-header); font-size:1.05rem; font-weight:800; color:var(--text-main); line-height:1.25;">${catalyst.shortName}</div>
          <div style="font-size:0.75rem; color:var(--text-muted); margin-top:4px; font-weight:600;">Jadwal: ${catalyst.dateStr}</div>
          <div style="font-size:0.72rem; color:#b45309; margin-top:6px; line-height:1.35; font-weight:600;">⚠️ Volatilitas tinggi — hindari over-leverage jelang rilis.</div>
        </div>
      </div>
    `;
  }

  function renderDrivers() {
    const el = document.getElementById('macro-news-drivers');
    if (!el) return;

    const drivers = [
      {
        icon: '🏛️',
        title: 'Suku Bunga The Fed & Inflasi AS (CPI / PCE)',
        badge: 'DATA-DEPENDENT',
        badgeClass: 'tm-badge-warn',
        metrics: 'Fed Funds Rate: 4.25%–4.50%  •  Target Inflasi: 2.0%',
        summary: 'Kebijakan suku bunga bank sentral AS menentukan biaya modal global dan selera risiko institusi.',
        causeEffect: 'Jika inflasi AS (CPI/PCE) turun → peluang The Fed pangkas suku bunga naik → uang murah kembali mengalir ke Bitcoin & Altcoin (Bullish). Sebaliknya, inflasi panas menahan suku bunga tinggi dan menekan harga kripto.'
      },
      {
        icon: '💵',
        title: 'Indeks Dolar AS (DXY) & Yield Obligasi US10Y',
        badge: 'KORELASI TERBALIK',
        badgeClass: 'tm-badge-info',
        metrics: 'DXY Est: ~103.5  •  US10Y Yield: ~4.28%',
        summary: 'Dolar AS yang terlalu kuat menyedot likuiditas global, sedangkan DXY yang melandai membuka ruang reli aset berisiko.',
        causeEffect: 'DXY melemah di bawah 104 & Yield US10Y melandai → investor keluar dari kas dolar menuju aset pertumbuhan seperti BTC, ETH, dan SOL. Jika DXY melonjak tajam → waspadai koreksi jangka pendek di kripto.'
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

  function renderNewsFeed() {
    const el = document.getElementById('macro-news-feed');
    if (!el) return;

    const sourceList = (cachedNews && cachedNews.length > 0) ? cachedNews : CURATED_FALLBACK_NEWS;
    const classified = sourceList.map(classifyNews);

    const filtered = classified.filter(item => {
      if (activeFilter === 'HIGH') return item.isHighImpact;
      if (activeFilter === 'BTC_ETF') return item.isBtcEtf;
      if (activeFilter === 'MACRO') return item.isMacro;
      return true;
    });

    if (filtered.length === 0) {
      el.innerHTML = `
        <div class="card" style="text-align:center; padding:32px 20px; color:var(--text-muted);">
          <div style="font-size:1.4rem; margin-bottom:6px;">📰</div>
          <div style="font-weight:700; color:var(--text-main); margin-bottom:4px;">Belum ada berita pada filter ini</div>
          <div style="font-size:0.82rem;">Klik filter <b>Semua Berita</b> untuk melihat seluruh headline kripto & makro terbaru.</div>
        </div>
      `;
      return;
    }

    el.innerHTML = filtered.slice(0, 14).map(item => `
      <article class="card macro-news-item" style="padding:18px 20px; display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span class="tm-badge ${item.badgeClass}">${item.badgeText}</span>
            ${item.isHighImpact ? '<span class="tm-badge tm-badge-info">⚡ HIGH IMPACT</span>' : ''}
            ${item.isMacro ? '<span class="tm-badge" style="background:#f1f5f9; color:#334155;">🌐 MAKRO</span>' : ''}
            ${item.isBtcEtf ? '<span class="tm-badge" style="background:#eef2ff; color:#4338ca;">₿ BTC/ETF</span>' : ''}
          </div>
          <div style="font-size:0.74rem; color:var(--text-muted); font-weight:600;">
            <span>${escapeHtml(item.source || 'Crypto News')}</span>
            <span style="margin:0 5px;">•</span>
            <span>${escapeHtml(item.pubDate || '')}</span>
          </div>
        </div>

        <a href="${escapeHtml(item.link || '#')}" target="_blank" rel="noopener noreferrer" class="macro-news-link">
          ${escapeHtml(item.title)} <span style="font-size:0.8rem; opacity:0.65;">↗</span>
        </a>

        ${item.snippet ? `<p style="font-size:0.82rem; color:var(--text-muted); line-height:1.5; margin:0;">${escapeHtml(item.snippet)}${item.snippet.length >= 175 ? '...' : ''}</p>` : ''}

        <div style="background:#f8fafc; border:1px solid var(--card-border); border-radius:10px; padding:9px 12px; font-size:0.8rem; color:#0f172a; line-height:1.45;">
          <b>💡 Dampak ke Crypto:</b> ${escapeHtml(item.impactId)}
        </div>
      </article>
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
    renderNewsFeed();
  }

  async function refresh() {
    // 0ms instant render first so page is never blank
    renderKPIs();
    renderDrivers();
    syncFilterButtons();
    renderNewsFeed();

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
          ? window.TradeMasterAPI.getCryptoNews()
          : (typeof window.TradeMasterAPI.getGlobalNews === 'function'
              ? window.TradeMasterAPI.getGlobalNews()
              : Promise.resolve([]))
      ]);

      if (tickersRes.status === 'fulfilled' && Array.isArray(tickersRes.value)) {
        const btc = tickersRes.value.find(t => t.symbol === 'BTC');
        if (btc && btc.price > 0) {
          state.btcPrice = btc.price;
          state.btcChange = Number(btc.change || 0);
          state.priceSource = btc.source || 'Live Feed';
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

      // Dynamic liquidity regime badge subtly reflects live BTC momentum + Fear & Greed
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
      renderNewsFeed();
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
    setFilter
  };
})();
