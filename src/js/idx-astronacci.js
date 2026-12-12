/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\idx-astronacci.js */
/* Indo Stock Analysis (IHSG & 16 Big Caps BEI) berbasis Metode Astronacci (Time Support + Fibonacci Price + Ephemeris) */

window.TradeMasterIDX = (function() {
  'use strict';

  // Real BEI Closing Reference Data + Direct CORS Live Auto-Sync (TradingView IDX Scanner + Yahoo Spark Fallback)
  let ihsgData = {
    symbol: 'IHSG',
    yahooSymbol: '^JKSE',
    tvSymbol: 'IDX:COMPOSITE',
    name: 'Indeks Harga Saham Gabungan (IDX Composite)',
    price: 5194.49,
    changePct: -3.05,
    ath: 7910,
    swingHigh: 6350,
    swingLow: 4980,
    isLive: false,
    sourceLabel: 'Referensi Penutupan BEI',
    lastUpdated: 'Tutup BEI 11 Des 2026'
  };

  let lastSyncMeta = {
    source: 'Referensi Penutupan BEI',
    updatedCount: 0,
    timeStr: ''
  };
  let autoSyncTimerId = null;

  const IDX_BIG_CAPS = [
    {
      code: 'BBCA',
      name: 'Bank Central Asia Tbk',
      sector: 'Big Banks',
      mcap: 'Rp 727 T',
      price: 5900,
      ath: 10950,
      swingHigh: 7500,
      swingLow: 5300,
      pbv: '2.8x',
      divYield: '4.5%',
      timeWindow: '9–15 Des 2026 (New Moon + Time Support)',
      athProjection: '2028+ (Target pemulihan 2027: Rp 7.500 – Rp 8.800)',
      whyNote: 'Diskon langka (-45% dari ATH) seiring koreksi besar IHSG ke area 5.300-an. Secara historis, BBCA selalu jadi saham pertama yang diborong dana asing saat IHSG memantul dari Time Support.',
      actionUp: 'Jika bertahan di atas Rp 5.750 dan tembus Rp 6.350, target pantulan kuat ke Rp 6.900 – Rp 7.500.',
      actionDown: 'Jika IHSG kembali ditekan, area Rp 5.300 – Rp 5.550 adalah zona cicil bertahap terbaik.'
    },
    {
      code: 'BBRI',
      name: 'Bank Rakyat Indonesia (Persero) Tbk',
      sector: 'Big Banks',
      mcap: 'Rp 439 T',
      price: 2900,
      ath: 6450,
      swingHigh: 4250,
      swingLow: 2850,
      pbv: '1.35x',
      divYield: '10.5%',
      timeWindow: '9–15 Des 2026 (Zona Bottoming Utama)',
      athProjection: '2028–2029 (Target swing 2027: Rp 4.000 – Rp 4.800)',
      whyNote: 'Sudah terdiskon lebih dari 50% dari ATH di kisaran Rp 3.100 dengan dividen yield sangat tinggi (~10%). Berada tepat di area akumulasi dasar (Time Support) untuk investor jangka menengah-panjang.',
      actionUp: 'Konfirmasi tren berbalik naik jika tutup di atas Rp 3.350 → target pantulan menuju Rp 3.850 – Rp 4.250.',
      actionDown: 'Selama belum tembus Rp 3.350, cicil santai di Rp 2.850 – Rp 3.000. Batas waspada jika jebol Rp 2.750.'
    },
    {
      code: 'BMRI',
      name: 'Bank Mandiri (Persero) Tbk',
      sector: 'Big Banks',
      mcap: 'Rp 353 T',
      price: 3780,
      ath: 7550,
      swingHigh: 5400,
      swingLow: 3600,
      pbv: '1.4x',
      divYield: '8.5%',
      timeWindow: '9–22 Des 2026 (Window Dressing)',
      athProjection: '2028+ (Target pemulihan 2027: Rp 5.200 – Rp 6.000)',
      whyNote: 'Berada tepat di level psikologis Rp 4.000 (-47% dari ATH) dengan fundamental kredit korporasi paling solid di bank BUMN. Sangat menarik saat siklus pemulihan IHSG dimulai.',
      actionUp: 'Breakout di atas Rp 4.250 membuka jalan menuju Rp 4.850 – Rp 5.400 menjelang musim dividen Q1–Q2 2027.',
      actionDown: 'Area jaring beli aman di Rp 3.650 – Rp 3.850.'
    },
    {
      code: 'BBNI',
      name: 'Bank Negara Indonesia (Persero) Tbk',
      sector: 'Big Banks',
      mcap: 'Rp 127 T',
      price: 3400,
      ath: 6250,
      swingHigh: 4600,
      swingLow: 3150,
      pbv: '0.85x',
      divYield: '7.8%',
      timeWindow: '9–20 Des 2026 (Value Time Support)',
      athProjection: '2028+ (Target 2027: Rp 4.500 – Rp 5.200)',
      whyNote: 'Valuasi sangat murah (PBV di bawah 1x) di Rp 3.610. Menawarkan margin of safety paling tebal di jajaran Big 4 perbankan.',
      actionUp: 'Tembus Rp 3.820 menargetkan Rp 4.250 – Rp 4.600.',
      actionDown: 'Support kuat di Rp 3.200 – Rp 3.380.'
    },
    {
      code: 'TLKM',
      name: 'Telkom Indonesia (Persero) Tbk',
      sector: 'Telko & Infra',
      mcap: 'Rp 207 T',
      price: 2090,
      ath: 4850,
      swingHigh: 2650,
      swingLow: 1850,
      pbv: '1.4x',
      divYield: '8.2%',
      timeWindow: '9–15 Des 2026 (Zona Bottoming Telko)',
      athProjection: '2028+ (Target pemulihan swing 2027: Rp 2.650 – Rp 3.200)',
      whyNote: 'Terkoreksi dalam hingga Rp 2.040 (-58% dari ATH) dan berada di area diskon historis dengan dividen yield menarik. Menjelang jendela Time Support 9–15 Des, area Rp 1.850–Rp 2.000 menjadi zona pantauan akumulasi bertahap.',
      actionUp: 'Jika bertahan di atas Rp 1.980 dan menembus Rp 2.220, terbuka ruang pantulan ke Rp 2.450 – Rp 2.650.',
      actionDown: 'Area beli aman bertahap di Rp 1.850 – Rp 1.980; waspada jika tutup harian di bawah Rp 1.800.'
    },
    {
      code: 'ASII',
      name: 'Astra International Tbk',
      sector: 'Telko & Infra',
      mcap: 'Rp 224 T',
      price: 5525,
      ath: 7700,
      swingHigh: 6200,
      swingLow: 4300,
      pbv: '1.1x',
      divYield: '7.2%',
      timeWindow: '15–28 Des 2026 (Take Profit / Konsolidasi)',
      athProjection: 'Q4 2027 (Didorong dividen besar & stabilisasi sektor)',
      whyNote: 'Relatif sangat tahan banting di Rp 5.750 saat IHSG turun ke 5.300-an. Sudah mendekati resistensi jangka pendek Rp 6.000–Rp 6.200.',
      actionUp: 'Tembus Rp 6.050 membuka reli lanjutan menuju Rp 6.500 – Rp 6.900 menjelang dividen April 2027.',
      actionDown: 'Tunggu koreksi sehat ke Rp 5.150 – Rp 5.350 untuk entri baru.'
    },
    {
      code: 'BREN',
      name: 'Barito Renewables Energy Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 377 T',
      price: 2820,
      ath: 12200,
      swingHigh: 4500,
      swingLow: 1850,
      pbv: '28x',
      divYield: '0.8%',
      timeWindow: '9–19 Des 2026 (High-Risk Reversal)',
      athProjection: 'Sangat jauh dari ATH (-82%); fokus trading pantulan swing saja',
      whyNote: 'Koreksi tajam dari puncak historis ke area Rp 2.170. Volatilitas sangat ekstrem — cocok hanya untuk trader disiplin dengan batas risiko ketat.',
      actionUp: 'Jika tembus Rp 2.550 dengan volume besar, potensi pantulan teknikal ke Rp 3.100 – Rp 3.600.',
      actionDown: 'Batas aman support di Rp 1.850 – Rp 1.980; jangan average down jika jebol.'
    },
    {
      code: 'AMMN',
      name: 'Amman Mineral Internasional Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 265 T',
      price: 3650,
      ath: 12950,
      swingHigh: 5800,
      swingLow: 2800,
      pbv: '2.4x',
      divYield: '0.0%',
      timeWindow: '9–20 Des 2026 (Zona Oversold Komoditas)',
      athProjection: '2028+ (Target pantulan 2027: Rp 4.500 – Rp 5.500)',
      whyNote: 'Sudah terkoreksi dalam ke Rp 3.370 (-74% dari ATH) sehingga valuasi jauh lebih rasional dibanding 2024. Mulai memasuki area jenuh jual.',
      actionUp: 'Konfirmasi pantulan jika tembus Rp 3.650 → target Rp 4.300 – Rp 5.000.',
      actionDown: 'Area jaring aman di Rp 2.800 – Rp 3.000.'
    },
    {
      code: 'ADRO',
      name: 'Alamtri Resources Indonesia Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 72 T',
      price: 2360,
      ath: 4280,
      swingHigh: 3100,
      swingLow: 1950,
      pbv: '0.8x',
      divYield: '8.5%',
      timeWindow: '10–22 Des 2026 (Winter Energy Cycle)',
      athProjection: 'Q4 2027 (Didukung kas tebal & ekspansi bisnis hijau)',
      whyNote: 'Bertahan cukup solid di Rp 2.430 dengan valuasi murah (PBV < 1x) dan posisi kas kuat.',
      actionUp: 'Tembus Rp 2.620 menargetkan Rp 2.950 – Rp 3.150.',
      actionDown: 'Support kuat untuk cicil beli di Rp 2.100 – Rp 2.250.'
    },
    {
      code: 'ANTM',
      name: 'Aneka Tambang Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 65 T',
      price: 2710,
      ath: 3440,
      swingHigh: 3100,
      swingLow: 1450,
      pbv: '2.1x',
      divYield: '4.2%',
      timeWindow: '12–24 Des 2026 (Tren Emas Bullish)',
      athProjection: 'Q2 – Q3 2027 (Sangat berpeluang cetak ATH baru jika emas kuat)',
      whyNote: 'Salah satu bintang komoditas di Rp 2.720 berkat reli harga emas global! Tren jauh lebih kuat daripada IHSG.',
      actionUp: 'Tembus Rp 2.900 membuka jalan menuju Rp 3.150 – Rp 3.440 (ATH).',
      actionDown: 'Jangan kejar saat hijau tebal; tunggu pullback sehat ke Rp 2.300 – Rp 2.480.'
    },
    {
      code: 'BYAN',
      name: 'Bayan Resources Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 298 T',
      price: 8950,
      ath: 24800,
      swingHigh: 14500,
      swingLow: 8400,
      pbv: '8.5x',
      divYield: '4.5%',
      timeWindow: '14–26 Des 2026 (Zona Support Bawah)',
      athProjection: '2028+ (Menunggu siklus naik baru batu bara)',
      whyNote: 'Berada di kisaran Rp 9.650 (dekat area bawah rentang 2026). Likuiditas harian tipis, lebih tepat untuk pantauan bobot indeks.',
      actionUp: 'Konfirmasi naik jika menembus Rp 10.600 menuju Rp 12.200 – Rp 13.500.',
      actionDown: 'Support kunci di Rp 8.400 – Rp 8.800.'
    },
    {
      code: 'TPIA',
      name: 'Chandra Asri Pacific Tbk',
      sector: 'Telko & Infra',
      mcap: 'Rp 102 T',
      price: 1175,
      ath: 10900,
      swingHigh: 3200,
      swingLow: 1050,
      pbv: '2.6x',
      divYield: '0.5%',
      timeWindow: '9–21 Des 2026 (Oversold Rebound)',
      athProjection: 'Sangat jauh dari ATH; fokus swing pendek-menengah',
      whyNote: 'Sudah jatuh sangat dalam ke Rp 1.305. Hanya cocok untuk trading pantulan terukur dengan manajemen risiko ketat.',
      actionUp: 'Tembus Rp 1.450 membuka potensi pantulan ke Rp 1.850 – Rp 2.200.',
      actionDown: 'Waspada jika tutup di bawah Rp 1.050.'
    },
    {
      code: 'GOTO',
      name: 'GoTo Gojek Tokopedia Tbk',
      sector: 'Telko & Infra',
      mcap: 'Rp 30 T',
      price: 25,
      ath: 442,
      swingHigh: 55,
      swingLow: 20,
      pbv: '0.9x',
      divYield: '0.0%',
      timeWindow: '9–19 Des 2026 (Speculative Swing)',
      athProjection: 'Tidak realistis ke ATH IPO; fokus trading cepat Rp 30–Rp 45',
      whyNote: 'Berada di Rp 26 (sangat spekulatif). Gunakan porsi modal kecil saja bila trading di saham ini.',
      actionUp: 'Tembus Rp 31 membuka ruang pantulan cepat ke Rp 38 – Rp 45.',
      actionDown: 'Support bawah di Rp 20 – Rp 22; disiplin stop loss.'
    },
    {
      code: 'ICBP',
      name: 'Indofood CBP Sukses Makmur Tbk',
      sector: 'Consumer',
      mcap: 'Rp 84 T',
      price: 7200,
      ath: 12900,
      swingHigh: 9500,
      swingLow: 6500,
      pbv: '1.8x',
      divYield: '3.6%',
      timeWindow: '9–22 Des 2026 (Zona Beli Defensif)',
      athProjection: 'Q4 2027 – 2028 (Katalis Ramadhan 2027 & daya beli)',
      whyNote: 'Diskon besar (-45% dari ATH) di Rp 7.100 untuk bisnis mi instan yang sangat tahan resesi. Masuk zona beli defensif yang sangat menarik.',
      actionUp: 'Tembus Rp 7.650 menargetkan Rp 8.500 – Rp 9.500.',
      actionDown: 'Area cicil paling aman di Rp 6.500 – Rp 6.850.'
    },
    {
      code: 'INDF',
      name: 'Indofood Sukses Makmur Tbk',
      sector: 'Consumer',
      mcap: 'Rp 66 T',
      price: 7550,
      ath: 9200,
      swingHigh: 8100,
      swingLow: 6050,
      pbv: '0.95x',
      divYield: '4.5%',
      timeWindow: '15–28 Des 2026 (Defensif Stabil)',
      athProjection: 'Q3 – Q4 2027 (Valuasi PBV < 1x sangat aman)',
      whyNote: 'Jauh lebih stabil dibanding mayoritas Big Caps lain di Rp 7.200. Cocok untuk tempat parkir dana defensif.',
      actionUp: 'Breakout Rp 7.400 menuju Rp 7.900 – Rp 8.300.',
      actionDown: 'Area beli aman di Rp 6.450 – Rp 6.750.'
    },
    {
      code: 'UNVR',
      name: 'Unilever Indonesia Tbk',
      sector: 'Consumer',
      mcap: 'Rp 60 T',
      price: 1565,
      ath: 11600,
      swingHigh: 2350,
      swingLow: 1350,
      pbv: '17x',
      divYield: '6.0%',
      timeWindow: '9–22 Des 2026 (Counter-Trend Bounce)',
      athProjection: 'Belum ada sinyal balik ke ATH; fokus pantulan swing saja',
      whyNote: 'Masih dalam tren turun panjang di Rp 1.665. Hanya ambil pantulan jangka pendek saat oversold di support.',
      actionUp: 'Konfirmasi pantulan jika tutup di atas Rp 1.800 menuju Rp 2.050 – Rp 2.250.',
      actionDown: 'Support kunci di Rp 1.350 – Rp 1.480.'
    }
  ];

  // IHSG Astronacci Time Support & Time Resistance Roadmap (Des 2026 - Des 2027) — Calibrated to Real IHSG ~5.194 (11 Des 2026)
  const IHSG_ROADMAP = [
    {
      date: '11 – 16 Des 2026',
      status: 'AKTIF SEKARANG 🔥',
      badgeColor: '#059669',
      badgeBg: '#ecfdf5',
      cycle: 'Pasca New Moon + Time Support IHSG',
      priceZone: '5.050 – 5.200 (Support)',
      targetZone: '5.450 – 5.750',
      action: 'Jendela Beli Window Dressing',
      impact: 'IHSG menutup 11 Des di 5.194 tepat di zona Time Support (5.050–5.200). Selama bertahan di atas 4.980, dana asing berpeluang memicu reli Window Dressing di Big Banks (BBCA 5.900, BBRI 2.900, BMRI 3.780).'
    },
    {
      date: '22 – 30 Des 2026',
      status: 'WINDOW DRESSING',
      badgeColor: '#4f46e5',
      badgeBg: '#eef2ff',
      cycle: 'Full Moon + Winter Solstice',
      priceZone: '5.650 – 5.850 (Resistance)',
      targetZone: 'Take Profit Parsial',
      action: 'Uji Resistensi Akhir Tahun',
      impact: 'Puncak pantulan akhir tahun. Jika IHSG naik cepat ke 5.750–5.850, amankan sebagian profit karena rawan pullback awal tahun.'
    },
    {
      date: '9 Feb – 3 Mar 2027',
      status: 'WASPADA KOREKSI',
      badgeColor: '#dc2626',
      badgeBg: '#fef2f2',
      cycle: 'Mercury Retrograde Q1 2027',
      priceZone: '5.250 – 5.450 (Higher Low)',
      targetZone: 'Siapkan Jaring Beli',
      action: 'Fase Kocokan & Uji Dasar Kedua',
      impact: 'Periode klasik false breakout di BEI. Jika IHSG membentuk Higher Low di atas 5.200, itu konfirmasi kuat tren turun 2026 sudah berakhir.'
    },
    {
      date: '21 Mar – 20 Apr 2027',
      status: 'MUSIM DIVIDEN 🚀',
      badgeColor: '#059669',
      badgeBg: '#ecfdf5',
      cycle: 'Spring Equinox + Cum-Date Big Banks',
      priceZone: '5.900 – 6.350 (Breakout)',
      targetZone: '6.350 – 6.600',
      action: 'Reli Pemburu Dividen Jumbo (8%–10%)',
      impact: 'Karena harga BBRI/BMRI/BBNI sedang diskon, dividen yield sangat jumbo. Kombinasi Spring Equinox + musim RUPS berpotensi mengangkat IHSG menembus 6.000+.'
    },
    {
      date: '10 Jun – 4 Jul 2027',
      status: 'KONSOLIDASI',
      badgeColor: '#d97706',
      badgeBg: '#fffbeb',
      cycle: 'Mercury Retrograde Q2 + Summer Solstice',
      priceZone: '5.750 – 6.050 (Support Baru)',
      targetZone: 'Akumulasi Bertahap',
      action: 'Sell in May / Istirahat Sehat',
      impact: 'Pasca ex-date dividen bank, IHSG umumnya konsolidasi 3–5 minggu sebelum memulai gelombang ekspansi semester 2.'
    },
    {
      date: '7 – 28 Okt 2027',
      status: 'GOLDEN DIP 💎',
      badgeColor: '#059669',
      badgeBg: '#ecfdf5',
      cycle: 'Mercury Retrograde Q3 + Time Support',
      priceZone: '6.150 – 6.450 (Diskon Akhir)',
      targetZone: '6.900 – 7.300',
      action: 'Posisi Terbaik Menuju Akhir 2027',
      impact: 'Kesempatan terakhir akumulasi Big Caps sebelum reli besar Window Dressing Q4 2027.'
    },
    {
      date: 'Desember 2027',
      status: 'TARGET PEMULIHAN 🏆',
      badgeColor: '#4f46e5',
      badgeBg: '#eef2ff',
      cycle: 'Window Dressing 2027 + Jupiter Expansion',
      priceZone: '6.900 – 7.400',
      targetZone: 'Menuju Uji Ulang ATH 2028',
      action: 'Panen Profit Siklus Pemulihan 2027',
      impact: 'Jika pemulihan makro & arus asing berlanjut sesuai proyeksi waktu Astronacci, IHSG berpeluang kembali ke level 7.000+ di penghujung 2027.'
    }
  ];

  let currentSector = 'ALL';
  let currentSearch = '';
  let activeModalCode = null;
  let customPrices = {};

  function loadCustomPrices() {
    try {
      const saved = localStorage.getItem('trademaster_idx_custom_prices');
      if (saved) customPrices = JSON.parse(saved);
    } catch (e) {}
  }

  function saveCustomPrices() {
    try {
      localStorage.setItem('trademaster_idx_custom_prices', JSON.stringify(customPrices));
    } catch (e) {}
  }

  function getStockPrice(stock) {
    if (customPrices[stock.code] && customPrices[stock.code] > 0) {
      return customPrices[stock.code];
    }
    return stock.price;
  }

  function getIhsgPrice() {
    return ihsgData.price;
  }

  function formatRp(val) {
    if (!isFinite(val)) return 'Rp 0';
    return 'Rp ' + Math.round(val).toLocaleString('id-ID');
  }

  function formatNum(val) {
    if (!isFinite(val)) return '0';
    return Math.round(val).toLocaleString('id-ID');
  }

  function roundIdxTick(price) {
    if (price < 200) return Math.round(price);
    if (price < 500) return Math.round(price / 2) * 2;
    if (price < 2000) return Math.round(price / 5) * 5;
    if (price < 5000) return Math.round(price / 10) * 10;
    return Math.round(price / 25) * 25;
  }

  function analyzeStock(stock) {
    const price = getStockPrice(stock);
    const range = Math.max(1, stock.swingHigh - stock.swingLow);
    const fib382 = roundIdxTick(stock.swingHigh - range * 0.382);
    const fib500 = roundIdxTick(stock.swingHigh - range * 0.500);
    const fib618 = roundIdxTick(stock.swingHigh - range * 0.618);
    const fib786 = roundIdxTick(stock.swingHigh - range * 0.786);
    const ext1272 = roundIdxTick(stock.swingLow + range * 1.272);
    const ext1618 = roundIdxTick(stock.swingLow + range * 1.618);

    const pctFromAth = ((price - stock.ath) / stock.ath) * 100;
    const posInRange = (price - stock.swingLow) / range;

    let signal = 'TUNGGU KONFIRMASI';
    let signalEmoji = '🟡';
    let signalColor = '#b45309';
    let signalBg = '#fffbeb';
    let signalBorder = '#fcd34d';
    let isBuyZone = false;

    if (posInRange <= 0.38) {
      signal = 'ZONA BELI (TIME SUPPORT)';
      signalEmoji = '🟢';
      signalColor = '#047857';
      signalBg = '#ecfdf5';
      signalBorder = '#6ee7b7';
      isBuyZone = true;
    } else if (posInRange >= 0.75) {
      signal = 'DEKAT RESISTENSI / TP';
      signalEmoji = '🔴';
      signalColor = '#b91c1c';
      signalBg = '#fef2f2';
      signalBorder = '#fca5a5';
    }

    const upsideToSwingHigh = ((stock.swingHigh - price) / price) * 100;
    const upsideToAth = ((stock.ath - price) / price) * 100;

    return {
      ...stock,
      livePrice: price,
      pctFromAth,
      posInRange,
      fib382,
      fib500,
      fib618,
      fib786,
      ext1272,
      ext1618,
      supportZone: `${formatRp(fib786)} – ${formatRp(fib618)}`,
      targetZone: `${formatRp(stock.swingHigh)} – ${formatRp(ext1272)}`,
      upsideToSwingHigh,
      upsideToAth,
      signal,
      signalEmoji,
      signalColor,
      signalBg,
      signalBorder,
      isBuyZone
    };
  }

  function formatIdxTimeWib(dateObj = new Date()) {
    return dateObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
  }

  function formatCompactTrillion(valIdr) {
    if (!isFinite(valIdr) || valIdr <= 0) return null;
    const t = valIdr / 1e12;
    return t >= 100 ? `Rp ${Math.round(t).toLocaleString('id-ID')} T` : `Rp ${t.toFixed(1)} T`;
  }

  function getBeIMarketSessionStatus() {
    try {
      const wibStr = new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' });
      const wib = new Date(wibStr);
      const day = wib.getDay(); // 0=Sun, 6=Sat
      const mins = wib.getHours() * 60 + wib.getMinutes();
      const isWeekday = day >= 1 && day <= 5;
      if (isWeekday && ((mins >= 540 && mins <= 720) || (mins >= 810 && mins <= 960))) {
        return { isOpen: true, label: '🟢 Bursa BEI BUKA' };
      }
      if (isWeekday && mins > 720 && mins < 810) {
        return { isOpen: false, label: '🟡 Istirahat Siang BEI' };
      }
      return { isOpen: false, label: '🌙 Tutup Bursa (Last Close Live)' };
    } catch (e) {
      return { isOpen: false, label: '📊 Data BEI Live' };
    }
  }

  // Primary Live Engine: Direct CORS-Enabled TradingView Indonesia Scanner (1 single batch request, ~0.3s, zero proxy needed!)
  // Uses Content-Type: text/plain;charset=UTF-8 (CORS simple request -> no OPTIONS preflight blocked!)
  async function fetchTradingViewIDXBatch(extraCodes = []) {
    const codes = Array.from(new Set([...IDX_BIG_CAPS.map(s => s.code), ...extraCodes.map(c => c.toUpperCase())]));
    const tickers = ['IDX:COMPOSITE', ...codes.map(c => `IDX:${c}`)];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch('https://scanner.tradingview.com/indonesia/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          symbols: { tickers },
          columns: ['close', 'change', 'High.All', 'market_cap_basic', 'price_book_fq', 'dividend_yield_recent', 'description']
        }),
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error('TradingView HTTP ' + res.status);
      const json = await res.json();
      const rows = json && Array.isArray(json.data) ? json.data : [];
      if (rows.length === 0) throw new Error('Empty TradingView IDX response');

      const mapped = {};
      rows.forEach(r => {
        if (!r || !r.s || !Array.isArray(r.d)) return;
        const code = r.s.replace(/^IDX:/i, '').toUpperCase();
        const [closePx, chgPct, highAll, mcapBasic, pbvVal, divVal, desc] = r.d;
        if (isFinite(closePx) && closePx > 0) {
          mapped[code] = {
            price: closePx,
            changePct: isFinite(chgPct) ? chgPct : 0,
            highAll: isFinite(highAll) && highAll > 0 ? highAll : null,
            mcap: formatCompactTrillion(mcapBasic),
            pbv: isFinite(pbvVal) && pbvVal > 0 ? `${pbvVal.toFixed(2)}x` : null,
            divYield: isFinite(divVal) && divVal >= 0 ? `${divVal.toFixed(1)}%` : null,
            name: desc || code
          };
        }
      });
      return mapped;
    } catch (e) {
      clearTimeout(timer);
      throw e;
    }
  }

  // Secondary Batch Fallback: Single Yahoo Spark request via public CORS proxies (1 request instead of 17!)
  async function fetchYahooSparkBatch(extraCodes = []) {
    const codes = Array.from(new Set([...IDX_BIG_CAPS.map(s => s.code), ...extraCodes.map(c => c.toUpperCase())]));
    const syms = ['^JKSE', ...codes.map(c => `${c}.JK`)].join(',');
    const targetUrl = `https://query1.finance.yahoo.com/v8/finance/spark?symbols=${encodeURIComponent(syms)}&range=5d&interval=1d`;
    const proxyUrls = [
      `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
      `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl)}`
    ];

    const tryProxy = async (url) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      try {
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        const mapped = {};
        Object.keys(json || {}).forEach(sym => {
          const item = json[sym];
          const closes = item && Array.isArray(item.close) ? item.close.filter(v => v !== null && isFinite(v)) : [];
          const lastPx = closes.length > 0 ? closes[closes.length - 1] : null;
          const prevPx = item && (item.chartPreviousClose || item.previousClose) || (closes.length > 1 ? closes[closes.length - 2] : lastPx);
          if (lastPx && lastPx > 0) {
            const code = sym === '^JKSE' ? 'COMPOSITE' : sym.replace(/\.JK$/i, '').toUpperCase();
            const chg = prevPx > 0 ? ((lastPx - prevPx) / prevPx) * 100 : 0;
            mapped[code] = { price: lastPx, changePct: chg };
          }
        });
        if (Object.keys(mapped).length === 0) throw new Error('Empty spark');
        return mapped;
      } catch (e) {
        clearTimeout(timer);
        throw e;
      }
    };

    return await Promise.any(proxyUrls.map(tryProxy));
  }

  function applyLiveMarketMap(marketMap, sourceName) {
    let updatedCount = 0;
    const timeStr = formatIdxTimeWib();

    if (marketMap.COMPOSITE) {
      ihsgData.price = Math.round(marketMap.COMPOSITE.price);
      ihsgData.changePct = marketMap.COMPOSITE.changePct;
      ihsgData.isLive = true;
      ihsgData.sourceLabel = sourceName;
      ihsgData.lastUpdated = `Live ${timeStr}`;
      updatedCount++;
    }

    IDX_BIG_CAPS.forEach(st => {
      const live = marketMap[st.code];
      if (!live) return;
      updatedCount++;
      st.changePct = live.changePct;
      st.isLive = true;
      if (!customPrices[st.code]) {
        st.price = roundIdxTick(live.price);
      }
      if (live.highAll && live.highAll > st.ath) st.ath = roundIdxTick(live.highAll);
      if (live.mcap) st.mcap = live.mcap;
      if (live.pbv) st.pbv = live.pbv;
      if (live.divYield && parseFloat(live.divYield) > 0) st.divYield = live.divYield;
    });

    lastSyncMeta = { source: sourceName, updatedCount, timeStr };
    return updatedCount;
  }

  async function syncLiveYahooPrices() {
    const statusEl = document.getElementById('idx-sync-status');
    const syncBtn = document.getElementById('btn-idx-sync');
    if (statusEl) {
      statusEl.innerHTML = '⏳ Menyinkronkan harga live BEI (IHSG + 16 Big Caps)...';
      statusEl.style.color = '#4f46e5';
      statusEl.style.background = '#eef2ff';
      statusEl.style.borderColor = '#c7d2fe';
    }
    if (syncBtn) syncBtn.disabled = true;

    let updatedCount = 0;
    let usedSource = 'TradingView IDX Live';

    try {
      const tvMap = await fetchTradingViewIDXBatch();
      updatedCount = applyLiveMarketMap(tvMap, 'TradingView IDX');
    } catch (tvErr) {
      console.warn('TradingView IDX scan failed, trying Yahoo Spark fallback:', tvErr);
      try {
        const yfMap = await fetchYahooSparkBatch();
        usedSource = 'Yahoo Finance IDX';
        updatedCount = applyLiveMarketMap(yfMap, 'Yahoo Finance');
      } catch (yfErr) {
        console.warn('All IDX live feeds failed:', yfErr);
      }
    }

    if (syncBtn) syncBtn.disabled = false;

    if (statusEl) {
      const session = getBeIMarketSessionStatus();
      if (updatedCount > 0) {
        statusEl.innerHTML = `🟢 Live Tersinkron (${updatedCount}/17 aset · ${usedSource}) · ${lastSyncMeta.timeStr} · ${session.label}`;
        statusEl.style.color = '#047857';
        statusEl.style.background = '#ecfdf5';
        statusEl.style.borderColor = '#a7f3d0';
      } else {
        statusEl.innerHTML = `⚠️ Feed sementara sibuk · Menampilkan data terakhir (${ihsgData.price.toLocaleString('id-ID')}) · Klik Sync ulang`;
        statusEl.style.color = '#b45309';
        statusEl.style.background = '#fffbeb';
        statusEl.style.borderColor = '#fcd34d';
      }
    }

    renderAll();
    if (activeModalCode) openStockDetail(activeModalCode);
    if (window.TradeMasterWarRoom && typeof window.TradeMasterWarRoom.refresh === 'function') {
      window.TradeMasterWarRoom.refresh();
    }
  }

  async function lookupCustomStock(rawCode) {
    const code = (rawCode || '').trim().toUpperCase().replace(/\.JK$/i, '');
    if (!/^[A-Z]{4}$/.test(code)) return;
    if (IDX_BIG_CAPS.some(s => s.code === code)) {
      currentSearch = code;
      renderBigCapsTable();
      return;
    }

    const statusEl = document.getElementById('idx-sync-status');
    if (statusEl) {
      statusEl.innerHTML = `🔍 Mengambil harga live IDX:${code}...`;
      statusEl.style.color = '#4f46e5';
    }

    try {
      const tvMap = await fetchTradingViewIDXBatch([code]);
      const d = tvMap[code];
      if (!d) {
        if (statusEl) statusEl.innerHTML = `⚠️ Kode saham <b>${code}</b> tidak ditemukan di BEI.`;
        return;
      }
      const price = roundIdxTick(d.price);
      const swingLow = roundIdxTick(price * 0.82);
      const swingHigh = roundIdxTick(price * 1.24);
      const ath = d.highAll ? roundIdxTick(d.highAll) : roundIdxTick(price * 1.35);
      IDX_BIG_CAPS.unshift({
        code,
        name: d.name || `${code} Tbk`,
        sector: 'Custom Live',
        mcap: d.mcap || '-',
        price,
        changePct: d.changePct || 0,
        isLive: true,
        ath,
        swingHigh,
        swingLow,
        pbv: d.pbv || '-',
        divYield: d.divYield || '-',
        timeWindow: '9–15 Des 2026 (New Moon + Time Support)',
        athProjection: 'Proyeksi swing dinamis berbasis Fibonacci rentang aktif',
        whyNote: `Saham ${code} ditambahkan secara live dari Bursa Efek Indonesia (BEI). Harga saat ini ${formatRp(price)} (${(d.changePct || 0) >= 0 ? '+' : ''}${(d.changePct || 0).toFixed(2)}%).`,
        actionUp: `Jika bertahan di atas ${formatRp(roundIdxTick(price * 0.95))} dan tembus ${formatRp(roundIdxTick(price * 1.06))}, target swing ke ${formatRp(swingHigh)}.`,
        actionDown: `Area jaring beli bertahap di ${formatRp(swingLow)} – ${formatRp(roundIdxTick(price * 0.90))}.`
      });
      currentSector = 'ALL';
      currentSearch = code;
      renderAll();
      if (statusEl) {
        statusEl.innerHTML = `🟢 Saham <b>${code}</b> berhasil dimuat live (${formatRp(price)})!`;
        statusEl.style.color = '#047857';
      }
    } catch (e) {
      if (statusEl) statusEl.innerHTML = `⚠️ Gagal mencari ${code} secara live. Cek koneksi internet.`;
    }
  }

  function renderIhsgQuickAction() {
    const el = document.getElementById('idx-ihsg-quick-action');
    if (!el) return;

    const p = ihsgData.price;
    const distAth = (((p - ihsgData.ath) / ihsgData.ath) * 100).toFixed(1);
    const supportStrong = 5100;
    const resistanceKey = 5550;
    const targetBull = 5850;
    const dangerLevel = 4980;
    const isUp = (ihsgData.changePct || 0) >= 0;

    el.innerHTML = `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 14px;">
        <!-- Box 1: Posisi IHSG -->
        <div style="background: #ffffff; border: 1px solid #cbd5e1; border-top: 4px solid #4f46e5; border-radius: 12px; padding: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; gap: 6px; flex-wrap: wrap;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #4f46e5; text-transform: uppercase;">1. Posisi IHSG Sekarang</span>
            <span style="font-size: 0.68rem; font-weight: 700; padding: 2px 8px; border-radius: 20px; background: #eef2ff; color: #4338ca;">${ihsgData.lastUpdated}</span>
          </div>
          <div style="display: flex; align-items: baseline; gap: 10px; margin: 4px 0;">
            <span style="font-size: 1.75rem; font-weight: 900; color: #0f172a; font-family: monospace;">${formatNum(p)}</span>
            <span style="font-size: 0.8rem; font-weight: 800; color: ${isUp ? '#059669' : '#dc2626'};">${isUp ? '▲ +' : '▼ '}${(ihsgData.changePct || 0).toFixed(2)}%</span>
          </div>
          <div style="font-size: 0.78rem; color: #475569; line-height: 1.5; margin-top: 6px;">
            Diskon dari ATH (<b>7.910</b>): <b style="color: #dc2626;">${distAth}%</b>.<br>
            <b>Status Astronacci:</b> Baru memantul dari area bawah (5.245) menuju jendela <b>Time Support 9–15 Des 2026</b>.
          </div>
        </div>

        <!-- Box 2: Skenario Naik -->
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-top: 4px solid #059669; border-radius: 12px; padding: 16px;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #047857; text-transform: uppercase; margin-bottom: 6px;">2. Kalau Bertahan & Naik (Bullish)</div>
          <div style="font-size: 0.84rem; font-weight: 800; color: #065f46; margin-bottom: 6px;">
            Bertahan di atas ${formatNum(supportStrong)} → Tembus ${formatNum(resistanceKey)}
          </div>
          <div style="font-size: 0.78rem; color: #065f46; line-height: 1.55;">
            <b>Akibatnya:</b> IHSG masuk reli relief Window Dressing menuju <b>5.650 – ${formatNum(targetBull)}</b>. Saham <b>Big Banks diskon (BBCA, BBRI, BMRI)</b> biasanya memimpin pantulan pertama.
          </div>
        </div>

        <!-- Box 3: Batas Bahaya -->
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-top: 4px solid #dc2626; border-radius: 12px; padding: 16px;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #b91c1c; text-transform: uppercase; margin-bottom: 6px;">3. Batas Bahaya (Kalau Jebol)</div>
          <div style="font-size: 0.84rem; font-weight: 800; color: #991b1b; margin-bottom: 6px;">
            Jebol & Tutup di Bawah ${formatNum(dangerLevel)}
          </div>
          <div style="font-size: 0.78rem; color: #991b1b; line-height: 1.55;">
            <b>Akibatnya:</b> Sinyal Time Support gagal sementara. IHSG berisiko menguji psikologis bawah di <b>4.700 – 4.850</b>. Tahan cash dan tunggu konfirmasi pantulan sebelum agresif.
          </div>
        </div>
      </div>
    `;
  }

  function renderPlanetaryIdxImpact() {
    const el = document.getElementById('idx-planetary-brief');
    if (!el) return;

    let lunarStr = 'Menjelang New Moon (Siklus Reversal)';
    let aspectStr = 'Pantau aspek planet utama untuk konfirmasi pergerakan dana asing di BEI.';

    if (window.TradeMasterAstronacci && typeof window.TradeMasterAstronacci.getLunarInfo === 'function') {
      const lunar = window.TradeMasterAstronacci.getLunarInfo(new Date());
      lunarStr = `${lunar.emoji} ${lunar.phaseName} (Umur Bulan ${lunar.cycleAge} hari · Iluminasi ${lunar.illumination}%)`;
    }

    if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getUpcomingAspects === 'function') {
      const aspects = window.TradeMasterEphemeris.getUpcomingAspects(new Date(), 35);
      if (aspects && aspects.length > 0) {
        const next = aspects[0];
        const dateStr = next.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        aspectStr = `Aspek terdekat: <b>${next.pair} — ${next.aspectName}</b> pada <b>${dateStr}</b> — biasanya memicu perubahan arah arus modal asing (foreign flow) ±2 hari bursa di IHSG & Big Banks.`;
      }
    }

    el.innerHTML = `
      <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 12px; padding: 14px 18px;">
        <div style="flex: 1; min-width: 220px;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #4338ca; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 4px;">🪐 Sinyal Siklus Planet Hari Ini untuk Pasar Saham Indonesia</div>
          <div style="font-size: 0.84rem; font-weight: 700; color: #0f172a;">${lunarStr}</div>
          <div style="font-size: 0.78rem; color: #334155; margin-top: 4px; line-height: 1.5;">${aspectStr}</div>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <a href="https://www.tradingview.com/chart/?symbol=IDX%3ACOMPOSITE" target="_blank" rel="noopener" style="text-decoration: none; padding: 8px 14px; border-radius: 8px; background: #ffffff; border: 1px solid #c7d2fe; color: #4338ca; font-size: 0.78rem; font-weight: 700;">📈 Chart IHSG Live</a>
          <button type="button" onclick="TradeMasterIDX.syncLiveYahooPrices()" style="padding: 8px 14px; border-radius: 8px; background: #4f46e5; border: none; color: #ffffff; font-size: 0.78rem; font-weight: 700; cursor: pointer;">🔄 Sync Harga BEI</button>
        </div>
      </div>
    `;
  }

  function renderIhsgRoadmap() {
    const tbody = document.getElementById('idx-ihsg-roadmap-body');
    if (!tbody) return;

    tbody.innerHTML = IHSG_ROADMAP.map(row => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td data-label="Tanggal Penting" style="padding: 12px 14px; white-space: nowrap;">
          <div style="font-weight: 800; color: #0f172a; font-size: 0.84rem;">${row.date}</div>
          <span style="display: inline-block; margin-top: 4px; font-size: 0.66rem; font-weight: 800; padding: 2px 8px; border-radius: 20px; background: ${row.badgeBg}; color: ${row.badgeColor};">${row.status}</span>
        </td>
        <td data-label="Siklus Waktu & Aksi" style="padding: 12px 14px;">
          <div style="font-weight: 700; color: #334155; font-size: 0.8rem;">${row.cycle}</div>
          <div style="font-size: 0.73rem; color: #64748b; margin-top: 2px;">Aksi: <b>${row.action}</b></div>
        </td>
        <td data-label="Area Harga IHSG" style="padding: 12px 14px; font-family: monospace; white-space: nowrap;">
          <div style="font-weight: 800; color: #0f172a; font-size: 0.82rem;">${row.priceZone}</div>
          <div style="font-size: 0.72rem; color: #059669; font-weight: 700; margin-top: 2px;">→ ${row.targetZone}</div>
        </td>
        <td data-label="Akibatnya ke Pasar" style="padding: 12px 14px; font-size: 0.78rem; color: #334155; line-height: 1.5; min-width: 240px;">
          ${row.impact}
        </td>
      </tr>
    `).join('');
  }

  function renderBigCapsTable() {
    const tbody = document.getElementById('idx-bigcaps-body');
    const countEl = document.getElementById('idx-bigcaps-count');
    if (!tbody) return;

    const analyzed = IDX_BIG_CAPS.map(analyzeStock);
    const q = currentSearch.trim().toLowerCase();

    // Update Signal Summary Strip
    const summaryEl = document.getElementById('idx-signal-summary');
    if (summaryEl) {
      const buyCount = analyzed.filter(s => s.isBuyZone).length;
      const resCount = analyzed.filter(s => s.signal.includes('RESISTENSI')).length;
      const waitCount = analyzed.length - buyCount - resCount;
      summaryEl.innerHTML = `
        <span class="idx-summary-pill buy">🟢 Zona Beli: <b>${buyCount}</b></span>
        <span class="idx-summary-pill wait">🟡 Tunggu Konfirmasi: <b>${waitCount}</b></span>
        <span class="idx-summary-pill sell">🔴 Dekat Resistensi: <b>${resCount}</b></span>
      `;
    }

    const filtered = analyzed.filter(st => {
      if (currentSector === 'BUY_ZONE' && !st.isBuyZone) return false;
      if (currentSector !== 'ALL' && currentSector !== 'BUY_ZONE' && st.sector !== currentSector) return false;
      if (q && !st.code.toLowerCase().includes(q) && !st.name.toLowerCase().includes(q) && !st.sector.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (countEl) {
      countEl.textContent = `Menampilkan ${filtered.length} dari ${IDX_BIG_CAPS.length} Saham BEI${lastSyncMeta.timeStr ? ` · Update ${lastSyncMeta.timeStr}` : ''}`;
    }

    if (filtered.length === 0) {
      const cleanCode = currentSearch.trim().toUpperCase().replace(/\.JK$/i, '');
      const canLookup = /^[A-Z]{4}$/.test(cleanCode);
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="padding: 24px; text-align: center; color: #64748b;">
            <div>Tidak ada saham yang cocok dengan "<b>${cleanCode || currentSearch}</b>" di daftar utama.</div>
            ${canLookup ? `<button type="button" onclick="TradeMasterIDX.lookupCustomStock('${cleanCode}')" style="margin-top: 10px; padding: 8px 16px; border-radius: 8px; background: #4f46e5; color: #ffffff; border: none; font-size: 0.78rem; font-weight: 800; cursor: pointer;">🔍 Ambil Harga Live IDX:${cleanCode} Sekarang</button>` : ''}
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered.map(st => {
      const hasChg = typeof st.changePct === 'number' && isFinite(st.changePct);
      const isUp = (st.changePct || 0) >= 0;
      const chgBadge = hasChg
        ? `<span style="display:inline-block; font-size:0.68rem; font-weight:800; padding:1px 6px; border-radius:5px; background:${isUp ? '#ecfdf5' : '#fef2f2'}; color:${isUp ? '#047857' : '#dc2626'};">${isUp ? '▲ +' : '▼ '}${st.changePct.toFixed(2)}%</span>`
        : '';
      const liveDot = customPrices[st.code]
        ? `<span style="font-size:0.6rem; color:#d97706; font-weight:800;">●MANUAL</span>`
        : (st.isLive ? `<span style="font-size:0.6rem; color:#059669; font-weight:800;">●LIVE</span>` : '');

      return `
      <tr style="border-bottom: 1px solid #e2e8f0; transition: background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
        <td data-label="Saham & Sektor" style="padding: 12px 12px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-weight: 900; font-size: 0.92rem; color: #0f172a; background: #f1f5f9; padding: 4px 8px; border-radius: 6px; border: 1px solid #e2e8f0;">${st.code}</span>
            <div>
              <div style="font-weight: 700; font-size: 0.78rem; color: #1e293b;">${st.name}</div>
              <div style="font-size: 0.68rem; color: #64748b;">${st.sector} · MCap ${st.mcap} · PBV ${st.pbv} · Div ${st.divYield}</div>
            </div>
          </div>
        </td>
        <td data-label="Harga & Perubahan" style="padding: 12px 10px; font-family: monospace; white-space: nowrap;">
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <span style="font-weight: 800; font-size: 0.9rem; color: #0f172a;">${formatRp(st.livePrice)}</span>
            ${chgBadge}
            ${liveDot}
          </div>
          <div style="font-size: 0.68rem; color: #dc2626; font-weight: 700; margin-top: 2px;">${st.pctFromAth.toFixed(1)}% dari ATH</div>
        </td>
        <td data-label="Status Astronacci" style="padding: 12px 10px;">
          <span style="display: inline-block; font-size: 0.7rem; font-weight: 800; padding: 4px 8px; border-radius: 6px; background: ${st.signalBg}; color: ${st.signalColor}; border: 1px solid ${st.signalBorder}; white-space: nowrap;">
            ${st.signalEmoji} ${st.signal}
          </span>
        </td>
        <td data-label="Area Beli Aman" style="padding: 12px 10px; font-family: monospace; white-space: nowrap;">
          <div style="font-weight: 800; color: #047857; font-size: 0.78rem;">${st.supportZone}</div>
          <div style="font-size: 0.67rem; color: #64748b;">Fib 0.618 – 0.786</div>
        </td>
        <td data-label="Target Naik" style="padding: 12px 10px; font-family: monospace; white-space: nowrap;">
          <div style="font-weight: 800; color: #4338ca; font-size: 0.78rem;">${st.targetZone}</div>
          <div style="font-size: 0.67rem; color: #059669; font-weight: 700;">Swing +${Math.max(0, st.upsideToSwingHigh).toFixed(1)}% (ATH +${Math.max(0, st.upsideToAth).toFixed(1)}%)</div>
        </td>
        <td data-label="Tanggal Reversal" style="padding: 12px 10px; font-size: 0.74rem; color: #334155;">
          <div style="font-weight: 700; color: #0f172a;">⏳ ${st.timeWindow}</div>
          <div style="font-size: 0.68rem; color: #64748b; margin-top: 2px;">Est. ATH: ${st.athProjection}</div>
        </td>
        <td data-label="Analisa Lengkap" style="padding: 12px 10px; text-align: right; white-space: nowrap;">
          <button type="button" onclick="TradeMasterIDX.openStockDetail('${st.code}')" style="padding: 6px 12px; border-radius: 8px; background: #eef2ff; border: 1px solid #c7d2fe; color: #4338ca; font-size: 0.74rem; font-weight: 800; cursor: pointer;">
            🔍 Bedah
          </button>
        </td>
      </tr>
    `;
    }).join('');
  }

  function openStockDetail(code) {
    const raw = IDX_BIG_CAPS.find(s => s.code === code);
    if (!raw) return;
    activeModalCode = code;
    const st = analyzeStock(raw);

    const modal = document.getElementById('modal-idx-stock-detail');
    const titleEl = document.getElementById('modal-idx-title');
    const bodyEl = document.getElementById('modal-idx-body');
    if (!modal || !titleEl || !bodyEl) return;

    titleEl.innerHTML = `🇮🇩 Bedah Astronacci: ${st.code} — ${st.name}`;
    bodyEl.innerHTML = `
      <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; margin-bottom: 14px;">
        <div>
          <div style="font-size: 0.7rem; color: #64748b; font-weight: 700; text-transform: uppercase;">Harga Saat Ini</div>
          <div style="font-size: 1.4rem; font-weight: 900; color: #0f172a; font-family: monospace;">${formatRp(st.livePrice)}</div>
          <div style="font-size: 0.72rem; color: #64748b;">ATH: <b>${formatRp(st.ath)}</b> (${st.pctFromAth.toFixed(1)}%) · PBV ${st.pbv} · Div ${st.divYield}</div>
        </div>
        <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
          <input type="number" id="idx-manual-price-input" value="${st.livePrice}" placeholder="Input harga terbaru..." style="width: 135px; padding: 7px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.82rem; font-weight: 700; font-family: monospace;">
          <button type="button" onclick="TradeMasterIDX.applyManualPrice('${st.code}')" style="padding: 7px 12px; border-radius: 8px; background: #4f46e5; color: #ffffff; border: none; font-size: 0.76rem; font-weight: 700; cursor: pointer;">Hitung Ulang</button>
          ${customPrices[st.code] ? `<button type="button" onclick="TradeMasterIDX.resetManualPrice('${st.code}')" style="padding: 7px 10px; border-radius: 8px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; font-size: 0.74rem; font-weight: 700; cursor: pointer;">🔄 Reset Live</button>` : ''}
          <a href="https://www.tradingview.com/chart/?symbol=IDX%3A${st.code}" target="_blank" rel="noopener" style="text-decoration: none; padding: 7px 12px; border-radius: 8px; background: #ffffff; border: 1px solid #cbd5e1; color: #0f172a; font-size: 0.76rem; font-weight: 700;">📈 TradingView</a>
        </div>
      </div>

      <div style="background: ${st.signalBg}; border: 1px solid ${st.signalBorder}; border-radius: 10px; padding: 12px 14px; margin-bottom: 14px;">
        <div style="font-weight: 800; font-size: 0.86rem; color: ${st.signalColor};">${st.signalEmoji} Status Astronacci: ${st.signal}</div>
        <div style="font-size: 0.78rem; color: #334155; margin-top: 4px; line-height: 1.5;">${st.whyNote}</div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 14px;">
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 12px;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #047857; text-transform: uppercase; margin-bottom: 4px;">📈 Skenario Naik & Target</div>
          <div style="font-size: 0.78rem; color: #065f46; line-height: 1.5;">${st.actionUp}</div>
        </div>
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 12px;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #b91c1c; text-transform: uppercase; margin-bottom: 4px;">🛡️ Area Beli Aman & Batas Risiko</div>
          <div style="font-size: 0.78rem; color: #991b1b; line-height: 1.5;">${st.actionDown}</div>
        </div>
      </div>

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; margin-bottom: 14px;">
        <div style="font-size: 0.76rem; font-weight: 800; color: #0f172a; margin-bottom: 10px;">📐 Peta Harga Fibonacci & Target Waktu (Astronacci)</div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 8px; font-family: monospace; font-size: 0.78rem;">
          <div style="background: #f8fafc; padding: 8px 10px; border-radius: 8px; border: 1px solid #e2e8f0;">
            <div style="font-size: 0.66rem; color: #64748b; font-family: sans-serif;">Support Kuat (0.786)</div>
            <div style="font-weight: 800; color: #047857;">${formatRp(st.fib786)}</div>
          </div>
          <div style="background: #f8fafc; padding: 8px 10px; border-radius: 8px; border: 1px solid #e2e8f0;">
            <div style="font-size: 0.66rem; color: #64748b; font-family: sans-serif;">Golden Ratio (0.618)</div>
            <div style="font-weight: 800; color: #059669;">${formatRp(st.fib618)}</div>
          </div>
          <div style="background: #f8fafc; padding: 8px 10px; border-radius: 8px; border: 1px solid #e2e8f0;">
            <div style="font-size: 0.66rem; color: #64748b; font-family: sans-serif;">Mid Pivot (0.500)</div>
            <div style="font-weight: 800; color: #0f172a;">${formatRp(st.fib500)}</div>
          </div>
          <div style="background: #eef2ff; padding: 8px 10px; border-radius: 8px; border: 1px solid #c7d2fe;">
            <div style="font-size: 0.66rem; color: #4338ca; font-family: sans-serif;">Target Swing High</div>
            <div style="font-weight: 800; color: #4338ca;">${formatRp(st.swingHigh)}</div>
          </div>
          <div style="background: #eef2ff; padding: 8px 10px; border-radius: 8px; border: 1px solid #c7d2fe;">
            <div style="font-size: 0.66rem; color: #4338ca; font-family: sans-serif;">Ext 1.272 (Breakout)</div>
            <div style="font-weight: 800; color: #4338ca;">${formatRp(st.ext1272)}</div>
          </div>
          <div style="background: #fef3c7; padding: 8px 10px; border-radius: 8px; border: 1px solid #fcd34d;">
            <div style="font-size: 0.66rem; color: #92400e; font-family: sans-serif;">Rekor ATH</div>
            <div style="font-weight: 800; color: #92400e;">${formatRp(st.ath)} (+${Math.max(0, st.upsideToAth).toFixed(1)}%)</div>
          </div>
        </div>
        <div style="margin-top: 10px; font-size: 0.76rem; color: #334155; background: #f8fafc; padding: 10px; border-radius: 8px;">
          <b>⏳ Jendela Waktu Reversal Terdekat:</b> ${st.timeWindow}<br>
          <b>🗓️ Proyeksi Menuju ATH:</b> ${st.athProjection}
        </div>
      </div>
    `;

    modal.style.display = 'flex';
  }

  function applyManualPrice(code) {
    const input = document.getElementById('idx-manual-price-input');
    if (!input) return;
    const val = parseFloat(input.value);
    if (!isFinite(val) || val <= 0) return;
    customPrices[code] = roundIdxTick(val);
    saveCustomPrices();
    renderBigCapsTable();
    openStockDetail(code);
  }

  function resetManualPrice(code) {
    if (customPrices[code]) {
      delete customPrices[code];
      saveCustomPrices();
    }
    syncLiveYahooPrices();
  }

  function closeStockDetail() {
    const modal = document.getElementById('modal-idx-stock-detail');
    if (modal) modal.style.display = 'none';
    activeModalCode = null;
  }

  function setSectorFilter(sector, btnEl) {
    currentSector = sector;
    document.querySelectorAll('.idx-sector-btn').forEach(b => {
      b.style.background = '#f8fafc';
      b.style.color = '#475569';
      b.style.borderColor = '#e2e8f0';
    });
    if (btnEl) {
      btnEl.style.background = '#4f46e5';
      btnEl.style.color = '#ffffff';
      btnEl.style.borderColor = '#4f46e5';
    }
    renderBigCapsTable();
  }

  function setSearch(val) {
    currentSearch = val || '';
    renderBigCapsTable();
  }

  function renderAll() {
    renderIhsgQuickAction();
    renderPlanetaryIdxImpact();
    renderIhsgRoadmap();
    renderBigCapsTable();
    if (window.TradeMasterAstronacci && typeof window.TradeMasterAstronacci.renderPortfolioSummary === 'function') {
      window.TradeMasterAstronacci.renderPortfolioSummary();
    }
  }

  let hasInitialSynced = false;
  function refresh() {
    loadCustomPrices();
    renderAll();
    if (!hasInitialSynced) {
      hasInitialSynced = true;
      syncLiveYahooPrices();
    }
    if (!autoSyncTimerId) {
      autoSyncTimerId = setInterval(() => {
        const pageEl = document.getElementById('page-idx-astronacci');
        if (pageEl && pageEl.classList.contains('active')) {
          syncLiveYahooPrices();
        }
      }, 60000);
    }
  }

  function getLiveSnapshot() {
    return {
      ihsg: { ...ihsgData },
      stocks: IDX_BIG_CAPS.map(s => ({ code: s.code, price: getStockPrice(s), changePct: s.changePct || 0, isLive: !!s.isLive })),
      lastSyncMeta: { ...lastSyncMeta }
    };
  }

  return {
    refresh,
    syncLiveYahooPrices,
    lookupCustomStock,
    setSectorFilter,
    setSearch,
    openStockDetail,
    closeStockDetail,
    applyManualPrice,
    resetManualPrice,
    getIhsgPrice,
    getLiveSnapshot
  };
})();
