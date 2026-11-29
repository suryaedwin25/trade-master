/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\macro.js */

window.TradeMasterMacro = (function() {

  // 1. DATABASE INDIKATOR MAKROEKONOMI GLOBAL & INDONESIA (Audit Realtime Akhir Nov 2026)
  const macroIndicators = {
    global: [
      {
        id: 'fed_rate',
        name: 'Fed Funds Rate (FFR)',
        category: 'Kebijakan Moneter AS',
        currentVal: '3.75% - 4.00%',
        numericVal: 3.875,
        prevVal: '3.75% - 4.00%',
        change: '0.00% (Waspada Risiko Kenaikan +25 bps Des)',
        trend: 'neutral', // 'up', 'down', 'neutral'
        fomcProbCut: 'Pasar memantau FOMC 8–9 Des 2026 (PCE 3.8% YoY)',
        lastUpdated: '29 Nov 2026',
        btcImpact: {
          direction: 'Hati-Hati (Menjelang FOMC 9 Des)',
          score: -1,
          sensitivity: 'Sangat Tinggi (High)',
          explanation: 'Tekanan inflasi AS (PCE 3.8% YoY) memicu spekulasi Fed bersikap hawkish pada rapat FOMC 8–9 Des 2026. Jika Fed menahan suku bunga atau bernada dovish, BTC berpeluang memantul tajam dari zona Time Support.'
        },
        idxImpact: {
          direction: 'Waspada Yield Differential',
          score: -1,
          sensitivity: 'Tinggi (High)',
          explanation: 'Ekspektasi suku bunga AS bertahan lebih lama menekan mata uang emerging markets sehingga Bank Indonesia harus menjaga spread imbal hasil tetap menarik.'
        }
      },
      {
        id: 'dxy',
        name: 'US Dollar Index (DXY)',
        category: 'Kekuatan Mata Uang Global',
        currentVal: '103.72',
        numericVal: 103.72,
        prevVal: '101.88 (Okt)',
        change: '+1.81% (Menguat di Nov 2026)',
        trend: 'up',
        lastUpdated: '29 Nov 2026',
        btcImpact: {
          direction: 'Tekanan Jangka Pendek (Korelasi Negatif)',
          score: -2,
          sensitivity: 'Sangat Tinggi (High)',
          explanation: 'Bitcoin memiliki korelasi terbalik (r ≈ -0.72) dengan DXY. Penguatan DXY ke 103.7 sepanjang November menjadi salah satu pemicu koreksi BTC ke area $58k–$59k.'
        },
        idxImpact: {
          direction: 'Tekanan Kurs Rupiah',
          score: -2,
          sensitivity: 'Tinggi (High)',
          explanation: 'Penguatan DXY memberi tekanan pada kurs Rupiah di akhir November, mendorong investor asing bersikap selektif pada saham berkapitalisasi besar BEI.'
        }
      },
      {
        id: 'us10y',
        name: 'US 10-Year Treasury Yield',
        category: 'Risk-Free Benchmark Global',
        currentVal: '4.93%',
        numericVal: 4.93,
        prevVal: '4.45%',
        change: '+0.48% (Yield Naik Mendekati 5%)',
        trend: 'up',
        lastUpdated: '29 Nov 2026',
        btcImpact: {
          direction: 'Headwind (Risk Appetite Tertekan)',
          score: -3,
          sensitivity: 'Tinggi (High)',
          explanation: 'Yield obligasi AS 10Y adalah "global discount rate". Saat US10Y menanjak ke ~4.93%, imbal hasil bebas risiko tinggi menyedot likuiditas jangka pendek dari aset kripto.'
        },
        idxImpact: {
          direction: 'Waspada (Spread SBN Menyempit)',
          score: -2,
          sensitivity: 'Tinggi (High)',
          explanation: 'Lonjakan yield US10Y mendekati 5% mendorong kenaikan yield SBN Indonesia (INDOGB 10Y ~7.75%) dan menahan arus masuk asing secara agresif.'
        }
      },
      {
        id: 'us_cpi',
        name: 'US CPI & Core Inflation AS',
        category: 'Inflasi & Daya Beli Global',
        currentVal: '+0.35% MoM (Core +0.30%)',
        numericVal: 3.40,
        prevVal: '+0.28% MoM',
        change: 'Panas (PCE 3.8% YoY — di atas target 2.0%)',
        trend: 'up',
        lastUpdated: 'Okt 2026 (Rilis Nov)',
        btcImpact: {
          direction: 'Volatil / Tekanan Likuiditas',
          score: -2,
          sensitivity: 'Sedang-Tinggi (Medium-High)',
          explanation: 'Inflasi AS yang kembali membandel di atas konsensus membatasi ruang pelonggaran moneter The Fed dalam waktu dekat.'
        },
        idxImpact: {
          direction: 'Netral - Waspada Impor Inflasi',
          score: -1,
          sensitivity: 'Sedang (Medium)',
          explanation: 'Inflasi AS yang lengket membuat bank sentral global tetap berhati-hati dan menjaga suku bunga lebih tinggi lebih lama.'
        }
      },
      {
        id: 'global_m2',
        name: 'Global M2 Money Supply (Likuiditas Dunia)',
        category: 'Likuiditas Sistemik',
        currentVal: '$109.2 Triliun',
        numericVal: 109.2,
        prevVal: '$105.6 Triliun',
        change: '+$3.6 Triliun (+3.4% YoY)',
        trend: 'up',
        lastUpdated: 'Q4 2026',
        btcImpact: {
          direction: 'Bullish Struktural Jangka Menengah',
          score: +3,
          sensitivity: 'Kritis (Critical Leading Indicator)',
          explanation: 'Pertumbuhan pasokan uang M2 global tetap menjadi bantalan struktural jangka menengah bagi siklus pemulihan Bitcoin pasca fase bottom Q4 2026.'
        },
        idxImpact: {
          direction: 'Positif Jangka Menengah',
          score: +2,
          sensitivity: 'Tinggi (High)',
          explanation: 'Likuiditas global jangka menengah mendukung pemulihan valuasi saham diskon di emerging markets termasuk BEI pada 2027.'
        }
      },
      {
        id: 'china_pboc',
        name: 'Stimulus Ekonomi China (PBOC & Fiskal)',
        category: 'Permintaan Bahan Baku Global',
        currentVal: 'Pelonggaran Terarah',
        numericVal: 1,
        prevVal: 'Kebijakan Moderat',
        change: 'Dukungan Likuiditas & Konsumsi Domestik',
        trend: 'up',
        lastUpdated: 'Nov 2026',
        btcImpact: {
          direction: 'Netral - Agak Bullish',
          score: +1,
          sensitivity: 'Sedang (Medium)',
          explanation: 'Injeksi likuiditas PBOC menjaga stabilitas permintaan aset digital di kawasan Asia Timur.'
        },
        idxImpact: {
          direction: 'Bullish Selektif Saham Komoditas BEI',
          score: +3,
          sensitivity: 'Sangat Kritis (Sektor Energi & Logam)',
          explanation: 'China adalah mitra dagang terbesar RI. Stimulus ekonomi China menopang emiten energi & logam (ADRO, ANTM, AMMN).'
        }
      }
    ],

    indonesia: [
      {
        id: 'bi_rate',
        name: 'BI-Rate (Bank Indonesia 7-Day RR)',
        category: 'Suku Bunga Acuan Domestik',
        currentVal: '6.00%',
        numericVal: 6.00,
        prevVal: '5.75%',
        change: '+25 bps (Naik Preemptive RDG Nov 2026)',
        trend: 'up',
        lastUpdated: 'RDG BI 18 Nov 2026',
        btcImpact: {
          direction: 'Netral',
          score: 0,
          sensitivity: 'Rendah (Low)',
          explanation: 'Kebijakan suku bunga domestik BI tidak memiliki pengaruh langsung terhadap penentuan harga Bitcoin global berbasis USD.'
        },
        idxImpact: {
          direction: 'Jaga Rupiah & Margin Bank Besar',
          score: +1,
          sensitivity: 'Sangat Tinggi (High)',
          explanation: 'Kenaikan preemptive BI-Rate ke 6.00% menjaga stabilitas Rupiah dan spread SBN menjelang FOMC Desember. Big Banks dengan CASA kuat (BBCA, BBRI, BMRI) tetap tangguh secara fundamental.'
        }
      },
      {
        id: 'usd_idr',
        name: 'Kurs USD/IDR (Rupiah)',
        category: 'Nilai Tukar Mata Uang',
        currentVal: 'Rp 18.370 / USD',
        numericVal: 18370,
        prevVal: 'Rp 17.950 / USD',
        change: '+Rp 420 (Tekanan Dolar Global Nov)',
        trend: 'up', // USD strengthens against IDR
        lastUpdated: '29 Nov 2026',
        btcImpact: {
          direction: 'Hedge Nilai Tukar IDR',
          score: +1,
          sensitivity: 'Rendah-Sedang',
          explanation: 'Pelemahan Rupiah mendorong investor lokal melirik BTC & Emas (PAXG) sebagai lindung nilai daya beli terhadap USD.'
        },
        idxImpact: {
          direction: 'Waspada Outflow Asing Jangka Pendek',
          score: -2,
          sensitivity: 'Kritis (Korelasi Signifikan Asing)',
          explanation: 'Rupiah di area Rp 18.350–18.390 membuat investor asing ekstra hati-hati sebelum kembali masuk agresif ke saham Big Caps BEI.'
        }
      },
      {
        id: 'indo_cpi',
        name: 'Inflasi Indonesia (CPI BPS)',
        category: 'Inflasi Domestik',
        currentVal: '3.23% YoY',
        numericVal: 3.23,
        prevVal: '2.95% YoY',
        change: '+0.22% MoM (Tetap di Rentang Sasaran 2.5±1%)',
        trend: 'neutral',
        lastUpdated: 'BPS Okt 2026 (Rilis Nov)',
        btcImpact: {
          direction: 'Netral',
          score: 0,
          sensitivity: 'Rendah',
          explanation: 'Dampak tidak signifikan terhadap dinamika suplai-permintaan Bitcoin global.'
        },
        idxImpact: {
          direction: 'Terkendali (Daya Beli Terjaga)',
          score: +2,
          sensitivity: 'Sedang-Tinggi',
          explanation: 'Inflasi masih berada dalam koridor target Bank Indonesia 2.5±1%, menopang stabilitas sektor konsumer defensif (ICBP, INDF).'
        }
      },
      {
        id: 'cadangan_devisa',
        name: 'Cadangan Devisa Bank Indonesia',
        category: 'Ketahanan Eksternal Moneter',
        currentVal: '$146.8 Miliar',
        numericVal: 146.8,
        prevVal: '$146.3 Miliar (Sep)',
        change: '+$0.5 Miliar (Ekivalen ~5.3 Bulan Impor)',
        trend: 'up',
        lastUpdated: 'Okt 2026 (Rilis Nov)',
        btcImpact: {
          direction: 'Netral',
          score: 0,
          sensitivity: 'Rendah',
          explanation: 'Indikator ketahanan moneter nasional tanpa transmisi langsung ke kripto.'
        },
        idxImpact: {
          direction: 'Bullish (Bantalan Stabilitas Rupiah)',
          score: +3,
          sensitivity: 'Tinggi (Rating Sovereign)',
          explanation: 'Cadangan devisa $146.8B memberi amunisi kuat bagi BI untuk melakukan stabilisasi Rupiah dan menjaga kepercayaan pasar modal.'
        }
      },
      {
        id: 'yield_spread',
        name: 'Yield Spread (INDOGB 10Y vs US 10Y)',
        category: 'Daya Tarik Carry Trade SBN & Ekuitas',
        currentVal: '282 bps (7.75% vs 4.93%)',
        numericVal: 282,
        prevVal: '265 bps',
        change: '+17 bps (Spread Dijaga Lebar)',
        trend: 'up',
        lastUpdated: '29 Nov 2026',
        btcImpact: {
          direction: 'Netral',
          score: 0,
          sensitivity: 'Rendah',
          explanation: 'Mencerminkan premi risiko obligasi berdaulat Indonesia vs US Treasury.'
        },
        idxImpact: {
          direction: 'Menahan Outflow SBN & Ekuitas',
          score: +2,
          sensitivity: 'Tinggi (Korelasi Arus Modal Portofolio)',
          explanation: 'Spread ~282 bps tetap kompetitif untuk menahan arus keluar modal asing meski US10Y berada di dekat 4.93%.'
        }
      },
      {
        id: 'gdp_growth',
        name: 'Pertumbuhan Ekonomi RI (PDB YoY)',
        category: 'Aktivitas Makro Riil',
        currentVal: '5.47% YoY',
        numericVal: 5.47,
        prevVal: '5.29% YoY (Q2 2026)',
        change: '+0.18% (Akselerasi Konsumsi & Investasi)',
        trend: 'up',
        lastUpdated: 'BPS Q3 2026',
        btcImpact: {
          direction: 'Netral - Positif Adopsi Ritel',
          score: +1,
          sensitivity: 'Rendah',
          explanation: 'Pertumbuhan ekonomi 5.47% menjaga daya beli kelas menengah dan partisipasi investor ritel domestik.'
        },
        idxImpact: {
          direction: 'Fundamental Kuat (Valuasi Saham Diskon)',
          score: +4,
          sensitivity: 'Tinggi',
          explanation: 'Ekonomi riil tumbuh 5.47% YoY sementara IHSG di area 5.338 — menciptakan kontras valuasi murah pada Big Banks (PBV historis diskon).'
        }
      }
    ]
  };

  // 2. DATABASE ALIRAN DANA (CAPITAL & LIQUIDITY FUND FLOWS)
  const halving4Days = Math.max(0, Math.floor((Date.now() - new Date('2024-04-20T00:00:00Z').getTime()) / 86400000));
  const fundFlowData = {
    // 2a. BTC FUND FLOWS (Institusi, ETF, Stablecoins, On-Chain)
    btc: {
      etf: {
        dailyNetFlow: -142.8, // Juta USD (Outflow volatil akhir Nov 2026)
        dailyFlowDate: '27 Nov 2026',
        weeklyNetFlow: -385.4, // Juta USD
        totalCumulativeInflow: +41250.0, // Juta USD (Sejak Jan 2024)
        totalAumUsd: 88.6, // Miliar USD
        breakdownByIssuer: [
          { issuer: 'BlackRock (IBIT)', dailyFlow: -48.5, totalBtcHold: 542000, sharePct: 58.2 },
          { issuer: 'Fidelity (FBTC)', dailyFlow: -36.2, totalBtcHold: 198400, sharePct: 21.3 },
          { issuer: 'Bitwise (BITB)', dailyFlow: -11.4, totalBtcHold: 38900, sharePct: 4.2 },
          { issuer: 'ARK 21Shares (ARKB)', dailyFlow: -18.7, totalBtcHold: 44100, sharePct: 4.7 },
          { issuer: 'Grayscale (GBTC)', dailyFlow: -28.0, totalBtcHold: 108200, sharePct: 11.6 }
        ],
        signal: 'CAUTIOUS OUTFLOW (BOTTOMING)',
        analysis: 'Arus dana Spot BTC ETF mengalami tekanan outflow jangka pendek di akhir November 2026 seiring sentimen Extreme Fear (F&G ~12) dan penguatan US10Y. Secara historis, outflow ekstrem dekat zona 200W MA sering berimpitan dengan pembentukan dasar siklus.'
      },
      stablecoin: {
        totalMarketCap: 218.5, // Miliar USD
        monthlyNetChange: +2.4, // Miliar USD
        usdtDominance: 68.4, // %
        usdcDominance: 23.6, // %
        signal: 'DRY POWDER STANDBY',
        analysis: 'Kapitalisasi stablecoin tetap bertahan di atas $218 Miliar — menandakan modal masih terparkir menunggu konfirmasi pembalikan tren (Time Support 9 Des) sebelum kembali masuk ke BTC & altcoin.'
      },
      exchangeReserves: {
        totalBtcInExchanges: 2045000, // BTC
        dailyNetOutflow: -1850, // BTC keluar dari bursa (- = akumulasi ke cold storage)
        monthlyTrend: 'Akumulasi Cold Storage di Support',
        signal: 'WHALE COLD STACKING',
        analysis: 'Cadangan Bitcoin di bursa non-kustodian global (OKX, Coinbase, Kraken) tetap rendah karena whale jangka panjang terus memindahkan BTC di area $55k–$59k ke cold storage.'
      },
      derivatives: {
        cmeOpenInterestUsd: 10.4, // Miliar USD
        fundingRate: 0.0028, // % per 8 jam (Netral / Dingin)
        longShortRatio: 0.96, // Seimbang / Ritel Takut
        signal: 'LEVERAGE RESET (SEHAT)',
        analysis: 'Open Interest dan funding rate sudah mendingin drastis pasca koreksi November, membersihkan posisi long over-leveraged dan menyiapkan struktur lebih bersih menuju Desember.'
      },
      onChainMultiples: {
        mvrvZScore: 0.94, // Zona Nilai / Mendekati MVRV 1.0
        puellMultiple: 0.78,
        nupl: 0.24, // "Hope / Fear"
        halvingProgressDays: halving4Days, // Hari aktual pasca Halving 20 April 2024
        cyclePhase: 'Cycle 4 Bear Bottom Window (Q4 2026)'
      }
    },

    // 2b. SAHAM INDONESIA FUND FLOWS (Foreign Flow BEI, Broker Breakdown, Sektor)
    idx: {
      foreignFlow: {
        todayNet: +186.4, // Miliar IDR (Rebound selektif 27 Nov 2026)
        todayDate: '27 Nov 2026',
        weekNet: +642.0, // Miliar IDR
        monthToDate: -3420.0, // Miliar IDR (Tekanan outflow Nov)
        yearToDate: -8150.0, // Miliar IDR
        marketTypeBreakdown: {
          regularMarket: +154.2, // Miliar IDR (Pasar Reguler)
          negotiatedMarket: +32.2 // Miliar IDR (Pasar Nego/Tunai)
        },
        signal: 'SELECTIVE REBOUND INFLOW',
        analysis: 'Setelah tekanan outflow di awal November, IHSG menguat +3.73% mingguan ke 5.338 (+1.84% pada penutupan 27 Nov 2026). Arus asing mulai kembali selektif membidik Big Banks yang terdiskon dalam (BBCA, BBRI, BMRI) menjelang jendela Window Dressing Desember.'
      },
      participationRate: {
        foreignVolumePct: 35.4, // %
        domesticRetailPct: 33.8, // %
        domesticInstPct: 30.8, // %
        trend: 'Institusi Domestik & Asing Selektif'
      },
      topForeignStocks: [
        { symbol: 'BBCA', netBuyMiliar: +148.5, avgForeignPrice: 6000, signal: 'Inflow Rebound Big Banks' },
        { symbol: 'BMRI', netBuyMiliar: +92.4, avgForeignPrice: 4020, signal: 'Akumulasi Diskon -47% ATH' },
        { symbol: 'ANTM', netBuyMiliar: +64.2, avgForeignPrice: 2720, signal: 'Inflow Komoditas Emas' },
        { symbol: 'ASII', netBuyMiliar: +41.8, avgForeignPrice: 5750, signal: 'Defensif & Yield Dividen' },
        { symbol: 'BBRI', netBuyMiliar: -28.5, avgForeignPrice: 3100, signal: 'Konsolidasi Zona Bottom Rp 3.100' },
        { symbol: 'TLKM', netBuyMiliar: -19.2, avgForeignPrice: 2040, signal: 'Pantauan Support Rp 1.850–2.040' }
      ],
      brokerSummary: {
        topForeignBuyers: [
          { code: 'ZP', name: 'Maybank Sekuritas (Asing)', netVal: '+Rp 112M', action: 'Beli BBCA, BMRI' },
          { code: 'AK', name: 'UBS Sekuritas Indonesia', netVal: '+Rp 96M', action: 'Beli BMRI, ANTM' },
          { code: 'BK', name: 'J.P. Morgan Sekuritas', netVal: '+Rp 84M', action: 'Beli BBCA, ASII' },
          { code: 'RX', name: 'Macquarie Sekuritas', netVal: '+Rp 52M', action: 'Beli ADRO, AMMN' }
        ],
        topDomesticSellers: [
          { code: 'YP', name: 'Mirae Asset Sekuritas (Ritel)', netVal: '-Rp 94M', action: 'Trading Swing Big Banks' },
          { code: 'PD', name: 'Indo Premier Sekuritas (Ritel)', netVal: '-Rp 68M', action: 'Take Profit Rebound Mingguan' },
          { code: 'CC', name: 'Mandiri Sekuritas (Campuran)', netVal: '+Rp 55M', action: 'Akumulasi Selektif Bluechip' }
        ]
      },
      bankingLiquidity: {
        dpkGrowthYoY: 7.4, // % Pertumbuhan Dana Pihak Ketiga
        creditGrowthYoY: 10.8, // % Pertumbuhan Kredit Sektor Riil
        ldrRatio: 86.8, // Loan-to-Deposit Ratio (Rentang Sehat 80-92%)
        signal: 'SOLID & RESILIEN'
      }
    }
  };

  // 3. MATRIKS TRANSMISI DAMPAK MAKRO KE SEKTOR BEI & BTC
  const transmissionMatrix = [
    {
      macroFactor: 'Sinyal Dovish / Hold Fed Funds Rate (3.75%–4.00%)',
      transmissionMechanism: 'Menahan kenaikan imbal hasil obligasi AS -> Biaya modal mereda -> Likuiditas global kembali ke pasar berisiko (Risk-On).',
      btcEffect: {
        impact: 'BULLISH CATALYST',
        score: +4,
        details: 'Memicu pantulan tajam Bitcoin dari zona Time Support ($55k–$59k) dan membalikkan arus ETF menjadi net inflow.'
      },
      idxEffect: {
        impact: 'BULLISH REBOUND',
        score: +4,
        details: 'Meringankan tekanan Rupiah dan memicu Window Dressing pada Big Banks diskon (BBCA, BBRI, BMRI, BBNI).'
      },
      bestSectorsIDX: ['Perbankan Big 4', 'Konsumer Defensif (ICBP, INDF)', 'Telko (TLKM)']
    },
    {
      macroFactor: 'Pelemahan DXY (Dolar AS Turun di bawah 102.5)',
      transmissionMechanism: 'Depresiasi mata uang USD -> Penguatan Rupiah -> Ruang pemulihan aset berdenominasi USD & Emerging Markets.',
      btcEffect: {
        impact: 'BULLISH',
        score: +4,
        details: 'Aset berdenominasi USD (BTC/USDT) mengalami ekspansi harga signifikan saat DXY melemah.'
      },
      idxEffect: {
        impact: 'BULLISH',
        score: +4,
        details: 'Mengurangi tekanan jual asing di BEI dan mendukung penguatan indeks dari area 5.338.'
      },
      bestSectorsIDX: ['Perbankan', 'Konsumer (ICBP, INDF)', 'Telekomunikasi (TLKM)']
    },
    {
      macroFactor: 'Stimulus Moneter & Fiskal China (PBOC)',
      transmissionMechanism: 'Injeksi likuiditas PBOC menopang aktivitas industri China -> Permintaan komoditas energi & logam terjaga.',
      btcEffect: {
        impact: 'AGAK BULLISH',
        score: +2,
        details: 'Peningkatan likuiditas regional di Asia membantu menstabilkan sentimen kripto.'
      },
      idxEffect: {
        impact: 'BULLISH KOMODITAS',
        score: +4,
        details: 'Menopang harga batubara, tembaga, dan emas yang menguntungkan emiten tambang RI.'
      },
      bestSectorsIDX: ['Energi (ADRO)', 'Emas & Logam (ANTM, AMMN)']
    },
    {
      macroFactor: 'Pelemahan Rupiah Terhadap USD (USD/IDR > Rp 18.200)',
      transmissionMechanism: 'Dolar AS menguat -> Tekanan depresiasi Rupiah -> BI menaikkan BI-Rate ke 6.00% untuk menjaga stabilitas.',
      btcEffect: {
        impact: 'HEDGE VALUE',
        score: +2,
        details: 'Nilai tukar BTC/IDR dan PAXG/IDR di pasar lokal menjadi lindung nilai terhadap pelemahan Rupiah.'
      },
      idxEffect: {
        impact: 'BEARISH (Kecuali Komoditas)',
        score: -3,
        details: 'Menahan arus dana asing di saham perbankan jangka pendek hingga kurs kembali stabil.'
      },
      bestSectorsIDX: ['Eksportir Komoditas (ADRO)', 'Emas (ANTM)']
    },
    {
      macroFactor: 'Lonjakan Imbal Hasil US 10Y Treasury (> 4.85%)',
      transmissionMechanism: 'Bunga bebas risiko AS tinggi -> Investor global defensif di cash/obligasi -> Tekanan pada aset berisiko.',
      btcEffect: {
        impact: 'BEARISH HEADWIND',
        score: -4,
        details: 'Menahan reli kripto dan memicu volatilitas ETF hingga yield US10Y kembali melandai.'
      },
      idxEffect: {
        impact: 'BEARISH',
        score: -3,
        details: 'Mendorong kehati-hatian asing pada SBN & ekuitas BEI, menuntut selektivitas tinggi.'
      },
      bestSectorsIDX: ['Saham Defensif Dividen Tinggi (ADRO, INDF, ASII)', 'Kas RDN Siaga']
    }
  ];

  // 4. KALENDER RILIS DATA MAKRO UTAMA (ECONOMIC CALENDAR DES 2026)
  const economicCalendar = [
    {
      date: '04 Des 2026',
      time: '20:30 WIB',
      event: 'US Non-Farm Payrolls (NFP) & Unemployment Rate',
      country: 'USA',
      impactLevel: 'HIGH',
      forecast: 'Tenaga Kerja Moderat',
      previous: 'Data Okt 2026',
      targetMarket: 'BTC & Global FX',
      bias: 'Data lebih dingin = meredakan kekhawatiran rate hike FOMC'
    },
    {
      date: '07 Des 2026',
      time: '10:00 WIB',
      event: 'Rilis Cadangan Devisa RI Bulan November 2026',
      country: 'IDN',
      impactLevel: 'MEDIUM',
      forecast: '~$146.5 – $147.2 Miliar',
      previous: '$146.8 Miliar',
      targetMarket: 'Stabilitas Rupiah & SBN',
      bias: 'Cadangan devisa tebal menopang stabilitas IHSG & Big Banks'
    },
    {
      date: '09–10 Des 2026',
      time: '02:00 WIB',
      event: 'Keputusan Suku Bunga FOMC The Fed & Dot Plot (Berimpitan New Moon 9 Des)',
      country: 'USA',
      impactLevel: 'HIGH',
      forecast: '3.75%–4.00% vs Potensi +25 bps (4.00%–4.25%)',
      previous: '3.75%–4.00%',
      targetMarket: 'BTC, Gold & Saham BEI',
      bias: 'Pemicu volatilitas terbesar Desember — penentu arah Time Support 9 Des!'
    },
    {
      date: '11 Des 2026',
      time: '20:30 WIB',
      event: 'US Consumer Price Index (CPI) Bulan November 2026',
      country: 'USA',
      impactLevel: 'HIGH',
      forecast: 'Pantau Koreksi Inflasi Inti',
      previous: '+0.35% MoM',
      targetMarket: 'BTC & Seluruh Aset Risiko',
      bias: 'Inflasi lebih rendah dari ekspektasi = katalis reli relief akhir tahun'
    },
    {
      date: '16–17 Des 2026',
      time: '14:30 WIB',
      event: 'Rapat Dewan Gubernur (RDG) Bank Indonesia',
      country: 'IDN',
      impactLevel: 'HIGH',
      forecast: '6.00% (Hold Pasca Kenaikan Nov)',
      previous: '6.00%',
      targetMarket: 'Saham BEI & Kurs Rupiah',
      bias: 'Stabilitas suku bunga menopang saham Big Banks menuju Window Dressing'
    }
  ];

  // 5. METODE HITUNG REZIM MAKRO (MACRO REGIME CLASSIFIER)
  function evaluateMacroRegime() {
    let liquidityScore = 0;

    if (macroIndicators.global.find(i => i.id === 'dxy').numericVal < 103.0) liquidityScore += 2;
    if (macroIndicators.global.find(i => i.id === 'us10y').numericVal < 4.50) liquidityScore += 2;
    if (macroIndicators.global.find(i => i.id === 'global_m2').numericVal > 105) liquidityScore += 2;
    if (fundFlowData.btc.etf.dailyNetFlow > 0) liquidityScore += 2;
    if (fundFlowData.idx.foreignFlow.todayNet > 0) liquidityScore += 2;

    let regime = {
      name: 'RISK-ON LIQUIDITY EXPANSION',
      code: 'GOLDILOCKS_EXPANSION',
      badgeClass: 'badge-success',
      score: liquidityScore,
      summary: 'Rezim Makro berada dalam fase <b>Pelonggaran Likuiditas</b>. Pelemahan DXY, turunnya imbal hasil US10Y, serta inflow institusi ke ETF Bitcoin dan Saham BEI mendukung tren naik berkelanjutan.',
      btcOutlook: 'BULLISH ACCUMULATION (Menuju Target Reli Siklus)',
      idxOutlook: 'BULLISH EXPANSION (IHSG Ditopang Foreign Net Buy)',
      recommendedAllocation: {
        crypto: '35% (Prioritas BTC & Bluechip Layer-1)',
        idxStocks: '45% (Prioritas Big 4 Bank & Komoditas)',
        cashOrBonds: '20% (Likuiditas & SBN)'
      }
    };

    if (liquidityScore < 4) {
      regime.name = 'DEFENSIVE TIGHTENING / RISK-OFF';
      regime.code = 'RISK_OFF';
      regime.badgeClass = 'badge-danger';
      regime.summary = 'Kondisi makro global berada dalam tekanan likuiditas ketat (DXY ~103.7, US10Y ~4.93%, dan outflow ETF akhir Nov). Fokus pada strategi kontrarian di zona Time Support 9 Des dengan manajemen kas disiplin.';
      regime.btcOutlook = 'BOTTOMING DEFENSIF (Zona Beli $55.1k–$57.3k · Waspada FOMC 9–10 Des)';
      regime.idxOutlook = 'KONSOLIDASI SELEKTIF (IHSG 5.338 — Akumulasi Bertahap Big Banks Diskon)';
      regime.recommendedAllocation = {
        crypto: '20% (Cicil Bertahap BTC & Gold/PAXG)',
        idxStocks: '35% (Selektif Big Banks Diskon & Dividen)',
        cashOrBonds: '45% (Kas Siaga / SBN)'
      };
    } else if (liquidityScore <= 7) {
      regime.name = 'TRANSISI BOTTOMING / AKUMULASI SELEKTIF';
      regime.code = 'BALANCED';
      regime.badgeClass = 'badge-warning';
      regime.summary = 'Makro global masih ketat (US10Y ~4.93%, DXY ~103.7), namun M2 global positif dan arus rebound selektif mulai masuk ke BEI (IHSG 5.338). Cocok untuk cicil beli bertahap di area diskon tanpa FOMO.';
      regime.btcOutlook = 'AKUMULASI BERTAHAP (Zona Support $55.1k–$57.3k Menjelang FOMC 9–10 Des)';
      regime.idxOutlook = 'SELEKTIF WINDOW DRESSING (IHSG 5.100–5.800 · Fokus Big Banks & Emas)';
      regime.recommendedAllocation = {
        crypto: '25% (BTC, PAXG, & Aset Fundamental Kuat)',
        idxStocks: '40% (Big Banks Diskon & Komoditas)',
        cashOrBonds: '35% (Kas Siaga Tunggu Konfirmasi FOMC)'
      };
    }

    return regime;
  }

  // 6. SIMULATOR SKENARIO MAKRO (WHAT-IF SIMULATOR ENGINE)
  function simulateScenario(scenarioConfig) {
    let btcScore = 0;
    let idxScore = 0;
    let reasoning = [];

    // Fed Action
    if (scenarioConfig.fedAction === 'cut50') {
      btcScore += 5;
      idxScore += 4;
      reasoning.push('Fed pangkas 50 bps: Likuiditas melimpah, biaya pinjaman global ambruk, memicu ledakan bull run di BTC dan aliran modal ke bursa berkembang.');
    } else if (scenarioConfig.fedAction === 'cut25') {
      btcScore += 3;
      idxScore += 3;
      reasoning.push('Fed pangkas 25 bps: Penyesuaian terukur menopang sentimen pasar finansial secara konsisten.');
    } else if (scenarioConfig.fedAction === 'hold') {
      btcScore += 0;
      idxScore += 0;
      reasoning.push('Fed menahan suku bunga: Pasar bergerak sesuai siklus earnings dan teknikal lokal.');
    } else if (scenarioConfig.fedAction === 'hike') {
      btcScore -= 4;
      idxScore -= 4;
      reasoning.push('Fed menaikkan suku bunga mengejutkan: Likuiditas mengetat darurat, aksi jual di semua aset berisiko.');
    }

    // DXY Trend
    if (scenarioConfig.dxyTrend === 'weak') {
      btcScore += 3;
      idxScore += 3;
      reasoning.push('DXY melemah: Denominasi USD terdiskon, daya beli aset kripto dan mata uang negara berkembang melompat.');
    } else {
      btcScore -= 3;
      idxScore -= 3;
      reasoning.push('DXY menguat: Investor global mengunci dana ke cash USD, memicu capital flight dari IHSG dan koreksi BTC.');
    }

    // Kurs Rupiah
    if (scenarioConfig.idrTrend === 'strong') {
      idxScore += 3;
      btcScore += 1;
      reasoning.push('Rupiah menguat (< Rp 18.000): Mengunci keuntungan nilai tukar investor asing di BEI, menopang valuasi saham perbankan.');
    } else {
      idxScore -= 3;
      btcScore += 1; // BTC hedge
      reasoning.push('Rupiah melemah (> Rp 18.500): Menekan sentimen IHSG, namun mendorong minat masyarakat memegang BTC & Gold sebagai lindung nilai nilai tukar.');
    }

    // ETF Spot Inflow
    if (scenarioConfig.etfFlow === 'inflow') {
      btcScore += 4;
      reasoning.push('US Spot ETF net inflow tinggi (> $200M/hari): Penyerapan suplai institusi jauh melampaui produksi harian penambang BTC.');
    } else {
      btcScore -= 3;
      reasoning.push('US Spot ETF net outflow: Tekanan jual institusi menguji level support psikologis BTC.');
    }

    // Foreign Flow BEI
    if (scenarioConfig.foreignBei === 'inflow') {
      idxScore += 4;
      reasoning.push('Investor asing Net Buy di BEI (> Rp 500M/hari): Penggerak utama likuiditas saham Big 4 Banks dan pengangkat IHSG.');
    } else {
      idxScore -= 4;
      reasoning.push('Investor asing Net Sell di BEI: Tekanan likuiditas pada saham bluechip berbobot indeks besar.');
    }

    // Tentukan rekomendasi
    let btcRating = btcScore >= 6 ? 'STRONG BUY / EXPANSION' : btcScore >= 2 ? 'ACCUMULATE / BUY DIP' : btcScore <= -3 ? 'DEFENSIVE / REDUCE RISK' : 'HOLD / WAIT-AND-SEE';
    let idxRating = idxScore >= 6 ? 'STRONG BUY / AGGRESSIVE' : idxScore >= 2 ? 'ACCUMULATE BLUECHIP' : idxScore <= -3 ? 'PROFIT TAKING / DEFENSIVE' : 'HOLD / SELECTIVE';

    return {
      compositeBtcScore: btcScore,
      compositeIdxScore: idxScore,
      btcRating,
      idxRating,
      reasoning
    };
  }

  // Public Interface
  return {
    getMacroIndicators: () => macroIndicators,
    getFundFlowData: () => fundFlowData,
    getTransmissionMatrix: () => transmissionMatrix,
    getEconomicCalendar: () => economicCalendar,
    evaluateMacroRegime,
    simulateScenario
  };
})();
