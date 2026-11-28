/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\idx-astronacci.js */
/* Analisa Saham Indonesia (IHSG & Big Caps BEI) berbasis Metode Astronacci (Time Support + Fibonacci Price + Ephemeris) */

window.TradeMasterIDX = (function() {
  'use strict';

  // Curated IHSG & Top 16 IDX Big Caps Database (with structural pivots, ATH, Fib zones & plain-language analysis)
  let ihsgData = {
    symbol: 'IHSG',
    yahooSymbol: '^JKSE',
    tvSymbol: 'IDX:COMPOSITE',
    name: 'Indeks Harga Saham Gabungan (IDX Composite)',
    price: 7320,
    changePct: 0.42,
    ath: 7910,
    swingHigh: 7910,
    swingLow: 6700,
    isLive: false,
    lastUpdated: 'Acuan Nov 2026'
  };

  const IDX_BIG_CAPS = [
    {
      code: 'BBCA',
      name: 'Bank Central Asia Tbk',
      sector: 'Big Banks',
      mcap: 'Rp 1.240 T',
      price: 10150,
      ath: 10950,
      swingHigh: 10950,
      swingLow: 8750,
      pbv: '4.7x',
      divYield: '2.6%',
      timeWindow: '9–22 Des 2026 (Window Dressing)',
      athProjection: 'Q1 – Q2 2027 (Target Rp 11.200+)',
      whyNote: 'Bank paling defensif di BEI dengan dana murah (CASA >80%). Setiap kali IHSG turun ke Time Support, dana asing hampir selalu masuk pertama kali ke BBCA.',
      actionUp: 'Jika tembus dan bertahan di atas Rp 10.450, jalur menuju rekor baru Rp 10.950 – Rp 11.400 terbuka lebar.',
      actionDown: 'Jika koreksi mengikuti pasar global, area Rp 9.550 – Rp 9.800 adalah zona cicil paling aman.'
    },
    {
      code: 'BBRI',
      name: 'Bank Rakyat Indonesia (Persero) Tbk',
      sector: 'Big Banks',
      mcap: 'Rp 668 T',
      price: 4480,
      ath: 6450,
      swingHigh: 5600,
      swingLow: 4100,
      pbv: '1.8x',
      divYield: '8.4%',
      timeWindow: '9–15 Des 2026 (New Moon + Time Support)',
      athProjection: 'Q4 2027 – Q2 2028 (Pemulihan penuh siklus kredit mikro)',
      whyNote: 'Sedang diskon dalam (-30% dari ATH) akibat tekanan kredit mikro & aksi jual asing. Namun dividen sangat tebal (~8%) dan valuasi sudah dekat area jenuh jual (bottoming).',
      actionUp: 'Wajib konfirmasi tutup di atas Rp 4.750 untuk mematahkan tren turun menuju target pantulan Rp 5.150 – Rp 5.500.',
      actionDown: 'Selama belum tembus Rp 4.750, cicil bertahap hanya di jaring kuat Rp 4.100 – Rp 4.300. Batas waspada jika jebol Rp 3.950.'
    },
    {
      code: 'BMRI',
      name: 'Bank Mandiri (Persero) Tbk',
      sector: 'Big Banks',
      mcap: 'Rp 618 T',
      price: 6625,
      ath: 7550,
      swingHigh: 7550,
      swingLow: 5850,
      pbv: '2.1x',
      divYield: '5.5%',
      timeWindow: '9–22 Des 2026 (Window Dressing)',
      athProjection: 'Q2 – Q3 2027 (Didorong pertumbuhan kredit korporasi)',
      whyNote: 'Kinerja kredit korporasi paling solid di antara bank BUMN. Cocok jadi tulang punggung portofolio saat rotasi dana asing kembali ke emerging market.',
      actionUp: 'Breakout di atas Rp 6.950 memicu reli sehat ke Rp 7.350 – Rp 7.550 (uji ulang ATH).',
      actionDown: 'Koreksi wajar ke Rp 6.150 – Rp 6.350 adalah zona akumulasi ideal sebelum musim dividen Maret–April.'
    },
    {
      code: 'BBNI',
      name: 'Bank Negara Indonesia (Persero) Tbk',
      sector: 'Big Banks',
      mcap: 'Rp 192 T',
      price: 5150,
      ath: 6250,
      swingHigh: 6050,
      swingLow: 4550,
      pbv: '1.15x',
      divYield: '5.3%',
      timeWindow: '10–24 Des 2026 (Time Support)',
      athProjection: 'Q3 – Q4 2027 (Valuasi PBV paling murah di Big 4)',
      whyNote: 'Valuasi paling diskon di antara 4 bank besar (PBV ~1.1x) dengan kualitas aset korporasi yang makin bersih.',
      actionUp: 'Tembus Rp 5.450 membuka jalan cepat menuju Rp 5.850 – Rp 6.150.',
      actionDown: 'Area beli aman di Rp 4.750 – Rp 4.950; hindari agresif jika tutup di bawah Rp 4.550.'
    },
    {
      code: 'TLKM',
      name: 'Telkom Indonesia (Persero) Tbk',
      sector: 'Telko & Infra',
      mcap: 'Rp 284 T',
      price: 2860,
      ath: 4850,
      swingHigh: 3550,
      swingLow: 2560,
      pbv: '2.0x',
      divYield: '6.3%',
      timeWindow: '9–18 Des 2026 (Zona Bottoming)',
      athProjection: '2028+ (Butuh katalis kenaikan ARPU & data center)',
      whyNote: 'Harga sudah terdiskon >40% dari ATH karena perang tarif seluler. Secara Astronacci berada di fase dasar (accumulation base) dengan dividen tinggi.',
      actionUp: 'Jika mampu bertahan di atas Rp 3.050, target swing realistis ada di Rp 3.350 – Rp 3.550.',
      actionDown: 'Support psikologis kuat di Rp 2.600 – Rp 2.720; cocok untuk nabung bertahap (DCA), bukan all-in.'
    },
    {
      code: 'ASII',
      name: 'Astra International Tbk',
      sector: 'Telko & Infra',
      mcap: 'Rp 205 T',
      price: 5075,
      ath: 7700,
      swingHigh: 5650,
      swingLow: 4300,
      pbv: '0.95x',
      divYield: '8.2%',
      timeWindow: '15–28 Des 2026 (Rebound Siklus)',
      athProjection: '2028+ (Menunggu stabilisasi pangsa pasar EV)',
      whyNote: 'Saham konglomerasi murah (PBV di bawah 1x) dengan dividen besar, meski dibayangi sentimen kompetisi mobil listrik (EV).',
      actionUp: 'Tembus Rp 5.300 mengarah ke Rp 5.650 – Rp 6.000 menjelang musim pembagian dividen April.',
      actionDown: 'Area beli nilai (value buy) berada di Rp 4.650 – Rp 4.850.'
    },
    {
      code: 'BREN',
      name: 'Barito Renewables Energy Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 940 T',
      price: 7025,
      ath: 12200,
      swingHigh: 9800,
      swingLow: 5800,
      pbv: '95x+',
      divYield: '0.4%',
      timeWindow: '24 Nov – 9 Des 2026 (High Volatility)',
      athProjection: 'Sangat tergantung arus indeks global (FTSE/MSCI)',
      whyNote: 'Penggerak bobot IHSG terbesar kedua. Volatilitas sangat tinggi dan valuasi premium — wajib disiplin pakai batas risiko (stop loss) ketat.',
      actionUp: 'Jika menembus Rp 7.650 dengan volume besar, potensi lari cepat ke Rp 8.600 – Rp 9.400.',
      actionDown: 'Waspada jika gagal bertahan di Rp 6.350; rawan turun cepat ke Rp 5.800.'
    },
    {
      code: 'AMMN',
      name: 'Amman Mineral Internasional Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 652 T',
      price: 9000,
      ath: 12950,
      swingHigh: 11200,
      swingLow: 7600,
      pbv: '6.2x',
      divYield: '0.0%',
      timeWindow: '12–23 Des 2026 (Siklus Komoditas Emas/Tembaga)',
      athProjection: 'Q3 2027 – Q1 2028 (Mengikuti supercycle tembaga & emas)',
      whyNote: 'Sangat sensitif terhadap harga emas dan tembaga dunia. Bergerak selaras dengan siklus Mars & Sun di kalender Astronacci komoditas.',
      actionUp: 'Breakout di atas Rp 9.650 membuka ruang menuju Rp 10.600 – Rp 11.200.',
      actionDown: 'Support kuat berada di Rp 8.150 – Rp 8.450.'
    },
    {
      code: 'ADRO',
      name: 'Alamtri Resources / Adaro Energy Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 82 T',
      price: 2560,
      ath: 4280,
      swingHigh: 3200,
      swingLow: 2150,
      pbv: '0.85x',
      divYield: '9.5%',
      timeWindow: '10–22 Des 2026 (Winter Coal Cycle)',
      athProjection: 'Q4 2027 (Saat ekspansi bisnis hijau & smelter matang)',
      whyNote: 'Pasca spin-off batu bara termal (AADI), ADRO fokus pada batu bara metalurgi & energi hijau. Kas sangat kuat dan valuasi masih diskon.',
      actionUp: 'Tembus Rp 2.750 menargetkan area Rp 3.050 – Rp 3.250.',
      actionDown: 'Zona jaring beli aman di Rp 2.250 – Rp 2.380.'
    },
    {
      code: 'ANTM',
      name: 'Aneka Tambang Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 38 T',
      price: 1580,
      ath: 3440,
      swingHigh: 1850,
      swingLow: 1280,
      pbv: '1.2x',
      divYield: '5.1%',
      timeWindow: '9–20 Des 2026 (Emas & Nikel Reversal)',
      athProjection: '2028 (Butuh rebound kuat harga nikel global)',
      whyNote: 'Ditopang penjualan emas fisik yang cetak rekor, namun masih ditahan oleh harga nikel yang belum pulih penuh.',
      actionUp: 'Jika tembus Rp 1.660, potensi reli swing ke Rp 1.820 – Rp 1.980.',
      actionDown: 'Support kuat di Rp 1.400 – Rp 1.470.'
    },
    {
      code: 'BYAN',
      name: 'Bayan Resources Tbk',
      sector: 'Energi & Tambang',
      mcap: 'Rp 560 T',
      price: 16800,
      ath: 24800,
      swingHigh: 19500,
      swingLow: 15200,
      pbv: '15.2x',
      divYield: '3.2%',
      timeWindow: '14–26 Des 2026 (Low Liquidity Swing)',
      athProjection: 'Q4 2027 (Mengikuti lonjakan harga batu bara musim dingin)',
      whyNote: 'Salah satu emiten market cap terbesar di BEI dengan likuiditas harian tipis. Lebih cocok untuk pantauan bobot IHSG dibanding trading cepat.',
      actionUp: 'Tembus Rp 17.800 menuju Rp 19.200.',
      actionDown: 'Support utama di Rp 15.400 – Rp 16.000.'
    },
    {
      code: 'TPIA',
      name: 'Chandra Asri Pacific Tbk',
      sector: 'Telko & Infra',
      mcap: 'Rp 740 T',
      price: 8550,
      ath: 10900,
      swingHigh: 10400,
      swingLow: 6900,
      pbv: '16.5x',
      divYield: '0.2%',
      timeWindow: '9–21 Des 2026 (Konglomerasi Cycle)',
      athProjection: 'Q2 – Q3 2027',
      whyNote: 'Saham konglomerasi Grup Barito berkapitalisasi jumbo. Pergerakannya sangat memengaruhi poin IHSG bersama BREN.',
      actionUp: 'Jika bertahan di atas Rp 9.000, target lanjut ke Rp 9.850 – Rp 10.400.',
      actionDown: 'Batas aman support di Rp 7.600 – Rp 7.950.'
    },
    {
      code: 'GOTO',
      name: 'GoTo Gojek Tokopedia Tbk',
      sector: 'Telko & Infra',
      mcap: 'Rp 86 T',
      price: 72,
      ath: 442,
      swingHigh: 94,
      swingLow: 52,
      pbv: '2.1x',
      divYield: '0.0%',
      timeWindow: '9–19 Des 2026 (Speculative Reversal)',
      athProjection: 'Sangat kecil peluang kembali ke ATH IPO (fokus swing Rp 85–110)',
      whyNote: 'Saham teknologi paling likuid untuk trading jangka pendek/menengah. Fokus pada swing 15%–30% saat memasuki jendela Lunar, bukan hold buta.',
      actionUp: 'Tembus Rp 78 membuka peluang cepat ke Rp 86 – Rp 94.',
      actionDown: 'Support kuat di Rp 62 – Rp 66; disiplin batas risiko di bawah Rp 58.'
    },
    {
      code: 'ICBP',
      name: 'Indofood CBP Sukses Makmur Tbk',
      sector: 'Consumer',
      mcap: 'Rp 136 T',
      price: 11650,
      ath: 12900,
      swingHigh: 12900,
      swingLow: 10100,
      pbv: '2.9x',
      divYield: '2.1%',
      timeWindow: '15–28 Des 2026 (Consumer Defensif)',
      athProjection: 'Q2 2027 (Katalis Ramadhan & Lebaran 2027)',
      whyNote: 'Saham defensif pilihan saat pasar bergejolak. Penjualan mi instan & makanan ringan sangat stabil dan biasanya menguat menjelang kuartal Ramadhan.',
      actionUp: 'Breakout di atas Rp 12.100 menargetkan rekor baru Rp 12.900 – Rp 13.400.',
      actionDown: 'Area cicil aman di Rp 10.850 – Rp 11.150.'
    },
    {
      code: 'INDF',
      name: 'Indofood Sukses Makmur Tbk',
      sector: 'Consumer',
      mcap: 'Rp 66 T',
      price: 7525,
      ath: 9200,
      swingHigh: 8100,
      swingLow: 6050,
      pbv: '1.0x',
      divYield: '3.8%',
      timeWindow: '15–28 Des 2026 (Consumer Value)',
      athProjection: 'Q3 2027 (Valuasi sangat murah dibanding anak usahanya ICBP)',
      whyNote: 'Induk dari ICBP dengan valuasi jauh lebih murah (PBV ~1x). Sangat cocok untuk investor defensif yang mencari keamanan modal.',
      actionUp: 'Tembus Rp 7.800 menuju Rp 8.250 – Rp 8.600.',
      actionDown: 'Support kuat di Rp 6.850 – Rp 7.100.'
    },
    {
      code: 'UNVR',
      name: 'Unilever Indonesia Tbk',
      sector: 'Consumer',
      mcap: 'Rp 74 T',
      price: 1940,
      ath: 11600,
      swingHigh: 2650,
      swingLow: 1650,
      pbv: '19.5x',
      divYield: '5.5%',
      timeWindow: '9–22 Des 2026 (Counter-Trend Bounce)',
      athProjection: 'Belum terlihat jalur ke ATH (fokus trading pantulan saja)',
      whyNote: 'Masih dalam tren turun jangka panjang karena persaingan merek lokal. Metode Astronacci menyarankan hanya ambil pantulan (technical rebound) saat oversold, jangan agresif.',
      actionUp: 'Konfirmasi pantulan jika tutup di atas Rp 2.120 menuju Rp 2.350 – Rp 2.550.',
      actionDown: 'Waspada jika jebol Rp 1.750 — hindari menangkap pisau jatuh.'
    }
  ];

  // IHSG Astronacci Time Support & Time Resistance Roadmap (Nov 2026 - Des 2027)
  const IHSG_ROADMAP = [
    {
      date: '9 – 15 Des 2026',
      status: 'TERDEKAT 🔥',
      badgeColor: '#059669',
      badgeBg: '#ecfdf5',
      cycle: 'New Moon + Time Support IHSG',
      priceZone: '7.120 – 7.280 (Support)',
      targetZone: '7.480 – 7.620',
      action: 'Jendela Beli Window Dressing',
      impact: 'Jika IHSG bertahan di atas 7.120 saat New Moon, dana institusi & asing biasanya mulai mengangkat Big Banks (BBCA, BMRI, BBRI) menuju akhir tahun.'
    },
    {
      date: '22 – 30 Des 2026',
      status: 'WINDOW DRESSING',
      badgeColor: '#4f46e5',
      badgeBg: '#eef2ff',
      cycle: 'Full Moon + Winter Solstice',
      priceZone: '7.550 – 7.720 (Resistance)',
      targetZone: 'Take Profit Parsial',
      action: 'Rawan Profit Taking Awal Jan',
      impact: 'Puncak Window Dressing akhir tahun. Jika IHSG menyentuh 7.650+ tanpa volume besar, amankan sebagian profit sebelum volatilitas awal Januari.'
    },
    {
      date: '9 Feb – 3 Mar 2027',
      status: 'WASPADA KOREKSI',
      badgeColor: '#dc2626',
      badgeBg: '#fef2f2',
      cycle: 'Mercury Retrograde Q1 2027',
      priceZone: '7.180 – 7.350 (Pullback)',
      targetZone: 'Siapkan Jaring Beli',
      action: 'Fase Kocokan & Fakeout',
      impact: 'Periode klasik false breakout di BEI. Jangan kejar saham yang sudah terbang; tunggu koreksi sehat ke support untuk masuk sebelum musim dividen.'
    },
    {
      date: '21 Mar – 20 Apr 2027',
      status: 'MUSIM DIVIDEN 🚀',
      badgeColor: '#059669',
      badgeBg: '#ecfdf5',
      cycle: 'Spring Equinox + Cum-Date Big Banks',
      priceZone: '7.600 – 7.910 (Uji ATH)',
      targetZone: '8.050 – 8.200',
      action: 'Reli Big Banks & Consumer',
      impact: 'Kombinasi Time Resistance positif + musim RUPS/Dividen BBCA, BBRI, BMRI, BBNI, ASII. Potensi kuat IHSG menembus rekor psikologis 8.000.'
    },
    {
      date: '10 Jun – 4 Jul 2027',
      status: 'KONSOLIDASI',
      badgeColor: '#d97706',
      badgeBg: '#fffbeb',
      cycle: 'Mercury Retrograde Q2 + Summer Solstice',
      priceZone: '7.450 – 7.680 (Support Baru)',
      targetZone: 'Akumulasi Bertahap',
      action: 'Sell in May / Reset Tren',
      impact: 'Pasca pembagian dividen, IHSG umumnya rehat 3–5 minggu. Area ini jadi pijakan sehat (higher low) sebelum gelombang naik semester 2.'
    },
    {
      date: '7 – 28 Okt 2027',
      status: 'GOLDEN DIP 💎',
      badgeColor: '#059669',
      badgeBg: '#ecfdf5',
      cycle: 'Mercury Retrograde Q3 + Time Support',
      priceZone: '7.650 – 7.850 (Diskon Akhir)',
      targetZone: '8.300 – 8.550',
      action: 'Posisi Terbaik Menuju Akhir 2027',
      impact: 'Kesempatan terakhir akumulasi Big Caps berfundamental kuat sebelum reli besar Window Dressing Q4 2027.'
    },
    {
      date: 'Desember 2027',
      status: 'TARGET PUNCAK 🏆',
      badgeColor: '#4f46e5',
      badgeBg: '#eef2ff',
      cycle: 'Window Dressing 2027 + Jupiter Expansion',
      priceZone: '8.300 – 8.600+',
      targetZone: 'All-Time High Baru IHSG',
      action: 'Panen Profit Portofolio 2027',
      impact: 'Jika siklus pemangkasan suku bunga & arus dana asing berlanjut sesuai Time Projection, IHSG berpeluang mencetak ATH baru di atas 8.300.'
    }
  ];

  let currentSector = 'ALL';
  let currentSearch = '';
  let activeModalCode = null;
  let customPrices = {}; // Persisted manual price overrides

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

  function formatRp(val) {
    if (!isFinite(val)) return 'Rp 0';
    return 'Rp ' + Math.round(val).toLocaleString('id-ID');
  }

  function formatNum(val) {
    if (!isFinite(val)) return '0';
    return Math.round(val).toLocaleString('id-ID');
  }

  // Round to nearest valid IDX tick fraction
  function roundIdxTick(price) {
    if (price < 200) return Math.round(price);
    if (price < 500) return Math.round(price / 2) * 2;
    if (price < 2000) return Math.round(price / 5) * 5;
    if (price < 5000) return Math.round(price / 10) * 10;
    return Math.round(price / 25) * 25;
  }

  // Compute Fibonacci & Astronacci status for any IDX stock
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
    const posInRange = (price - stock.swingLow) / range; // 0 = bottom, 1 = top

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
    } else if (posInRange >= 0.78) {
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

  // Optional live fetch for IHSG & key Big Caps via CORS-friendly proxy (strict 4s timeout, silent fallback)
  async function syncLiveYahooPrices(showToast = false) {
    const statusEl = document.getElementById('idx-sync-status');
    if (statusEl) {
      statusEl.innerHTML = '⏳ Menyinkronkan harga BEI live...';
      statusEl.style.color = '#4f46e5';
    }

    let updatedCount = 0;
    const fetchOne = async (yahooSym) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const targetUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSym)}?interval=1d&range=5d`;
        const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
        const res = await fetch(proxyUrl, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) return null;
        const json = await res.json();
        const meta = json && json.chart && json.chart.result && json.chart.result[0] && json.chart.result[0].meta;
        if (!meta || !meta.regularMarketPrice) return null;
        const prev = meta.chartPreviousClose || meta.previousClose || meta.regularMarketPrice;
        const changePct = prev ? ((meta.regularMarketPrice - prev) / prev) * 100 : 0;
        return { price: meta.regularMarketPrice, changePct };
      } catch (e) {
        clearTimeout(timer);
        return null;
      }
    };

    try {
      // Fetch IHSG + Top 5 most-watched Big Caps in parallel
      const batch = [
        { key: 'IHSG', sym: '^JKSE' },
        { key: 'BBCA', sym: 'BBCA.JK' },
        { key: 'BBRI', sym: 'BBRI.JK' },
        { key: 'BMRI', sym: 'BMRI.JK' },
        { key: 'BBNI', sym: 'BBNI.JK' },
        { key: 'TLKM', sym: 'TLKM.JK' }
      ];
      const results = await Promise.allSettled(batch.map(b => fetchOne(b.sym)));
      results.forEach((r, idx) => {
        if (r.status === 'fulfilled' && r.value && r.value.price > 0) {
          const item = batch[idx];
          updatedCount++;
          if (item.key === 'IHSG') {
            ihsgData.price = Math.round(r.value.price);
            ihsgData.changePct = r.value.changePct;
            ihsgData.isLive = true;
            ihsgData.lastUpdated = 'Live BEI ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
          } else {
            const st = IDX_BIG_CAPS.find(s => s.code === item.key);
            if (st && !customPrices[st.code]) {
              st.price = roundIdxTick(r.value.price);
              st.changePct = r.value.changePct;
              st.isLive = true;
            }
          }
        }
      });
    } catch (e) {
      // Silent fallback to curated prices
    }

    if (statusEl) {
      if (updatedCount > 0) {
        statusEl.innerHTML = `🟢 Live BEI Tersinkron (${updatedCount} aset) · ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
        statusEl.style.color = '#059669';
      } else {
        statusEl.innerHTML = `📊 Mode Acuan BEI Terkini (klik saham untuk ubah harga manual jika perlu)`;
        statusEl.style.color = '#64748b';
      }
    }

    renderAll();
  }

  function renderIhsgQuickAction() {
    const el = document.getElementById('idx-ihsg-quick-action');
    if (!el) return;

    const p = ihsgData.price;
    const distAth = (((p - ihsgData.ath) / ihsgData.ath) * 100).toFixed(1);
    const supportStrong = 7120;
    const resistanceKey = 7480;
    const targetBull = 7910;
    const dangerLevel = 6980;
    const isUp = (ihsgData.changePct || 0) >= 0;

    el.innerHTML = `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 14px;">
        <!-- Box 1: Posisi IHSG -->
        <div style="background: #ffffff; border: 1px solid #cbd5e1; border-top: 4px solid #4f46e5; border-radius: 12px; padding: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #4f46e5; text-transform: uppercase;">1. Posisi IHSG Sekarang</span>
            <span style="font-size: 0.68rem; font-weight: 700; padding: 2px 8px; border-radius: 20px; background: #eef2ff; color: #4338ca;">${ihsgData.lastUpdated}</span>
          </div>
          <div style="display: flex; align-items: baseline; gap: 10px; margin: 4px 0;">
            <span style="font-size: 1.75rem; font-weight: 900; color: #0f172a; font-family: monospace;">${formatNum(p)}</span>
            <span style="font-size: 0.8rem; font-weight: 800; color: ${isUp ? '#059669' : '#dc2626'};">${isUp ? '▲ +' : '▼ '}${(ihsgData.changePct || 0).toFixed(2)}%</span>
          </div>
          <div style="font-size: 0.78rem; color: #475569; line-height: 1.5; margin-top: 6px;">
            Jarak ke ATH (<b>7.910</b>): <b style="color: #dc2626;">${distAth}%</b>.<br>
            <b>Status Astronacci:</b> Menjelang jendela <b>Time Support 9–15 Des 2026</b> (New Moon + Window Dressing).
          </div>
        </div>

        <!-- Box 2: Skenario Naik -->
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-top: 4px solid #059669; border-radius: 12px; padding: 16px;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #047857; text-transform: uppercase; margin-bottom: 6px;">2. Kalau Bertahan & Naik (Bullish)</div>
          <div style="font-size: 0.84rem; font-weight: 800; color: #065f46; margin-bottom: 6px;">
            Bertahan di atas ${formatNum(supportStrong)} → Tembus ${formatNum(resistanceKey)}
          </div>
          <div style="font-size: 0.78rem; color: #065f46; line-height: 1.55;">
            <b>Akibatnya:</b> IHSG masuk fase reli Window Dressing menuju <b>7.620 – ${formatNum(targetBull)}</b>. Saham <b>Big Banks (BBCA, BMRI, BBRI)</b> biasanya memimpin kenaikan pertama kali.
          </div>
        </div>

        <!-- Box 3: Batas Bahaya -->
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-top: 4px solid #dc2626; border-radius: 12px; padding: 16px;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #b91c1c; text-transform: uppercase; margin-bottom: 6px;">3. Batas Bahaya (Kalau Jebol)</div>
          <div style="font-size: 0.84rem; font-weight: 800; color: #991b1b; margin-bottom: 6px;">
            Jebol & Tutup di Bawah ${formatNum(dangerLevel)}
          </div>
          <div style="font-size: 0.78rem; color: #991b1b; line-height: 1.55;">
            <b>Akibatnya:</b> Sinyal Time Support gagal sementara. IHSG berisiko mencari dasar baru di <b>6.700 – 6.850</b>. Jangan all-in; tahan cash dan tunggu konfirmasi pantulan di support bawah.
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
        <div style="flex: 1; min-width: 260px;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #4338ca; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 4px;">🪐 Sinyal Siklus Planet Hari Ini untuk Pasar Saham Indonesia</div>
          <div style="font-size: 0.84rem; font-weight: 700; color: #0f172a;">${lunarStr}</div>
          <div style="font-size: 0.78rem; color: #334155; margin-top: 4px; line-height: 1.5;">${aspectStr}</div>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <a href="https://www.tradingview.com/chart/?symbol=IDX%3ACOMPOSITE" target="_blank" rel="noopener" style="text-decoration: none; padding: 8px 14px; border-radius: 8px; background: #ffffff; border: 1px solid #c7d2fe; color: #4338ca; font-size: 0.78rem; font-weight: 700;">📈 Chart IHSG Live</a>
          <button type="button" onclick="TradeMasterIDX.syncLiveYahooPrices(true)" style="padding: 8px 14px; border-radius: 8px; background: #4f46e5; border: none; color: #ffffff; font-size: 0.78rem; font-weight: 700; cursor: pointer;">🔄 Sync Harga BEI</button>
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

    const filtered = analyzed.filter(st => {
      if (currentSector === 'BUY_ZONE' && !st.isBuyZone) return false;
      if (currentSector !== 'ALL' && currentSector !== 'BUY_ZONE' && st.sector !== currentSector) return false;
      if (q && !st.code.toLowerCase().includes(q) && !st.name.toLowerCase().includes(q) && !st.sector.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (countEl) {
      countEl.textContent = `Menampilkan ${filtered.length} dari ${IDX_BIG_CAPS.length} Saham Big Caps BEI`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="padding: 24px; text-align: center; color: #64748b;">Tidak ada saham yang cocok dengan pencarian Anda.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(st => `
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
        <td data-label="Harga & Jarak ATH" style="padding: 12px 10px; font-family: monospace; white-space: nowrap;">
          <div style="font-weight: 800; font-size: 0.88rem; color: #0f172a;">${formatRp(st.livePrice)}</div>
          <div style="font-size: 0.68rem; color: #dc2626; font-weight: 700;">${st.pctFromAth.toFixed(1)}% dari ATH</div>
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
          <div style="font-size: 0.67rem; color: #059669; font-weight: 700;">Potensi +${Math.max(0, st.upsideToSwingHigh).toFixed(1)}% (ke ATH +${Math.max(0, st.upsideToAth).toFixed(1)}%)</div>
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
    `).join('');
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
      <!-- Live / Manual Price Calculator Bar -->
      <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; margin-bottom: 14px;">
        <div>
          <div style="font-size: 0.7rem; color: #64748b; font-weight: 700; text-transform: uppercase;">Harga Acuan Saat Ini</div>
          <div style="font-size: 1.4rem; font-weight: 900; color: #0f172a; font-family: monospace;">${formatRp(st.livePrice)}</div>
          <div style="font-size: 0.72rem; color: #64748b;">ATH: <b>${formatRp(st.ath)}</b> (${st.pctFromAth.toFixed(1)}%) · PBV ${st.pbv} · Div ${st.divYield}</div>
        </div>
        <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
          <input type="number" id="idx-manual-price-input" value="${st.livePrice}" placeholder="Input harga terbaru..." style="width: 135px; padding: 7px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.82rem; font-weight: 700; font-family: monospace;">
          <button type="button" onclick="TradeMasterIDX.applyManualPrice('${st.code}')" style="padding: 7px 12px; border-radius: 8px; background: #4f46e5; color: #ffffff; border: none; font-size: 0.76rem; font-weight: 700; cursor: pointer;">Hitung Ulang</button>
          <a href="https://www.tradingview.com/chart/?symbol=IDX%3A${st.code}" target="_blank" rel="noopener" style="text-decoration: none; padding: 7px 12px; border-radius: 8px; background: #ffffff; border: 1px solid #cbd5e1; color: #0f172a; font-size: 0.76rem; font-weight: 700;">📈 TradingView</a>
        </div>
      </div>

      <!-- Status Banner -->
      <div style="background: ${st.signalBg}; border: 1px solid ${st.signalBorder}; border-radius: 10px; padding: 12px 14px; margin-bottom: 14px;">
        <div style="font-weight: 800; font-size: 0.86rem; color: ${st.signalColor};">${st.signalEmoji} Status Astronacci: ${st.signal}</div>
        <div style="font-size: 0.78rem; color: #334155; margin-top: 4px; line-height: 1.5;">${st.whyNote}</div>
      </div>

      <!-- 2-Column Cause & Effect -->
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

      <!-- Fibonacci Price Levels -->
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
  }

  let hasInitialSynced = false;
  function refresh() {
    loadCustomPrices();
    renderAll();
    if (!hasInitialSynced) {
      hasInitialSynced = true;
      syncLiveYahooPrices(false);
    }
  }

  return {
    refresh,
    syncLiveYahooPrices,
    setSectorFilter,
    setSearch,
    openStockDetail,
    closeStockDetail,
    applyManualPrice
  };
})();
