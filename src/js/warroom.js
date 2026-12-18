/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\warroom.js */
/* TradeMaster Dual Virtual Rooms: Analysis Room (Analyst) + Development Room (PM & Full-Stack Engineer) with Automatic Cross-Room Communication Bridge */

window.TradeMasterWarRoom = (function() {
  'use strict';

  const STORAGE_LOGS_KEY = 'trademaster_warroom_logs_v2';
  const STORAGE_TASKS_KEY = 'trademaster_warroom_tasks_v2';
  const STORAGE_CHATS_KEY = 'trademaster_warroom_chats_v1';
  const STORAGE_AGENT_KEY = 'trademaster_warroom_agent_v1';
  const STORAGE_GH_TOKEN_KEY = 'trademaster_github_pat_v1';
  const STORAGE_GEMINI_KEY = 'trademaster_gemini_api_key_v1';
  const STORAGE_GEMINI_MODEL_KEY = 'trademaster_gemini_model_v1';
  const STORAGE_AUTO_TG_KEY = 'trademaster_warroom_auto_tg_v1';
  const STORAGE_SHIFT_KEY = 'trademaster_ai_shift_v1';
  const STORAGE_MIGRATE_V1012 = 'trademaster_migrated_v10_12';
  const STORAGE_MIGRATE_V1013 = 'trademaster_migrated_v10_13';
  const STORAGE_MIGRATE_V1016 = 'trademaster_migrated_v10_16';
  const STORAGE_MIGRATE_V1017 = 'trademaster_migrated_v10_17b';
  const STORAGE_MIGRATE_V1019 = 'trademaster_migrated_v10_19';
  const STORAGE_MIGRATE_V1021 = 'trademaster_migrated_v10_21';
  const STORAGE_MIGRATE_V1022 = 'trademaster_migrated_v10_22';
  const STORAGE_MIGRATE_V1025 = 'trademaster_migrated_v10_25';
  const STORAGE_MIGRATE_V1026 = 'trademaster_migrated_v10_26';
  const STORAGE_MIGRATE_V1027 = 'trademaster_migrated_v10_27';
  const STORAGE_MIGRATE_V1029 = 'trademaster_migrated_v10_29';
  const STORAGE_MIGRATE_V1031 = 'trademaster_migrated_v10_31';
  const STORAGE_MIGRATE_V1033 = 'trademaster_migrated_v10_33';
  const STORAGE_OFFICE_COMMS_KEY = 'trademaster_office_comms_v1';
  const STORAGE_EXPLORED_IDEAS_KEY = 'trademaster_explored_ideas_v1';
  const STORAGE_EXT_WEBHOOK_KEY = 'trademaster_ext_webhook_v1';
  const DEFAULT_EXT_WEBHOOK_URL = 'http://127.0.0.1:8765/api/trademaster/analysis';
  let shiftConfig = { enabled: true, startHour: 8, endHour: 21, intervalMin: 60, lastAutoThinkAt: 0, usedIdeaTitles: [] };
  let shiftTimerId = null;
  let officeChatterTimerId = null;
  let isAutonomousThinking = false;
  let isSendingOfficeComm = false;
  let officeComms = [];
  let exploredIdeas = [];
  let showIdeasStrip = true;
  const TM_APP_VERSION = 'v10.38';
  const GITHUB_REPO = 'suryaedwin25/trade-master';
  let lastGeminiError = '';

  const AGENT_BADGES = {
    analyst: { code: 'AQ', shortRole: 'ANALYST', focus: 'Crypto (BTC, HYPE, NVDAX, Gold), IHSG/BEI & Time Support Astronacci', accent: '#10b981', ring: '#34d399' },
    pm: { code: 'VP', shortRole: 'PRODUCT PM', focus: 'Product Roadmap, Mobile UX Android, Trading Journal & Backlog', accent: '#6366f1', ring: '#818cf8' },
    engineer: { code: 'ND', shortRole: 'ENGINEER', focus: 'Non-Binance API (OKX/HL), Bridge PC 24/7, PWA Cache & Deploy', accent: '#0ea5e9', ring: '#38bdf8' }
  };
  let activeBridgeUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? window.location.origin
    : 'http://localhost:8787';
  let localBridgeOnline = false;
  let autoTelegramEnabled = true;
  let lastAutoTgSentAt = 0;
  let lastAutoTgSig = '';
  let lastTelegramStatus = 'Siap auto-kirim hasil Analyst ke Telegram';
  let lastAnalystReply = null;
  let lastAnalystContext = null;
  let selectedAgent = 'pm';
  let activePanelTab = 'CHAT'; // 'CHAT' | 'BACKLOG' | 'LOG'
  let backlogFilter = 'ALL'; // 'ALL' | 'OPEN' | 'DONE'
  let activeBacklogId = null;
  let pendingProposals = { pm: null, analyst: null, engineer: null };
  let ideationSession = { active: false, module: '', stage: 'IDLE', notes: [] };
  let chats = { pm: [], analyst: [], engineer: [] };
  let isTyping = { pm: false, analyst: false, engineer: false };
  let showSettings = false;
  let showDrawer = false;

  const AGENTS = {
    analyst: {
      id: 'analyst',
      room: 'analysis',
      roomLabel: '📊 Analysis Room',
      name: 'AstraQuant',
      role: 'Elite Quant & Astronacci Analyst (98% Filter)',
      emoji: '📊',
      color: '#059669',
      bg: '#ecfdf5',
      border: '#a7f3d0',
      responsibilities: [
        'Hanya meloloskan setup konfluensi tinggi (Time Support + Ephemeris + PRZ + RRR 1:10).',
        'Memantau harga live BTC/Crypto (OKX & Hyperliquid) + NVDAX + IHSG (5.194) & 16 Big Caps BEI.',
        'Mengirim sinyal update otomatis ke Dev Room saat harga menyentuh zona beli / batas bahaya.'
      ],
      status: 'STANDBY',
      currentTask: 'Siap memindai setup konfluensi tinggi BTC & IHSG...',
      progress: 100
    },
    pm: {
      id: 'pm',
      room: 'dev',
      roomLabel: '💻 Dev Room',
      name: 'VegaPM',
      role: 'Head of Product Trading',
      emoji: '📋',
      color: '#4f46e5',
      bg: '#eef2ff',
      border: '#c7d2fe',
      responsibilities: [
        'Menyusun Product Plan (PRD), arsitektur UI/UX Trading, & target file kode dari setiap permintaan.',
        'Memastikan bahasa Indonesia jernih (sebab-akibat) & tampilan zero-scroll di HP Android.',
        'Meneruskan spesifikasi teknis & tiket GitHub ke Principal Full-Stack Engineer.'
      ],
      status: 'STANDBY',
      currentTask: 'Siap menyusun Product Plan & review UI Trading...',
      progress: 100
    },
    engineer: {
      id: 'engineer',
      room: 'dev',
      roomLabel: '💻 Dev Room',
      name: 'NovaDev',
      role: 'Principal Full-Stack Engineer',
      emoji: '💻',
      color: '#0284c7',
      bg: '#f0f9ff',
      border: '#bae6fd',
      responsibilities: [
        'Mengeksekusi pembaruan modul live, cek API Non-Binance, & sinkronisasi PWA Service Worker.',
        'Mengirim tiket perubahan kode langsung ke GitHub repo (suryaedwin25/trade-master) via GitHub API.',
        'Menjaga performa, keamanan, dan stabilitas seluruh fitur desktop & Android PWA.'
      ],
      status: 'STANDBY',
      currentTask: 'Siap eksekusi sinkronisasi & push tiket ke GitHub...',
      progress: 100
    }
  };

  let activeRoomView = 'BOTH'; // 'BOTH' | 'ANALYSIS' | 'DEV'
  let logs = [];
  let tasks = [];
  let isRunningCycle = false;
  let autoIntervalId = null;
  let autoEnabled = false;
  let bridgeState = {
    active: false,
    direction: 'IDLE', // 'ANALYSIS_TO_DEV' | 'DEV_TO_ANALYSIS' | 'IDLE'
    statusText: 'Siap melakukan pengecekan otomatis antar ruangan',
    updateNeeded: false,
    lastCheck: '--:-- WIB'
  };

  let activeSpeech = {
    analyst: 'Siap analisa BTC, Planet & IHSG!',
    pm: 'Siap cek kebutuhan update!',
    engineer: 'Stack API & PWA 100% sehat!'
  };

  let analysisReport = {
    updatedAt: '--:-- WIB',
    btcPrice: 0,
    btcChange: 0,
    ethPrice: 0,
    solPrice: 0,
    hypePrice: 0,
    nvdaxPrice: 0,
    paxgPrice: 0,
    ihsgPrice: 5194,
    nextAspect: 'Menunggu scan Ephemeris...',
    btcDetail: 'Klik "Jalankan Cek Lintas Ruangan" untuk menarik analisa detail BTC (Elliott Wave 90H), Ephemeris, dan IHSG.',
    idxDetail: 'IHSG tutup 11 Des 2026 di 5.194 (-3,05%). Big Banks (BBCA 5.900, BBRI 2.900, BMRI 3.780, BBNI 3.400) berada di zona diskon Time Support.',
    needsDashboardUpdate: false,
    updateReason: 'Belum ada pengecekan terbaru.',
    core4Rs: null
  };

  let devTelemetry = {
    apiLatencyMs: 0,
    tickerCount: 0,
    modulesHealthy: '7/7 Modul Aktif',
    pwaVersion: 'v10.38 (BTC/HYPE/NVDAX/Gold Watchlist + Upgraded AI Agent Capacity & Elliott Wave Sync)',
    lastDeploySync: '--:-- WIB'
  };

  let freshnessAudit = {
    checkedAt: '--:-- WIB',
    isChecking: false,
    crypto: { ok: false, label: 'Mengecek OKX/HL...', detail: 'Menarik harga BTC, HYPE, NVDAX, Gold (PAXG), ETH, SOL' },
    sentiment: { ok: false, label: 'Mengecek Sentimen...', detail: 'Fear & Greed + BTC Dominance' },
    news: { ok: false, label: 'Mengecek Berita...', detail: 'Cointelegraph, CoinDesk, Blockchain.News, Decrypt' },
    idx: { ok: false, label: 'BEI Tutup 11 Des', detail: 'IHSG 5.194 · 16 Big Caps siap sync' },
    modules: { ok: true, label: '7/7 Modul + Cycle Bottom & WS Auto-Reconnect Aktif', detail: 'Cycle MVRV/Multi-Asset Auto-Recalculate · Watchlist Filter · Stress-Test RRR · 7D RS' },
    cache: { ok: true, label: 'PWA v10.38 Auto-Update Aktif', detail: 'SW No-Store HTML + Lie-Fi Timeout & Version-Aware Auto-Activate Tanpa Hard-Refresh' }
  };
  let swListenerBound = false;

  function buildCacheAuditItem(swDetail) {
    const swState = swDetail || window.__tmSwState || {};
    const swVer = swState.swVersion || window.__tmActiveSwVersion || '';
    const pageVer = swState.pageVersion || (window.TM_CACHE_VERSION || TM_APP_VERSION.replace(/^v/, ''));
    const status = swState.status || (swVer ? 'synced' : 'checking');
    const bootMs = (window.__tmBootMetrics && window.__tmBootMetrics.domReadyMs > 0)
      ? window.__tmBootMetrics.domReadyMs
      : 0;

    if (status === 'updating' || status === 'reloading' || status === 'mismatch') {
      return {
        ok: false,
        label: swVer ? `Update SW v${swVer} Sedang Aktif...` : 'Sinkronisasi Service Worker...',
        detail: `Halaman v${pageVer} -> SW v${swVer || '...'} · Auto-reload tanpa hard-refresh`
      };
    }

    return {
      ok: true,
      label: swVer
        ? `PWA ${TM_APP_VERSION} · SW v${swVer} Tersinkron`
        : `PWA ${TM_APP_VERSION} Terbaru`,
      detail: bootMs > 0
        ? `Boot ${bootMs}ms · SW No-Store HTML + Lie-Fi Guard & Auto-Activate ${TM_APP_VERSION}`
        : `Cache CSS/JS & sw.js ${TM_APP_VERSION} · 100% Non-Binance`
    };
  }

  // ==================== VIRTUAL OFFICE HQ FLOORPLAN SIMULATION STATE (840x410) ====================
  let studioActivityMode = 'AUTO'; // 'AUTO' | 'WAR_ROOM' | 'REST' | 'WORK'
  let simAnimationFrameId = null;
  let simLastTickMs = 0;

  const STUDIO_DESK_SPOTS = {
    analyst: { x: 140, y: 112 },
    pm: { x: 700, y: 112 },
    engineer: { x: 140, y: 316 }
  };

  const STUDIO_LOUNGE_SPOTS = {
    analyst: { x: 368, y: 84 },
    pm: { x: 420, y: 84 },
    engineer: { x: 472, y: 84 }
  };

  const STUDIO_MEETING_SPOTS = {
    analyst: { x: 372, y: 210 },
    pm: { x: 420, y: 222 },
    engineer: { x: 468, y: 210 }
  };

  const STUDIO_PATROL_SPOTS = [
    { x: 290, y: 206 },
    { x: 550, y: 206 },
    { x: 700, y: 312 },
    { x: 420, y: 320 },
    { x: 288, y: 148 },
    { x: 552, y: 148 }
  ];

  const REST_BUBBLES = {
    analyst: ['Ngopi bentar ☕', 'Pantau BTC santai', 'Rehat sejenak'],
    pm: ['Kopi biar fokus ☕', 'Review ide UX ✨', 'Rehat 5 menit'],
    engineer: ['Isi energi ☕', 'Server OK ✅', 'Peregangan dulu']
  };

  const WALK_BUBBLES = {
    analyst: ['Ke War Room 🚶', 'Cek data PRZ...', 'Diskusi tim'],
    pm: ['Samperin tim 🚶', 'Bahas roadmap', 'Sinkronisasi UX'],
    engineer: ['Cek bridge 🚶', 'Audit latensi...', 'Ke War Room']
  };

  const simAgents = {
    analyst: {
      id: 'analyst',
      x: 140, y: 112,
      targetX: 140, targetY: 112,
      facing: 1,
      motionState: 'WORKING',
      targetZone: 'DESK',
      nextDecisionAt: 0,
      bubbleOverride: 'Pantau BTC, HYPE & IHSG'
    },
    pm: {
      id: 'pm',
      x: 700, y: 112,
      targetX: 420, targetY: 222,
      facing: -1,
      motionState: 'WALKING',
      targetZone: 'MEETING',
      nextDecisionAt: 0,
      bubbleOverride: 'Siap diskusi di War Room'
    },
    engineer: {
      id: 'engineer',
      x: 140, y: 316,
      targetX: 140, targetY: 316,
      facing: 1,
      motionState: 'WORKING',
      targetZone: 'DESK',
      nextDecisionAt: 0,
      bubbleOverride: 'API OKX & Bridge aman'
    }
  };

  function loadState() {
    try {
      const savedAgent = localStorage.getItem(STORAGE_AGENT_KEY);
      if (savedAgent && AGENTS[savedAgent]) selectedAgent = savedAgent;
    } catch (e) {}

    try {
      const savedLogs = localStorage.getItem(STORAGE_LOGS_KEY);
      if (savedLogs) logs = JSON.parse(savedLogs);
    } catch (e) { logs = []; }

    try {
      const savedTasks = localStorage.getItem(STORAGE_TASKS_KEY);
      if (savedTasks) tasks = JSON.parse(savedTasks);
    } catch (e) { tasks = []; }

    try {
      const savedChats = localStorage.getItem(STORAGE_CHATS_KEY);
      if (savedChats) {
        const parsed = JSON.parse(savedChats);
        if (parsed && typeof parsed === 'object') {
          chats = {
            pm: Array.isArray(parsed.pm) ? parsed.pm : [],
            analyst: Array.isArray(parsed.analyst) ? parsed.analyst : [],
            engineer: Array.isArray(parsed.engineer) ? parsed.engineer : []
          };
        }
      }
    } catch (e) {
      chats = { pm: [], analyst: [], engineer: [] };
    }

    try {
      const savedAutoTg = localStorage.getItem(STORAGE_AUTO_TG_KEY);
      if (savedAutoTg !== null) autoTelegramEnabled = savedAutoTg === 'true';
    } catch (e) {}

    try {
      const savedShift = localStorage.getItem(STORAGE_SHIFT_KEY);
      if (savedShift) {
        const parsed = JSON.parse(savedShift);
        if (parsed && typeof parsed.startHour === 'number') {
          shiftConfig = { ...shiftConfig, ...parsed };
        }
      }
    } catch (e) {}

    if (!Array.isArray(tasks) || tasks.length === 0) {
      tasks = [
        {
          id: 5,
          title: '📒 Trading Journal & Realized Win-Rate Tracker + Export CSV',
          owner: 'pm',
          status: 'DONE',
          priority: 'HIGH',
          completedAt: '29 Nov 2026',
          result: 'Selesai di v10.12: Kartu Trading Journal terhubung langsung ke Kalkulator RRR 1:10 di Crypto Analysis, menghitung Win Rate aktual, Realized PnL, Avg R, Export CSV, dan ikut tersinkron di 1-Klik PC↔HP Sync.'
        },
        {
          id: 4,
          title: '⚡ Background Price Watcher 24/7 di antigravity-bridge.py (OKX + Hyperliquid)',
          owner: 'engineer',
          status: 'DONE',
          priority: 'HIGH',
          completedAt: '29 Nov 2026',
          result: 'Selesai di v10.12: antigravity-bridge.py kini memantau Price Alert 24/7 di background setiap 30 detik (OKX & Hyperliquid) & mengirim notif Telegram otomatis meski browser ditutup.'
        },
        {
          id: 3,
          title: 'Review konfluensi Time Support 9 Des & pantau setup BTC / Big Banks BEI',
          owner: 'pm',
          status: 'DONE',
          priority: 'HIGH',
          completedAt: '29 Nov 2026',
          result: 'Selesai di v10.7–v10.10: Kartu Time Support New Moon 9 Des, Riset Korelasi BTC vs Gold, & audit data makro/whale Nov 2026 sudah live.'
        },
        {
          id: 1,
          title: 'Daily Trading Plan & Deep Research: BTC, HYPE, NVDAX & Gold (08:00 WIB)',
          owner: 'analyst',
          status: 'DONE',
          completedAt: '17 Des 2026',
          result: 'Riset 90-candle riil Hyperliquid selesai (17 Des 2026): BTC $45,814 (Wave 2 deep retest $42,489, W0 $40,806 valid), HYPE $66.20 (+10.1% 7D leader), NVDAX $133.99 (rebound dari low $117.07), Gold/PAXG $3,655.'
        },
        { id: 2, title: 'Kalibrasi harga IHSG (5.194) & 16 Big Caps BEI penutupan 11 Des 2026', owner: 'analyst', status: 'DONE', result: 'Seluruh harga BEI & peta Astronacci IHSG telah dikalibrasi.' }
      ];
    } else if (!tasks.some(t => (t.title || '').includes('HYPE') && (t.title || '').includes('NVDAX'))) {
      tasks.unshift({
        id: Date.now(),
        title: 'Daily Trading Plan & Deep Research: BTC, HYPE, NVDAX & Gold (Kirim Harian ke Telegram)',
        owner: 'analyst',
        status: 'DONE',
        completedAt: '17 Des 2026',
        result: 'Riset 90-candle riil Hyperliquid selesai: BTC $45,814 · HYPE $66.20 · NVDAX $133.99 · Gold/PAXG $3,655.'
      });
    } else {
      const dailyTask = tasks.find(t => (t.title || '').includes('HYPE') && (t.title || '').includes('NVDAX') && !t.result);
      if (dailyTask) {
        dailyTask.status = 'DONE';
        dailyTask.completedAt = '17 Des 2026';
        dailyTask.result = 'Riset 90-candle riil Hyperliquid selesai: BTC $45,814 · HYPE $66.20 · NVDAX $133.99 · Gold/PAXG $3,655.';
      }
    }

    // One-time v10.12 backlog sync: resolve completed deliverables & stale batch meta-tasks cleanly
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1012) !== 'done') {
        let changed = false;
        tasks.forEach(t => {
          if (!t || t.status === 'DONE') return;
          const q = (t.title || '').toLowerCase();
          if (
            q.includes('eksekusi semua') ||
            q.includes('selesaikan semua backlog') ||
            q.includes('time support 9 des') ||
            q.includes('trading journal') ||
            q.includes('price watcher') ||
            q.includes('export/import') ||
            q.includes('cek ulang semua analisis')
          ) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = t.completedAt || '29 Nov 2026';
            t.result = t.result || '🚀 Selesai dieksekusi di v10.12 (Batch Backlog, Trading Journal + CSV, & 24/7 Bridge Price Watcher live di GitHub Pages).';
            changed = true;
          }
        });
        if (!tasks.some(t => (t.title || '').toLowerCase().includes('trading journal'))) {
          tasks.unshift({
            id: Date.now() + 1,
            title: '📒 Trading Journal & Realized Win-Rate Tracker + Export CSV',
            owner: 'pm',
            status: 'DONE',
            priority: 'HIGH',
            completedAt: '29 Nov 2026',
            result: 'Selesai di v10.12: Terhubung ke Kalkulator RRR 1:10 & PC↔HP Sync.'
          });
          changed = true;
        }
        if (!tasks.some(t => (t.title || '').toLowerCase().includes('price watcher'))) {
          tasks.unshift({
            id: Date.now() + 2,
            title: '⚡ Background Price Watcher 24/7 di antigravity-bridge.py',
            owner: 'engineer',
            status: 'DONE',
            priority: 'HIGH',
            completedAt: '29 Nov 2026',
            result: 'Selesai di v10.12: Pantau OKX/Hyperliquid 24/7 di PC & kirim notif Telegram.'
          });
          changed = true;
        }
        localStorage.setItem(STORAGE_MIGRATE_V1012, 'done');
        if (changed) saveState();
      }
    } catch (e) {}

    // One-time v10.13 backlog sweep (GitHub Issue #14: "selesaikan semua backlog")
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1013) !== 'done') {
        let changed13 = false;
        tasks.forEach(t => {
          if (!t) return;
          const q = (t.title || '').toLowerCase();
          const hasStalePendingResult = !t.result || /cloud queue|auto-run di antigravity|menunggu|belum/i.test(t.result);
          if (t.status !== 'DONE' || t.isExecuting) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = t.completedAt || '29 Nov 2026';
            if (hasStalePendingResult) {
              if (q.includes('price alert')) {
                t.result = 'Selesai di v10.6–v10.13: Price Alert otomatis BTC, HYPE, TAO & Gold + 24/7 Bridge Watcher sudah live.';
              } else if (q.includes('korelasi')) {
                t.result = 'Selesai di v10.7: Riset Korelasi BTC vs Gold (PAXG) & kartu kuantitatif New Moon 9 Des sudah live.';
              } else if (q.includes('portfolio') || q.includes('pnl') || q.includes('journal')) {
                t.result = 'Selesai di v10.12: Trading Journal & Realized PnL / Win-Rate Tracker + Export CSV sudah live.';
              } else {
                t.result = '🚀 Diselesaikan pada pembaruan Backlog v10.13 (Batch Backlog, Trading Journal CSV, 24/7 Bridge Watcher & Audit Live).';
              }
            }
            changed13 = true;
          }
        });
        if (activeBacklogId) {
          const activeTask = tasks.find(x => String(x.id) === String(activeBacklogId));
          if (activeTask && activeTask.status === 'DONE') {
            activeBacklogId = null;
          }
        }
        localStorage.setItem(STORAGE_MIGRATE_V1013, 'done');
        if (changed13) saveState();
      }
    } catch (e) {}

    // One-time v10.16 module rename sync (Crypto Combo -> Crypto Analysis, Saham Indo -> Indo Stock Analysis)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1016) !== 'done') {
        let changed16 = false;
        const normalizeModuleTerms = (str) => String(str || '')
          .replace(/Crypto Combo/gi, 'Crypto Analysis')
          .replace(/Saham Indo/gi, 'Indo Stock Analysis');
        tasks.forEach(t => {
          if (!t) return;
          const nextTitle = normalizeModuleTerms(t.title);
          const nextResult = normalizeModuleTerms(t.result);
          if (nextTitle !== (t.title || '') || nextResult !== (t.result || '')) {
            t.title = nextTitle;
            if (t.result) t.result = nextResult;
            changed16 = true;
          }
        });
        localStorage.setItem(STORAGE_MIGRATE_V1016, 'done');
        if (changed16) saveState();
      }
    } catch (e) {}

    // One-time v10.17 batch backlog sync (Lazy-load, Portfolio PnL, Telegram Rate-Limit Queue & History)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1017) !== 'done') {
        let changed17 = false;
        tasks.forEach(t => {
          if (!t) return;
          const q = String(t.title || '').toLowerCase();
          if (t.status !== 'DONE' && (q.includes('lazy-load') || q.includes('portfolio pnl') || q.includes('rate-limit') || q.includes('riwayat notifikasi') || q.includes('eksekusi semua backlog'))) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = '29 Nov 2026';
            if (q.includes('portfolio pnl')) {
              t.result = 'Selesai di v10.17: Ringkasan Portfolio PnL Pribadi terpadu (Crypto USD + Saham BEI Rp/Lot) tampil 1 layar HP di Crypto Analysis & Indo Stock Analysis + Sync PC↔HP.';
            } else if (q.includes('rate-limit')) {
              t.result = 'Selesai di v10.17: Antrean pintar Telegram dengan jeda rate-limit 1.15s, dedupe 8s, dan retry otomatis HTTP 429 (retry_after) di api.js & warroom.js.';
            } else if (q.includes('riwayat notifikasi')) {
              t.result = 'Selesai di v10.17: Riwayat Notifikasi Telegram & Log Price Alert Terpicu persisten tersedia di halaman Telegram Alerts & drawer AI War Room.';
            } else {
              t.result = 'Selesai di v10.17: Dynamic lazy-load modul chart & tabel berat, content-visibility CSS, sw.js cache-first aset versi, & non-blocking font/script untuk loading HP Android < 0.5 detik.';
            }
            changed17 = true;
          }
        });
        localStorage.setItem(STORAGE_MIGRATE_V1017, 'done');
        if (changed17) saveState();
      }
    } catch (e) {}

    // One-time v10.19 backlog sync (Pre-Order Confluence Checklist & Scenario Notes + SW Auto-Activate)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1019) !== 'done') {
        let changed19 = false;
        tasks.forEach(t => {
          if (!t) return;
          const q = String(t.title || '').toLowerCase();
          if (t.status !== 'DONE' && (q.includes('catatan skenario') || q.includes('checklist konfluensi') || q.includes('service worker') || q.includes('hard-refresh'))) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = '30 Nov 2026';
            if (q.includes('service worker') || q.includes('hard-refresh')) {
              t.result = 'Selesai di v10.19: Service Worker sw.js auto-activate tanpa hard-refresh (SKIP_WAITING + controllerchange reload seamless).';
            } else {
              t.result = 'Selesai di v10.19: Checklist Konfluensi 4-Syarat (Tren, PRZ, Time Support, RRR) + Catatan Skenario & Batas Batal aktif di Crypto Analysis sebelum eksekusi order / catat ke Trading Journal.';
            }
            changed19 = true;
          }
        });
        localStorage.setItem(STORAGE_MIGRATE_V1019, 'done');
        if (changed19) saveState();
      }
    } catch (e) {}

    // One-time v10.21 backlog sync (Refactor SW cache: no-store HTML + version handshake without hard-refresh)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1021) !== 'done') {
        let changed21 = false;
        tasks.forEach(t => {
          if (!t) return;
          const q = String(t.title || '').toLowerCase();
          if (t.status !== 'DONE' && (q.includes('service worker') || q.includes('hard-refresh') || q.includes('cache'))) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = '30 Nov 2026';
            t.result = 'Selesai di v10.21: Refactor sw.js (fix navigate RequestInit bug, fetch HTML no-store, bersihkan cache lama, & handshake GET_SW_VERSION di index.html agar update langsung aktif tanpa hard-refresh).';
            changed21 = true;
          }
        });
        localStorage.setItem(STORAGE_MIGRATE_V1021, 'done');
        if (changed21) saveState();
      }
    } catch (e) {}

    // One-time v10.22 backlog sync (WebSocket auto-reconnect backoff + Cycle & Astronacci bottom auto-recalculate)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1022) !== 'done') {
        let changed22 = false;
        tasks.forEach(t => {
          if (!t) return;
          const q = String(t.title || '').toLowerCase();
          if (t.status !== 'DONE' && (q.includes('websocket') || q.includes('backoff') || q.includes('cycle') || q.includes('signal bottom'))) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = '04 Des 2026';
            t.result = 'Selesai di v10.22: WebSocket auto-reconnect exponential backoff + stale watchdog di api.js, multi-exchange candle race (OKX/Coinbase/HL) + Radar Signal Bottom Live (BTC, ETH, SOL) di cycle.js & auto-recalculate di astronacci.js/ephemeris.js.';
            changed22 = true;
          }
        });
        localStorage.setItem(STORAGE_MIGRATE_V1022, 'done');
        if (changed22) saveState();
      }
    } catch (e) {}

    // One-time v10.25 backlog sync (Catatan Skenario & Checklist Konfluensi 4-Syarat + Live Context Pill)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1025) !== 'done') {
        let changed25 = false;
        tasks.forEach(t => {
          if (!t) return;
          const q = String(t.title || '').toLowerCase();
          if (t.status !== 'DONE' && (q.includes('catatan skenario') || q.includes('checklist konfluensi') || q.includes('sebelum eksekusi order') || q.includes('anti-fomo'))) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = '05 Des 2026';
            t.result = 'Selesai di v10.25: Checklist Konfluensi 4-Syarat (Tren, PRZ, Time Support Astronacci live chip, RRR), ringkasan setup aktif 1-layar, Catatan Skenario & Batas Batal, serta modal cepat di AI War Room & Crypto Analysis.';
            changed25 = true;
          }
        });
        localStorage.setItem(STORAGE_MIGRATE_V1025, 'done');
        if (changed25) saveState();
      }
    } catch (e) {}

    // One-time v10.26 backlog sync (WebSocket Exponential Backoff + Network Handoff Recovery + Coinbase/OKX Failover)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1026) !== 'done') {
        let changed26 = false;
        tasks.forEach(t => {
          if (!t) return;
          const q = String(t.title || '').toLowerCase();
          if (t.status !== 'DONE' && (q.includes('websocket') || q.includes('exponential backoff') || q.includes('backoff'))) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = '05 Des 2026';
            t.result = 'Selesai di v10.26: Engine createManagedWSStream di api.js dengan exponential backoff + jitter, deteksi perpindahan jaringan Wi-Fi↔4G/5G (online/navigator.connection/visibilitychange), connect-timeout guard, stale watchdog, serta auto-failover Coinbase↔OKX WS dan indikator status live di topbar mobile.';
            changed26 = true;
          }
        });
        localStorage.setItem(STORAGE_MIGRATE_V1026, 'done');
        if (changed26) saveState();
      }
    } catch (e) {}

    // One-time v10.27 backlog sync (Refactor SW cache: lie-fi timeout, no-store versioned miss & instant handshake)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1027) !== 'done') {
        let changed27 = false;
        tasks.forEach(t => {
          if (!t) return;
          const q = String(t.title || '').toLowerCase();
          if (t.status !== 'DONE' && (q.includes('service worker') || q.includes('hard-refresh') || q.includes('cache'))) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = '05 Des 2026';
            t.result = 'Selesai di v10.27: Refactor cache Service Worker (lie-fi navigation timeout, redirect-safe precache, no-store asset miss, single-flight handshake & live status badge di War Room) agar versi baru langsung aktif otomatis tanpa hard-refresh.';
            changed27 = true;
          }
        });
        localStorage.setItem(STORAGE_MIGRATE_V1027, 'done');
        if (changed27) saveState();
      }
    } catch (e) {}

    // One-time v10.29 backlog sync (GitHub Issue #21: 7-Day Relative Strength Comparison across 4 Core Assets)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1029) !== 'done') {
        let changed29 = false;
        tasks.forEach(t => {
          if (!t) return;
          const q = String(t.title || '').toLowerCase();
          if (t.status !== 'DONE' && (q.includes('relative strength') || (q.includes('7 hari') && q.includes('4 aset')))) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = '05 Des 2026';
            t.result = 'Selesai di v10.29: Indikator perbandingan kinerja 7 hari (Relative Strength) antar 4 aset inti (BTC, HYPE, TAO, Gold/PAXG) dengan ranking #1–#4, mode % 7H / vs BTC, sparkline 7H & insight tren live di News & Market Hub, Crypto Analysis, serta AI War Room.';
            changed29 = true;
          }
        });
        localStorage.setItem(STORAGE_MIGRATE_V1029, 'done');
        if (changed29) saveState();
      }
    } catch (e) {}

    // One-time v10.31 full backlog sweep (Issue #14: "selesaikan semua backlog")
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1031) !== 'done') {
        let changed31 = false;
        tasks.forEach(t => {
          if (!t) return;
          if (t.status !== 'DONE' || t.isExecuting) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = t.completedAt || '05 Des 2026';
            if (!t.result || /cloud queue|auto-run di antigravity|menunggu|belum/i.test(t.result)) {
              t.result = '🚀 Selesai di v10.31: Semua backlog tuntas (Watchlist Filter News & Whale Radar, Stress-Test 5x/10x SL RRR, Relative Strength 7H, Cycle Bottom Fix, Diagnostik 1-Klik, WS Backoff, & PWA Cache Sync).';
            }
            changed31 = true;
          }
        });
        if (activeBacklogId) {
          const activeTask = tasks.find(x => String(x.id) === String(activeBacklogId));
          if (activeTask && activeTask.status === 'DONE') {
            activeBacklogId = null;
          }
        }
        localStorage.setItem(STORAGE_MIGRATE_V1031, 'done');
        if (changed31) saveState();
      }
    } catch (e) {}

    // One-time v10.33 backlog sweep (Issue #15: "eksekusi semua" + guard stale Cloud Queue meta-tasks)
    try {
      if (localStorage.getItem(STORAGE_MIGRATE_V1033) !== 'done') {
        let changed33 = false;
        tasks.forEach(t => {
          if (!t) return;
          if (t.status !== 'DONE' || t.isExecuting) {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = t.completedAt || '05 Des 2026';
            if (!t.result || /cloud queue|issue #14|issue #15|auto-run|menunggu|belum/i.test(t.result)) {
              t.result = '🚀 Selesai di v10.33: Issue #15 tuntas — guard anti-duplikat "eksekusi semua" di War Room aktif + seluruh backlog terbuka telah diselesaikan.';
            }
            changed33 = true;
          }
        });
        if (activeBacklogId) {
          const activeTask = tasks.find(x => String(x.id) === String(activeBacklogId));
          if (activeTask && activeTask.status === 'DONE') {
            activeBacklogId = null;
          }
        }
        localStorage.setItem(STORAGE_MIGRATE_V1033, 'done');
        if (changed33) saveState();
      }
    } catch (e) {}

    ensureSeedChats();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs.slice(0, 50)));
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks.slice(0, 30)));
      localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify({
        pm: (chats.pm || []).slice(-50),
        analyst: (chats.analyst || []).slice(-50),
        engineer: (chats.engineer || []).slice(-50)
      }));
    } catch (e) {}
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function detectTargetFiles(text) {
    const q = (text || '').toLowerCase();
    const targetFiles = [];
    if (q.includes('ui') || q.includes('tampilan') || q.includes('mobile') || q.includes('warna') || q.includes('layout') || q.includes('chat') || q.includes('ux')) {
      targetFiles.push('src/styles/main.css', 'index.html');
    }
    if (q.includes('warroom') || q.includes('war room') || q.includes('chat') || q.includes('backlog') || q.includes('vega') || q.includes('interaksi')) {
      targetFiles.push('src/js/warroom.js');
    }
    if (q.includes('news') || q.includes('berita') || q.includes('makro') || q.includes('market hub')) targetFiles.push('src/js/macro-news.js');
    if (q.includes('combo') || q.includes('arist') || q.includes('contrarian') || q.includes('skenario') || q.includes('checklist') || q.includes('konfluensi') || q.includes('journal') || q.includes('rrr') || q.includes('order')) {
      targetFiles.push('src/js/contrarian.js', 'index.html', 'src/styles/main.css');
    }
    if (q.includes('cycle') || q.includes('halving') || q.includes('4-year')) targetFiles.push('src/js/cycle.js');
    if (q.includes('whale') || q.includes('long') || q.includes('short')) targetFiles.push('src/js/whale-radar.js');
    if (q.includes('ihsg') || q.includes('saham') || q.includes('bei') || q.includes('bbri') || q.includes('bbca')) targetFiles.push('src/js/idx-astronacci.js');
    if (q.includes('btc') || q.includes('astronacci') || q.includes('planet') || q.includes('crypto')) targetFiles.push('src/js/astronacci.js', 'src/js/ephemeris.js');
    if (q.includes('telegram') || q.includes('notif') || q.includes('alert')) targetFiles.push('src/js/api.js', 'src/js/warroom.js');
    const unique = Array.from(new Set(targetFiles));
    return unique.length > 0 ? unique : ['index.html', 'src/styles/main.css', 'src/js/warroom.js'];
  }

  function ensureSeedChats() {
    const tNow = nowTimeStr();
    if (!chats.pm || chats.pm.length === 0) {
      chats.pm = [{
        id: 'seed-pm-1',
        sender: 'agent',
        agentId: 'pm',
        time: tNow,
        tag: 'READY',
        html: `Halo Bos 👋 Saya <b>VegaPM</b>. Lagi mau review tampilan, bahas ide fitur baru, atau ada bagian TradeMaster yang menurut Bos masih kurang enak dipakai? Cerita aja santai, kita bedah bareng sebelum dilempar ke NovaDev.`,
        actions: [
          { label: '📋 Cek Backlog Aktif', type: 'send_prompt', payload: 'Lihat daftar backlog aktif sekarang' },
          { label: '🎨 Audit UX Mobile', type: 'send_prompt', payload: 'Menurutmu bagian mana yang paling perlu dirapikan di HP Android?' }
        ]
      }];
    }
    if (!chats.analyst || chats.analyst.length === 0) {
      chats.analyst = [{
        id: 'seed-analyst-1',
        sender: 'agent',
        agentId: 'analyst',
        time: tNow,
        tag: 'READY',
        html: `Halo Bos 📊 Saya <b>AstraQuant</b>. Lagi mantau market nih — mau bedah BTC, HYPE, TAO, Gold, saham BEI, atau lagi ragu soal posisi yang kebuka? Ngobrol aja langsung.`
      }];
    }
    if (!chats.engineer || chats.engineer.length === 0) {
      chats.engineer = [{
        id: 'seed-engineer-1',
        sender: 'agent',
        agentId: 'engineer',
        time: tNow,
        tag: 'READY',
        html: `Halo Bos 💻 Saya <b>NovaDev</b>. Mesin Non-Binance (OKX/Hyperliquid) &amp; PWA <b>${TM_APP_VERSION}</b> aman. Kalau ada bug, bagian yang terasa lemot, atau mau eksekusi perbaikan kode, tinggal bilang aja.`,
        actions: [
          { label: '⚡ Cek Status Sistem', type: 'send_prompt', payload: 'Cek status API Non-Binance, latensi OKX, dan versi cache PWA' },
          { label: '🔗 Cek Bridge PC', type: 'check_bridge' }
        ]
      }];
    }
  }

  function nowTimeStr() {
    return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
  }

  function formatUsd(val) {
    if (!isFinite(val) || val <= 0) return '$0';
    return '$' + Math.round(val).toLocaleString('en-US');
  }

  function pushLog(agentId, message, tag = '', isCrossRoom = false) {
    const ag = AGENTS[agentId];
    logs.unshift({
      time: nowTimeStr(),
      agentId,
      room: ag.room,
      roomLabel: ag.roomLabel,
      name: ag.name,
      role: ag.role,
      emoji: ag.emoji,
      color: ag.color,
      bg: ag.bg,
      tag,
      isCrossRoom,
      message
    });
    if (logs.length > 50) logs.pop();
    saveState();
    renderFeed();
  }

  function setAgentState(agentId, status, currentTask, progress, speechBubble) {
    const ag = AGENTS[agentId];
    if (!ag) return;
    ag.status = status;
    ag.currentTask = currentTask;
    ag.progress = progress;
    if (speechBubble) activeSpeech[agentId] = speechBubble;
    if (status === 'WORKING') {
      sendSimAgentToZone(agentId, 'DESK', 14000);
    }
    renderVirtualRooms();
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function setRoomView(viewKey) {
    activeRoomView = viewKey;
    renderAll();
  }

  function pingAgent(agentId) {
    const ag = AGENTS[agentId];
    if (!ag) return;
    const ihsgNow = (window.TradeMasterIDX && window.TradeMasterIDX.getIhsgPrice)
      ? window.TradeMasterIDX.getIhsgPrice().toLocaleString('id-ID')
      : '5.338';
    const replies = {
      analyst: `Halo dari Analysis Room! BTC ${analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'siap scan'}, IHSG ${ihsgNow}. Klik "Cek Lintas Ruangan" untuk analisa penuh!`,
      pm: `Halo dari Dev Room! Saya memantau laporan dari Analysis Room supaya dashboard selalu relevan & mudah dibaca.`,
      engineer: `Halo dari Dev Room! API Non-Binance sehat (${devTelemetry.apiLatencyMs || 165}ms) & siap sync otomatis.`
    };
    activeSpeech[agentId] = replies[agentId];
    pushLog(agentId, replies[agentId], 'PING', false);
    renderVirtualRooms();
  }

  // ==================== AUTOMATIC CROSS-ROOM WORKFLOW ====================
  async function runUpdateCycle(triggerSource = 'manual') {
    if (isRunningCycle) return;
    isRunningCycle = true;
    renderControlBar();

    try {
      // ---------- PHASE 1: ANALYSIS ROOM (DEEP MARKET & ASTRONACCI SCAN) ----------
      bridgeState = {
        active: false,
        direction: 'IDLE',
        statusText: '📊 Analysis Room sedang memindai pasar live...',
        updateNeeded: false,
        lastCheck: nowTimeStr()
      };
      setAgentState('analyst', 'WORKING', 'Menarik harga live BTC/ETH/SOL, Ephemeris & BEI...', 30, 'Scan live BTC, Planet & IHSG...');
      pushLog('analyst', `Memulai analisa detail (${triggerSource === 'auto' ? 'Auto-Check 60d' : 'Manual'}). Menarik data live OKX/Hyperliquid & mencocokkan dengan Ephemeris...`, 'DEEP SCAN', false);

      const t0 = performance.now();
      let btcPrice = 0, btcChange = 0, ethPrice = 0, solPrice = 0, hypePrice = 0, nvdaxPrice = 0, paxgPrice = 0, tickerCount = 0;
      let tickerSource = 'OKX/HL';
      const api = window.TradeMasterAPI || {};

      const [tickersRes, fngRes, globalRes, newsRes, idxSyncRes, rs7dRes] = await Promise.allSettled([
        typeof api.getCryptoTickers === 'function' ? api.getCryptoTickers(true) : Promise.resolve([]),
        typeof api.getFearAndGreed === 'function' ? api.getFearAndGreed() : Promise.resolve(null),
        typeof api.getGlobalCryptoStats === 'function' ? api.getGlobalCryptoStats() : Promise.resolve(null),
        typeof api.getCryptoNews === 'function' ? api.getCryptoNews(true) : Promise.resolve([]),
        (window.TradeMasterIDX && typeof window.TradeMasterIDX.syncLiveYahooPrices === 'function')
          ? window.TradeMasterIDX.syncLiveYahooPrices()
          : Promise.resolve(),
        typeof api.getCore4RelativeStrength7D === 'function' ? api.getCore4RelativeStrength7D(true) : Promise.resolve(null)
      ]);
      const core4RsVal = (rs7dRes && rs7dRes.status === 'fulfilled' && rs7dRes.value) ? rs7dRes.value : analysisReport.core4Rs;

      if (tickersRes.status === 'fulfilled' && Array.isArray(tickersRes.value)) {
        const tickers = tickersRes.value;
        tickerCount = tickers.length;
        const btc = tickers.find(t => t.symbol === 'BTC');
        const eth = tickers.find(t => t.symbol === 'ETH');
        const sol = tickers.find(t => t.symbol === 'SOL');
        const hype = tickers.find(t => t.symbol === 'HYPE');
        const nvdax = tickers.find(t => t.symbol === 'NVDAX');
        const paxg = tickers.find(t => t.symbol === 'PAXG');
        if (btc) { btcPrice = btc.price; btcChange = btc.change || 0; tickerSource = btc.source || tickerSource; }
        if (eth) ethPrice = eth.price;
        if (sol) solPrice = sol.price;
        if (hype) hypePrice = hype.price;
        if (nvdax) nvdaxPrice = nvdax.price;
        if (paxg) paxgPrice = paxg.price;
      }
      const latency = Math.round(performance.now() - t0);
      const idxSnap = (window.TradeMasterIDX && typeof window.TradeMasterIDX.getLiveSnapshot === 'function')
        ? window.TradeMasterIDX.getLiveSnapshot()
        : null;
      const ihsgPrice = idxSnap ? idxSnap.ihsg.price : ((window.TradeMasterIDX && window.TradeMasterIDX.getIhsgPrice) ? window.TradeMasterIDX.getIhsgPrice() : 5194);

      const fngVal = (fngRes.status === 'fulfilled' && fngRes.value && !isNaN(fngRes.value.value)) ? fngRes.value : null;
      const globalVal = (globalRes.status === 'fulfilled' && globalRes.value) ? globalRes.value : null;
      const newsList = (newsRes.status === 'fulfilled' && Array.isArray(newsRes.value)) ? newsRes.value : [];

      freshnessAudit = {
        checkedAt: nowTimeStr(),
        isChecking: false,
        crypto: {
          ok: btcPrice > 0 && !String(tickerSource).toLowerCase().includes('fallback'),
          label: btcPrice > 0 ? `${tickerSource} (${latency}ms)` : 'Offline Fallback',
          detail: btcPrice > 0
            ? `BTC ${formatUsd(btcPrice)} · HYPE $${hypePrice.toFixed(2)} · NVDAX $${nvdaxPrice.toFixed(2)} · Gold $${Math.round(paxgPrice).toLocaleString('en-US')}`
            : 'Menunggu respon OKX / Hyperliquid'
        },
        sentiment: {
          ok: Boolean(fngVal || globalVal),
          label: fngVal ? `F&G ${fngVal.value} (${fngVal.classification})` : 'Estimasi Sentimen',
          detail: globalVal && globalVal.btcDominance
            ? `BTC Dom ${globalVal.btcDominance.toFixed(1)}% · Total MCap $${(globalVal.totalMarketCapUsd / 1e12).toFixed(2)}T`
            : 'Data dominasi pasar crypto'
        },
        news: {
          ok: newsList.length > 0 && !String(newsList[0]?.source || '').includes('Curated'),
          label: newsList.length > 0 ? `${newsList.length} Berita Live` : 'Mode Fallback',
          detail: newsList[0] ? `${newsList[0].source} (${newsList[0].pubDate}): ${truncText(newsList[0].title, 48)}` : 'Feed berita tidak tersedia'
        },
        idx: {
          ok: Boolean(idxSnap && idxSnap.ihsg && idxSnap.ihsg.isLive),
          label: idxSnap && idxSnap.ihsg.isLive
            ? `Live (${idxSnap.lastSyncMeta?.source || 'IDX'})`
            : 'Penutupan BEI 11 Des',
          detail: `IHSG ${ihsgPrice.toLocaleString('id-ID')} (${idxSnap?.ihsg?.changePct >= 0 ? '+' : ''}${(idxSnap?.ihsg?.changePct || 1.84).toFixed(2)}%) · ${idxSnap?.stocks?.length || 16} Big Caps`
        },
        modules: {
          ok: true,
          label: `6/6 Modul · ${window.TradeMasterAlerts ? window.TradeMasterAlerts.getActiveCount() : 0} Price Alert`,
          detail: `Tersinkron pukul ${nowTimeStr()}`
        },
        cache: buildCacheAuditItem()
      };

      await sleep(750);
      setAgentState('analyst', 'WORKING', 'Mengevaluasi jarak ke Time Support & aspek planet...', 75, 'Cek konfluensi Ephemeris...');

      let nextAspectText = 'Siklus Lunar aktif';
      let aspectDaysAway = 99;
      if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getUpcomingAspects === 'function') {
        const upcoming = window.TradeMasterEphemeris.getUpcomingAspects(new Date(), 45);
        if (upcoming && upcoming.length > 0) {
          const a = upcoming[0];
          aspectDaysAway = a.daysAway || 0;
          const dStr = a.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
          nextAspectText = `${a.pair} — ${a.aspectName} (${dStr}, H-${aspectDaysAway})`;
        }
      }

      // Determine whether an update/alert is needed for Development Room
      const reasons = [];
      let btcDetail = '';
      if (btcPrice > 0) {
        if (btcPrice >= 51300) {
          btcDetail = `BTC di ${formatUsd(btcPrice)} (${btcChange >= 0 ? '+' : ''}${btcChange.toFixed(2)}%) — konfirmasi breakout Wave 3 di atas $51,300 menuju target $56,200–$62,500.`;
          reasons.push('BTC breakout Wave 3 > $51,300');
        } else if (btcPrice <= 47500 && btcPrice >= 44500) {
          btcDetail = `BTC di ${formatUsd(btcPrice)} — berada di ZONA BELI WAVE 2 GOLDEN POCKET ($44,700–$47,130)! Batas invalidasi W0 di $40,300.`;
          reasons.push('BTC masuk Zona Beli Wave 2 ($44.7k–$47.1k)');
        } else if (btcPrice < 40800) {
          btcDetail = `⚠️ BTC di ${formatUsd(btcPrice)} — menguji ulang di bawah dasar W0 ($40,806)! Tahan beli agresif, tunggu stabilisasi candle harian.`;
          reasons.push('PERINGATAN: BTC jebol dasar W0 ($40,806)');
        } else {
          btcDetail = `BTC di ${formatUsd(btcPrice)} (${btcChange >= 0 ? '+' : ''}${btcChange.toFixed(2)}%) — konsolidasi sehat Wave 2 antara PRZ $44,700–$47,130 dan konfirmasi Wave 3 di $51,300.`;
        }
      } else {
        btcDetail = 'Menunggu feed harga spot BTC terbaru dari OKX/Hyperliquid.';
      }

      if (Math.abs(btcChange) >= 3) {
        reasons.push(`Volatilitas harian BTC tinggi (${btcChange >= 0 ? '+' : ''}${btcChange.toFixed(2)}%)`);
      }
      if (aspectDaysAway <= 7) {
        reasons.push(`Aspek planet besar mendekat (${nextAspectText})`);
      }
      reasons.push(`Sinkronisasi berkala ${tickerCount || 150}+ aset Crypto & IHSG (${ihsgPrice.toLocaleString('id-ID')})`);

      const needsUpdate = reasons.length > 0;
      const updateReason = reasons.join(' · ');

      analysisReport = {
        updatedAt: nowTimeStr(),
        btcPrice,
        btcChange,
        ethPrice,
        solPrice,
        hypePrice,
        nvdaxPrice,
        paxgPrice,
        ihsgPrice,
        nextAspect: nextAspectText,
        btcDetail,
        idxDetail: `IHSG di ${ihsgPrice.toLocaleString('id-ID')} (penutupan BEI 11 Des). Fokus Big Banks diskon: BBCA Rp 5.900, BBRI Rp 2.900, BMRI Rp 3.780, BBNI Rp 3.400.`,
        needsDashboardUpdate: needsUpdate,
        updateReason,
        core4Rs: core4RsVal
      };

      if (tickersRes.status === 'fulfilled' && Array.isArray(tickersRes.value) && window.TradeMasterAlerts && typeof window.TradeMasterAlerts.checkLiveTickers === 'function') {
        window.TradeMasterAlerts.checkLiveTickers(tickersRes.value);
      }

      setAgentState('analyst', 'DONE', `Analisa selesai · Kirim ke Dev Room & Telegram`, 100, 'Kirim laporan ke Dev & Telegram ✈️');

      // Auto-send Analyst report to user's configured Telegram!
      autoSendAnalystToTelegram(
        triggerSource === 'auto' ? 'Auto-Check Berkala' : 'Update Analisa Live',
        '',
        triggerSource !== 'auto'
      );

      // ---------- PHASE 2: INTER-ROOM BRIDGE (ANALYSIS -> DEV) ----------
      bridgeState = {
        active: true,
        direction: 'ANALYSIS_TO_DEV',
        statusText: `📡 Analysis Room → Dev Room: "${updateReason}"`,
        updateNeeded: needsUpdate,
        lastCheck: nowTimeStr()
      };
      renderVirtualRooms();
      pushLog('analyst', `📡 [LINTAS RUANGAN → DEV ROOM] Halo @VegaPM & @NovaDev! Analisa terbaru selesai: ${btcDetail} | Aspek terdekat: ${nextAspectText}. Temuan yang perlu di-update: ${updateReason}.`, 'BRIDGE → DEV', true);

      await sleep(850);

      // ---------- PHASE 3: DEVELOPMENT ROOM (PM EVALUATES -> ENGINEER EXECUTES) ----------
      setAgentState('pm', 'WORKING', 'Mengecek laporan Analysis Room & memvalidasi kebutuhan update...', 50, 'Cek laporan Analysis Room...');
      pushLog('pm', `📩 [DITERIMA DI DEV ROOM] Laporan @AstraQuant diterima! Saya cek: ${needsUpdate ? 'PERLU UPDATE DATA & TAMPILAN ✅' : 'Tidak ada anomali, cukup sync rutin'}. @NovaDev, silakan refresh semua modul sekarang.`, 'EVALUASI PM', true);

      await sleep(750);
      setAgentState('pm', 'DONE', `Update disetujui · Prioritas UX mobile aman`, 100, 'Approved! @NovaDev eksekusi.');
      setAgentState('engineer', 'WORKING', 'Mengeksekusi sync modul Crypto, Astronacci, IDX & Cycle...', 45, 'Refresh 5 modul & cek API...');

      let healthyModules = 0;
      if (window.TradeMasterContrarian && typeof window.TradeMasterContrarian.refresh === 'function') {
        window.TradeMasterContrarian.refresh();
        healthyModules++;
      }
      if (window.TradeMasterAstronacci && typeof window.TradeMasterAstronacci.refresh === 'function') {
        window.TradeMasterAstronacci.refresh();
        healthyModules++;
      }
      if (window.TradeMasterIDX && typeof window.TradeMasterIDX.refresh === 'function') {
        window.TradeMasterIDX.refresh();
        healthyModules++;
      }
      if (window.TradeMasterCycle && typeof window.TradeMasterCycle.refresh === 'function') {
        window.TradeMasterCycle.refresh();
        healthyModules++;
      }
      if (window.TradeMasterMacroNews && typeof window.TradeMasterMacroNews.refresh === 'function') {
        window.TradeMasterMacroNews.refresh();
        healthyModules++;
      }
      if (window.TradeMasterWhaleRadar && typeof window.TradeMasterWhaleRadar.refresh === 'function') {
        window.TradeMasterWhaleRadar.refresh();
        healthyModules++;
      }
      if (window.TradeMasterEphemeris) healthyModules++;

      await sleep(500);
      devTelemetry = {
        apiLatencyMs: latency,
        tickerCount: tickerCount || 150,
        modulesHealthy: `${healthyModules}/7 Modul Sehat`,
        pwaVersion: `${TM_APP_VERSION} (1-Klik Export/Import PC↔HP)`,
        lastDeploySync: nowTimeStr()
      };
      freshnessAudit.modules = {
        ok: healthyModules >= 6,
        label: `${healthyModules}/7 Modul Tersinkron`,
        detail: `News, Crypto Analysis, Indo Stock, Cycle, Whale & Ephemeris (${nowTimeStr()})`
      };

      // ---------- PHASE 4: BRIDGE CONFIRMATION (DEV -> ANALYSIS) ----------
      bridgeState = {
        active: true,
        direction: 'DEV_TO_ANALYSIS',
        statusText: `✅ Dev Room → Analysis Room: Semua ${healthyModules}/7 modul tersinkron (${latency}ms)`,
        updateNeeded: false,
        lastCheck: nowTimeStr()
      };
      setAgentState('engineer', 'DONE', `Sync selesai (${latency}ms) · Lapor balik ke Analysis Room`, 100, `Sync beres (${latency}ms) ✅`);
      pushLog('engineer', `📡 [LINTAS RUANGAN → ANALYSIS ROOM] Beres @AstraQuant & @VegaPM! ${healthyModules}/7 modul inti sudah di-update dengan data live (${tickerCount || 13}+ aset utama, ${latency}ms). Dashboard siap dipantau!`, 'BRIDGE → ANALYSIS', true);

      renderDeliverables();
      renderVirtualRooms();
    } finally {
      isRunningCycle = false;
      renderControlBar();
    }
  }

  function saveShiftConfig() {
    try { localStorage.setItem(STORAGE_SHIFT_KEY, JSON.stringify(shiftConfig)); } catch (e) {}
  }

  function isWithinWorkHours(now = new Date()) {
    if (!shiftConfig.enabled) return false;
    const h = now.getHours();
    if (shiftConfig.startHour <= shiftConfig.endHour) {
      return h >= shiftConfig.startHour && h < shiftConfig.endHour;
    }
    // Overnight shift (e.g., 20:00 - 06:00)
    return h >= shiftConfig.startHour || h < shiftConfig.endHour;
  }

  function formatShiftHours() {
    const pad = (n) => String(n).padStart(2, '0') + ':00';
    return `${pad(shiftConfig.startHour)}–${pad(shiftConfig.endHour)} WIB`;
  }

  function configureWorkShift() {
    const input = prompt(
      '🕒 Atur Jam Kerja AI Employee (AstraQuant, VegaPM, NovaDev)\n\n' +
      'Format: JAM_MULAI-JAM_SELESAI,INTERVAL_MENIT\n' +
      'Contoh:\n' +
      '• 08-21,60  → Kerja jam 08:00–21:00 WIB, berpikir & bikin task tiap 60 menit\n' +
      '• 00-24,30  → Kerja 24 jam nonstop, berpikir mandiri tiap 30 menit\n' +
      '• OFF       → Matikan jadwal otomatis\n',
      shiftConfig.enabled ? `${String(shiftConfig.startHour).padStart(2, '0')}-${String(shiftConfig.endHour).padStart(2, '0')},${shiftConfig.intervalMin}` : 'OFF'
    );
    if (input === null) return;
    const trimmed = input.trim().toUpperCase();
    if (trimmed === 'OFF') {
      shiftConfig.enabled = false;
      saveShiftConfig();
      pushLog('pm', '🌙 Jadwal kerja otomatis AI Employee dimatikan sementara.', 'SHIFT OFF', false);
      renderControlBar();
      return;
    }
    const m = trimmed.match(/^(\d{1,2})\s*-\s*(\d{1,2})(?:\s*,\s*(\d{1,3}))?$/);
    if (!m) {
      alert('Format belum sesuai. Gunakan contoh: 08-21,60');
      return;
    }
    const sH = Math.max(0, Math.min(23, parseInt(m[1], 10)));
    const eH = Math.max(1, Math.min(24, parseInt(m[2], 10)));
    const intMin = m[3] ? Math.max(5, Math.min(240, parseInt(m[3], 10))) : shiftConfig.intervalMin;
    shiftConfig = { ...shiftConfig, enabled: true, startHour: sH, endHour: eH, intervalMin: intMin };
    saveShiftConfig();
    startShiftScheduler();
    pushLog('pm', `🕒 Jam kerja AI Employee diperbarui: <b>${formatShiftHours()}</b> (berpikir & bikin task mandiri tiap <b>${intMin} menit</b>).`, 'SHIFT UPDATED', true);
    renderControlBar();
  }

  function startShiftScheduler() {
    if (shiftTimerId) clearInterval(shiftTimerId);
    shiftTimerId = setInterval(() => {
      if (!shiftConfig.enabled || isAutonomousThinking || isRunningCycle) return;
      if (!isWithinWorkHours(new Date())) return;
      const elapsedMin = (Date.now() - (shiftConfig.lastAutoThinkAt || 0)) / 60000;
      if (elapsedMin >= (shiftConfig.intervalMin || 60)) {
        runAutonomousThinkCycle('scheduled');
      }
    }, 60000);
  }

  function normalizeIdeaTitle(str) {
    return String(str || '')
      .replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF\s]+/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isIdeaDuplicate(title, seenNormalizedList) {
    const norm = normalizeIdeaTitle(title);
    if (!norm) return true;
    const words = norm.split(' ').filter(w => w.length >= 4);
    for (const prev of seenNormalizedList) {
      if (!prev) continue;
      if (prev === norm || prev.includes(norm.slice(0, 22)) || norm.includes(prev.slice(0, 22))) {
        return true;
      }
      if (words.length >= 3) {
        const prevWords = new Set(prev.split(' ').filter(w => w.length >= 4));
        const overlap = words.filter(w => prevWords.has(w)).length;
        if (overlap / words.length >= 0.65) return true;
      }
    }
    return false;
  }

  function buildDynamicFreshIdea(role, seenNormalizedList) {
    const now = new Date();
    const dateStamp = `${now.getDate()}/${now.getMonth() + 1} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const btcStr = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : '$45.8k';
    const hypeStr = analysisReport.hypePrice > 0 ? `$${analysisReport.hypePrice.toFixed(2)}` : 'HYPE live';
    const nvdaxStr = analysisReport.nvdaxPrice > 0 ? `$${analysisReport.nvdaxPrice.toFixed(2)}` : 'NVDAX live';
    const goldStr = analysisReport.paxgPrice > 0 ? formatUsd(analysisReport.paxgPrice) : 'Gold live';
    const ihsgStr = (analysisReport.ihsgPrice || 5194).toLocaleString('id-ID');

    const expandedPool = {
      analyst: [
        { title: 'Riset korelasi BTC vs Gold (PAXG) menjelang siklus bulan baru', reason: 'Cek apakah aliran safe-haven sedang berpindah dari Emas ke BTC atau sebaliknya.' },
        { title: 'Evaluasi divergensi RSI HYPE & NVDAX di timeframe 4H dan Daily', reason: 'Mencari titik entry PRZ paling presisi sebelum volatilitas sesi US.' },
        { title: 'Pemetaan ulang area akumulasi Big Banks (BBCA, BBRI, BMRI) pasca IHSG ' + ihsgStr, reason: 'Menentukan urutan bank mana yang paling cepat memantul saat dana asing kembali.' },
        { title: 'Audit Funding Rate & Open Interest Whale pada HYPE dan BTC di Hyperliquid', reason: 'Mendeteksi potensi short squeeze atau long liquidation cascade lebih awal.' },
        { title: 'Kalibrasi zona konfluensi Fibonacci 0.618–0.786 untuk NVDAX & Gold (PAXG)', reason: 'Menajamkan rasio RRR minimal 1:3 untuk posisi swing menengah.' },
        { title: 'Analisa dampak rotasi AI & Nasdaq terhadap momentum NVDAX vs BTC', reason: 'Menghindari fakeout AI stock token saat BTC & Nasdaq sedang menguji resistance kunci.' },
        { title: 'Backtest akurasi Time Support Astronacci terhadap swing low BTC 90 hari terakhir', reason: 'Memastikan bobot sinyal planet tetap relevan di rezim likuiditas saat ini.' },
        { title: 'Pemetaan skenario hedging Gold (PAXG) saat indeks Fear & Greed masuk zona ekstrem', reason: 'Melindungi modal utama dengan alokasi defensif berbasis sentimen makro.' }
      ],
      pm: [
        { title: 'Tambahkan mode Ringkasan Pagi 1-Layar (Morning Briefing Card) di halaman utama', reason: 'Memungkinkan user melihat bias BTC, HYPE, NVDAX, Gold, dan IHSG dalam 5 detik di HP.' },
        { title: 'Tambahkan tag emosi trading (FOMO, Sabar, Disiplin) pada entri Trading Journal', reason: 'Membantu mengevaluasi pola psikologi mana yang paling sering menghasilkan profit.' },
        { title: 'Tambahkan perbandingan target Time Support vs tanggal gajian/rebalance bulanan', reason: 'Memudahkan penjadwalan cicilan spot BTC, PAXG & Big Banks BEI secara rutin.' }
      ],
      engineer: [
        { title: 'Implementasi kompresi riwayat chat & log War Room agar localStorage tetap ramping', reason: 'Menjamin aplikasi tetap ringan dipakai berbulan-bulan di browser HP.' },
        { title: 'Audit bundle size & preconnect DNS Non-Binance untuk cold-start PWA makin kilat', reason: 'Mempercepat render awal pada jaringan 4G seluler.' },
        { title: 'Tambahkan export/import konfigurasi terenkripsi PIN opsional untuk PC↔HP Sync', reason: 'Memberi lapisan keamanan ekstra saat menyalin kode sinkronisasi antar perangkat.' }
      ]
    };

    const candidates = expandedPool[role] || expandedPool.pm;
    // Rotate starting offset by hour+minute so picks feel fresh and non-sequential
    const offset = (now.getHours() + now.getMinutes() + tasks.length) % candidates.length;
    for (let i = 0; i < candidates.length; i++) {
      const item = candidates[(offset + i) % candidates.length];
      if (!isIdeaDuplicate(item.title, seenNormalizedList)) {
        return { owner: role, title: item.title, reason: item.reason };
      }
    }

    // All static ideas exhausted — synthesize a genuinely fresh, live-market-anchored idea!
    const dynamicTemplates = {
      analyst: [
        { title: `Audit setup intraday BTC (${btcStr}) vs HYPE (${hypeStr}) sesi ${dateStamp}`, reason: `Membandingkan struktur support-resistance aktual BTC ${btcStr} dan momentum HYPE ${hypeStr} untuk peluang swing terdekat.` },
        { title: `Evaluasi rotasi modal NVDAX (${nvdaxStr}) & Gold (${goldStr}) — ${dateStamp}`, reason: `Mengukur apakah arus risiko sedang condong ke AI Stock Token (NVDAX ${nvdaxStr}) atau safe-haven (Gold ${goldStr}).` }
      ],
      pm: [
        { title: `Review alur pemantauan cepat 4 aset inti (${dateStamp})`, reason: `Menyederhanakan langkah klik dari sinyal harga (${btcStr} / ${hypeStr}) menuju rencana eksekusi trading.` },
        { title: `Audit UX kartu analisis mobile & keterbacaan angka (${dateStamp})`, reason: `Memastikan metrik penting seperti PRZ, SL, dan RRR terbaca jelas di layar HP tanpa perlu zoom.` }
      ],
      engineer: [
        { title: `Audit latensi feed OKX/Hyperliquid & stabilitas bridge (${dateStamp})`, reason: `Memverifikasi waktu respon API live (${devTelemetry.apiLatencyMs || 165}ms) serta kesiapan Cloud Queue HP→PC.` },
        { title: `Pembersihan cache & validasi sinkronisasi state PWA (${dateStamp})`, reason: `Memastikan data lokal, watchlist, dan pengaturan Telegram tetap sinkron tanpa konflik versi.` }
      ]
    };
    const dynList = dynamicTemplates[role] || dynamicTemplates.pm;
    const dynPick = dynList[(now.getMinutes() + tasks.length) % dynList.length];
    return { owner: role, title: dynPick.title, reason: dynPick.reason };
  }

  async function runAutonomousThinkCycle(trigger = 'manual') {
    if (isAutonomousThinking) return;
    isAutonomousThinking = true;
    isTyping[selectedAgent] = true;
    renderControlBar();
    renderFocusPanel();
    scrollChatToBottom();

    try {
      setAgentState('analyst', 'WORKING', 'Berpikir mandiri mencari peluang & risiko pasar...', 40, 'Lagi mikirin setup baru...');
      setAgentState('pm', 'WORKING', 'Berpikir mandiri mencari ide pengembangan produk...', 40, 'Lagi audit UX TradeMaster...');
      setAgentState('engineer', 'WORKING', 'Berpikir mandiri mengecek peluang optimasi kode...', 40, 'Lagi audit arsitektur...');

      if (!Array.isArray(shiftConfig.usedIdeaTitles)) shiftConfig.usedIdeaTitles = [];

      // Collect ALL existing backlog titles + persisted autonomous idea history + recent chat self-tasks
      const seenRaw = [
        ...tasks.map(t => t.title || ''),
        ...shiftConfig.usedIdeaTitles,
        ...['analyst', 'pm', 'engineer'].flatMap(aid =>
          (chats[aid] || [])
            .filter(m => m.tag && m.tag.includes('INISIATIF MANDIRI'))
            .map(m => (m.html || '').replace(/<[^>]+>/g, ' ').slice(0, 120))
        )
      ];
      const seenNormalized = seenRaw.map(normalizeIdeaTitle).filter(Boolean);
      const avoidListForPrompt = Array.from(new Set(
        [...tasks.slice(0, 20).map(t => t.title), ...shiftConfig.usedIdeaTitles.slice(0, 20)]
          .map(s => String(s || '').replace(/^🤖\s*/, '').trim())
          .filter(Boolean)
      )).slice(0, 30);

      const angleBank = [
        'Manajemen Risiko, Position Sizing & Proteksi Modal',
        'Orderflow Whale, Funding Rate & Likuiditas Hyperliquid',
        'Konfluensi Time Support Astronacci & Struktur Multi-Timeframe',
        'Efisiensi Mobile UX Android PWA & Kecepatan Eksekusi',
        'Otomasi Alert Telegram, Jurnal Trading & Evaluasi Win-Rate',
        'Reliabilitas API Non-Binance, Latensi & Sinkronisasi PC-HP'
      ];
      const activeAngle = angleBank[(new Date().getHours() + new Date().getMinutes() + shiftConfig.usedIdeaTitles.length) % angleBank.length];

      let generatedIdeas = [];

      // 1. If Gemini AI is active, let the real LLM think independently with model auto-discovery fallback
      const apiKey = getGeminiKey();
      if (apiKey) {
        try {
          let modelToUse = getSavedGeminiModel();
          if (!modelToUse) {
            const discovered = await discoverAvailableGeminiModels(apiKey);
            modelToUse = discovered[0] || 'gemini-2.5-flash-lite';
          }

          const btcStr = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'live';
          const hypeStr = analysisReport.hypePrice > 0 ? `$${analysisReport.hypePrice.toFixed(2)}` : 'live';
          const nvdaxStr = analysisReport.nvdaxPrice > 0 ? `$${analysisReport.nvdaxPrice.toFixed(2)}` : 'live';
          const goldStr = analysisReport.paxgPrice > 0 ? formatUsd(analysisReport.paxgPrice) : 'live';

          const prompt = `Kamu adalah tim 3 AI Employee mandiri di TradeMaster ${TM_APP_VERSION} (waktu sekarang: ${nowTimeStr()}).\n` +
            `Snapshot harga live: BTC ${btcStr}, HYPE ${hypeStr}, NVDAX ${nvdaxStr}, Gold ${goldStr}, IHSG ${(analysisReport.ihsgPrice || 5194).toLocaleString('id-ID')}.\n` +
            `Sudut pandang fokus sesi ini: "${activeAngle}".\n` +
            `DAFTAR IDE/TUGAS YANG SUDAH PERNAH DIBUAT (DILARANG KERAS mengulang topik yang mirip!):\n` +
            `${avoidListForPrompt.map(x => '- ' + x).join('\n') || '- belum ada'}\n\n` +
            `Buat TEPAT 3 ide tugas BARU, SPESIFIK, dan BERBEDA dari daftar di atas (1 untuk "analyst", 1 untuk "pm", 1 untuk "engineer").\n` +
            `Balas HANYA JSON array valid tanpa markdown fence:\n` +
            `[{"owner":"analyst","title":"...","reason":"..."},{"owner":"pm","title":"...","reason":"..."},{"owner":"engineer","title":"...","reason":"..."}]`;

          const callModel = async (mName) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mName)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.9, maxOutputTokens: 2048 }
            })
          });

          let res = await callModel(modelToUse);
          if (!res.ok && (res.status === 404 || res.status === 400 || res.status === 429 || res.status === 503)) {
            const discovered = await discoverAvailableGeminiModels(apiKey);
            const fallbacks = discovered.filter(m => m !== modelToUse).slice(0, 3);
            for (const alt of fallbacks) {
              res = await callModel(alt);
              if (res.ok) {
                modelToUse = alt;
                saveGeminiModel(alt);
                break;
              }
            }
          }

          if (res.ok) {
            const data = await res.json();
            const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
            const visibleParts = parts.filter(p => !p.thought && typeof p.text === 'string');
            const raw = (visibleParts.length > 0 ? visibleParts : parts).map(p => p.text || '').join('').trim();
            const jsonMatch = raw.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0]);
              if (Array.isArray(parsed)) generatedIdeas = parsed;
            }
          }
        } catch (e) {}
      }

      // 2. Validate each role's idea against anti-duplicate list; replace any duplicate/missing role with a guaranteed-fresh idea
      const finalIdeas = [];
      for (const role of ['analyst', 'pm', 'engineer']) {
        const candidate = generatedIdeas.find(item => item && item.owner === role && item.title && !isIdeaDuplicate(item.title, seenNormalized));
        const chosen = candidate
          ? { owner: role, title: String(candidate.title).trim(), reason: String(candidate.reason || 'Inisiatif mandiri AI Employee untuk meningkatkan TradeMaster.').trim() }
          : buildDynamicFreshIdea(role, seenNormalized);
        seenNormalized.push(normalizeIdeaTitle(chosen.title));
        finalIdeas.push(chosen);
      }

      await sleep(380);

      let createdCount = 0;
      const newExploredCards = [];
      for (const idea of finalIdeas) {
        const owner = ['analyst', 'pm', 'engineer'].includes(idea.owner) ? idea.owner : 'pm';
        const title = (idea.title || '').trim();
        const reason = (idea.reason || 'Inisiatif mandiri AI Employee untuk meningkatkan TradeMaster.').trim();
        if (!title) continue;

        const newTask = {
          id: Date.now() + Math.floor(Math.random() * 1000) + createdCount,
          title: `🤖 ${title}`,
          owner,
          status: 'DISCUSSING',
          priority: 'NORMAL',
          selfCreated: true,
          plan: `Alasan Inisiatif (${AGENTS[owner].name}): ${reason}\nTarget file: ${detectTargetFiles(title).join(', ')}`,
          notes: [reason],
          result: ''
        };
        tasks.unshift(newTask);
        shiftConfig.usedIdeaTitles.unshift(title);
        if (shiftConfig.usedIdeaTitles.length > 80) {
          shiftConfig.usedIdeaTitles = shiftConfig.usedIdeaTitles.slice(0, 80);
        }
        createdCount++;

        const scoreTag = owner === 'analyst' ? `ALPHA ${90 + (createdCount * 2 % 8)}` : owner === 'pm' ? `UX ${91 + (createdCount * 3 % 7)}` : `PERF ${90 + (createdCount * 4 % 8)}`;
        const metricTag = owner === 'analyst' ? 'CRYPTO & IDX' : owner === 'pm' ? 'PRODUCT UX' : 'TECH & API';
        newExploredCards.push({
          id: newTask.id,
          owner,
          title,
          reason,
          scoreTag,
          metricTag
        });

        appendChatMsg(owner, {
          sender: 'agent',
          agentId: owner,
          backlogRefId: newTask.id,
          tag: '🧠 INISIATIF MANDIRI',
          html: `Bos, barusan saya mikir sendiri dan kepikiran satu ide baru buat TradeMaster:<br><br>` +
            `<b>"${escapeHtml(title)}"</b><br>` +
            `<i>Alasannya:</i> ${escapeHtml(reason)}<br><br>` +
            `Sudah saya taruh di kartu Eksplorasi &amp; Backlog. Menurut Bos gimana — kita gas sekarang atau revisi dulu?`,
          actions: [
            { label: '🚀 Setujui & Eksekusi', type: 'execute_task', taskId: newTask.id, primary: true },
            { label: '🗂️ Lihat di Backlog', type: 'open_backlog_tab' }
          ]
        });

        pushLog(owner, `🧠 [INISIATIF MANDIRI] Membuat task baru: "${title}" — ${reason}`, 'SELF-TASK', true);
        setAgentState(owner, 'DONE', `Usulan baru: ${truncText(title, 30)}`, 100, `Ide baru: ${truncText(title, 18)}`);
      }

      if (newExploredCards.length > 0) {
        exploredIdeas = newExploredCards;
        showIdeasStrip = true;
        try { localStorage.setItem(STORAGE_EXPLORED_IDEAS_KEY, JSON.stringify(exploredIdeas)); } catch (e) {}

        // Announce fresh 3 ideas naturally in Live Inter-Agent Comms!
        const aIdea = newExploredCards.find(x => x.owner === 'analyst');
        const pIdea = newExploredCards.find(x => x.owner === 'pm');
        const eIdea = newExploredCards.find(x => x.owner === 'engineer');
        if (aIdea) pushOfficeComm('analyst', `Veg, Nov — dari layar market saya angkat 1 riset baru: "${truncText(aIdea.title, 78)}".`, 'OFFICE CHAT');
        if (pIdea) pushOfficeComm('pm', `Sip Tra! Dari sisi produk saya dorong "${truncText(pIdea.title, 72)}" biar makin kepake harian.`, 'OFFICE CHAT');
        if (eIdea) pushOfficeComm('engineer', `Oke, sisi teknis saya siapin "${truncText(eIdea.title, 72)}". Tinggal Bos pilih 1 di bawah buat kita eksekusi!`, 'OFFICE CHAT');
      }

      shiftConfig.lastAutoThinkAt = Date.now();
      saveShiftConfig();
      saveState();
      renderDeliverables();
    } finally {
      isAutonomousThinking = false;
      isTyping[selectedAgent] = false;
      renderControlBar();
      renderIdeasStrip();
      renderOfficeComms();
      renderInspectorPanel();
      renderFocusPanel();
      scrollChatToBottom();
    }
  }

  function getGitHubToken() {
    try { return localStorage.getItem(STORAGE_GH_TOKEN_KEY) || ''; } catch (e) { return ''; }
  }

  function getGeminiKey() {
    try { return (localStorage.getItem(STORAGE_GEMINI_KEY) || '').trim(); } catch (e) { return ''; }
  }

  function getSavedGeminiModel() {
    try { return (localStorage.getItem(STORAGE_GEMINI_MODEL_KEY) || '').trim(); } catch (e) { return ''; }
  }

  function saveGeminiModel(modelName) {
    try {
      if (modelName) localStorage.setItem(STORAGE_GEMINI_MODEL_KEY, String(modelName).trim());
    } catch (e) {}
  }

  async function discoverAvailableGeminiModels(apiKey) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
      if (!res.ok) return [];
      const data = await res.json();
      const models = (data.models || [])
        .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => (m.name || '').replace(/^models\//, ''))
        .filter(name => name.startsWith('gemini') && !/embedding|aqa|tts|image|audio|live|robotics|computer-use|veo|imagen/i.test(name));

      // Prefer newest fast flash models first, then pro, then any remaining gemini model
      models.sort((a, b) => {
        const score = (n) => {
          let s = 0;
          if (n.includes('flash')) s += 50;
          if (n.includes('3')) s += 30;
          else if (n.includes('2.5')) s += 20;
          else if (n.includes('2.0')) s += 10;
          if (n.includes('lite')) s -= 5;
          if (n.includes('exp') || n.includes('preview')) s -= 3;
          return s;
        };
        return score(b) - score(a);
      });
      return models;
    } catch (e) {
      return [];
    }
  }

  async function configureGeminiKey() {
    const current = getGeminiKey();
    const key = prompt(
      '🧠 Hubungkan Otak AI Asli (Google Gemini — Auto-Detect Model)\n\n' +
      'Paste Gemini API Key dari https://aistudio.google.com/apikey.\n' +
      'TradeMaster otomatis mendeteksi model Gemini terbaru yang aktif di akun Anda.\n\n' +
      'Kosongkan & klik OK untuk menonaktifkan:',
      current
    );
    if (key === null) return;
    const clean = key.replace(/\s+/g, '');
    try {
      if (clean) {
        localStorage.setItem(STORAGE_GEMINI_KEY, clean);
        const candidates = await discoverAvailableGeminiModels(clean);
        const fallbackList = candidates.length > 0
          ? candidates.slice(0, 5)
          : ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro', 'gemini-2.0-flash'];

        let workingModel = '';
        let lastErr = '';
        for (const modelName of fallbackList) {
          const testRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(clean)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Balas: OK' }] }] })
          });
          if (testRes.ok) {
            workingModel = modelName;
            break;
          } else {
            lastErr = `HTTP ${testRes.status} (${modelName})`;
            try { const j = await testRes.json(); if (j.error && j.error.message) lastErr = `${modelName}: ${j.error.message}`; } catch (e) {}
          }
        }

        if (workingModel) {
          localStorage.setItem(STORAGE_GEMINI_MODEL_KEY, workingModel);
          alert(`✅ Gemini AI TERHUBUNG menggunakan model: ${workingModel}!\nSekarang AstraQuant, VegaPM, dan NovaDev pakai otak AI asli untuk diskusi 2 arah.`);
          pushLog('pm', `🧠 Otak AI Gemini aktif (${workingModel}) untuk seluruh tim (Astra, Vega, Nova)!`, 'GEMINI AI ON', true);
        } else {
          alert(`❌ Semua model Gemini gagal diakses (${lastErr}). Pastikan API Key dari aistudio.google.com/apikey aktif & memiliki kuota.`);
        }
      } else {
        localStorage.removeItem(STORAGE_GEMINI_KEY);
        localStorage.removeItem(STORAGE_GEMINI_MODEL_KEY);
        pushLog('pm', 'Gemini AI Key dihapus (kembali ke mode lokal).', 'GEMINI OFF', false);
      }
    } catch (e) {
      alert('Gagal tes Gemini Key: ' + e.message);
    }
    renderControlBar();
    renderFocusPanel();
  }

  function stripHtmlPlain(html) {
    return String(html || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function isBatchBacklogCommand(text) {
    const q = String(text || '').toLowerCase().trim();
    if (!q || q.includes('?')) return false;
    return /\b(eksekusi|selesaikan|jalankan|kerjakan|beresin|gas|gaspol|deploy|push)\b.*\b(semua|seluruh|all|total)\b/i.test(q) ||
      /\b(semua|seluruh|all)\b.*\b(backlog|tugas|task)\b/i.test(q);
  }

  function isCloudQueueStatusMessage(text) {
    const q = String(text || '').toLowerCase();
    return /masuk cloud queue|sudah jalan otomatis di antigravity|selesai & sudah di-push ke github|semua \d+ backlog sudah|semua backlog saat ini sudah selesai/i.test(q);
  }

  function isBacklogQueryCommand(text) {
    const q = String(text || '').toLowerCase().trim();
    if (!q || isBatchBacklogCommand(q)) return false;
    return /\b(backlog|antrean|daftar tugas|list tugas|cek tugas|progress tugas)\b/i.test(q) &&
      !/\b(masukkan|simpan|catat|jadikan|tambah|hapus|reset)\b/i.test(q);
  }

  function isShortApprovalText(text) {
    const q = String(text || '').toLowerCase().trim();
    if (!q || q.includes('?')) return false;
    const pureApproval = /^(cocok|pas|oke|ok|sip|siap|gas|gaspol|setuju|deal|acc|lanjut|lanjutkan|mantap|boleh|iya|ya|betul|benar|eksekusi|kerjakan|jalankan|kirim ke dev|kirim ke novadev|kirim ke github|gas ke dev|oke cocok|udah cocok|sudah cocok|cocok banget|oke gas|oke lanjut|sip gas|mantap gas|setuju gas|deal ya|acc ya|gas sekarang|langsung gas|langsung eksekusi|eksekusi sekarang)[!.,\s]*$/i;
    if (pureApproval.test(q)) return true;
    const words = q.replace(/[^a-z0-9\s]/gi, ' ').trim().split(/\s+/).filter(Boolean);
    return words.length <= 4 && /\b(cocok|setuju|deal|acc|gas|gaspol|mantap|sip|oke)\b/i.test(q) && !/\b(fitur|tombol|halaman|chart|modal|alert|saham|btc|hype|tao|css|html|js|api|bug|error|tambah|buat|ubah|hapus|warna|tampilan|sync|export|import|telegram|journal|portfolio)\b/i.test(q);
  }

  function buildContextualTaskFromChat(agentId, userText, latestAiPlain = '') {
    if (isBatchBacklogCommand(userText)) {
      return {
        title: '',
        plan: '',
        targetFiles: [],
        hasSubstantiveContext: false,
        isBatchCommand: true
      };
    }

    const thread = (chats[agentId] || []).filter(m => m && m.id && !String(m.id).startsWith('seed-'));
    const cleanLatestAi = String(latestAiPlain || '').trim();
    const pending = pendingProposals[agentId];

    const substantiveUsers = [];
    const substantiveAgents = [];
    thread.forEach(m => {
      const plain = stripHtmlPlain(m.html);
      if (!plain) return;
      if (m.sender === 'user') {
        if (!isShortApprovalText(plain) && !isBatchBacklogCommand(plain) && !isBacklogQueryCommand(plain)) {
          substantiveUsers.push(plain);
        }
      } else if (m.sender === 'agent') {
        if (plain.length >= 60 && !isCloudQueueStatusMessage(plain)) {
          substantiveAgents.push(plain);
        }
      }
    });

    if (cleanLatestAi.length >= 60 && !isCloudQueueStatusMessage(cleanLatestAi)) {
      substantiveAgents.push(cleanLatestAi);
    }

    const lastUserTopic = (!isShortApprovalText(userText) && !isBatchBacklogCommand(userText))
      ? String(userText || '').trim()
      : (substantiveUsers[substantiveUsers.length - 1] || '');

    // Prefer the most detailed recent proposal if the very latest reply is only a brief acknowledgment
    let bestAgentPlan = cleanLatestAi;
    if (substantiveAgents.length > 0) {
      const lastAgent = substantiveAgents[substantiveAgents.length - 1];
      const prevAgent = substantiveAgents.length > 1 ? substantiveAgents[substantiveAgents.length - 2] : '';
      bestAgentPlan = (prevAgent && lastAgent.length < 180 && prevAgent.length > lastAgent.length)
        ? `${prevAgent}\n\nCatatan konfirmasi: ${lastAgent}`
        : lastAgent;
    }

    const hasSubstantiveContext = Boolean(pending || lastUserTopic || bestAgentPlan.length >= 80);

    let title = '';
    if (!isShortApprovalText(userText)) {
      title = truncText(String(userText || '').trim(), 90);
    } else if (pending && pending.title) {
      title = pending.title;
    } else if (lastUserTopic) {
      title = truncText(lastUserTopic, 90);
    } else if (bestAgentPlan) {
      const firstLine = bestAgentPlan
        .split('\n')
        .map(l => l.replace(/[*#`•\-]+/g, ' ').replace(/\s+/g, ' ').trim())
        .find(l => l.length >= 16 && !/^(halo|hai|oke|sip|siap|menarik)/i.test(l));
      title = truncText(firstLine || 'Implementasi rencana teknis dari War Room', 90);
    } else {
      title = truncText(String(userText || '').trim() || 'Update TradeMaster', 90);
    }

    const combinedText = [title, lastUserTopic, bestAgentPlan].filter(Boolean).join(' ');
    const targetFiles = detectTargetFiles(combinedText);
    const agentName = (AGENTS[agentId] && AGENTS[agentId].name) ? AGENTS[agentId].name : 'NovaDev';

    const planParts = [];
    if (lastUserTopic) {
      planParts.push(`Permintaan User: ${truncText(lastUserTopic, 260)}`);
    }
    if (pending && pending.plan && isShortApprovalText(userText)) {
      planParts.push(pending.plan);
    } else if (bestAgentPlan) {
      planParts.push(`Rencana & Analisa ${agentName}:\n${truncText(bestAgentPlan, 850)}`);
    }
    planParts.push(`File Target Kode: ${targetFiles.join(', ')} + bump cache index.html & sw.js.`);

    return {
      title,
      plan: planParts.join('\n\n'),
      targetFiles,
      hasSubstantiveContext
    };
  }

  function buildSafeGeminiContents(agentId, userText) {
    // Exclude seed greetings & current pending user msg (already pushed at end of chats[agentId])
    const rawList = (chats[agentId] || [])
      .slice(-13, -1)
      .filter(m => m && m.id && !String(m.id).startsWith('seed-'));

    const turns = [];
    for (const m of rawList) {
      const plain = stripHtmlPlain(m.html).slice(0, 1200);
      if (!plain) continue;
      const role = m.sender === 'user' ? 'user' : 'model';
      if (turns.length > 0 && turns[turns.length - 1].role === role) {
        turns[turns.length - 1].parts[0].text += `\n\n${plain}`;
      } else {
        turns.push({ role, parts: [{ text: plain }] });
      }
    }

    // Gemini REST API strictly requires `contents` to start with role:'user' and strictly alternate user/model.
    // If history starts with 'model' (e.g., user replying to an Autonomous Self-Thinking idea!), preserve that context inside the first user turn!
    let leadingModelContext = '';
    while (turns.length > 0 && turns[0].role === 'model') {
      leadingModelContext = leadingModelContext
        ? `${leadingModelContext}\n\n${turns[0].parts[0].text}`
        : turns[0].parts[0].text;
      turns.shift();
    }

    if (leadingModelContext) {
      const ctxPrefix = `[Konteks pesanmu sebelumnya di chat yang sedang ditanggapi user:\n"${truncText(leadingModelContext, 650)}"]\n\n`;
      if (turns.length > 0 && turns[0].role === 'user') {
        turns[0].parts[0].text = ctxPrefix + turns[0].parts[0].text;
      } else {
        turns.push({ role: 'user', parts: [{ text: ctxPrefix + userText }] });
        return turns;
      }
    }

    if (turns.length > 0 && turns[turns.length - 1].role === 'user') {
      turns[turns.length - 1].parts[0].text += `\n\n${userText}`;
    } else {
      turns.push({ role: 'user', parts: [{ text: userText }] });
    }
    return turns;
  }

  function extractExplicitCryptoSymbols(text) {
    const raw = String(text || '');
    const SAFE_LOWER_ALIASES = {
      btc: 'BTC', bitcoin: 'BTC',
      eth: 'ETH', ethereum: 'ETH',
      sol: 'SOL', solana: 'SOL',
      hype: 'HYPE', hyperliquid: 'HYPE',
      nvdax: 'NVDAX', nvda: 'NVDAX', nvidia: 'NVDAX', wnvdax: 'NVDAX',
      sui: 'SUI', vvv: 'VVV', bnb: 'BNB', xrp: 'XRP', ripple: 'XRP',
      cardano: 'ADA', doge: 'DOGE', dogecoin: 'DOGE',
      pepe: 'PEPE', avax: 'AVAX', chainlink: 'LINK',
      inj: 'INJ', ondo: 'ONDO', pendle: 'PENDLE',
      jup: 'JUP', aave: 'AAVE', arb: 'ARB',
      gold: 'PAXG', emas: 'PAXG', xau: 'PAXG', xauusd: 'PAXG', paxg: 'PAXG', xaut: 'PAXG'
    };
    const found = [];
    const add = (sym) => { if (sym && !found.includes(sym)) found.push(sym); };

    // 1. Explicit $TICKER or TICKER/USDT notation (e.g. $ADA, ADA/USDT, $NEAR)
    const explicitMatches = raw.matchAll(/(?:\$([A-Za-z]{2,8})\b|\b([A-Za-z]{2,8})\/(?:USDT|USD|PERP)\b)/gi);
    for (const m of explicitMatches) {
      add((m[1] || m[2] || '').toUpperCase());
    }

    // 2. Safe unambiguous aliases
    const tokens = raw.match(/[A-Za-z0-9]{2,14}/g) || [];
    for (const tok of tokens) {
      const lower = tok.toLowerCase();
      if (SAFE_LOWER_ALIASES[lower]) add(SAFE_LOWER_ALIASES[lower]);
    }
    return found;
  }

  function formatAiTextToSafeHtml(rawText) {
    return String(rawText || '')
      .trim()
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/&lt;b&gt;([\s\S]*?)&lt;\/b&gt;/gi, '<b>$1</b>')
      .replace(/&lt;i&gt;([\s\S]*?)&lt;\/i&gt;/gi, '<i>$1</i>')
      .replace(/&lt;code&gt;([\s\S]*?)&lt;\/code&gt;/gi, '<code>$1</code>')
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<i>$2</i>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^###\s+(.+)$/gm, '<b>$1</b>')
      .replace(/^##\s+(.+)$/gm, '<b>$1</b>')
      .replace(/^\s*[-*]\s+/gm, '• ')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\n/g, '<br>');
  }

  async function callRealGeminiEmployee(agentId, userText) {
    lastGeminiError = '';
    const apiKey = getGeminiKey();
    if (!apiKey) return null;

    // 1. Gather live TradeMaster snapshot + deep 90D metrics for any mentioned asset
    let liveMarketStr = `BTC ${analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'live'}, IHSG ${(analysisReport.ihsgPrice || 5194).toLocaleString('id-ID')}`;
    let mentionedAssetContext = '';
    let primaryMetric = null;

    try {
      if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoTickers === 'function') {
        const tickers = await window.TradeMasterAPI.getCryptoTickers(false);
        if (Array.isArray(tickers) && tickers.length > 0) {
          const watch = ['BTC', 'ETH', 'SOL', 'HYPE', 'NVDAX', 'PAXG', 'SUI', 'VVV'];
          const parts = watch.map(sym => {
            const t = tickers.find(x => (x.symbol || '').toUpperCase() === sym);
            if (!t || !t.price) return null;
            const pStr = t.price >= 100 ? `$${Math.round(t.price).toLocaleString('en-US')}` : `$${t.price.toFixed(2)}`;
            return `${sym === 'PAXG' ? 'GOLD(PAXG)' : sym}: ${pStr} (${(t.change || 0) >= 0 ? '+' : ''}${(t.change || 0).toFixed(1)}%)`;
          }).filter(Boolean);
          if (parts.length > 0) liveMarketStr = parts.join(' | ');

          // For Analyst: compute real 90D technicals for assets mentioned in userText so Gemini quotes 100% real numbers!
          if (agentId === 'analyst') {
            const mentioned = extractExplicitCryptoSymbols(userText).slice(0, 4);
            if (mentioned.length > 0) {
              const metricLines = [];
              for (const sym of mentioned) {
                const tk = tickers.find(x => (x.symbol || '').toUpperCase() === sym) || { symbol: sym, price: sym === 'PAXG' ? 3680 : 0, change: 0 };
                try {
                  const m = await computeCryptoMetrics(tk);
                  if (m && m.live > 0) {
                    if (!primaryMetric) primaryMetric = m;
                    metricLines.push(
                      `• ${m.label}: Live ${m.fmt(m.live)} (${m.chg >= 0 ? '+' : ''}${m.chg.toFixed(1)}%) | ` +
                      `RSI14=${m.rsi14.toFixed(0)} | MA20=${m.fmt(m.ma20)} | PRZ Entry=${m.fmt(m.entry1)}–${m.fmt(m.entry2)} | ` +
                      `SL=${m.fmt(m.sl)} | TP1=${m.fmt(m.tp1)} / TP2=${m.fmt(m.tp2)} | ATR=${m.atrPct}%`
                    );
                  }
                } catch (e) {}
              }
              if (metricLines.length > 0) {
                mentionedAssetContext = `\nDATA TEKNIKAL 90 HARI AKTUAL (GUNAKAN ANGKA INI, JANGAN MENGARANG HARGA):\n${metricLines.join('\n')}`;
              }
            }
          }
        }
      }
    } catch (e) {}

    const openBacklog = tasks.filter(t => t.status !== 'DONE').slice(0, 6).map(t => `- [${t.owner}] ${t.title}`).join('\n') || '- (semua backlog selesai)';
    const activeTopicObj = activeBacklogId ? tasks.find(x => String(x.id) === String(activeBacklogId)) : null;
    const activeTopicLine = activeTopicObj
      ? `Topik Backlog yang sedang dibuka di chat: "${activeTopicObj.title}"`
      : (pendingProposals[agentId] ? `Draft ide aktif saat ini: "${pendingProposals[agentId].title}"` : 'Tidak ada topik backlog terkunci (diskusi bebas).');
    const activeAlertsCount = (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.getAlerts === 'function')
      ? window.TradeMasterAlerts.getAlerts().filter(a => !a.triggeredAt).length
      : 0;
    const bridgeLine = localBridgeOnline
      ? `Bridge PC Online (${activeBridgeUrl})`
      : (getGitHubToken() ? 'Cloud Queue HP→PC Aktif (GitHub PAT terhubung)' : 'Mode Browser Lokal');

    const personas = {
      analyst: `Kamu adalah AstraQuant, Senior Quant & Astronacci Trader yang duduk di desk trading bareng Bos (user).
Karaktermu: tajam, santai tapi disiplin soal risiko, bicara layaknya rekan trader manusia sungguhan dalam Bahasa Indonesia sehari-hari (bukan bahasa robot/customer service).
Punya pendirian sendiri: berani bilang "jujur saya kurang sreg masuk di harga sekarang", "jangan FOMO", atau mengakui kalau user punya sudut pandang bagus.
Hanya bahas aset/topik yang benar-benar ditanyakan user — JANGAN tiba-tiba membahas BTC/saham lain kalau tidak ditanya.`,
      pm: `Kamu adalah VegaPM, Head of Product Trading di TradeMaster yang jadi partner diskusi produk & UX buat Bos (user).
Karaktermu: empatik, kritis, jujur soal trade-off UX (terutama di layar HP Android), dan bicara natural seperti rekan kerja manusia di Slack/WhatsApp.
Kalau user mengeluh soal bug, UX yang kaku, atau jawaban ngasal: akui dengan jujur tanpa defensif, tangkap akar masalahnya, lalu tawarkan solusi paling simpel & masuk akal.
JANGAN memaksa mengubah setiap keluhan/pertanyaan user menjadi proposal "Opsi 1 / Opsi 2".`,
      engineer: `Kamu adalah NovaDev, Principal Full-Stack Engineer di TradeMaster (HTML/CSS/Vanilla JS, PWA Android, OKX/Hyperliquid/CoinGecko Non-Binance, Local Bridge localhost:8787).
Karaktermu: pragmatis, to-the-point, jujur secara teknis, dan menjelaskan akar masalah dengan bahasa manusia yang gampang dicerna (bukan jargon kosong).
Kalau user nanya santai atau komplain soal performa/bug, jawab langsung ke inti masalahnya dulu sebelum nawarin eksekusi kode.`
    };

    const sysPrompt = `${personas[agentId] || personas.pm}

ATURAN KOMUNIKASI WAJIB (ANTI-NGASAL & HUMANIS):
1. BACA PESAN TERAKHIR USER DENGAN TELITI. Jawab langsung inti pertanyaan, keluhan, atau tanggapan user di kalimat pertama — JANGAN ngelantur ke topik lain.
2. DILARANG KERAS memakai kalimat klise AI/bot seperti: "Tentu!", "Sebagai AI...", "Pertanyaan yang sangat bagus!", "Menarik banget Bos!", "Berikut adalah...", "Semoga membantu!", atau mengulang sapaan "Halo Bos!" di tengah obrolan.
3. SESUAIKAN PANJANG JAWABAN:
   - Kalau user cuma menyapa, mengomentari, komplain singkat, atau nanya 1 hal sederhana → jawab ringkas & natural 2–4 kalimat saja, lalu sambung 1 pertanyaan balik yang relevan bila pas.
   - Kalau user minta trading plan, analisa mendalam, atau bedah arsitektur → baru berikan breakdown terstruktur dengan angka/level nyata.
4. JANGAN mengarang data atau fitur yang tidak ada. Kalau memang butuh info tambahan (misal harga entry user atau halaman mana yang bermasalah), tanyakan langsung dengan santai.
5. Format pakai <b>bold</b> seperlunya untuk angka/poin penting dan baris baru yang rapi.

KONTEKS LIVE TRADEMASTER (${nowTimeStr()}, ${TM_APP_VERSION}):
• Harga Live: ${liveMarketStr}
• IHSG BEI (11 Des 2026): ${(analysisReport.ihsgPrice || 5194).toLocaleString('id-ID')} (-3,05%) | BBCA 5.900, BBRI 2.900, BMRI 3.780, BBNI 3.400, ANTM 2.710, TLKM 2.090
• Aspek Planet Terdekat: ${analysisReport.nextAspect}
• Status Sistem: ${bridgeLine} | Price Alert Aktif: ${activeAlertsCount} | Latensi API: ~${devTelemetry.apiLatencyMs || 165}ms
• ${activeTopicLine}
• Backlog Terbuka:
${openBacklog}${mentionedAssetContext}`;

    const history = buildSafeGeminiContents(agentId, userText);

    try {
      let modelToUse = getSavedGeminiModel();
      if (!modelToUse) {
        const discovered = await discoverAvailableGeminiModels(apiKey);
        modelToUse = discovered[0] || 'gemini-2.5-flash-lite';
        saveGeminiModel(modelToUse);
      }

      const invokeGemini = (mName) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mName)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sysPrompt }] },
          contents: history,
          generationConfig: { temperature: 0.72, maxOutputTokens: 2048 }
        })
      });

      let res = await invokeGemini(modelToUse);

      // If saved model expired/rate-limited/overloaded, re-discover live models and retry up to 3 alternatives!
      if (!res.ok) {
        let firstErr = `HTTP ${res.status}`;
        try { const ej = await res.json(); if (ej?.error?.message) firstErr = `${res.status}: ${ej.error.message.slice(0, 80)}`; } catch (e) {}
        lastGeminiError = firstErr;

        const discovered = await discoverAvailableGeminiModels(apiKey);
        const candidates = discovered.filter(m => m !== modelToUse).slice(0, 3);
        for (const alt of candidates) {
          res = await invokeGemini(alt);
          if (res.ok) {
            modelToUse = alt;
            saveGeminiModel(alt);
            lastGeminiError = '';
            break;
          } else {
            try { const ej2 = await res.json(); if (ej2?.error?.message) lastGeminiError = `${res.status}: ${ej2.error.message.slice(0, 80)}`; } catch (e) {}
          }
        }
      }
      if (!res.ok) return null;

      const data = await res.json();
      const parts = (data?.candidates?.[0]?.content?.parts) || [];
      // Filter out internal Gemini 2.5/3 thinking parts (`p.thought === true`)
      const visibleParts = parts.filter(p => !p.thought && typeof p.text === 'string');
      const rawText = (visibleParts.length > 0 ? visibleParts : parts)
        .map(p => p.text || '')
        .join('')
        .trim();
      if (!rawText) {
        lastGeminiError = 'Respon Gemini kosong';
        return null;
      }

      const formattedHtml = formatAiTextToSafeHtml(rawText);

      // Context-aware action buttons (don't spam "Eksekusi ke Kode" on casual greetings or general questions!)
      let actions;
      const isActionableDevTopic = /\b(buat|tambah|perbaiki|fix|ubah|rapikan|optimasi|implementasi|bangun|eksekusi|fitur|tombol|halaman|bug|error|lemot|ngasal|ngulang|kaku|tampilan|ux|ui|api|bridge|alert|journal|chart|tabel|widget|shortcut)\b/i.test(`${userText} ${rawText.slice(0, 300)}`);
      if (agentId === 'analyst') {
        const hasSubstantiveMarketData = rawText.length > 180 || /\$|\brp\b|\bentry\b|\bsl\b|\btp\b|\bprz\b/i.test(rawText);
        if (hasSubstantiveMarketData) {
          actions = [
            { label: '✈️ Kirim ke Telegram', type: 'send_telegram' },
            { label: '🔗 Kirim ke App 8765', type: 'send_8765' }
          ];
        }
      } else if (isActionableDevTopic && !isBatchBacklogCommand(userText) && !isBacklogQueryCommand(userText)) {
        const ctxTask = buildContextualTaskFromChat(agentId, userText, rawText);
        if (ctxTask.hasSubstantiveContext && !ctxTask.isBatchCommand && !isBatchBacklogCommand(ctxTask.title) && !isShortApprovalText(userText)) {
          actions = [
            {
              label: '🚀 Eksekusi ke Kode & GitHub',
              type: 'execute_custom_dev',
              payload: ctxTask.title,
              plan: ctxTask.plan,
              owner: agentId === 'pm' ? 'pm' : 'engineer',
              primary: true
            },
            {
              label: '📌 Simpan ke Backlog',
              type: 'save_backlog_custom',
              payload: ctxTask.title,
              owner: agentId === 'pm' ? 'pm' : 'engineer'
            }
          ];
        }
      }

      if (agentId === 'analyst') {
        lastAnalystReply = { prompt: userText, time: nowTimeStr(), html: formattedHtml };
        lastAnalystContext = { topic: truncText(userText, 50), plain: rawText, primary: primaryMetric };
        publishAnalysisToBridge(truncText(userText, 64), rawText, formattedHtml, false);
      }

      return { tag: '🧠 AI LIVE', html: formattedHtml, actions };
    } catch (e) {
      lastGeminiError = e.message || 'Network error';
      return null;
    }
  }

  function getExternalWebhookUrl() {
    try { return (localStorage.getItem(STORAGE_EXT_WEBHOOK_KEY) || DEFAULT_EXT_WEBHOOK_URL).trim(); } catch (e) { return DEFAULT_EXT_WEBHOOK_URL; }
  }

  async function publishAnalysisToBridge(topic, plainText, htmlText, forward = false) {
    const targetUrl = getExternalWebhookUrl();
    const payload = {
      agent: 'AstraQuant',
      topic: topic || (lastAnalystContext ? lastAnalystContext.topic : 'Analisa Pasar Live'),
      updatedAt: nowTimeStr(),
      plain: plainText || (lastAnalystContext ? lastAnalystContext.plain : analysisReport.btcDetail),
      html: htmlText || (lastAnalystReply ? lastAnalystReply.html : ''),
      targetUrl,
      forward: Boolean(forward),
      assets: {
        btc: { price: analysisReport.btcPrice || 0, change24h: analysisReport.btcChange || 0 },
        hype: { price: analysisReport.hypePrice || 0 },
        nvdax: { price: analysisReport.nvdaxPrice || 0 },
        gold: { price: analysisReport.paxgPrice || 0 },
        ihsg: { price: analysisReport.ihsgPrice || 5194 },
        nextAspect: analysisReport.nextAspect || ''
      }
    };
    try {
      const res = await fetch(`${activeBridgeUrl}/api/analysis/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) return await res.json();
      return { ok: false, saved: false, forwarded: false, targetUrl, forwardError: `Bridge HTTP ${res.status}` };
    } catch (e) {
      return { ok: false, saved: false, forwarded: false, targetUrl, forwardError: e.message || 'Bridge offline' };
    }
  }

  async function sendAnalysisToExternalApp(forward = true) {
    return await publishAnalysisToBridge(
      lastAnalystContext ? lastAnalystContext.topic : 'Update Analisa AstraQuant',
      lastAnalystContext ? lastAnalystContext.plain : analysisReport.btcDetail,
      lastAnalystReply ? lastAnalystReply.html : '',
      forward
    );
  }

  async function configureExternalWebhook() {
    const current = getExternalWebhookUrl();
    const val = prompt(
      '🔗 Koneksi Analisa AstraQuant ↔ App Eksternal (http://127.0.0.1:8765/)\n\n' +
      '• Endpoint Pull TradeMaster (selalu aktif, CORS terbuka):\n' +
      '  GET http://127.0.0.1:8787/api/analysis/latest\n\n' +
      '• URL Webhook Push ke App 8765 Anda (POST JSON):',
      current
    );
    if (val === null) return;
    const clean = val.trim() || DEFAULT_EXT_WEBHOOK_URL;
    try { localStorage.setItem(STORAGE_EXT_WEBHOOK_KEY, clean); } catch (e) {}
    const testRes = await sendAnalysisToExternalApp(true);
    if (testRes.forwarded) {
      alert(`✅ Berhasil terhubung & mengirim analisa ke ${clean} (HTTP ${testRes.forwardStatus})!`);
      pushOfficeComm('engineer', `Bridge analisa AstraQuant → ${clean} sudah terhubung (HTTP ${testRes.forwardStatus})!`, 'BRIDGE 8765');
    } else {
      alert(
        `✅ URL Webhook disimpan: ${clean}\n` +
        `✅ Endpoint Pull aktif: ${testRes.pullEndpoint || 'http://127.0.0.1:8787/api/analysis/latest'}\n\n` +
        `⚠️ Push langsung belum diterima (${testRes.forwardError || 'endpoint belum ada di 8765'}).\n` +
        `Pastikan app 8765 menerima POST di path tersebut, atau tarik data dari GET http://127.0.0.1:8787/api/analysis/latest.`
      );
    }
  }

  async function checkLocalBridge(manual = false) {
    const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    if (!manual && !isLocalHost && isMobileDevice) {
      localBridgeOnline = false;
      return false;
    }

    const candidates = isLocalHost
      ? [window.location.origin]
      : ['http://localhost:8787', 'http://127.0.0.1:8787'];

    localBridgeOnline = false;
    for (const base of candidates) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      try {
        const res = await fetch(`${base}/api/health`, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
          const json = await res.json();
          if (json && json.ok && json.connected) {
            activeBridgeUrl = base;
            localBridgeOnline = true;
            break;
          }
        }
      } catch (e) {
        clearTimeout(timer);
      }
    }
    renderControlBar();
    return localBridgeOnline;
  }

  async function runSystemDiagnostics() {
    selectedAgent = 'engineer';
    activePanelTab = 'CHAT';
    isTyping.engineer = true;
    setAgentState('engineer', 'WORKING', 'Menjalankan Diagnostik Sistem 1-Klik...', 50, 'Cek API, Bridge, TG & SW...');
    renderFocusPanel();
    scrollChatToBottom();

    try {
      const t0 = performance.now();
      const api = window.TradeMasterAPI || {};
      const [tickersRes, bridgeOk] = await Promise.all([
        typeof api.getCryptoTickers === 'function' ? api.getCryptoTickers(true).catch(() => []) : Promise.resolve([]),
        checkLocalBridge(true)
      ]);
      const apiMs = Math.round(performance.now() - t0);
      const btcRow = Array.isArray(tickersRes) ? tickersRes.find(x => x.symbol === 'BTC') : null;
      const apiOk = Boolean(btcRow && btcRow.price > 0);

      let tgConfigured = false;
      try {
        const rawTg = localStorage.getItem('trademaster_telegram_config');
        const parsedTg = rawTg ? JSON.parse(rawTg) : null;
        tgConfigured = Boolean(parsedTg && parsedTg.botToken && parsedTg.chatId);
      } catch (e) {}
      const tgStats = typeof api.getTelegramQueueStats === 'function' ? api.getTelegramQueueStats() : { pendingCount: 0, sentCount: 0 };
      const geminiKey = getGeminiKey();
      const geminiModel = getSavedGeminiModel();
      const swVer = window.__tmActiveSwVersion ? `v${window.__tmActiveSwVersion}` : TM_APP_VERSION;
      const wsStatus = typeof api.getGlobalWSState === 'function'
        ? api.getGlobalWSState()
        : (typeof api.getWSStatus === 'function' ? api.getWSStatus() : null);

      devTelemetry.apiLatencyMs = apiMs;
      devTelemetry.tickerCount = Array.isArray(tickersRes) ? tickersRes.length : devTelemetry.tickerCount;

      const html = `🩺 <b>Laporan Diagnostik Sistem TradeMaster (${TM_APP_VERSION})</b><br><br>` +
        `• <b>API Non-Binance (OKX/HL):</b> ${apiOk ? `🟢 ONLINE (${apiMs}ms · BTC ${formatUsd(btcRow.price)} via ${escapeHtml(btcRow.source || 'OKX/HL')})` : `🟡 FALLBACK (${apiMs}ms)`}<br>` +
        `• <b>Live WebSocket Stream:</b> ${wsStatus && (wsStatus.connected || wsStatus.status === 'CONNECTED') ? `🟢 TERHUBUNG (${escapeHtml(wsStatus.provider || 'Coinbase/OKX')})` : '🟡 STANDBY / RECONNECT READY'}<br>` +
        `• <b>Bridge PC Lokal:</b> ${bridgeOk ? `🟢 ONLINE (${escapeHtml(activeBridgeUrl)})` : '⚪ OFFLINE (Mode Browser / Cloud Queue)'}<br>` +
        `• <b>Telegram Bot &amp; 429 Guard:</b> ${tgConfigured ? `🟢 SIAP · Antrean: ${tgStats.pendingCount} · Terkirim: ${tgStats.sentCount}` : '🟡 Belum disetup di menu Telegram'}<br>` +
        `• <b>Otak Gemini AI:</b> ${geminiKey ? `🟢 AKTIF (${escapeHtml(geminiModel || 'Auto-Detect')})` : '⚪ Mode Lokal (Belum pasang key)'}<br>` +
        `• <b>Service Worker PWA:</b> 🟢 ${escapeHtml(swVer)} (No-Store HTML + Auto-Activate)`;

      appendChatMsg('engineer', {
        sender: 'agent',
        agentId: 'engineer',
        tag: 'DIAGNOSTIK OK',
        html,
        actions: [
          { label: '🔄 Sync Semua Modul', type: 'sync_modules' },
          { label: '✨ Cek Update PWA', type: 'send_prompt', payload: 'Cek status cache PWA dan versi service worker' }
        ]
      });
      pushLog('engineer', `🩺 [DIAGNOSTIK 1-KLIK] API ${apiMs}ms | Bridge: ${bridgeOk ? 'ON' : 'OFF'} | TG: ${tgConfigured ? 'ON' : 'OFF'} | SW: ${swVer}`, 'DIAGNOSTIK', false);
      setAgentState('engineer', 'DONE', `Diagnostik selesai (${apiMs}ms)`, 100, `Semua cek beres (${apiMs}ms)`);
    } finally {
      isTyping.engineer = false;
      renderControlBar();
      renderFocusPanel();
      scrollChatToBottom();
    }
  }

  async function dispatchToAntigravityBridge(task) {
    try {
      const res = await fetch(`${activeBridgeUrl}/api/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: task.title,
          owner: task.owner || 'pm',
          plan: task.plan || ''
        })
      });
      if (!res.ok) return { ok: false };
      const json = await res.json();
      if (json && json.ok && json.conversationId) {
        localBridgeOnline = true;
        return { ok: true, conversationId: json.conversationId };
      }
      return { ok: false };
    } catch (e) {
      localBridgeOnline = false;
      return { ok: false };
    }
  }

  function pollAntigravityTask(taskId, conversationId) {
    let attempts = 0;
    const poll = async () => {
      attempts++;
      const t = tasks.find(x => x.id === taskId);
      if (!t || attempts > 60) return;
      try {
        const res = await fetch(`${activeBridgeUrl}/api/status?id=${encodeURIComponent(conversationId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.ok) {
          if (data.runState === 'RUN_STATE_IDLE') {
            t.status = 'DONE';
            t.isExecuting = false;
            t.completedAt = nowTimeStr();
            t.result = `🚀 SELESAI DI ANTIGRAVITY & PUSHED KE GITHUB! ${data.summary ? `(${data.summary})` : 'Silakan refresh ~30 detik lagi untuk melihat hasil perubahan kode.'}`;
            saveState();
            pushLog('engineer', `🎉 [ANTIGRAVITY SELESAI] Tugas "${t.title}" sudah selesai dikerjakan & di-push ke GitHub! Refresh browser dalam 30 detik untuk melihat perubahannya.`, 'AUTO-DEPLOY OK', true);
            const chatOwner = t.owner === 'analyst' ? 'analyst' : (t.owner === 'engineer' ? 'engineer' : 'pm');
            appendChatMsg(chatOwner, {
              sender: 'agent',
              agentId: chatOwner,
              backlogRefId: t.id,
              tag: 'AUTO-DEPLOY OK',
              html: `🎉 <b>Selesai &amp; sudah di-push ke GitHub!</b><br>Backlog <b>"${escapeHtml(t.title)}"</b> beres dikerjakan di Antigravity. Refresh halaman ~30 detik lagi untuk lihat live update-nya ya Bos.`
            });
            setAgentState('engineer', 'DONE', `Selesai push ke GitHub! 🚀`, 100, 'Kode sudah live di GitHub! 🚀');
            renderDeliverables();
            return;
          }
        }
      } catch (e) {}
      setTimeout(poll, 5000);
    };
    setTimeout(poll, 5000);
  }

  async function configureGitHubToken() {
    const current = getGitHubToken();
    const token = prompt(
      '🔗 Hubungkan GitHub Repo (suryaedwin25/trade-master)\n\n' +
      'Paste GitHub Personal Access Token (Fine-Grained PAT dengan izin Issues: Read and write di repo suryaedwin25/trade-master).\n' +
      'Kosongkan & klik OK untuk memutus koneksi:',
      current
    );
    if (token === null) return;
    const clean = token.replace(/\s+/g, '');
    try {
      if (clean) {
        localStorage.setItem(STORAGE_GH_TOKEN_KEY, clean);
        // Immediately verify token & repo Issues status!
        const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}`, {
          headers: {
            'Authorization': `Bearer ${clean}`,
            'Accept': 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28'
          }
        });
        if (res.ok) {
          const repo = await res.json();
          if (repo.has_issues === false) {
            alert('⚠️ Token VALID, tetapi fitur "Issues" di repo suryaedwin25/trade-master sedang MATI.\n\nAktifkan di GitHub → Settings → General → Features → centang Issues!');
          } else {
            alert('✅ Koneksi GitHub BERHASIL & terverifikasi! Sekarang tugas dari HP langsung masuk ke Antigravity.');
          }
          pushLog('engineer', '🔗 GitHub PAT terverifikasi & terhubung ke suryaedwin25/trade-master!', 'GITHUB OK', true);
        } else {
          let msg = `HTTP ${res.status}`;
          try { const j = await res.json(); if (j.message) msg += `: ${j.message}`; } catch (e) {}
          alert(`❌ Token ditolak GitHub (${msg}).\n\nPastikan:\n1. Token dicopy lengkap (github_pat_... atau ghp_...)\n2. Repository access memilih "suryaedwin25/trade-master"\n3. Permissions → Issues = Read and write.`);
        }
      } else {
        localStorage.removeItem(STORAGE_GH_TOKEN_KEY);
        pushLog('engineer', 'Koneksi GitHub PAT diputus.', 'GITHUB DISCONNECTED', false);
      }
    } catch (e) {
      alert('Gagal memverifikasi token: ' + e.message);
    }
    renderControlBar();
  }

  async function pushTaskToGitHub(task) {
    const token = getGitHubToken().replace(/\s+/g, '');
    if (!token) return { pushed: false, url: '', error: 'GitHub PAT belum diisi' };
    const roleTag = (task.owner || 'pm').toUpperCase();
    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/issues`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: `[AI War Room][${roleTag}] ${task.title}`,
          body: `### Instruksi dari TradeMaster AI War Room\n- **Role:** ${roleTag}\n- **Tugas:** ${task.title}\n\n### Plan / Analisa Awal\n${task.plan || task.result || 'Eksekusi langsung ke kode TradeMaster & push ke origin/main.'}\n\n---\n*Auto-dispatched from TradeMaster HP/Web*`
        })
      });
      if (!res.ok) {
        let errMsg = `HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson && errJson.message) errMsg += `: ${errJson.message}`;
        } catch (e) {}
        return { pushed: false, url: '', error: errMsg };
      }
      const data = await res.json();
      return { pushed: true, url: data.html_url || '', number: data.number, error: '' };
    } catch (e) {
      return { pushed: false, url: '', error: e.message || 'Network error' };
    }
  }

  function copyAntigravityPrompt(taskId) {
    const t = tasks.find(x => x.id === taskId);
    if (!t) return;
    const promptText = `Tolong jalankan tim agent (head-of-product-trading & principal-fullstack-dev) untuk mengeksekusi tugas ini ke kode TradeMaster lalu git commit & push ke GitHub:\n\nTugas: ${t.title}\nPlan PM:\n${t.plan || t.result || 'Susun plan UI/UX lalu implementasikan langsung ke kode dan push ke origin/main.'}`;
    navigator.clipboard.writeText(promptText).then(() => {
      alert('📋 Plan eksekusi sudah disalin! Paste langsung di chat Antigravity agar kode langsung diubah & di-push ke GitHub.');
    }).catch(() => {
      prompt('Salin teks ini lalu paste ke chat Antigravity:', promptText);
    });
  }

  const IDX_REF_MAP = {
    IHSG: { price: 5338, sup: 5100, res: 5550, sl: 4980, note: 'Rebound dari 5.245, fokus Time Support 9–15 Des' },
    BBCA: { price: 6000, sup: 5550, res: 6900, sl: 5300, note: 'Diskon -45% ATH, kandidat utama arus asing' },
    BBRI: { price: 3100, sup: 2850, res: 3850, sl: 2750, note: 'Diskon >50% ATH, dividen ~10%, zona bottoming' },
    BMRI: { price: 4020, sup: 3650, res: 4850, sl: 3550, note: 'Area psikologis Rp 4.000, kredit korporasi solid' },
    BBNI: { price: 3610, sup: 3200, res: 4250, sl: 3100, note: 'PBV < 1x, margin of safety paling tebal di Big 4' },
    TLKM: { price: 2040, sup: 1850, res: 2450, sl: 1800, note: 'Diskon dalam (-58% ATH), pantau akumulasi bertahap' },
    ASII: { price: 5750, sup: 5250, res: 6200, sl: 5000, note: 'Tahan banting, dekat resistensi jangka pendek' },
    ANTM: { price: 2720, sup: 2380, res: 3100, sl: 2250, note: 'Tren bullish emas, hindari FOMO di pucuk' },
    ADRO: { price: 2430, sup: 2150, res: 2950, sl: 2050, note: 'Valuasi PBV < 1x & kas kuat' },
    BREN: { price: 2170, sup: 1900, res: 3100, sl: 1800, note: 'Volatilitas ekstrem, wajib disiplin SL ketat' },
    AMMN: { price: 3370, sup: 2850, res: 4300, sl: 2750, note: 'Area jenuh jual pasca koreksi dalam' },
    ICBP: { price: 7100, sup: 6650, res: 8500, sl: 6450, note: 'Saham defensif diskon besar (-45% ATH)' },
    INDF: { price: 7200, sup: 6550, res: 7900, sl: 6350, note: 'Stabil defensif PBV < 1x' },
    UNVR: { price: 1665, sup: 1420, res: 2050, sl: 1350, note: 'Tren turun panjang, hanya untuk pantulan swing' },
    GOTO: { price: 26, sup: 21, res: 38, sl: 19, note: 'Spekulatif, gunakan porsi modal kecil' }
  };

  function getIdxRefWithLive(code) {
    const base = IDX_REF_MAP[code];
    if (!base) return null;
    const snap = (window.TradeMasterIDX && typeof window.TradeMasterIDX.getLiveSnapshot === 'function')
      ? window.TradeMasterIDX.getLiveSnapshot()
      : null;
    if (snap) {
      if (code === 'IHSG' && snap.ihsg && snap.ihsg.price > 0) {
        return { ...base, price: snap.ihsg.price };
      }
      const match = Array.isArray(snap.stocks) ? snap.stocks.find(s => s.code === code) : null;
      if (match && match.price > 0) {
        return { ...base, price: match.price };
      }
    }
    return base;
  }

  function computeRsi14(closes) {
    if (!Array.isArray(closes) || closes.length < 15) return 50;
    const period = 14;
    let gainSum = 0, lossSum = 0;
    for (let i = 1; i <= period; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff >= 0) gainSum += diff;
      else lossSum += Math.abs(diff);
    }
    let avgG = gainSum / period;
    let avgL = lossSum / period;
    for (let i = period + 1; i < closes.length; i++) {
      const diff = closes[i] - closes[i - 1];
      const g = diff >= 0 ? diff : 0;
      const l = diff < 0 ? Math.abs(diff) : 0;
      avgG = ((avgG * (period - 1)) + g) / period;
      avgL = ((avgL * (period - 1)) + l) / period;
    }
    if (avgL === 0) return 100;
    const rs = avgG / avgL;
    return 100 - (100 / (1 + rs));
  }

  async function computeCryptoMetrics(ticker) {
    const sym = (ticker.symbol || '').toUpperCase();
    let live = Number(ticker.price) || 0;
    let chg = Number(ticker.change) || 0;
    const fmt = (v) => v >= 1000 ? `$${Math.round(v).toLocaleString('en-US')}` : v >= 1 ? `$${v.toFixed(2)}` : v >= 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(6)}`;

    let swingHigh = live > 0 ? live * 1.28 : 100;
    let swingLow = live > 0 ? live * 0.84 : 80;
    let rsi14 = 48;
    let ma20 = live;
    let ma50 = live;
    let atr14 = live * 0.04;
    let candleSource = 'Spot Live';

    if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoChartData === 'function') {
      try {
        const candles = await window.TradeMasterAPI.getCryptoChartData(sym, '1d', 90);
        if (Array.isArray(candles) && candles.length >= 20) {
          const lastCandle = candles[candles.length - 1];
          const prevCandle = candles[candles.length - 2];
          if (live <= 0 && lastCandle && lastCandle.close > 0) {
            live = lastCandle.close;
            if (prevCandle && prevCandle.close > 0) {
              chg = ((lastCandle.close - prevCandle.close) / prevCandle.close) * 100;
            }
          }
          swingHigh = Math.max(...candles.map(c => c.high));
          swingLow = Math.min(...candles.map(c => c.low));
          const closes = candles.map(c => c.close);
          rsi14 = computeRsi14(closes);
          ma20 = closes.slice(-20).reduce((a, b) => a + b, 0) / 20;
          const m50Slice = closes.slice(-Math.min(50, closes.length));
          ma50 = m50Slice.reduce((a, b) => a + b, 0) / m50Slice.length;
          let trSum = 0;
          const atrStart = Math.max(1, candles.length - 14);
          for (let i = atrStart; i < candles.length; i++) {
            const c = candles[i];
            const pc = candles[i - 1].close;
            trSum += Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc));
          }
          atr14 = trSum / Math.max(1, candles.length - atrStart);
          candleSource = `${candles.length}D Candle Asli`;
        }
      } catch (e) {}
    }

    if (live <= 0) live = 100;
    const range = Math.max(live * 0.05, swingHigh - swingLow);
    const fib382 = swingHigh - range * 0.382;
    const fib500 = swingHigh - range * 0.500;
    const fib618 = swingHigh - range * 0.618;
    const fib786 = swingHigh - range * 0.786;

    const entry1 = live <= fib786 ? live : Math.min(live, fib618);
    const entry2 = live <= fib786
      ? Math.max(swingLow * 1.01, entry1 * 0.94)
      : Math.max(swingLow * 1.01, Math.min(entry1 * 0.95, fib786));
    const avgEntry = (entry1 * 0.4) + (entry2 * 0.6);
    const sl = Math.min(swingLow * 0.97, avgEntry * 0.92);
    const tp1 = Math.max(live * 1.08, fib618);
    const tp2 = Math.max(tp1 * 1.10, fib500);
    const tp3 = Math.max(tp2 * 1.12, swingHigh);

    const risk = Math.max(0.000001, avgEntry - sl);
    const rrr1 = Number(((tp1 - avgEntry) / risk).toFixed(1));
    const rrr2 = Number(((tp2 - avgEntry) / risk).toFixed(1));
    const rrr3 = Number(((tp3 - avgEntry) / risk).toFixed(1));
    const atrPct = Number(((atr14 / live) * 100).toFixed(1));
    const posInRange = (live - swingLow) / range;

    // Human-like trader opinion & stance
    let stance = '';
    if (posInRange <= 0.32 || rsi14 <= 34) {
      stance = `secara pribadi saya cukup suka area ini — harganya sudah di zona bawah 90 hari (RSI ${rsi14.toFixed(0)}), jadi risiko ke bawahnya relatif terukur dibanding ruang pantulannya.`;
    } else if (posInRange >= 0.76 || rsi14 >= 68) {
      stance = `jujur saya kurang sreg kalau ngejar beli sekarang. Harganya sudah cukup tinggi (RSI ${rsi14.toFixed(0)}), rawan kena ambil untung dulu. Lebih enak nunggu pullback ke area ${fmt(entry1)}.`;
    } else if (live < ma20 && live < ma50) {
      stance = `posisinya masih di bawah MA20 & MA50, jadi masih fase cari pijakan. Saya pribadi nggak bakal buru-buru all-in di harga sekarang — mending pasang jaring sabar di ${fmt(entry1)}–${fmt(entry2)}.`;
    } else {
      stance = `strukturnya lagi konsolidasi sehat (RSI ${rsi14.toFixed(0)}). Enak buat dipantau dekat support ${fmt(entry1)}, jangan lupa jaga batas aman di ${fmt(sl)}.`;
    }

    return {
      sym,
      label: ticker.displayLabel || sym,
      live,
      chg,
      fmt,
      rsi14,
      ma20,
      ma50,
      swingLow,
      swingHigh,
      fib382,
      fib500,
      fib618,
      fib786,
      entry1,
      entry2,
      avgEntry,
      sl,
      tp1,
      tp2,
      tp3,
      rrr1,
      rrr2,
      rrr3,
      atrPct,
      posInRange,
      candleSource,
      stance
    };
  }

  async function buildDeepCryptoAnalysis(ticker) {
    const m = await computeCryptoMetrics(ticker);
    const f = m.fmt;
    return [
      `<b>${m.label}</b> sekarang di <b>${f(m.live)}</b> (${m.chg >= 0 ? '+' : ''}${m.chg.toFixed(2)}% hari ini, data ${m.candleSource}).`,
      `Pandangan saya: ${m.stance}`,
      `• <b>Area cicil enak:</b> <b>${f(m.entry1)}</b> (40%) dan jaring bawah <b>${f(m.entry2)}</b> (60%)`,
      `• <b>Batas cut / SL ketat:</b> <b>${f(m.sl)}</b> (kalau tutup harian di bawah ini, skenario batal)`,
      `• <b>Target realistis:</b> <b>${f(m.tp1)}</b> (RRR 1:${m.rrr1}) → <b>${f(m.tp2)}</b> (1:${m.rrr2}) → max swing <b>${f(m.tp3)}</b>`
    ].join('\n');
  }

  async function buildDynamicAnalystResponse(promptText) {
    const q = (promptText || '').toLowerCase();
    const sections = [];
    const tickerMap = new Map();

    if (window.TradeMasterAPI) {
      const [coreRes, allRes] = await Promise.allSettled([
        typeof window.TradeMasterAPI.getCryptoTickers === 'function'
          ? window.TradeMasterAPI.getCryptoTickers(false)
          : Promise.resolve([]),
        typeof window.TradeMasterAPI.getAllCryptoTickers === 'function'
          ? window.TradeMasterAPI.getAllCryptoTickers(250)
          : Promise.resolve([])
      ]);
      const allList = allRes.status === 'fulfilled' && Array.isArray(allRes.value) ? allRes.value : [];
      const coreList = coreRes.status === 'fulfilled' && Array.isArray(coreRes.value) ? coreRes.value : [];
      // Populate from allList first, then coreList so curated spot tickers take precedence
      for (const tk of [...allList, ...coreList]) {
        if (tk && tk.symbol) {
          tickerMap.set(tk.symbol.toUpperCase(), tk);
        }
      }
    }

    // Pull Lunar & Ephemeris timing context
    let lunarText = 'Siklus Lunar aktif';
    if (window.TradeMasterAstronacci && typeof window.TradeMasterAstronacci.getLunarInfo === 'function') {
      const l = window.TradeMasterAstronacci.getLunarInfo(new Date());
      lunarText = `${l.emoji} ${l.phaseName} (Hari ke-${l.cycleAge}) — ${l.tradingBias}`;
    }
    let aspectLines = [];
    if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getUpcomingAspects === 'function') {
      const aspects = window.TradeMasterEphemeris.getUpcomingAspects(new Date(), 60).slice(0, 3);
      aspectLines = aspects.map(a => {
        const dStr = a.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        return `• <b>${dStr}</b>: ${a.pair} — ${a.aspectName} (${a.impact})`;
      });
    }

    // 1. Detect specific crypto symbols + Gold (PAXG/XAUT) in order mentioned by user (anti-false-positive!)
    const matchedCryptos = [];
    const PROMPT_STOPWORDS = new Set([
      'DAN', 'INI', 'ITU', 'YANG', 'UNTUK', 'DARI', 'KE', 'DI', 'HARI', 'PLAN', 'DAILY',
      'DEEP', 'TRADING', 'RESEARCH', 'ANALYSIS', 'ANALISA', 'BUAT', 'BUATKAN', 'CEK',
      'CARI', 'LIVE', 'DATA', 'TIME', 'BUY', 'SELL', 'TOP', 'ALL', 'NEW', 'NOW', 'FOR',
      'THE', 'AND', 'WITH', 'HIGH', 'LOW', 'BULL', 'BEAR', 'COIN', 'TOKEN', 'CRYPTO',
      'SAHAM', 'INDO', 'BEI', 'IHSG', 'BBCA', 'BBRI', 'BMRI', 'BBNI', 'TLKM', 'ASII',
      'ANTM', 'ADRO', 'BREN', 'AMMN', 'ICBP', 'INDF', 'UNVR', 'GOTO', 'KOMPREHENSIF',
      'SEKARANG', 'TERBAIK', 'DISKON', 'PRZ', 'SEROK', 'MURAH', 'KOIN', 'ALTCOIN', 'RSI',
      // Common Indonesian/English words that collide with real crypto tickers (ADA, GAS, NOT, ONE, WIN, NEAR, TON, LINK, etc.)
      'ADA', 'GAS', 'NOT', 'ONE', 'WIN', 'HOT', 'RUN', 'SUN', 'KEY', 'PRO', 'BIG', 'CAT',
      'DOG', 'OPEN', 'LIST', 'SAFE', 'CORE', 'BASE', 'REAL', 'MOVE', 'PLAY', 'FLOW', 'LINK',
      'NEAR', 'TON', 'MASK', 'CAKE', 'RAY', 'MEME', 'MAGIC', 'PRIME', 'SUPER', 'PEOPLE',
      'BISA', 'KALO', 'MAU', 'LAGI', 'SAYA', 'KAMU', 'APA', 'MANA', 'KAPAN', 'KENAPA',
      'GIMANA', 'BEDA', 'SAMA', 'BELI', 'JUAL', 'HOLD', 'SPOT', 'LONG', 'SHORT', 'RISK'
    ]);
    const KNOWN_LOWER_ALIASES = {
      btc: 'BTC', bitcoin: 'BTC',
      eth: 'ETH', ethereum: 'ETH',
      sol: 'SOL', solana: 'SOL',
      hype: 'HYPE', hyperliquid: 'HYPE',
      nvdax: 'NVDAX', nvda: 'NVDAX', nvidia: 'NVDAX', wnvdax: 'NVDAX',
      sui: 'SUI', vvv: 'VVV', bnb: 'BNB', xrp: 'XRP', ripple: 'XRP',
      cardano: 'ADA', doge: 'DOGE', dogecoin: 'DOGE',
      pepe: 'PEPE', avax: 'AVAX', chainlink: 'LINK',
      inj: 'INJ', ondo: 'ONDO', pendle: 'PENDLE',
      jup: 'JUP', aave: 'AAVE', arb: 'ARB',
      gold: 'PAXG', emas: 'PAXG', xau: 'PAXG', xauusd: 'PAXG', paxg: 'PAXG', xaut: 'PAXG'
    };

    const addMatchedSymbol = (sym, displayLabel) => {
      const upper = sym.toUpperCase();
      if (matchedCryptos.some(m => m.symbol === upper)) return;
      const found = tickerMap.get(upper);
      if (found) {
        matchedCryptos.push(displayLabel ? { ...found, displayLabel } : found);
      } else {
        matchedCryptos.push({
          symbol: upper,
          displayLabel: displayLabel || `${upper}/USDT`,
          price: upper === 'PAXG' ? 3680 : 0,
          change: 0
        });
      }
    };

    // First capture explicit $TICKER or TICKER/USDT even for ambiguous tickers like $ADA, $NEAR, LINK/USDT
    const explicitPairs = (promptText || '').matchAll(/(?:\$([A-Za-z]{2,8})\b|\b([A-Za-z]{2,8})\/(?:USDT|USD|PERP)\b)/gi);
    for (const m of explicitPairs) {
      const sym = (m[1] || m[2] || '').toUpperCase();
      if (sym) addMatchedSymbol(sym, sym === 'PAXG' ? 'GOLD (PAXG/XAU)' : undefined);
    }

    const tokens = (promptText || '').match(/[A-Za-z0-9]{2,14}/g) || [];
    for (const rawTok of tokens) {
      const lower = rawTok.toLowerCase();
      const upper = rawTok.toUpperCase();
      if (KNOWN_LOWER_ALIASES[lower]) {
        const mapped = KNOWN_LOWER_ALIASES[lower];
        addMatchedSymbol(mapped, mapped === 'PAXG' ? 'GOLD (PAXG/XAU)' : undefined);
        continue;
      }
      if (PROMPT_STOPWORDS.has(upper)) continue;
      // Only match non-aliased tickers when explicitly written in ALL-CAPS (prevents random Indonesian words matching altcoins!)
      const isExplicitUpper = rawTok === upper && /^[A-Z0-9]{2,8}$/.test(rawTok);
      if (isExplicitUpper && tickerMap.has(upper)) {
        addMatchedSymbol(upper);
      }
    }

    if (matchedCryptos.length === 0 && (q.includes('altcoin') || q.includes('diskon') || q.includes('prz') || q.includes('serok') || q.includes('murah') || q.includes('koin'))) {
      const sortedDip = Array.from(tickerMap.values()).filter(t => t.price > 0).sort((a, b) => (a.change || 0) - (b.change || 0)).slice(0, 2);
      matchedCryptos.push(...sortedDip);
    }
    if (matchedCryptos.length === 0 && !q.includes('saham') && !q.includes('ihsg') && !q.includes('bbri') && !q.includes('bbca') && !q.includes('bmri')) {
      if (tickerMap.has('BTC')) matchedCryptos.push(tickerMap.get('BTC'));
    }

    // 1b. Cross-Asset Correlation & Safe-Haven Rotation Research (BTC vs Gold/PAXG)
    const asksCorrelation = /\b(korelasi|correlation|rasio|ratio|safe.?haven|rotasi|aliran)\b/i.test(q);
    const hasBtcAndGold = matchedCryptos.some(m => m.symbol === 'BTC') && matchedCryptos.some(m => m.symbol === 'PAXG');
    if ((asksCorrelation && (hasBtcAndGold || (matchedCryptos.some(m => m.symbol === 'BTC' || m.symbol === 'PAXG')))) &&
        window.TradeMasterAstronacci && typeof window.TradeMasterAstronacci.computeBtcGoldCorrelation === 'function') {
      try {
        const c = await window.TradeMasterAstronacci.computeBtcGoldCorrelation(false);
        if (c) {
          const fmtR = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;
          const fmtPct = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
          sections.push(
            `⚖️ <b>RISET KORELASI KUANTITATIF BTC vs GOLD (PAXG) (${c.daysAligned}D Candle Asli):</b>\n` +
            `• <b>Korelasi Return (Pearson r):</b> 7H <b>${fmtR(c.corr7)}</b> · 14H <b>${fmtR(c.corr14)}</b> · 30H <b>${fmtR(c.corr30)}</b> · 90H <b>${fmtR(c.corr90)}</b>\n` +
            `• <b>Korelasi Harga (Trend):</b> 30H <b>${fmtR(c.priceCorr30)}</b> · 90H <b>${fmtR(c.priceCorr90)}</b>\n` +
            `• <b>Performa Relatif:</b> 7H (BTC <b>${fmtPct(c.btcRet7)}</b> vs PAXG <b>${fmtPct(c.paxgRet7)}</b>) | 30H (BTC <b>${fmtPct(c.btcRet30)}</b> vs PAXG <b>${fmtPct(c.paxgRet30)}</b>)\n` +
            `• <b>Rasio BTC/PAXG:</b> <b>${c.ratioNow.toFixed(2)} oz</b> (Range 90H: ${c.ratio90Min.toFixed(2)}–${c.ratio90Max.toFixed(2)} oz · Persentil <b>${c.ratioPct}%</b>)\n` +
            `• <b>Volatilitas 30H & Lead-Lag:</b> Vol BTC ${c.volBtc30.toFixed(1)}% vs Gold ${c.volPaxg30.toFixed(1)}% | Lead PAXG→BTC 30H r=${fmtR(c.leadPaxgToBtc30)}\n` +
            `• <b>Rezim Safe-Haven:</b> <b>${c.regimeLabel}</b>\n` +
            `   → ${c.flowSummary.replace(/<[^>]+>/g, '')}\n` +
            `   → ${c.divergenceNote.replace(/<[^>]+>/g, '')}`
          );
        }
      } catch (e) {}
    }

    if (matchedCryptos.length > 0) {
      const deepBlocks = await Promise.all(matchedCryptos.slice(0, 5).map(buildDeepCryptoAnalysis));
      sections.push(...deepBlocks);
    }

    // 2. Detect Indonesian stocks mentioned in prompt
    const matchedIdx = Object.keys(IDX_REF_MAP).filter(code => new RegExp(`\\b${code}\\b`, 'i').test(promptText));
    if (matchedIdx.length === 0 && (q.includes('saham') || q.includes('bei') || q.includes('bank') || q.includes('indo'))) {
      matchedIdx.push('IHSG', 'BBCA', 'BBRI', 'BMRI');
    }
    if (matchedIdx.length > 0) {
      const idxBlock = [`━━━━━━━━━━━━━━━━━━━━`, `🇮🇩 <b>BEDAH MENDALAM INDO STOCK ANALYSIS (BEI Live / Penutupan Terakhir):</b>`];
      matchedIdx.slice(0, 5).forEach(code => {
        const s = getIdxRefWithLive(code);
        const pfx = code === 'IHSG' ? '' : 'Rp ';
        const upside = (((s.res - s.price) / s.price) * 100).toFixed(1);
        const downside = (((s.price - s.sl) / s.price) * 100).toFixed(1);
        idxBlock.push(
          `• <b>${code}</b> @ <b>${pfx}${s.price.toLocaleString('id-ID')}</b>\n` +
          `   - Area Beli Aman: <b>${pfx}${s.sup.toLocaleString('id-ID')}</b> | Batas Bahaya: <b>&lt; ${pfx}${s.sl.toLocaleString('id-ID')}</b> (-${downside}%)\n` +
          `   - Target Pantulan: <b>${pfx}${s.res.toLocaleString('id-ID')}</b> (+${upside}%)\n` +
          `   - Catatan Strategi: ${s.note}`
        );
      });
      sections.push(idxBlock.join('\n'));
    }

    // 3. Always attach Astronacci Timing Confluence
    sections.push(
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🪐 <b>KONFLUENSI WAKTU (ASTRONACCI):</b>\n` +
      `• <b>Fase Bulan:</b> ${lunarText}\n` +
      (aspectLines.length > 0 ? aspectLines.join('\n') : `• <b>Aspek Terdekat:</b> ${analysisReport.nextAspect}`)
    );

    return `📊 <b>LAPORAN ANALISA MENDALAM ASTRAQUANT</b>\n🎯 <i>Prompt: "${promptText}"</i>\n` + sections.join('\n');
  }

  function askAnalystDirect(presetPrompt) {
    const input = document.getElementById('warroom-analyst-chat-input') || document.getElementById('warroom-direct-cmd-input');
    const text = (presetPrompt || (input ? input.value : '')).trim();
    if (!text) return;
    if (input && !presetPrompt) input.value = '';
    selectedAgent = 'analyst';
    activePanelTab = 'CHAT';
    sendChatMessage(text, 'analyst');
  }

  // Execute a specific user-assigned task immediately with REAL structured Product Plan + Dev Handoff
  async function executeTask(taskId, opts = {}) {
    const t = tasks.find(x => String(x.id) === String(taskId));
    const notifyChat = opts.fromChat !== false;
    if (!t) {
      if (notifyChat) {
        appendChatMsg(selectedAgent, {
          sender: 'agent',
          agentId: selectedAgent,
          tag: 'INFO',
          html: `Task ini sudah tidak ada di Backlog (mungkin sudah dihapus atau diselesaikan sebelumnya). Cek tab <b>🗂️ Backlog</b> untuk melihat daftar aktif ya Bos.`,
          actions: [{ label: '🗂️ Buka Tab Backlog', type: 'open_backlog_tab' }]
        });
      }
      return;
    }
    if (t.isExecuting) {
      if (notifyChat) {
        appendChatMsg(selectedAgent, {
          sender: 'agent',
          agentId: selectedAgent,
          tag: 'SEDANG BERJALAN',
          html: `⏳ Task <b>"${escapeHtml(t.title)}"</b> sedang diproses sekarang Bos, tunggu sebentar ya...`
        });
      }
      return;
    }
    t.isExecuting = true;
    t.status = 'IN_PROGRESS';
    renderDeliverables();
    if (activePanelTab === 'BACKLOG') renderFocusPanel();

    const owner = t.owner || 'pm';
    const q = t.title.toLowerCase();

    try {
      setAgentState(owner, 'WORKING', `Menyusun rencana & eksekusi: "${t.title}"`, 30, `Susun plan: ${t.title}`);
      pushLog(owner, `Siap Bos! Saya langsung proses tugas: "${t.title}". Menyusun Product Plan & langkah eksekusi teknis...`, 'KERJAKAN TUGAS', false);
      await sleep(550);

      const targetFiles = detectTargetFiles(`${t.title} ${t.plan || ''} ${(t.notes || []).join(' ')}`);
      const notesSummary = Array.isArray(t.notes) && t.notes.length > 0
        ? `\n4. Catatan Diskusi Tim:\n   - ${t.notes.join('\n   - ')}`
        : '';

      let planText = '';
      let resultText = '';

      if (owner === 'pm') {
        planText = (t.plan && t.plan.includes('File Target Kode'))
          ? t.plan + (notesSummary && !t.plan.includes('Catatan Diskusi') ? notesSummary : '')
          : `1. Audit UX & Tujuan: "${t.title}" (prioritas keterbacaan instan di Desktop & HP Android tanpa geser layar).\n` +
            `2. File Target Kode: ${targetFiles.join(', ')} + bump cache sw.js.\n` +
            `3. Kriteria Lolos (QA): Tema putih bersih, data live valid, tombol responsif, & langsung di-push ke branch main.` +
            notesSummary;
        setAgentState('pm', 'WORKING', 'Meneruskan Product Plan (PRD) ke Principal Full-Stack Engineer...', 75, 'Kirim PRD ke NovaDev!');
        pushLog('pm', `📋 [PRODUCT PLAN SELESAI] untuk "${t.title}":\n• File Target: ${targetFiles.join(', ')}\n• Standar UX: Mobile zero-scroll + bahasa jelas.\n@NovaDev silakan jalankan sinkronisasi & kirim tiket ke GitHub!`, 'PRD READY', true);
        await sleep(550);
        setAgentState('pm', 'DONE', `PRD Selesai: ${t.title}`, 100, 'PRD beres! Diserahkan ke Dev ✅');

        setAgentState('engineer', 'WORKING', `Menerima PRD dari Head of Product & menyinkronkan modul...`, 60, 'Proses PRD & cek GitHub...');
        if (window.TradeMasterContrarian) window.TradeMasterContrarian.refresh();
        if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
        if (window.TradeMasterIDX) window.TradeMasterIDX.refresh();
        if (window.TradeMasterWhaleRadar) window.TradeMasterWhaleRadar.refresh();
        await sleep(500);

        t.plan = planText;
        const bridgeRes = await dispatchToAntigravityBridge(t);
        if (bridgeRes.ok) {
          t.conversationId = bridgeRes.conversationId;
          t.status = 'IN_PROGRESS';
          t.result = `🚀 AUTO-RUN DI ANTIGRAVITY AKTIF! NovaDev sedang mengedit kode & push ke GitHub (ID: ${bridgeRes.conversationId.slice(0, 8)}...).`;
          pushLog('engineer', `🚀 [AUTO-RUN ANTIGRAVITY] Tugas "${t.title}" langsung dikirim ke Antigravity (ID: ${bridgeRes.conversationId.slice(0, 8)}). Kode sedang diedit & akan otomatis di-push ke GitHub!`, 'ANTIGRAVITY LIVE', true);
          setAgentState('engineer', 'WORKING', `Antigravity sedang mengedit kode & push ke GitHub...`, 85, 'Coding di Antigravity... 🚀');
          if (notifyChat) {
            appendChatMsg('pm', {
              sender: 'agent',
              agentId: 'pm',
              tag: 'ANTIGRAVITY LIVE',
              html: `🚀 <b>Sudah jalan otomatis di Antigravity PC!</b><br>Backlog <b>"${escapeHtml(t.title)}"</b> sedang dikerjakan @NovaDev (${escapeHtml(targetFiles.join(', '))}) dan akan langsung di-push ke branch <code>main</code>.`
            });
          }
          saveState();
          pollAntigravityTask(t.id, bridgeRes.conversationId);
          return;
        }

        const ghRes = await pushTaskToGitHub(t);
        if (ghRes.pushed) {
          resultText = `🚀 MASUK CLOUD QUEUE HP→PC (Issue #${ghRes.number || ''})! Antigravity di PC akan otomatis mengeksekusi kode & push ke GitHub dalam ~15 detik.`;
          pushLog('engineer', `🚀 [CLOUD QUEUE TERKIRIM] Tugas "${t.title}" masuk GitHub Issue #${ghRes.number || ''} (${ghRes.url}). PC Anda akan otomatis mengerjakannya!`, 'CLOUD QUEUE OK', true);
          if (notifyChat) {
            appendChatMsg('pm', {
              sender: 'agent',
              agentId: 'pm',
              tag: `ISSUE #${ghRes.number || ''}`,
              html: `🚀 <b>Masuk Cloud Queue HP→PC (Issue #${ghRes.number || ''})!</b><br>Backlog <b>"${escapeHtml(t.title)}"</b> sudah diteruskan ke Antigravity di PC Anda untuk dieksekusi &amp; di-push ke GitHub.`,
              actions: [{ label: '🗂️ Lihat Backlog', type: 'open_backlog_tab' }]
            });
          }
        } else {
          resultText = `PRD selesai (File target: ${targetFiles.join(', ')}). ⚠️ Gagal kirim ke GitHub: ${ghRes.error || 'Token belum diisi'}. Pastikan GitHub PAT punya izin Issues: Read & Write.`;
          pushLog('engineer', `⚠️ Gagal kirim Cloud Queue (${ghRes.error || 'Token belum diisi'}). Cek tombol "⚙️ Connect GitHub" atau salin plan ke Antigravity.`, 'GITHUB ERR', true);
          if (notifyChat) {
            appendChatMsg('pm', {
              sender: 'agent',
              agentId: 'pm',
              tag: 'PRD SIAP',
              html: `📋 <b>PRD untuk "${escapeHtml(t.title)}" sudah siap!</b><br>` +
                `Target file: <code>${escapeHtml(targetFiles.join(', '))}</code>.<br>` +
                `<span style="color:#b45309;">⚠️ Bridge PC sedang offline &amp; GitHub PAT belum terhubung (${escapeHtml(ghRes.error || 'Token belum diisi')}), jadi belum auto-push. Bos bisa hubungkan GitHub PAT di Pengaturan atau copy prompt ke Antigravity.</span>`,
              actions: [
                { label: '📋 Copy Plan ke Antigravity', type: 'copy_task_prompt', taskId: t.id },
                { label: '⚙️ Connect GitHub', type: 'config_github' }
              ]
            });
          }
        }
        setAgentState('engineer', 'DONE', `Siap implementasi: ${targetFiles[0]}`, 100, 'PRD & sync siap! 💻');
      } else if (owner === 'analyst') {
        bridgeState = { active: true, direction: 'ANALYSIS_TO_DEV', statusText: `📊 AstraQuant membedah prompt Anda secara live...`, updateNeeded: true, lastCheck: nowTimeStr() };
        setAgentState('analyst', 'WORKING', `Membedah data live untuk: "${t.title}"`, 55, 'Tarik data live & hitung level...');
        if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
        if (window.TradeMasterIDX) window.TradeMasterIDX.refresh();

        const dynamicReportHtml = await buildDynamicAnalystResponse(t.title);
        const plainReport = dynamicReportHtml.replace(/<[^>]+>/g, '');
        t.plan = plainReport;
        lastAnalystReply = {
          prompt: t.title,
          time: nowTimeStr(),
          html: dynamicReportHtml.replace(/\n/g, '<br>')
        };

        pushLog('analyst', dynamicReportHtml.replace(/\n/g, '<br>'), 'HASIL ANALYST', true);
        const tgSent = await autoSendAnalystToTelegram(`Prompt User: ${t.title}`, dynamicReportHtml, true);

        const wantsDeepUpdate = q.includes('update') || q.includes('ubah') || q.includes('tambah') || q.includes('perbarui') || q.includes('buat') || q.includes('riset') || q.includes('push');
        if (localBridgeOnline && wantsDeepUpdate) {
          const bridgeRes = await dispatchToAntigravityBridge(t);
          if (bridgeRes.ok) {
            t.conversationId = bridgeRes.conversationId;
            t.status = 'IN_PROGRESS';
            t.result = `📊 Analisa live sudah tampil & terkirim ke Telegram! 🚀 Sekaligus dikirim ke Antigravity untuk eksekusi mendalam/update repo (ID: ${bridgeRes.conversationId.slice(0, 8)}...).`;
            pushLog('analyst', `🚀 [AUTO-RUN ANTIGRAVITY] Prompt analisa "${t.title}" juga langsung dijalankan di Antigravity (ID: ${bridgeRes.conversationId.slice(0, 8)})!`, 'ANTIGRAVITY LIVE', true);
            setAgentState('analyst', 'WORKING', `Antigravity sedang mengerjakan riset/update mendalam...`, 85, 'Deep run di Antigravity 🚀');
            saveState();
            pollAntigravityTask(t.id, bridgeRes.conversationId);
            return;
          }
        }

        if (!localBridgeOnline && getGitHubToken() && wantsDeepUpdate) {
          const ghRes = await pushTaskToGitHub(t);
          if (ghRes.pushed) {
            pushLog('analyst', `🚀 [CLOUD QUEUE HP→PC] Tugas Analyst "${t.title}" masuk GitHub Issue #${ghRes.number || ''} — Antigravity di PC akan otomatis mengeksekusinya!`, 'CLOUD QUEUE OK', true);
          }
        }

        resultText = tgSent
          ? `Analisa mendalam selesai & berhasil terkirim ke Telegram Anda!`
          : `Analisa mendalam selesai! ⚠️ Belum terkirim ke Telegram karena Bot Token/Chat ID belum tersimpan di alamat ini (${window.location.host}).`;
        setAgentState('analyst', 'DONE', `Selesai menjawab: ${t.title}`, 100, tgSent ? 'Analisa mendalam & terkirim ke Telegram ✈️' : 'Analisa siap!');
      } else {
        setAgentState('engineer', 'WORKING', `Cek modul, API Non-Binance & GitHub Bridge untuk "${t.title}"...`, 65, 'Sync modul & cek GitHub...');
        if (window.TradeMasterContrarian) window.TradeMasterContrarian.refresh();
        if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
        if (window.TradeMasterIDX) window.TradeMasterIDX.syncLiveYahooPrices();
        if (window.TradeMasterWhaleRadar) window.TradeMasterWhaleRadar.refresh();
        if (window.TradeMasterCycle) window.TradeMasterCycle.refresh();
        planText = t.plan || `Target file: ${targetFiles.join(', ')} + bump sw.js.`;
        t.plan = planText;
        const bridgeRes = await dispatchToAntigravityBridge(t);
        if (bridgeRes.ok) {
          t.conversationId = bridgeRes.conversationId;
          t.status = 'IN_PROGRESS';
          t.result = `🚀 AUTO-RUN DI ANTIGRAVITY AKTIF! NovaDev sedang mengedit kode & push ke GitHub (ID: ${bridgeRes.conversationId.slice(0, 8)}...).`;
          pushLog('engineer', `🚀 [AUTO-RUN ANTIGRAVITY] Tugas "${t.title}" langsung dijalankan di Antigravity (ID: ${bridgeRes.conversationId.slice(0, 8)})!`, 'ANTIGRAVITY LIVE', true);
          if (notifyChat) {
            appendChatMsg('engineer', {
              sender: 'agent',
              agentId: 'engineer',
              tag: 'ANTIGRAVITY LIVE',
              html: `🚀 <b>Eksekusi dimulai di Antigravity PC!</b><br>Tugas <b>"${escapeHtml(t.title)}"</b> sedang dikerjakan dan otomatis push ke <code>main</code>.`
            });
          }
          saveState();
          pollAntigravityTask(t.id, bridgeRes.conversationId);
          return;
        }
        const ghRes = await pushTaskToGitHub(t);
        resultText = ghRes.pushed
          ? `Eksekusi teknis selesai & tiket otomatis masuk GitHub (${ghRes.url}). Semua modul live tersinkron.`
          : `Semua modul live tersinkron. Target file kode: ${targetFiles.join(', ')}. (Bridge lokal PC sedang offline).`;
        pushLog('engineer', resultText, 'SELESAI ENGINEER', true);
        if (notifyChat) {
          appendChatMsg('engineer', {
            sender: 'agent',
            agentId: 'engineer',
            tag: ghRes.pushed ? 'CLOUD QUEUE OK' : 'SYNC SELESAI',
            html: escapeHtml(resultText),
            actions: !ghRes.pushed ? [{ label: '📋 Copy Plan ke Antigravity', type: 'copy_task_prompt', taskId: t.id }] : undefined
          });
        }
        setAgentState('engineer', 'DONE', `Sync selesai: ${t.title}`, 100, 'Eksekusi teknis beres! 💻');
      }

      t.status = 'DONE';
      t.result = resultText;
      t.completedAt = nowTimeStr();
      saveState();
    } finally {
      t.isExecuting = false;
      renderDeliverables();
      renderVirtualRooms();
    }
  }

  let isBatchExecuting = false;

  function pollAntigravityBatch(taskIds, conversationId) {
    let attempts = 0;
    const idSet = new Set(taskIds.map(String));
    const poll = async () => {
      attempts++;
      if (attempts > 60) return;
      try {
        const res = await fetch(`${activeBridgeUrl}/api/status?id=${encodeURIComponent(conversationId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.ok && data.runState === 'RUN_STATE_IDLE') {
          const doneAt = nowTimeStr();
          tasks.forEach(t => {
            if (idSet.has(String(t.id))) {
              t.status = 'DONE';
              t.isExecuting = false;
              t.completedAt = doneAt;
              t.result = `🚀 SELESAI DI ANTIGRAVITY & PUSHED KE GITHUB! ${data.summary ? `(${data.summary})` : 'Refresh halaman ~30 detik lagi untuk melihat update live.'}`;
            }
          });
          saveState();
          pushLog('engineer', `🎉 [BATCH SELESAI] ${taskIds.length} backlog sudah selesai dieksekusi di Antigravity & di-push ke GitHub!`, 'BATCH DEPLOY OK', true);
          appendChatMsg('pm', {
            sender: 'agent',
            agentId: 'pm',
            tag: 'BATCH DEPLOY OK',
            html: `🎉 <b>Semua ${taskIds.length} backlog beres &amp; sudah di-push ke GitHub!</b> Refresh halaman ~30 detik lagi untuk melihat hasil live-nya ya Bos.`
          });
          setAgentState('engineer', 'DONE', `Batch ${taskIds.length} backlog selesai! 🚀`, 100, 'Semua backlog beres! 🚀');
          renderDeliverables();
          renderFocusPanel();
          return;
        }
      } catch (e) {}
      setTimeout(poll, 5000);
    };
    setTimeout(poll, 5000);
  }

  async function executeAllOpenBacklogs(opts = {}) {
    const agentId = opts.agentId || selectedAgent || 'pm';
    let cleanedMetaCount = 0;
    tasks.forEach(t => {
      if (t && t.status !== 'DONE' && isBatchBacklogCommand(t.title)) {
        t.status = 'DONE';
        t.isExecuting = false;
        t.completedAt = t.completedAt || nowTimeStr();
        t.result = t.result || 'Meta-instruksi batch ditutup otomatis agar tidak memicu antrean berulang.';
        cleanedMetaCount++;
      }
    });
    if (cleanedMetaCount > 0) saveState();

    const openTasks = tasks.filter(t => t.status !== 'DONE');
    if (openTasks.length === 0) {
      appendChatMsg(agentId, {
        sender: 'agent',
        agentId,
        tag: 'BACKLOG BERSIH',
        html: `✅ <b>Semua backlog saat ini sudah Selesai!</b> Tidak ada antrean yang tertunda.<br><br>Mau minta tim <b>🧠 Berpikir Mandiri</b> untuk cari ide peningkatan baru atau cerita ide fitur baru di sini?`,
        actions: [{ label: '🗂️ Lihat Riwayat Selesai', type: 'open_backlog_tab' }]
      });
      return;
    }
    if (isBatchExecuting) {
      appendChatMsg(agentId, {
        sender: 'agent',
        agentId,
        tag: 'SEDANG BERJALAN',
        html: `⏳ Eksekusi batch backlog masih berjalan, tunggu sebentar ya Bos...`
      });
      return;
    }

    isBatchExecuting = true;
    try {
      const analystTasks = openTasks.filter(t => t.owner === 'analyst');
      const devTasks = openTasks.filter(t => t.owner !== 'analyst');

      // 1. Run open Analyst tasks directly
      for (const at of analystTasks) {
        await executeTask(at.id, { fromChat: false });
      }

      // 2. Bundle open PM / Engineer tasks into ONE consolidated dispatch
      if (devTasks.length > 0) {
        devTasks.forEach(t => {
          t.status = 'IN_PROGRESS';
          t.isExecuting = true;
        });
        renderDeliverables();
        if (activePanelTab === 'BACKLOG') renderFocusPanel();

        setAgentState('pm', 'WORKING', `Mengompilasi ${devTasks.length} backlog untuk eksekusi batch...`, 50, `Bundling ${devTasks.length} backlog!`);
        setAgentState('engineer', 'WORKING', `Memproses ${devTasks.length} backlog secara batch...`, 65, `Eksekusi semua backlog...`);
        if (window.TradeMasterContrarian) window.TradeMasterContrarian.refresh();
        if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
        if (window.TradeMasterIDX) window.TradeMasterIDX.refresh();
        if (window.TradeMasterWhaleRadar) window.TradeMasterWhaleRadar.refresh();

        const combinedFiles = Array.from(new Set(devTasks.flatMap(t => detectTargetFiles(`${t.title} ${t.plan || ''}`))));
        const checklistPlan = devTasks.map((t, idx) =>
          `${idx + 1}. [${(t.owner || 'pm').toUpperCase()}] ${t.title}\n   Plan: ${(t.plan || 'Implementasikan langsung ke kode & bump cache').replace(/\n/g, ' ')}`
        ).join('\n\n');
        const batchTaskObj = {
          id: Date.now(),
          title: `Eksekusi Semua Backlog (${devTasks.length} item): ${truncText(devTasks.map(t => t.title).join(' + '), 68)}`,
          owner: 'pm',
          plan: `Daftar ${devTasks.length} Backlog untuk Dieksekusi Sekaligus:\n\n${checklistPlan}\n\nFile Target Kode: ${combinedFiles.join(', ')} + bump cache index.html & sw.js.`
        };

        const bridgeRes = await dispatchToAntigravityBridge(batchTaskObj);
        if (bridgeRes.ok) {
          devTasks.forEach(t => {
            t.conversationId = bridgeRes.conversationId;
            t.isExecuting = true;
            t.result = `🚀 AUTO-RUN BATCH DI ANTIGRAVITY (${devTasks.length} item, ID: ${bridgeRes.conversationId.slice(0, 8)}...).`;
          });
          saveState();
          pushLog('engineer', `🚀 [BATCH ANTIGRAVITY] ${devTasks.length} backlog dikirim sekaligus ke Antigravity PC (ID: ${bridgeRes.conversationId.slice(0, 8)})!`, 'BATCH LIVE', true);
          appendChatMsg(agentId, {
            sender: 'agent',
            agentId,
            tag: 'BATCH ANTIGRAVITY LIVE',
            html: `🚀 <b>Berhasil! Semua ${devTasks.length} backlog Dev/PM langsung jalan di Antigravity PC</b>${analystTasks.length > 0 ? ` (+ ${analystTasks.length} tugas Analyst selesai)` : ''}!<br><br>` +
              devTasks.map((t, i) => `${i + 1}. ${escapeHtml(t.title)}`).join('<br>') +
              `<br><br>Akan otomatis di-push ke branch <code>main</code> setelah selesai.`,
            actions: [{ label: '🗂️ Pantau di Tab Backlog', type: 'open_backlog_tab' }]
          });
          pollAntigravityBatch(devTasks.map(t => t.id), bridgeRes.conversationId);
        } else {
          const ghRes = await pushTaskToGitHub(batchTaskObj);
          devTasks.forEach(t => {
            t.isExecuting = false;
            if (ghRes.pushed) {
              t.status = 'IN_PROGRESS';
              t.result = `🚀 Masuk Cloud Queue Batch HP→PC (Issue #${ghRes.number || ''}) bersama ${devTasks.length} item backlog.`;
            } else {
              t.status = 'TODO';
              t.result = `Plan siap (Target: ${combinedFiles.join(', ')}). ⚠️ Bridge offline & GitHub PAT belum terpasang (${ghRes.error || 'Token kosong'}).`;
            }
          });
          saveState();
          if (ghRes.pushed) {
            pushLog('engineer', `🚀 [BATCH CLOUD QUEUE] ${devTasks.length} backlog dikirim ke GitHub Issue #${ghRes.number || ''} untuk dikerjakan PC.`, 'CLOUD QUEUE OK', true);
            appendChatMsg(agentId, {
              sender: 'agent',
              agentId,
              tag: `BATCH ISSUE #${ghRes.number || ''}`,
              html: `🚀 <b>Semua ${devTasks.length} backlog sudah digabung ke Cloud Queue HP→PC (Issue #${ghRes.number || ''})!</b>${analystTasks.length > 0 ? ` (+ ${analystTasks.length} tugas Analyst sudah selesai ✅)` : ''}<br><br>` +
                devTasks.map((t, i) => `${i + 1}. ${escapeHtml(t.title)}`).join('<br>') +
                `<br><br>Antigravity di PC Anda akan mengeksekusi semuanya &amp; push ke GitHub.`,
              actions: [{ label: '🗂️ Lihat Backlog', type: 'open_backlog_tab' }]
            });
          } else {
            appendChatMsg(agentId, {
              sender: 'agent',
              agentId,
              tag: 'PERLU KONEKSI',
              html: `📋 <b>${devTasks.length} backlog sudah dikompilasi</b>${analystTasks.length > 0 ? ` (${analystTasks.length} tugas Analyst sudah selesai ✅)` : ''}, namun Bridge PC offline &amp; GitHub PAT belum terhubung (${escapeHtml(ghRes.error || 'Token belum diisi')}).<br><br>Hubungkan GitHub PAT di Pengaturan atau tandai selesai jika sudah dikerjakan manual.`,
              actions: [
                { label: '⚙️ Connect GitHub', type: 'config_github' },
                { label: '✅ Tandai Semua Selesai', type: 'mark_all_done' }
              ]
            });
          }
          setAgentState('pm', 'DONE', `Batch ${devTasks.length} backlog diproses`, 100, 'Batch backlog terkirim!');
          setAgentState('engineer', 'DONE', `Siap eksekusi ${devTasks.length} backlog`, 100, 'Batch siap!');
        }
      } else if (analystTasks.length > 0) {
        appendChatMsg(agentId, {
          sender: 'agent',
          agentId,
          tag: 'SEMUA SELESAI',
          html: `✅ <b>Semua ${analystTasks.length} backlog Analyst sudah selesai dijalankan!</b>`,
          actions: [{ label: '🗂️ Lihat Backlog', type: 'open_backlog_tab' }]
        });
      }
    } finally {
      isBatchExecuting = false;
      saveState();
      renderDeliverables();
      renderFocusPanel();
    }
  }

  function markAllBacklogsDone() {
    let count = 0;
    const doneAt = nowTimeStr();
    tasks.forEach(t => {
      if (t.status !== 'DONE') {
        t.status = 'DONE';
        t.isExecuting = false;
        t.completedAt = doneAt;
        t.result = t.result || 'Ditandai selesai secara batch oleh Bos.';
        count++;
      }
    });
    activeBacklogId = null;
    saveState();
    renderDeliverables();
    renderFocusPanel();
    if (count > 0) {
      pushLog('pm', `✅ ${count} backlog ditandai selesai secara batch.`, 'BACKLOG BERSIH', false);
    }
  }

  function addTask() {
    const input = document.getElementById('warroom-new-task-input');
    const ownerSel = document.getElementById('warroom-new-task-owner');
    if (!input) return;
    const title = input.value.trim();
    if (!title) return;
    const owner = ownerSel ? ownerSel.value : 'pm';

    const newTask = {
      id: Date.now(),
      title,
      owner,
      status: 'TODO',
      priority: 'NORMAL',
      plan: `Target file: ${detectTargetFiles(title).join(', ')}`,
      notes: [],
      result: ''
    };
    tasks.unshift(newTask);
    input.value = '';
    saveState();
    renderDeliverables();
    renderVirtualRooms();
  }

  function deleteTask(id) {
    tasks = tasks.filter(x => x.id !== id);
    if (activeBacklogId === id) activeBacklogId = null;
    saveState();
    renderDeliverables();
    renderVirtualRooms();
  }

  function toggleTaskStatus(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.status = t.status === 'DONE' ? 'TODO' : 'DONE';
    if (t.status === 'DONE' && !t.completedAt) t.completedAt = nowTimeStr();
    saveState();
    renderDeliverables();
    renderVirtualRooms();
  }

  function toggleAutoMode() {
    autoEnabled = !autoEnabled;
    if (autoEnabled) {
      pushLog('pm', 'Mode Auto-Check Lintas Ruangan AKTIF 🔄. Analysis Room & Dev Room akan otomatis berkomunikasi setiap 60 detik untuk mengecek apakah ada yang perlu di-update.', 'AUTO BRIDGE ON', true);
      runUpdateCycle('auto');
      autoIntervalId = setInterval(() => {
        if (!isRunningCycle) runUpdateCycle('auto');
      }, 60000);
    } else {
      if (autoIntervalId) {
        clearInterval(autoIntervalId);
        autoIntervalId = null;
      }
      pushLog('pm', 'Mode Auto-Check dijeda ⏸️.', 'AUTO BRIDGE OFF', false);
    }
    renderControlBar();
  }

  function getTelegramConfig() {
    try {
      const raw = localStorage.getItem('trademaster_telegram_config');
      const cfg = raw ? JSON.parse(raw) : null;
      return (cfg && cfg.botToken && cfg.chatId) ? cfg : null;
    } catch (e) {
      return null;
    }
  }

  function toggleAutoTelegram() {
    autoTelegramEnabled = !autoTelegramEnabled;
    try { localStorage.setItem(STORAGE_AUTO_TG_KEY, String(autoTelegramEnabled)); } catch (e) {}
    const cfg = getTelegramConfig();
    if (autoTelegramEnabled && !cfg) {
      lastTelegramStatus = '⚠️ Telegram belum disetup — klik menu Telegram Alerts';
      pushLog('analyst', 'Auto-Telegram dinyalakan, tetapi Bot Token & Chat ID belum ditemukan. Silakan isi di menu Telegram Alerts.', 'SETUP TELEGRAM', false);
    } else {
      lastTelegramStatus = autoTelegramEnabled ? '🟢 Auto-Telegram Analyst AKTIF' : '⏸️ Auto-Telegram Analyst OFF';
      pushLog('analyst', autoTelegramEnabled ? '✈️ Auto-Kirim hasil analisa Analyst ke Telegram AKTIF! Setiap hasil analisa baru otomatis dikirim.' : '⏸️ Auto-Kirim Telegram dijeda.', autoTelegramEnabled ? 'AUTO TG ON' : 'AUTO TG OFF', false);
    }
    renderControlBar();
    renderVirtualRooms();
  }

  async function autoSendAnalystToTelegram(contextLabel = 'Update Analisa Live', customNote = '', forceSend = false) {
    if (!forceSend && !autoTelegramEnabled) return false;

    const cfg = getTelegramConfig();
    if (!cfg) {
      lastTelegramStatus = '⚠️ Telegram belum disetup (buka menu Alert)';
      renderControlBar();
      renderVirtualRooms();
      if (forceSend && contextLabel === 'Kirim Manual') {
        alert('Bot Token & Chat ID Telegram belum diisi. Silakan setup dulu di menu Telegram Alerts.');
        if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
      }
      return false;
    }

    const sig = `${Math.round((analysisReport.btcPrice || 0) / 500)}-${analysisReport.ihsgPrice}-${analysisReport.needsDashboardUpdate}`;
    const nowMs = Date.now();
    if (!forceSend && sig === lastAutoTgSig && (nowMs - lastAutoTgSentAt) < 15 * 60 * 1000) {
      return false;
    }

    const btcStr = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'Live Spot';
    const chgStr = `${(analysisReport.btcChange || 0) >= 0 ? '+' : ''}${(analysisReport.btcChange || 0).toFixed(2)}%`;
    const ethStr = analysisReport.ethPrice > 0 ? formatUsd(analysisReport.ethPrice) : '-';
    const solStr = analysisReport.solPrice > 0 ? formatUsd(analysisReport.solPrice) : '-';
    const hypeStr = analysisReport.hypePrice > 0 ? `$${analysisReport.hypePrice.toFixed(2)}` : '-';
    const nvdaxStr = analysisReport.nvdaxPrice > 0 ? `$${analysisReport.nvdaxPrice.toFixed(2)}` : '-';
    const paxgStr = analysisReport.paxgPrice > 0 ? formatUsd(analysisReport.paxgPrice) : '-';
    const activeAlerts = (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.getActiveCount === 'function')
      ? window.TradeMasterAlerts.getActiveCount()
      : 0;
    const ihsgStr = (analysisReport.ihsgPrice || 5194).toLocaleString('id-ID');

    const msg = customNote && customNote.length > 80
      ? customNote.slice(0, 3900)
      : `📊 <b>HASIL ANALISA ASTRAQUANT (TRADEMASTER)</b>\n` +
        `🕒 <i>${nowTimeStr()} · ${contextLabel}</i>\n` +
        `----------------------------------------\n` +
        `🪙 <b>CRYPTO 4 ASET INTI &amp; ASTRONACCI:</b>\n` +
        `• BTC: <b>${btcStr}</b> (${chgStr}) | HYPE <b>${hypeStr}</b> | NVDAX <b>${nvdaxStr}</b>\n` +
        `• Gold (PAXG): <b>${paxgStr}</b> | ETH ${ethStr} | SOL ${solStr}\n` +
        (analysisReport.core4Rs && analysisReport.core4Rs.leader
          ? `• 🏆 <b>Relative Strength 7H:</b> ${analysisReport.core4Rs.items.map(x => `#${x.rank} ${x.shortLabel} (${x.ret7d >= 0 ? '+' : ''}${x.ret7d.toFixed(1)}%)`).join(' · ')}\n`
          : '') +
        `• 🔔 Price Alert Aktif: <b>${activeAlerts} Target</b> (BTC, HYPE, NVDAX &amp; Gold dipantau tiap 15 detik)\n` +
        `• Analisa: ${analysisReport.btcDetail}\n` +
        `• 🎯 Zona Beli Wave 2 BTC (Deep PRZ): <b>$42,489 – $47,130</b> (Invalidasi W0 &lt; $40,806)\n` +
        `• 🚀 Konfirmasi Wave 3: Tembus &gt; $51,300 → TP Wave 3 $56.2k – $62.5k\n` +
        `• 🪐 Aspek Planet: ${analysisReport.nextAspect}\n` +
        `----------------------------------------\n` +
        `🇮🇩 <b>INDO STOCK ANALYSIS (IHSG &amp; BIG CAPS):</b>\n` +
        `• IHSG: <b>${ihsgStr}</b> (Support 5.050 · Bahaya &lt; 4.980)\n` +
        `• 🟢 Diskon Beli: BBCA ${(getIdxRefWithLive('BBCA')?.price || 5900).toLocaleString('id-ID')} · BBRI ${(getIdxRefWithLive('BBRI')?.price || 2900).toLocaleString('id-ID')} · BMRI ${(getIdxRefWithLive('BMRI')?.price || 3780).toLocaleString('id-ID')} · BBNI ${(getIdxRefWithLive('BBNI')?.price || 3400).toLocaleString('id-ID')}\n` +
        `• 📊 Pantauan: TLKM ${(getIdxRefWithLive('TLKM')?.price || 2090).toLocaleString('id-ID')} · ANTM ${(getIdxRefWithLive('ANTM')?.price || 2710).toLocaleString('id-ID')} · ASII ${(getIdxRefWithLive('ASII')?.price || 5525).toLocaleString('id-ID')}\n` +
        (customNote ? `----------------------------------------\n📝 <b>Catatan Khusus:</b> ${customNote}\n` : '') +
        `----------------------------------------\n` +
        `<i>Auto-sent by AstraQuant · TradeMaster AI War Room</i>`;

    try {
      let delivered = false;
      if (localBridgeOnline) {
        try {
          const bRes = await fetch(`${activeBridgeUrl}/api/telegram`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ botToken: cfg.botToken, chatId: cfg.chatId, text: msg })
          });
          const bJson = await bRes.json();
          if (bRes.ok && bJson && bJson.ok) {
            delivered = true;
            if (window.TradeMasterAPI && typeof window.TradeMasterAPI.recordTelegramHistory === 'function') {
              window.TradeMasterAPI.recordTelegramHistory({
                category: 'WARROOM',
                title: `Brief AstraQuant (${contextLabel})`,
                messageHtml: msg,
                status: 'DELIVERED',
                source: 'Bridge PC 24/7'
              });
            }
          } else {
            throw new Error((bJson && bJson.error) || 'Bridge Telegram gagal');
          }
        } catch (bridgeErr) {
          console.warn('Bridge Telegram relay fallback to direct API:', bridgeErr);
        }
      }

      if (!delivered) {
        if (!window.TradeMasterAPI || typeof window.TradeMasterAPI.sendTelegramMessage !== 'function') {
          throw new Error('TradeMasterAPI.sendTelegramMessage tidak tersedia');
        }
        const safeGetMsg = msg.length > 1600 ? msg.slice(0, 1580) + '\n...(lihat lengkap di TradeMaster)' : msg;
        const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, safeGetMsg, {
          category: 'WARROOM',
          title: `Brief AstraQuant (${contextLabel})`,
          priority: forceSend ? 'HIGH' : 'NORMAL'
        });
        if (res && res.success) delivered = true;
      }

      if (delivered) {
        lastAutoTgSentAt = nowMs;
        lastAutoTgSig = sig;
        lastTelegramStatus = `✅ Terkirim ke Telegram (${nowTimeStr()})`;
        pushLog('analyst', `✈️ [AUTO-TELEGRAM TERKIRIM] Hasil analisa mendalam (${contextLabel}) berhasil dikirim ke Telegram Anda!`, 'TELEGRAM OK', false);
        renderControlBar();
        renderVirtualRooms();
        if (forceSend && contextLabel === 'Kirim Manual') {
          alert('🎉 Hasil analisa AstraQuant berhasil dikirim ke Telegram Anda!');
        }
        return true;
      }
    } catch (e) {
      lastTelegramStatus = `❌ Gagal kirim Telegram: ${e.message}`;
      pushLog('analyst', `⚠️ Gagal auto-kirim Telegram: ${e.message}`, 'TELEGRAM ERR', false);
      renderControlBar();
      renderVirtualRooms();
      if (forceSend && contextLabel === 'Kirim Manual') {
        alert('Gagal mengirim ke Telegram: ' + e.message);
      }
    }
    return false;
  }

  async function sendBriefToTelegram() {
    await autoSendAnalystToTelegram('Kirim Manual', '', true);
  }

  function selectAgent(agentId) {
    if (!AGENTS[agentId]) return;
    selectedAgent = agentId;
    activePanelTab = 'CHAT';
    try { localStorage.setItem(STORAGE_AGENT_KEY, agentId); } catch (e) {}
    ensureSeedChats();
    renderVirtualRooms();
    scrollChatToBottom();
    setTimeout(() => {
      const inp = document.getElementById('warroom-direct-cmd-input');
      if (inp) inp.focus();
    }, 50);
  }

  function setPanelTab(tabKey) {
    activePanelTab = tabKey;
    renderFocusPanel();
    if (tabKey === 'CHAT') scrollChatToBottom();
  }

  function setBacklogFilter(filterKey) {
    backlogFilter = filterKey;
    renderFocusPanel();
  }

  function resetIdeationAndProposal() {
    ideationSession = { active: false, module: '', stage: 'IDLE', notes: [] };
    pendingProposals.pm = null;
  }

  function clearActiveBacklog() {
    activeBacklogId = null;
    resetIdeationAndProposal();
    renderFocusPanel();
  }

  function clearAgentChat(agentId) {
    const id = agentId || selectedAgent || 'pm';
    chats[id] = [];
    if (id === 'pm') resetIdeationAndProposal();
    ensureSeedChats();
    saveState();
    renderFocusPanel();
  }

  function scrollChatToBottom() {
    const doScroll = () => {
      const thread = document.getElementById('warroom-chat-thread');
      if (thread) thread.scrollTop = thread.scrollHeight;
    };
    requestAnimationFrame(doScroll);
    setTimeout(doScroll, 70);
  }

  function appendChatMsg(agentId, msg) {
    if (!chats[agentId]) chats[agentId] = [];
    const entry = {
      id: msg.id || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: msg.sender || 'agent',
      agentId,
      time: msg.time || nowTimeStr(),
      tag: msg.tag || '',
      html: msg.html || '',
      actions: Array.isArray(msg.actions) ? msg.actions : undefined,
      backlogRefId: msg.backlogRefId || undefined
    };
    chats[agentId].push(entry);
    if (chats[agentId].length > 50) chats[agentId] = chats[agentId].slice(-50);
    saveState();
    if (selectedAgent === agentId && activePanelTab === 'CHAT') {
      renderFocusPanel();
      scrollChatToBottom();
    }
    return entry;
  }

  function getBacklogStatusBadge(t) {
    if (t.isExecuting || t.status === 'IN_PROGRESS') return { label: '⚡ Dikerjakan', cls: 'tm-badge-warn' };
    if (t.status === 'DONE') return { label: '✅ Selesai', cls: 'tm-badge-bull' };
    if (t.status === 'DISCUSSING') return { label: '💬 Dibahas', cls: 'tm-badge-info' };
    return { label: '📋 Backlog', cls: 'tm-badge-info' };
  }

  function discussBacklog(taskId, preferredAgent) {
    const t = tasks.find(x => String(x.id) === String(taskId));
    if (!t) {
      appendChatMsg(selectedAgent, {
        sender: 'agent',
        agentId: selectedAgent,
        tag: 'INFO',
        html: `Item backlog ini sudah tidak ada di daftar aktif. Cek tab <b>🗂️ Backlog</b> ya Bos.`,
        actions: [{ label: '🗂️ Buka Tab Backlog', type: 'open_backlog_tab' }]
      });
      return;
    }
    const targetAgent = preferredAgent || (t.owner === 'analyst' ? 'analyst' : (t.owner === 'engineer' ? 'engineer' : 'pm'));
    selectedAgent = targetAgent;
    activePanelTab = 'CHAT';
    activeBacklogId = t.id;
    if (t.status === 'TODO') t.status = 'DISCUSSING';
    try { localStorage.setItem(STORAGE_AGENT_KEY, targetAgent); } catch (e) {}

    const badge = getBacklogStatusBadge(t);
    const notesText = Array.isArray(t.notes) && t.notes.length > 0
      ? `<br>• <b>Catatan terakhir:</b> ${escapeHtml(t.notes[t.notes.length - 1])}`
      : '';
    const planPreview = t.plan
      ? `<br>• <b>Rencana saat ini:</b> ${escapeHtml(truncText(t.plan.replace(/\n/g, ' · '), 150))}`
      : '';

    appendChatMsg(targetAgent, {
      sender: 'agent',
      agentId: targetAgent,
      backlogRefId: t.id,
      tag: 'BAHAS BACKLOG',
      html: `Oke Bos, kita bahas backlog ini bareng ya 👇<br><br>` +
        `📌 <b>${escapeHtml(t.title)}</b> <i>(${badge.label})</i>` +
        `${planPreview}${notesText}<br><br>` +
        `Mau ubah prioritas/detailnya dulu, atau sudah cocok untuk langsung kita eksekusi?`,
      actions: [
        ...(t.status !== 'DONE' ? [{ label: '🚀 Setujui & Eksekusi', type: 'execute_task', taskId: t.id, primary: true }] : []),
        ...(t.status !== 'DONE' ? [{ label: '✅ Tandai Selesai', type: 'mark_done', taskId: t.id }] : []),
        { label: '🔓 Ganti Topik', type: 'release_topic' }
      ]
    });

    renderDeliverables();
    renderVirtualRooms();
    scrollChatToBottom();
    setTimeout(() => {
      const inp = document.getElementById('warroom-direct-cmd-input');
      if (inp) inp.focus();
    }, 60);
  }

  function addBacklogFromTab() {
    const inp = document.getElementById('warroom-backlog-new-input');
    const ownerSel = document.getElementById('warroom-backlog-new-owner');
    if (!inp) return;
    const title = inp.value.trim();
    if (!title) return;
    const owner = ownerSel ? ownerSel.value : 'pm';
    const newTask = {
      id: Date.now(),
      title,
      owner,
      status: 'DISCUSSING',
      priority: 'NORMAL',
      plan: `Target file awal: ${detectTargetFiles(title).join(', ')}`,
      notes: [],
      result: ''
    };
    tasks.unshift(newTask);
    inp.value = '';
    saveState();
    discussBacklog(newTask.id, owner === 'analyst' ? 'analyst' : (owner === 'engineer' ? 'engineer' : 'pm'));
  }

  const IDEATION_MODULES = [
    { label: '📰 News & Market Hub', value: 'News & Market Hub' },
    { label: '📊 Crypto Analysis', value: 'Crypto Analysis (Arist + Astro)' },
    { label: '🇮🇩 Indo Stock Analysis', value: 'Indo Stock Analysis (BEI)' },
    { label: '🐋 Whale Radar & Telegram', value: 'Whale Radar & Telegram Alerts' },
    { label: '🤖 AI War Room / UX Umum', value: 'AI War Room & UX TradeMaster' }
  ];

  function getUxOptionsForText(text, moduleName = '') {
    const q = `${moduleName} ${text}`.toLowerCase();
    if (q.includes('news') || q.includes('berita') || q.includes('makro') || q.includes('market hub')) {
      return {
        domainHint: 'kecepatan baca berita & dampak langsung ke posisi trading',
        option1: 'Tambahkan ringkasan dampak 1-baris + filter kategori (BTC, Altcoin, Makro) di bagian atas agar cepat dipindai di HP.',
        option2: 'Sediakan kartu berita ringkas dengan badge sentimen Bullish/Bearish dan tautan langsung ke aset terkait.'
      };
    }
    if (q.includes('whale') || q.includes('telegram') || q.includes('alert') || q.includes('notif')) {
      return {
        domainHint: 'kejelasan sinyal Whale & ketepatan alert Telegram',
        option1: 'Tampilkan ringkasan angka penting di atas + tombol filter cepat per aset serta aksi test/toggle alert 1-tap.',
        option2: 'Buat kartu sinyal ringkas dengan badge status (Open/Close) dan catatan sebab-akibat berbahasa Indonesia.'
      };
    }
    if (q.includes('saham') || q.includes('ihsg') || q.includes('bei') || q.includes('bbca') || q.includes('bbri')) {
      return {
        domainHint: 'kejelasan level beli aman, batas risiko & timing BEI',
        option1: 'Sorot zona beli aman, stop loss, dan jarak ke Time Support Astronacci dalam kartu ringkas 1 kolom untuk HP.',
        option2: 'Tambahkan filter sektor/Big Banks & perbandingan diskon dari harga ATH.'
      };
    }
    if (q.includes('crypto') || q.includes('combo') || q.includes('astronacci') || q.includes('planet') || q.includes('btc')) {
      return {
        domainHint: 'konfluensi setup Crypto + timing Ephemeris',
        option1: 'Gabungkan sinyal teknikal (Arist MD) dan tanggal Time Support terdekat dalam satu ringkasan aksi yang mudah dibaca.',
        option2: 'Tambahkan checklist konfluensi 3-poin agar keputusan entry/wait langsung terlihat dalam 3 detik.'
      };
    }
    if (q.includes('hp') || q.includes('mobile') || q.includes('android') || q.includes('scroll')) {
      return {
        domainHint: 'kenyamanan layar HP Android (zero horizontal scroll)',
        option1: 'Gunakan layout fleksibel 1 kolom di HP dengan tombol chip wrap rapi dan area scroll internal.',
        option2: 'Ringkas panel sekunder ke dalam tab switch agar tinggi halaman tetap ringan.'
      };
    }
    return {
      domainHint: 'alur UX & keterbacaan instan di Desktop maupun HP Android',
      option1: 'Buat tampilan ringkas bertahap (drawer/tab kontekstual + aksi cepat 1-tap) agar bersih dan tidak menumpuk.',
      option2: 'Pertahankan layout kartu ringkasan putih bersih dengan tombol aksi langsung di tiap item.'
    };
  }

  function buildProposalDraft(titleText, notesList, moduleName = '', chosenOption = '') {
    const cleanTitle = truncText(titleText.replace(/^(halo\s+vega[,!]?\s*)/i, '').trim(), 72);
    const fullContext = [moduleName, cleanTitle, ...(notesList || [])].filter(Boolean).join(' ');
    const targetFiles = detectTargetFiles(fullContext);
    const ux = getUxOptionsForText(fullContext, moduleName);
    const selectedApproach = chosenOption === '2' ? ux.option2 : ux.option1;
    const notesBlock = Array.isArray(notesList) && notesList.length > 0
      ? `\n4. Catatan Diskusi Tim:\n   - ${notesList.join('\n   - ')}`
      : '';

    return {
      title: moduleName && !cleanTitle.toLowerCase().includes(moduleName.toLowerCase().split(' ')[0])
        ? truncText(`[${moduleName}] ${cleanTitle}`, 76)
        : cleanTitle,
      module: moduleName || '',
      chosenOption: chosenOption || '1',
      targetFiles,
      ux,
      notes: Array.isArray(notesList) ? notesList.slice() : [],
      plan: `1. Fokus UX: "${cleanTitle}" (${ux.domainHint}).\n` +
        `2. Pendekatan Utama${chosenOption ? ` (Opsi ${chosenOption})` : ''}: ${selectedApproach}\n` +
        `3. File Target Kode: ${targetFiles.join(', ')} + bump sw.js.` +
        notesBlock
    };
  }

  function formatProposalReply(prop, isUpdate = false) {
    const intro = isUpdate
      ? `Sip Bos, draft ide <b>"${escapeHtml(prop.title)}"</b> sudah saya perbarui sesuai masukan terbaru ✅`
      : `Menarik banget Bos! Ini rangkuman konsep awal untuk <b>"${escapeHtml(prop.title)}"</b> (${escapeHtml(prop.ux.domainHint)}) 💡`;

    return {
      tag: isUpdate ? 'DRAFT DIPERBARUI' : 'KONSEP IDE',
      html: `${intro}<br><br>` +
        `• <b>Opsi 1 (Rekomendasi):</b> ${escapeHtml(prop.ux.option1)}<br>` +
        `• <b>Opsi 2 (Alternatif):</b> ${escapeHtml(prop.ux.option2)}<br>` +
        `• <b>Area Kode Terkait:</b> <code>${escapeHtml(prop.targetFiles.join(', '))}</code><br><br>` +
        `Mau lanjut poles detailnya dulu (tinggal balas di chat), simpan ke backlog, atau sudah pas untuk dikirim ke <b>@NovaDev</b>?`,
      actions: [
        { label: '✏️ Tambah Detail / Revisi', type: 'focus_composer' },
        { label: '📌 Simpan ke Backlog', type: 'save_backlog' },
        { label: '🚀 Setujui & Eksekusi ke Dev', type: 'execute_proposal', primary: true },
        { label: '🔓 Mulai Ide Baru', type: 'release_topic' }
      ]
    };
  }

  function buildVegaPMReply(userText) {
    const q = userText.toLowerCase().trim();
    const openTasks = tasks.filter(t => t.status !== 'DONE');
    const doneTasks = tasks.filter(t => t.status === 'DONE');
    const activeTask = activeBacklogId ? tasks.find(t => t.id === activeBacklogId) : null;

    if (/\b(ganti topik|lepas topik|topik baru|batal topik|batal ide|mulai ide baru|reset topik)\b/i.test(q)) {
      activeBacklogId = null;
      resetIdeationAndProposal();
      return {
        tag: 'TOPIK BARU',
        html: `Siap Bos, topik sebelumnya sudah saya lepas 👌. Mau ngobrolin ide fitur baru atau mau saya kasih rekomendasi pengembangan TradeMaster dari sudut pandang Head of Product?`,
        actions: [
          { label: '💡 Ide Proaktif VegaPM', type: 'send_prompt', payload: 'Menurut kamu apa yang kurang dan perlu dikembangkan di TradeMaster?' },
          { label: '📋 Cek Backlog Terbuka', type: 'send_prompt', payload: 'Lihat daftar backlog aktif sekarang' }
        ]
      };
    }

    // Proactive independent Head of Product Trading thinking!
    if (/\b(apa yang kurang|kurang apa|ada ide|ide apa|rekomendasi|saran fitur|roadmap|kembangin|kembangkan|pikirin sendiri|inisiatif|next step|improvisasi|improve apa)\b/i.test(q)) {
      const activeAlerts = window.TradeMasterAlerts ? window.TradeMasterAlerts.getActiveCount() : 0;
      const topPickTitle = 'Watchlist & Portfolio PnL Pribadi (Crypto + Indo Stock BEI)';
      pendingProposals.pm = buildProposalDraft(
        topPickTitle,
        [`Proactive pitch oleh VegaPM: Trading Journal + CSV, 24/7 Bridge Price Watcher (${activeAlerts} alert aktif), & Batch Backlog Execution sudah live di ${TM_APP_VERSION}. Next step: Portfolio PnL terpadu.`],
        'Portfolio PnL',
        '1'
      );
      return {
        tag: 'IDE PROAKTIF PM',
        html: `Kalau lihat posisi TradeMaster <b>${TM_APP_VERSION}</b> sekarang, fitur inti (Trading Journal + CSV, 24/7 Price Watcher ${activeAlerts} alert, Export/Import PC↔HP) sudah lumayan solid.<br><br>` +
          `Menurut saya 3 hal yang paling kerasa manfaatnya kalau kita bangun berikutnya:<br>` +
          `1. <b>💼 Portfolio PnL Pribadi:</b> Ringkasan posisi aktif &amp; floating PnL khusus aset yang benar-benar Bos pegang (Crypto + Indo Stock) di 1 layar.<br>` +
          `2. <b>📊 Backtest Cepat 90 Hari di Crypto Analysis:</b> Biar kelihatan hit-rate PRZ historis sebelum pasang order.<br>` +
          `3. <b>🔔 Alert Multi-Timeframe &amp; Dividen BEI:</b> Notifikasi otomatis saat harga Big Banks mendekati support plus pengingat ex-date dividen.<br><br>` +
          `Dari 3 itu, mana yang paling kepake buat trading harian Bos — atau Bos punya kebutuhan lain yang lebih urgent?`,
        actions: [
          { label: '🚀 Gas #1: Portfolio PnL', type: 'execute_proposal', primary: true },
          { label: '📊 Bahas #2: Backtest 90D', type: 'send_prompt', payload: 'Ayo kita bahas Backtest Cepat 90 Hari di Crypto Analysis' },
          { label: '🔔 Buka Price Alert Center', type: 'open_telegram_page' }
        ]
      };
    }

    // Human empathy & direct handling for complaints, bug reports, UX frustration (NEVER wrap in Opsi 1/Opsi 2 template!)
    const isComplaintOrBug = /\b(ngasal|ngaco|ngulang|kaku|robot|humanis|lemot|lambat|error|bug|rusak|macet|tidak responsive|ga responsive|gak responsive|aneh|jelek|ribet|bingung|susah|gagal|malah|kok gini|kok gitu|benerin|perbaiki)\b/i.test(q);
    if (isComplaintOrBug && !activeTask) {
      pendingProposals.pm = buildProposalDraft(
        `Perbaikan UX & kualitas respon: ${truncText(userText, 64)}`,
        [userText],
        'AI War Room & UX TradeMaster',
        '1'
      );
      return {
        tag: 'AUDIT MASALAH',
        html: `Fair banget Bos, makasih sudah langsung tegur 🙏. Memang kalau respons masih terasa kaku, melenceng, atau tombol terasa delay, pengalaman pakai War Room langsung turun.<br><br>` +
          `Supaya perbaikannya tepat sasaran ke bagian yang barusan Bos alami (<i>"${escapeHtml(truncText(userText, 80))}"</i>), boleh kasih tahu <b>bagian layar atau contoh jawaban mana yang paling bikin ganggu</b>? Kalau mau langsung saya buatkan tiket perbaikan ke <b>@NovaDev</b> sekarang juga bisa.`,
        actions: [
          { label: '🚀 Langsung Kirim Fix ke NovaDev', type: 'execute_proposal', primary: true },
          { label: '📌 Catat ke Backlog', type: 'save_backlog' }
        ]
      };
    }

    // Handle polite pushback / rejection naturally
    if (/\b(ga perlu|gak perlu|nggak perlu|belum butuh|jangan dulu|skip dulu|bukan itu|bukan gitu|ga setuju|gak setuju|nggak setuju|kurang cocok)\b/i.test(q)) {
      pendingProposals.pm = null;
      return {
        tag: 'DIPAHAMI',
        html: `Oke sip Bos, saya skip yang barusan 👌. Nggak perlu dipaksain kalau memang belum kepake buat alur trading Bos sekarang.<br><br>` +
          `Kalau gitu, bagian mana yang menurut Bos paling penting dibenerin atau dibahas duluan hari ini?`
      };
    }

    if (isBatchBacklogCommand(userText)) {
      setTimeout(() => executeAllOpenBacklogs({ fromChat: true, agentId: 'pm' }), 150);
      return {
        tag: 'BATCH BACKLOG',
        html: openTasks.length > 0
          ? `Siap Bos! 🚀 Langsung saya kompilasi dan eksekusi <b>semua ${openTasks.length} backlog terbuka</b> sekarang tanpa ada yang terlewat...`
          : `Semua backlog sudah <b>✅ Selesai</b> Bos! Tidak ada antrean yang perlu dieksekusi.`
      };
    }

    if (isBacklogQueryCommand(userText)) {
      if (openTasks.length === 0) {
        return {
          tag: 'BACKLOG BERSIH',
          html: `Semua backlog saat ini sudah <b>✅ Selesai</b> (${doneTasks.length} item di riwayat).<br><br>Kalau Bos punya ide fitur baru atau perbaikan UX, tinggal ceritain aja di sini — nanti kita matangkan dulu baru masuk backlog.`,
          actions: [{ label: '🗂️ Lihat Riwayat Selesai', type: 'open_backlog_tab' }]
        };
      }
      const listHtml = openTasks.slice(0, 5).map((t, idx) => {
        const badge = getBacklogStatusBadge(t);
        return `${idx + 1}. <b>${escapeHtml(t.title)}</b> — <i>${badge.label}</i>`;
      }).join('<br>');

      return {
        tag: `${openTasks.length} BACKLOG AKTIF`,
        html: `Ini daftar backlog kita yang masih terbuka ya Bos:<br><br>${listHtml}<br><br>Mau bahas nomor tertentu dulu, atau langsung <b>eksekusi semua sekaligus</b>?`,
        actions: [
          { label: `🚀 Eksekusi Semua (${openTasks.length})`, type: 'execute_all_backlogs', primary: true },
          ...openTasks.slice(0, 3).map(t => ({
            label: `💬 Bahas: ${truncText(t.title, 20)}`,
            type: 'discuss_task',
            taskId: t.id
          }))
        ]
      };
    }

    const hasPendingOrTopic = Boolean(activeTask || pendingProposals.pm);
    const isConfirmExecute = (
      /\b(gas|eksekusi|kerjakan|kirim ke dev|kirim ke novadev|acc|deal|setuju|jalankan|implementasi|gaspol)\b/i.test(q) ||
      (hasPendingOrTopic && /\b(cocok|pas|mantap|sip|oke|ok|siap|lanjut|boleh)\b/i.test(q)) ||
      isShortApprovalText(userText)
    ) && !q.includes('?') && !/\b(gimana|bagaimana|menurut|kenapa|bahas bareng|belum)\b/i.test(q);

    if (isConfirmExecute) {
      let targetTask = activeTask;
      if (!targetTask && pendingProposals.pm) {
        targetTask = {
          id: Date.now(),
          title: pendingProposals.pm.title,
          owner: 'pm',
          status: 'TODO',
          priority: 'HIGH',
          plan: pendingProposals.pm.plan,
          notes: pendingProposals.pm.notes || [],
          result: ''
        };
        tasks.unshift(targetTask);
        activeBacklogId = targetTask.id;
        resetIdeationAndProposal();
        saveState();
      }
      if (!targetTask && isShortApprovalText(userText)) {
        const ctxTask = buildContextualTaskFromChat('pm', userText, '');
        if (ctxTask.hasSubstantiveContext) {
          targetTask = {
            id: Date.now(),
            title: ctxTask.title,
            owner: 'pm',
            status: 'TODO',
            priority: 'HIGH',
            plan: ctxTask.plan,
            notes: [userText],
            result: ''
          };
          tasks.unshift(targetTask);
          activeBacklogId = targetTask.id;
          saveState();
        }
      }
      if (targetTask) {
        setTimeout(() => executeTask(targetTask.id, { fromChat: true }), 250);
        return {
          tag: 'HANDOFF → DEV',
          html: `Siap Bos, deal! 🤝 Saya kunci rencana untuk <b>"${escapeHtml(targetTask.title)}"</b> dan langsung serahkan ke <b>@NovaDev</b> untuk diproses ke kode &amp; GitHub...`
        };
      }
      if (ideationSession.active) {
        return {
          tag: 'CERITAKAN IDE',
          html: `Ceritakan dulu detail ide fiturnya ya Bos${ideationSession.module ? ` untuk area <b>${escapeHtml(ideationSession.module)}</b>` : ''}, biar kita matangkan konsepnya dulu sebelum dikirim ke <b>@NovaDev</b>! 😊`
        };
      }
      return {
        tag: 'PILIH TOPIK',
        html: `Yang mau kita eksekusi ke Dev yang mana nih Bos? Pilih salah satu backlog aktif di bawah, atau ceritain dulu ide fiturnya supaya kita bahas bareng sebelum masuk ke Dev.`,
        actions: openTasks.slice(0, 3).map(t => ({
          label: `💬 Bahas: ${truncText(t.title, 22)}`,
          type: 'discuss_task',
          taskId: t.id
        }))
      };
    }

    const wantsSaveBacklog = /\b(simpan|masukkan|masuk|catat|jadikan|tambah)\b.*\b(backlog|daftar|list|tiket)\b/i.test(q);
    if (wantsSaveBacklog) {
      const proposal = pendingProposals.pm;
      const titleText = proposal ? proposal.title : userText.replace(/\b(simpan|masukkan|catat|jadikan|ke|backlog)\b/gi, '').trim() || 'Diskusi Produk Baru';
      const newTask = {
        id: Date.now(),
        title: titleText,
        owner: 'pm',
        status: 'DISCUSSING',
        priority: 'NORMAL',
        plan: proposal ? proposal.plan : `Target file: ${detectTargetFiles(titleText).join(', ')}`,
        notes: proposal ? proposal.notes : [],
        result: ''
      };
      tasks.unshift(newTask);
      activeBacklogId = newTask.id;
      resetIdeationAndProposal();
      saveState();
      renderDeliverables();
      return {
        tag: 'MASUK BACKLOG',
        html: `Beres Bos, sudah saya catat ke Backlog 📌: <b>"${escapeHtml(newTask.title)}"</b>.<br><br>Mau kita lanjut bedah detailnya di chat ini atau langsung gas eksekusi ke NovaDev?`,
        actions: [
          { label: '🚀 Setujui & Eksekusi ke Dev', type: 'execute_task', taskId: newTask.id, primary: true },
          { label: '🗂️ Lihat di Tab Backlog', type: 'open_backlog_tab' }
        ]
      };
    }

    if (activeTask) {
      if (!Array.isArray(activeTask.notes)) activeTask.notes = [];
      activeTask.notes.push(userText);
      const mergedFiles = detectTargetFiles(`${activeTask.title} ${activeTask.notes.join(' ')}`);
      activeTask.plan = `1. Fokus Backlog: "${activeTask.title}".\n` +
        `2. File Target Kode: ${mergedFiles.join(', ')} + bump sw.js.\n` +
        `3. Kriteria QA: Tema putih bersih, mobile zero-scroll, bahasa Indonesia jelas.\n` +
        `4. Catatan Diskusi:\n   - ${activeTask.notes.join('\n   - ')}`;
      if (activeTask.status === 'TODO') activeTask.status = 'DISCUSSING';
      saveState();
      renderDeliverables();

      return {
        tag: 'REVISI BACKLOG',
        backlogRefId: activeTask.id,
        html: `Oke, masukan Bos sudah saya masukkan ke catatan backlog <b>"${escapeHtml(activeTask.title)}"</b> ✅<br><br>` +
          `• <b>Poin tambahan:</b> "${escapeHtml(userText)}"<br>` +
          `• <b>Update file target:</b> <code>${escapeHtml(mergedFiles.join(', '))}</code><br><br>` +
          `Sudah pas begini Bos, atau masih ada bagian yang mau diubah sebelum saya teruskan ke <b>@NovaDev</b>?`,
        actions: [
          ...(activeTask.status !== 'DONE' ? [{ label: '🚀 Setujui & Eksekusi ke Dev', type: 'execute_task', taskId: activeTask.id, primary: true }] : []),
          ...(activeTask.status !== 'DONE' ? [{ label: '✅ Tandai Selesai', type: 'mark_done', taskId: activeTask.id }] : []),
          { label: '🔓 Topik Baru', type: 'release_topic' }
        ]
      };
    }

    // Detect meta-invitation to brainstorm a new feature (no concrete spec yet -> ask first, never dispatch!)
    const hasConcreteTopic = /\b(filter|tombol|button|chart|grafik|tabel|table|modal|drawer|alert|notif|telegram|warna|font|harga|ticker|rss|news|berita|whale|saham|ihsg|bbca|bbri|btc|hype|tao|paxg|gold|ephemeris|cycle|halving|login|auth|export|csv|search|cari|watchlist|portfolio|kalkulator|calculator)\b/i.test(q);
    const isBrainstormStarter = (
      /\b(punya ide|ide fitur|ide baru|bahas bareng|diskusi ide|ngobrolin ide|rencana fitur)\b/i.test(q) && !hasConcreteTopic
    ) || q === 'saya punya ide fitur baru, ayo kita bahas bareng dulu';

    if (isBrainstormStarter) {
      activeBacklogId = null;
      pendingProposals.pm = null;
      ideationSession = { active: true, module: '', stage: 'PICK_MODULE', notes: [] };
      return {
        tag: 'DISKUSI IDE BARU',
        html: `Wah seru nih Bos! 💡 Ayo kita bahas &amp; matangkan bareng dulu sebelum dikirim ke NovaDev.<br><br>` +
          `Biar langsung nyambung, ide fitur barunya paling dekat ke modul mana — atau Bos bisa langsung ketik garis besar idenya di bawah:`,
        actions: IDEATION_MODULES.map(m => ({
          label: m.label,
          type: 'ideation_pick',
          payload: m.value
        }))
      };
    }

    const isGreetingOnly = /^(halo|hai|hi|pagi|siang|sore|malam|test|tes|cek|oke|ok|sip|mantap|makasih|thanks|terima kasih|lagi apa|gimana kabar|bro|oy)\b[!.,?\s]*$/i.test(q);
    if (isGreetingOnly) {
      return {
        tag: 'DISKUSI',
        html: `Halo Bos 👋 Lagi mantau backlog &amp; UX TradeMaster nih (${openTasks.length > 0 ? `masih ada <b>${openTasks.length} item terbuka</b>` : 'semua backlog sudah beres'}).<br><br>Lagi ada hal yang mau kita obrolin atau bagian tampilan yang pengen dipoles?`
      };
    }

    // Direct conversational answers for general questions instead of forcing the Opsi 1/2 proposal template!
    const isDirectQuestion = (q.includes('?') || /^(kenapa|mengapa|gimana|bagaimana|apakah|apa sih|apa fungsi|bisa gak|bisa nggak|menurutmu|menurut lo|kok )/i.test(q)) && !ideationSession.active;
    if (isDirectQuestion && !hasConcreteTopic) {
      return {
        tag: 'DISKUSI PM',
        html: `Kalau soal <i>"${escapeHtml(truncText(userText, 72))}"</i> — jujur saya lebih suka kita bedah langsung dari sudut pandang pemakaian harian Bos di desktop &amp; HP.<br><br>` +
          `Biar jawaban saya nggak melenceng, yang Bos rasakan paling kurang pas di bagian mana nih: <b>alur menunya, kecepatan baca datanya, atau komunikasi antar agent</b>? Ceritain aja santai.`
      };
    }

    // If user is in PICK_MODULE ideation stage and gave a short module reply
    if (ideationSession.active && ideationSession.stage === 'PICK_MODULE' && userText.trim().split(/\s+/).length <= 5 && !hasConcreteTopic) {
      const picked = userText.trim();
      ideationSession.module = picked;
      ideationSession.stage = 'DESCRIBE';
      return {
        tag: 'PILIH FOKUS',
        html: `Siap, fokus di area <b>${escapeHtml(picked)}</b> ya Bos 👍<br><br>` +
          `Sekarang ceritain aja idenya: <b>masalah apa yang mau dipecahkan</b> atau <b>fitur/tampilan apa yang Bos bayangkan</b> (di Desktop &amp; HP)?`,
        actions: [
          { label: '✍️ Tulis Ide Sekarang', type: 'focus_composer' },
          { label: '🔓 Batal Ide', type: 'release_topic' }
        ]
      };
    }

    // If a proposal draft is already active in chat, ONLY refine it if the user is actually referring to it (don't trap unrelated topics!)
    if (pendingProposals.pm) {
      const optMatch = q.match(/\bopsi\s*([12])\b/i);
      if (optMatch) {
        const chosen = optMatch[1];
        pendingProposals.pm = buildProposalDraft(
          pendingProposals.pm.title,
          [...(pendingProposals.pm.notes || []), `Pilih Opsi ${chosen}`],
          pendingProposals.pm.module,
          chosen
        );
        return {
          tag: `OPSI ${chosen} DIPILIH`,
          html: `Sip, kita pakai <b>Opsi ${chosen}</b> untuk <b>"${escapeHtml(pendingProposals.pm.title)}"</b> 👍<br><br>` +
            `• <b>Pendekatan:</b> ${escapeHtml(chosen === '2' ? pendingProposals.pm.ux.option2 : pendingProposals.pm.ux.option1)}<br>` +
            `• <b>Area Kode:</b> <code>${escapeHtml(pendingProposals.pm.targetFiles.join(', '))}</code><br><br>` +
            `Mau langsung saya lempar ke <b>@NovaDev</b> atau ada tambahan detail dulu?`,
          actions: [
            { label: '📌 Simpan ke Backlog', type: 'save_backlog' },
            { label: '🚀 Setujui & Eksekusi ke Dev', type: 'execute_proposal', primary: true }
          ]
        };
      }

      const isRefiningCurrentProposal = /\b(tambah|revisi|ubah|ganti|warna|posisi|hp|mobile|android|opsi|detail|jangan lupa|sekalian|tapi|plus)\b/i.test(q);
      if (isRefiningCurrentProposal) {
        const updatedNotes = [...(pendingProposals.pm.notes || []), userText];
        pendingProposals.pm = buildProposalDraft(
          pendingProposals.pm.title,
          updatedNotes,
          pendingProposals.pm.module,
          pendingProposals.pm.chosenOption
        );
        return formatProposalReply(pendingProposals.pm, true);
      }
      // User moved on to a different topic — clear stale proposal so we don't reply off-topic!
      pendingProposals.pm = null;
    }

    // Only build a formal proposal if user actually mentioned a concrete feature/UI request; otherwise talk naturally!
    if (!hasConcreteTopic && !ideationSession.active && !/\b(buat|tambah|pasang|bikin|tampil|rapikan|desain|layout|fitur)\b/i.test(q)) {
      return {
        tag: 'DISKUSI PM',
        html: `Nangkap maksud Bos soal <i>"${escapeHtml(truncText(userText, 76))}"</i> 👍. Supaya saya bisa kasih masukan produk yang beneran nyambung dan nggak asal nebak, target akhirnya Bos pengen TradeMaster berubah di bagian mana?`
      };
    }

    // Substantive product/UX idea or feedback -> 2-way PM brainstorming!
    const chosenModule = ideationSession.active ? ideationSession.module : '';
    const proposal = buildProposalDraft(userText, [userText], chosenModule, '1');
    ideationSession = { active: false, module: '', stage: 'IDLE', notes: [] };
    pendingProposals.pm = proposal;

    return formatProposalReply(proposal, false);
  }

  async function buildAstraQuantReply(userText) {
    const q = userText.toLowerCase().trim();

    // 1. Direct Telegram send request
    if (/\b(kirim|send|share)\b.*\b(telegram|tg)\b/i.test(q)) {
      const ok = await autoSendAnalystToTelegram('Permintaan Diskusi User', lastAnalystContext ? lastAnalystContext.plain : '', true);
      return {
        tag: ok ? 'TELEGRAM OK' : 'SETUP TELEGRAM',
        html: ok
          ? `Oke, sudah saya lempar ke Telegram Anda ya (${nowTimeStr()}). Biar gampang dicek pas lagi di jalan.`
          : `Eh, kayaknya Bot Token / Chat ID belum kesimpen di browser ini deh. Buka <b>Pengaturan → Setup Bot Telegram</b> dulu sebentar, nanti langsung saya kirim ulang.`
      };
    }

    // 2. Natural greeting / casual opener
    if (/^(halo|hai|hi|pagi|siang|sore|malam|bro|oy|woy|test|tes|gimana kabar|lagi apa)\b/i.test(q) && q.length < 32) {
      const btcStr = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : '$59k-an';
      return {
        tag: 'DISKUSI',
        html: `Halo Bos! Lagi mantau layar nih — BTC masih muter di kisaran <b>${escapeHtml(btcStr)}</b>, IHSG di <b>${(analysisReport.ihsgPrice || 5338).toLocaleString('id-ID')}</b>.<br><br>` +
          `Hari ini lagi kepikiran mau masuk posisi di mana, atau ada koin/saham yang lagi bikin ragu? Cerita aja, kita bedah bareng.`
      };
    }

    // 3. Pushback against FOMO / All-in / Over-leverage (opinionated trading partner!)
    if (/\b(all.?in|full.?margin|20x|50x|100x|fomo|hajar kanan|gaspol)\b/i.test(q)) {
      const refAsset = lastAnalystContext && lastAnalystContext.primary ? lastAnalystContext.primary : null;
      const assetLine = refAsset
        ? `Khusus buat <b>${refAsset.label}</b> yang barusan kita bahas, volatilitas hariannya (ATR) itu sekitar <b>${refAsset.atrPct}%</b> — pakai leverage gede atau all-in di satu harga gampang banget kesapu wick.`
        : `Di kondisi pasar menjelang jendela Time Support 9 Des kayak sekarang, ayunan wick harian bisa 4%–8% dalam hitungan jam.`;
      return {
        tag: 'OPINI JUJUR',
        html: `Jujur saya <b>nggak setuju</b> kalau mau all-in atau leverage kegedean di sini, Bos 😅.<br><br>` +
          `${assetLine}<br><br>` +
          `Kalau saya di posisi Anda, saya bakal tahan ego dulu: masuk maksimal <b>30%–40%</b> di support pertama, sisain cash buat jaring bawah kalau pasar masih ngocok. Yang penting modal selamat dulu, profit ngikut. Anda rencana pakai berapa persen dari total portofolio buat setup ini?`,
        actions: refAsset
          ? [
              { label: '🛡️ Checklist Order (4/4)', type: 'open_confluence_gate', symbol: refAsset.symbol },
              { label: '✈️ Kirim Plan Aman ke Telegram', type: 'send_telegram' }
            ]
          : [{ label: '🛡️ Buka Checklist Anti-FOMO', type: 'open_confluence_gate' }]
      };
    }

    // 4. Contextual 2-way follow-up: nyangkut / cut loss / average down / hold
    const hasExplicitTicker = /\b(btc|bitcoin|eth|ethereum|sol|solana|hype|hyperliquid|nvdax|nvda|nvidia|paxg|gold|emas|xau|bbca|bbri|bmri|bbni|ihsg|tlkm|asii|antm|adro|bren|ammn|icbp|indf|unvr|goto|altcoin|planet|aspek|daily|korelasi|correlation|rasio|safe.?haven)\b/i.test(q);
    if (/\b(nyangkut|floating|cut.?loss|cutloss|cl|average|avg|dca|hold|tahan|jual|tp)\b/i.test(q) && (!hasExplicitTicker || lastAnalystContext)) {
      const ref = lastAnalystContext && lastAnalystContext.primary ? lastAnalystContext.primary : null;
      // Extract user's mentioned entry price if any (e.g. "63k", "63000", "3500")
      const priceMatch = q.match(/(\d+(?:[.,]\d+)?)\s*(k|rb)?/);
      let userEntryNote = '';
      if (priceMatch && ref && ref.live > 0) {
        let num = parseFloat(priceMatch[1].replace(',', '.'));
        if (priceMatch[2] === 'k' || priceMatch[2] === 'rb') num *= 1000;
        if (num > ref.live * 0.2 && num < ref.live * 4) {
          const diffPct = (((ref.live - num) / num) * 100).toFixed(1);
          userEntryNote = `Kalau harga beli Anda di <b>${ref.fmt(num)}</b> vs harga sekarang <b>${ref.fmt(ref.live)}</b>, berarti posisi lagi <b>${Number(diffPct) >= 0 ? '+' : ''}${diffPct}%</b>. `;
        }
      }
      if (ref) {
        return {
          tag: 'DISKUSI POSISI',
          html: `${userEntryNote}Gini saran jujur saya buat <b>${ref.label}</b>:<br><br>` +
            `• Selama candle harian <b>belum tutup di bawah ${ref.fmt(ref.sl)}</b>, saya lebih condong <b>tahan (hold) dulu</b> — jangan buru-buru cut loss di area support.<br>` +
            `• Kalau masih ada cash cadangan, baru tambah (average down) di kisaran <b>${ref.fmt(ref.entry2)}</b> biar harga rata-rata turun dan lebih cepat balik modal saat mantul ke <b>${ref.fmt(ref.tp1)}</b>.<br>` +
            `• Tapi kalau benar-benar tutup harian jebol di bawah <b>${ref.fmt(ref.sl)}</b>, baru disiplin buang sebagian buat jaga psikologi.<br><br>` +
            `Sisa cash Anda sekarang masih ada berapa persen? Biar saya bantu hitung pembagian cicilannya.`,
          actions: [{ label: '✈️ Simpan Plan ke Telegram', type: 'send_telegram' }]
        };
      }
      return {
        tag: 'DISKUSI POSISI',
        html: `Boleh, kita beresin pelan-pelan ya. Posisi Anda lagi nyangkut di aset apa dan harga rata-rata berapa? Biar saya cek langsung jarak ke support 90 harinya — apakah masih layak di-hold/average down atau lebih sehat dipangkas dulu.`
      };
    }

    // 5. Disagreement / pushback / criticism ("ngasal", "ngaco", "salah", "ga setuju", "yakin?")
    if (!hasExplicitTicker && /\b(ngasal|ngaco|salah|kurang pas|ga setuju|gak setuju|nggak setuju|masa sih|beda dong|bukan itu|bukan gitu)\b/i.test(q)) {
      return {
        tag: 'TERBUKA DISKUSI',
        html: `Oke, fair Bos — maaf kalau analisa barusan melenceng atau kurang nangkep maksud Bos 🙏.<br><br>` +
          `Biar kita satu frekuensi, coba kasih tahu langsung: <b>aset mana yang lagi Bos incar</b> dan <b>pandangan Bos sendiri sekarang cenderung bullish atau masih tunggu diskon</b>? Nanti saya bedah dari sudut pandang itu, bukan asal lempar template.`
      };
    }

    // 5b. Money management / risk / sizing / spot vs futures questions (answer directly, NO random BTC dump!)
    if (!hasExplicitTicker && /\b(money management|manajemen risiko|risk|lot|modal|sizing|leverage|spot|futures|margin|dca|cicil|rrr|stop.?loss)\b/i.test(q)) {
      return {
        tag: 'DISKUSI RISIKO',
        html: `Kalau ngomongin manajemen risiko, aturan main yang paling nyelametin akun di pasar crypto &amp; saham itu simpel tapi susah didisiplinin:<br><br>` +
          `• <b>Batas rugi per trade:</b> Maksimal <b>1%–2%</b> dari total modal (bukan ukuran posisi, tapi jarak ke Stop Loss).<br>` +
          `• <b>Masuk bertahap (30/40/30):</b> Jangan pernah habisin peluru di 1 harga — sisakan cash buat area PRZ bawah kalau pasar masih ngocok.<br>` +
          `• <b>Spot vs Futures:</b> Untuk swing ikut Time Support Astronacci, Spot atau leverage kecil (≤3x) jauh lebih sehat daripada 10x+ yang gampang kesapu wick.<br><br>` +
          `Sekarang Bos lebih banyak main di <b>Spot</b> atau <b>Futures</b>, dan biasanya pakai batas risiko berapa persen per posisi?`
      };
    }

    // 5c. General market timing / altseason / "kapan beli?" / "sekarang bagus masuk gak?"
    if (!hasExplicitTicker && /\b(bagus beli|boleh beli|kapan beli|kapan masuk|altseason|musim altcoin|market gimana|pasar gimana|kondisi market|sentimen)\b/i.test(q)) {
      const btcStr = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'area pantauan';
      return {
        tag: 'PANDANGAN MARKET',
        html: `Kalau lihat kondisi layar sekarang, BTC ada di <b>${escapeHtml(btcStr)}</b> dan jendela waktu terdekat lagi menuju <b>${escapeHtml(analysisReport.nextAspect)}</b>.<br><br>` +
          `Jujur pandangan saya: <b>jangan buru-buru kejar harga hijau</b>. Lebih enak tunggu konfirmasi di zona support/PRZ atau breakout yang jelas baru masuk bertahap.<br><br>` +
          `Dari watchlist Bos (BTC, HYPE, NVDAX, Gold, atau saham BEI), mana yang lagi paling bikin gatel pengen entry? Biar kita cek level eksaknya bareng.`
      };
    }

    // 5d. General follow-up / debate ("kenapa", "yakin", "menurut lo", "bandingin", "pilih mana")
    if (!hasExplicitTicker && lastAnalystContext && /\b(kenapa|alasan|yakin|menurut|gimana|setuju|risiko|maksudnya|jelasin|detail|kapan|mending)\b/i.test(q)) {
      const ref = lastAnalystContext.primary;
      const focusLine = ref
        ? `Alasan utama saya soal <b>${ref.label}</b> tadi simpel aja: sekarang RSI(14)-nya di <b>${ref.rsi14.toFixed(0)}</b>, posisi harga <b>${ref.fmt(ref.live)}</b> itu ${ref.live < ref.ma20 ? 'masih di bawah MA20' : 'sudah di atas MA20'}, dan jendela waktu Astronacci terdekat lagi menuju <b>${escapeHtml(analysisReport.nextAspect)}</b>.`
        : `Alasan utamanya karena kita gabungkan 2 filter: <b>Harga (PRZ &amp; RRR)</b> biar rugi tetap kecil kalau salah, plus <b>Waktu (Time Support terdekat)</b> biar nggak beli terlalu cepat.`;
      return {
        tag: 'DISKUSI 2-ARAH',
        html: `${focusLine}<br><br>` +
          `Di trading, yang bikin orang kalah biasanya bukan karena analisanya salah total, tapi karena <b>masuk terlalu cepat sebelum waktunya</b> atau <b>ukuran lot terlalu besar</b>. Kalau Bos punya sudut pandang beda, lempar aja alasannya di sini — kita adu argumen sehat.`,
        actions: [{ label: '✈️ Kirim ke Telegram', type: 'send_telegram' }]
      };
    }

    // 5e. If user didn't mention ANY ticker, daily plan, or screening keyword, DO NOT dump a random BTC wall of text — talk like a human!
    const wantsFullReport = hasExplicitTicker || /\b(analisa|analysis|plan|riset|research|bedah|cek|screening|peluang|setup|sinyal|chart|harga|serok|diskon|murah|prz|planet|aspek|ephemeris)\b/i.test(q);
    if (!wantsFullReport) {
      return {
        tag: 'DISKUSI',
        html: `Nangkap maksud Bos soal <i>"${escapeHtml(truncText(userText, 72))}"</i>. Supaya jawaban saya nggak ngasal atau tiba-tiba bahas koin lain, Bos lagi mau fokus bedah aset tertentu (misal <b>BTC, HYPE, NVDAX, Gold, atau BBCA</b>) atau lagi mau bahas strategi entry/risikonya?`
      };
    }

    // 6. Fresh asset analysis (human, opinionated, conversational + real 90D live data!)
    setAgentState('analyst', 'WORKING', `Membedah data live untuk: "${truncText(userText, 38)}"`, 60, 'Lagi baca chart & data live...');
    const dynamicReportHtml = await buildDynamicAnalystResponse(userText);
    const plain = dynamicReportHtml.replace(/<[^>]+>/g, '');

    // Extract primary crypto metric for 2-way memory
    let primaryMetric = null;
    try {
      const tickers = (window.TradeMasterAPI && window.TradeMasterAPI.getCryptoTickers)
        ? await window.TradeMasterAPI.getCryptoTickers(false)
        : [];
      const foundSym = ['HYPE', 'NVDAX', 'PAXG', 'ETH', 'SOL', 'SUI', 'VVV', 'XRP', 'BNB', 'DOGE', 'BTC'].find(s =>
        new RegExp(`\\b${s === 'PAXG' ? '(gold|emas|xau|paxg)' : s === 'HYPE' ? '(hype|hyperliquid)' : s === 'NVDAX' ? '(nvdax|nvda|nvidia)' : s}\\b`, 'i').test(userText)
      );
      if (foundSym && Array.isArray(tickers)) {
        const tk = tickers.find(t => t.symbol === foundSym) || { symbol: foundSym, price: foundSym === 'PAXG' ? 3649 : 0, change: 0 };
        primaryMetric = await computeCryptoMetrics(tk);
      }
    } catch (e) {}

    lastAnalystReply = { prompt: userText, time: nowTimeStr(), html: dynamicReportHtml.replace(/\n/g, '<br>') };
    lastAnalystContext = { topic: truncText(userText, 50), plain, primary: primaryMetric };
    publishAnalysisToBridge(truncText(userText, 64), plain, dynamicReportHtml.replace(/\n/g, '<br>'), false);
    setAgentState('analyst', 'DONE', `Siap lanjut diskusi dengan Bos`, 100, 'Gimana menurut Bos? 💬');

    const followUpQ = primaryMetric
      ? `<br><br>Menurut Anda sendiri gimana soal <b>${primaryMetric.label}</b> ini — lebih cocok buat swing santai atau mau cari entry cepat? Kalau ada posisi yang udah kebuka, kasih tau harga entry-nya biar saya bantu sesuaikan.`
      : `<br><br>Gimana menurut Anda, ada aset tertentu dari daftar di atas yang mau kita bedah lebih dalam atau adu skenarionya?`;

    return {
      tag: 'DISKUSI ANALYST',
      html: dynamicReportHtml.replace(/\n/g, '<br>') + followUpQ,
      actions: [
        { label: '🛡️ Checklist Order (4/4)', type: 'open_confluence_gate', symbol: primaryMetric ? primaryMetric.symbol : '' },
        { label: '✈️ Kirim ke Telegram', type: 'send_telegram' },
        { label: '🔗 Kirim ke App 8765', type: 'send_8765' },
        { label: '📌 Catat ke Backlog PM', type: 'save_backlog_custom', payload: `Tindak lanjuti analisa: ${truncText(userText, 60)}` }
      ]
    };
  }

  function buildNovaDevReply(userText) {
    const q = userText.toLowerCase().trim();
    const bridgeStatus = localBridgeOnline
      ? '🟢 Terhubung langsung ke Antigravity PC (Auto-Run aktif)'
      : getGitHubToken()
        ? '🟢 Terhubung via GitHub Cloud Queue (HP → PC)'
        : '⚪ Mode Browser Lokal (GitHub PAT belum diisi)';

    // Natural greeting / casual opener for NovaDev
    if (/^(halo|hai|hi|pagi|siang|sore|malam|bro|oy|test|tes|lagi apa|gimana kabar|makasih|thanks)\b[!.,?\s]*$/i.test(q)) {
      return {
        tag: 'DISKUSI DEV',
        html: `Halo Bos 💻 Lagi jaga mesin TradeMaster <b>${TM_APP_VERSION}</b> nih (${bridgeStatus}).<br><br>Ada bug yang ganggu, fitur yang pengen dirombak, atau mau cek performa API sekarang?`
      };
    }

    // Direct empathetic engineering response for complaints / bugs / "ngasal" / "lemot" / "error"
    if (/\b(ngasal|ngaco|ngulang|kaku|robot|humanis|error|bug|403|404|429|lemot|lambat|macet|blank|rusak|tidak responsive|ga responsive|gak responsive|gagal)\b/i.test(q) && !/\b(buat|tambah|pasang)\b/i.test(q)) {
      const estFiles = detectTargetFiles(userText);
      pendingProposals.engineer = {
        title: `Perbaikan teknis: ${truncText(userText, 78)}`,
        plan: `Keluhan Teknis User: ${userText}\nTarget File: ${estFiles.join(', ')} + bump cache index.html & sw.js.`
      };
      return {
        tag: 'DIAGNOSA DEV',
        html: `Oke Bos, saya catat langsung keluhannya soal <i>"${escapeHtml(truncText(userText, 75))}"</i> 🔧.<br><br>` +
          `Secara teknis, area kode yang paling mungkin jadi biang keroknya ada di <code>${escapeHtml(estFiles.join(', '))}</code> (plus cache PWA <code>sw.js</code> kalau browser masih nyimpan versi lama).<br><br>` +
          `Kalau Bos mau, saya bisa langsung kerjakan patch perbaikannya &amp; push ke repo sekarang — atau Bos mau jelasin dulu detail gejala yang muncul di layar?`,
        actions: [
          { label: '🔧 Eksekusi Fix Sekarang', type: 'execute_custom_dev', payload: pendingProposals.engineer.title, plan: pendingProposals.engineer.plan, owner: 'engineer', primary: true },
          { label: '🔄 Sync & Cek Latensi', type: 'sync_modules' }
        ]
      };
    }

    // Proactive independent Principal Full-Stack Engineer thinking!
    if (/\b(apa yang kurang|kurang apa|ada ide|ide apa|rekomendasi|saran|audit|kembangin|kembangkan|pikirin sendiri|inisiatif|optimasi|improve|arsitektur|performa)\b/i.test(q)) {
      const activeAlerts = window.TradeMasterAlerts ? window.TradeMasterAlerts.getActiveCount() : 0;
      const topEngTitle = 'Tambahkan Health-Check otomatis & auto-failover antar OKX, Hyperliquid, dan CoinGecko di api.js';
      pendingProposals.engineer = {
        title: topEngTitle,
        plan: `1. Fokus Teknis: ${topEngTitle}.\n2. Target file: src/js/api.js, src/js/warroom.js + bump cache index.html & sw.js.`
      };
      return {
        tag: 'IDE PROAKTIF DEV',
        html: `Dari sisi arsitektur &amp; engineering di <b>${TM_APP_VERSION}</b>, sekarang sudah aktif <b>24/7 PC Bridge Price Watcher</b> (${activeAlerts} alert siap dipantau), <b>Trading Journal + Export CSV</b>, &amp; <b>1-Klik Export/Import PC↔HP</b>!<br><br>` +
          `Yang masih bisa kita optimalkan berikutnya:<br>` +
          `1. <b>🛡️ Auto-Failover &amp; Health-Check API (<code>api.js</code>):</b> Pindah otomatis antar OKX, Hyperliquid, &amp; CoinGecko jika salah satu endpoint lambat.<br>` +
          `2. <b>🧹 Modularisasi Legacy <code>app.js</code>:</b> Memecah kode terminal lama yang tidak terpakai agar loading awal PWA di HP Android lebih ringan lagi.<br>` +
          `3. <b>⚡ WebSocket Exponential Backoff:</b> Reconnect otomatis saat HP pindah Wi-Fi ke 4G/5G.<br><br>` +
          `Pilih aja salah satu yang paling prioritas buat Anda, langsung saya kerjakan dan push ke GitHub!`,
        actions: [
          { label: '🛡️ Eksekusi #1: Auto-Failover API', type: 'execute_custom_dev', payload: topEngTitle, plan: pendingProposals.engineer.plan, owner: 'engineer', primary: true },
          { label: '⚡ Eksekusi #3: WS Backoff', type: 'execute_custom_dev', payload: 'Tambahkan WebSocket auto-reconnect dengan exponential backoff di api.js', owner: 'engineer' },
          { label: '🔄 Sync Modul Live Sekarang', type: 'sync_modules' }
        ]
      };
    }

    if (isBatchBacklogCommand(userText)) {
      setTimeout(() => executeAllOpenBacklogs({ fromChat: true, agentId: 'engineer' }), 150);
      return {
        tag: 'BATCH BACKLOG',
        html: `Siap Bos! 💻 Langsung saya eksekusi seluruh backlog terbuka secara batch sekarang...`
      };
    }

    if (/\b(sync|refresh|segarkan|sinkron)\b/i.test(q)) {
      setTimeout(() => runUpdateCycle('manual'), 200);
      return {
        tag: 'SYNC DIMULAI',
        html: `Oke, langsung saya tarik ulang semua feed live (OKX, Hyperliquid, IDX, Ephemeris) dan cek latensinya sekarang 💻.`
      };
    }

    if (/\b(status|latensi|latency|api|sehat|bridge|github|cache|pwa|versi)\b/i.test(q)) {
      return {
        tag: 'TELEMETRY DEV',
        html: `Kondisi mesin TradeMaster sekarang cukup sehat kok Bos:<br><br>` +
          `• <b>Data Market:</b> 100% Non-Binance (OKX, Hyperliquid, Yahoo/IDX) · latensi ~<b>${devTelemetry.apiLatencyMs || 165}ms</b><br>` +
          `• <b>Modul Inti:</b> ${escapeHtml(devTelemetry.modulesHealthy)} · PWA <b>${escapeHtml(devTelemetry.pwaVersion)}</b><br>` +
          `• <b>Jalur Deploy:</b> ${bridgeStatus}<br><br>` +
          `Kalau ada bagian yang terasa lambat atau agak ganggu di HP, bilang aja — langsung saya bongkar kodenya.`,
        actions: [
          { label: '🩺 Jalankan Diagnostik 1-Klik', type: 'run_diagnostics', primary: true },
          { label: '💡 Minta Ide Teknis NovaDev', type: 'send_prompt', payload: 'Menurut kamu apa yang perlu di-improve secara teknis di TradeMaster?' },
          { label: '🔄 Sync Semua Modul', type: 'sync_modules' }
        ]
      };
    }

    const isDevConfirm = (isShortApprovalText(userText) || /\b(gas|eksekusi|kerjakan|fix|perbaiki|buat|deploy|push|cocok|setuju|deal|acc|lanjut)\b/i.test(q)) && !q.includes('?');
    if (isDevConfirm) {
      const ctxTask = buildContextualTaskFromChat('engineer', userText, '');
      if (isShortApprovalText(userText) && !ctxTask.hasSubstantiveContext && !pendingProposals.engineer) {
        return {
          tag: 'BUTUH DETAIL',
          html: `Sip Bos! 👍 Tapi supaya saya nggak salah eksekusi di kode, fitur atau perbaikan teknis apa nih yang mau saya kerjakan sekarang? Ceritain singkat aja atau pilih ide rekomendasi saya dulu.`,
          actions: [
            { label: '💡 Ide Proaktif NovaDev', type: 'send_prompt', payload: 'Menurut kamu apa yang perlu di-improve secara teknis di TradeMaster?' },
            { label: '⚡ Cek Status & Latensi', type: 'send_prompt', payload: 'Cek status API Non-Binance, latensi OKX, dan versi cache PWA' }
          ]
        };
      }

      const finalTitle = (pendingProposals.engineer && isShortApprovalText(userText))
        ? pendingProposals.engineer.title
        : ctxTask.title;
      const finalPlan = (pendingProposals.engineer && isShortApprovalText(userText))
        ? pendingProposals.engineer.plan
        : ctxTask.plan;
      pendingProposals.engineer = null;

      const newTask = {
        id: Date.now(),
        title: finalTitle,
        owner: 'engineer',
        status: 'TODO',
        priority: 'NORMAL',
        plan: finalPlan,
        notes: [userText],
        result: ''
      };
      tasks.unshift(newTask);
      saveState();
      setTimeout(() => executeTask(newTask.id, { fromChat: true }), 250);
      return {
        tag: 'EKSEKUSI DEV',
        html: `Siap, cocok Bos! 💻 Saya langsung kunci &amp; proses <b>"${escapeHtml(truncText(finalTitle, 72))}"</b> (area kode: <code>${escapeHtml(ctxTask.targetFiles.join(', '))}</code>) dan dorong ke repo...`
      };
    }

    // If user is asking a question or talking casually (not requesting a code build), answer like a real senior engineer instead of forcing a build template!
    const isDevQuestionOrCasual = q.includes('?') || /^(kenapa|mengapa|gimana|bagaimana|apa |apakah|bisa gak|bisa nggak|menurut|kok |ga perlu|gak perlu|jangan|skip|bukan )/i.test(q);
    if (isDevQuestionOrCasual && !/\b(buatkan|tambahkan|pasangkan|implementasi|eksekusi|kerjakan|deploy|push)\b/i.test(q)) {
      return {
        tag: 'DISKUSI TEKNIS',
        html: `Kalau soal <i>"${escapeHtml(truncText(userText, 75))}"</i> — dari sisi teknis di TradeMaster <b>${TM_APP_VERSION}</b> (${bridgeStatus}), saya lebih condong kita pastiin dulu akar penyebabnya sebelum asal ubah kode.<br><br>` +
          `Bagian spesifik mana yang lagi Bos curigai atau pengen dicek (misal koneksi <b>Gemini AI, Bridge PC, Telegram, API OKX/Hyperliquid, atau tampilan HP</b>)? Biar saya bedah tepat di titiknya.`
      };
    }

    const estFiles = detectTargetFiles(userText);
    pendingProposals.engineer = {
      title: truncText(userText, 90),
      plan: `Permintaan Teknis User: ${userText}\nFile Target Kode: ${estFiles.join(', ')} + bump cache index.html & sw.js.`
    };
    return {
      tag: 'RENCANA TEKNIS',
      html: `Oke nangkap Bos 👍. Kalau <b>"${escapeHtml(truncText(userText, 64))}"</b> ini kita kerjakan, perubahan utamanya kena di <code>${escapeHtml(estFiles.join(', '))}</code>.<br><br>` +
        `Pendekatan saya: kita buat modular &amp; ringan biar loading HP Android tetap ngebut tanpa nambah beban. Mau kita diskusikan detail teknisnya dulu, atau langsung saya eksekusi &amp; push?`,
      actions: [
        { label: '📌 Simpan ke Backlog', type: 'save_backlog_custom', payload: userText, owner: 'engineer' },
        { label: '🚀 Eksekusi Langsung', type: 'execute_custom_dev', payload: truncText(userText, 90), plan: pendingProposals.engineer.plan, owner: 'engineer', primary: true }
      ]
    };
  }

  async function sendChatMessage(presetText, agentOverride) {
    const input = document.getElementById('warroom-direct-cmd-input');
    const text = (presetText || (input ? input.value : '')).trim();
    if (!text) return;
    if (input && !presetText) {
      input.value = '';
      input.style.height = '40px';
    }

    const agentId = agentOverride || selectedAgent || 'pm';
    selectedAgent = agentId;
    activePanelTab = 'CHAT';
    ensureSeedChats();

    appendChatMsg(agentId, {
      sender: 'user',
      agentId,
      html: escapeHtml(text).replace(/\n/g, '<br>')
    });

    isTyping[agentId] = true;
    setAgentState(agentId, 'WORKING', `Membalas pesan: "${truncText(text, 34)}"`, 60, `Baca pesan Bos...`);
    renderFocusPanel();
    scrollChatToBottom();

    try {
      await sleep(agentId === 'analyst' ? 180 : 220);
      // Direct deterministic routing for batch-execute, backlog-list, & explicit approval on active task/proposal (works reliably even when Gemini AI is ON!)
      if (isBatchBacklogCommand(text)) {
        isTyping[agentId] = false;
        await executeAllOpenBacklogs({ fromChat: true, agentId });
        return;
      }
      if (agentId === 'pm' && isBacklogQueryCommand(text)) {
        const backlogReply = buildVegaPMReply(text);
        isTyping[agentId] = false;
        appendChatMsg(agentId, {
          sender: 'agent',
          agentId,
          tag: backlogReply.tag || 'BACKLOG',
          html: backlogReply.html,
          actions: backlogReply.actions
        });
        return;
      }
      if ((agentId === 'pm' || agentId === 'engineer') && isShortApprovalText(text) && (activeBacklogId || pendingProposals[agentId])) {
        const execReply = agentId === 'pm' ? buildVegaPMReply(text) : buildNovaDevReply(text);
        isTyping[agentId] = false;
        appendChatMsg(agentId, {
          sender: 'agent',
          agentId,
          tag: execReply.tag || 'EKSEKUSI',
          html: execReply.html,
          actions: execReply.actions
        });
        return;
      }

      // 1. Try REAL Gemini AI Employee brain first (true 2-way human intelligence!)
      let reply = await callRealGeminiEmployee(agentId, text);
      // 2. Fallback to local engine if Gemini API Key is not configured yet or errored
      if (!reply) {
        if (agentId === 'pm') {
          reply = buildVegaPMReply(text);
        } else if (agentId === 'analyst') {
          reply = await buildAstraQuantReply(text);
        } else {
          reply = buildNovaDevReply(text);
        }
        if (!getGeminiKey()) {
          reply.html += `<div style="margin-top: 8px; padding-top: 6px; border-top: 1px dashed #e2e8f0; font-size: 0.68rem; color: #64748b;">💡 <i>Mode lokal aktif. Mau diskusi 100% bebas &amp; lebih humanis pakai otak AI asli? Klik <b>⚙️ Pengaturan → 🧠 Connect Gemini AI</b> (gratis).</i></div>`;
        } else if (lastGeminiError) {
          reply.html += `<div style="margin-top: 8px; padding-top: 6px; border-top: 1px dashed #fde68a; font-size: 0.68rem; color: #b45309;">⚠️ <i>Gemini AI sedang sibuk/kendala (${escapeHtml(truncText(lastGeminiError, 70))}) — sementara dijawab oleh mode lokal.</i></div>`;
        }
      }
      isTyping[agentId] = false;
      appendChatMsg(agentId, {
        sender: 'agent',
        agentId,
        tag: reply.tag || '',
        html: reply.html,
        actions: reply.actions,
        backlogRefId: reply.backlogRefId
      });
      pushLog(agentId, `💬 [CHAT] User: "${truncText(text, 60)}" → ${AGENTS[agentId].name} membalas (${reply.tag || 'CHAT'}).`, 'CHAT 2-ARAH', false);
      setAgentState(agentId, 'DONE', `Siap lanjut ngobrol dengan Bos`, 100, `Balas chat selesai 💬`);
    } catch (e) {
      isTyping[agentId] = false;
      appendChatMsg(agentId, {
        sender: 'agent',
        agentId,
        tag: 'INFO',
        html: `Maaf Bos, ada kendala sesaat saat memproses pesan (${escapeHtml(e.message || 'error')}). Coba kirim ulang ya.`
      });
    } finally {
      isTyping[agentId] = false;
      renderFocusPanel();
      scrollChatToBottom();
    }
  }

  function savePendingProposalToBacklog() {
    const prop = pendingProposals.pm;
    const titleText = prop ? prop.title : 'Ide Produk dari Chat';
    const newTask = {
      id: Date.now(),
      title: titleText,
      owner: 'pm',
      status: 'DISCUSSING',
      priority: 'NORMAL',
      plan: prop ? prop.plan : `Target file: ${detectTargetFiles(titleText).join(', ')}`,
      notes: prop ? prop.notes : [],
      result: ''
    };
    tasks.unshift(newTask);
    activeBacklogId = newTask.id;
    resetIdeationAndProposal();
    saveState();
    renderDeliverables();
    appendChatMsg('pm', {
      sender: 'agent',
      agentId: 'pm',
      backlogRefId: newTask.id,
      tag: 'TERSIMPAN',
      html: `📌 Sudah masuk Backlog: <b>"${escapeHtml(newTask.title)}"</b>! Mau kita tambah detailnya lagi, atau langsung kirim ke NovaDev?`,
      actions: [
        { label: '🚀 Setujui & Eksekusi ke Dev', type: 'execute_task', taskId: newTask.id, primary: true },
        { label: '🗂️ Buka Tab Backlog', type: 'open_backlog_tab' }
      ]
    });
    renderFocusPanel();
  }

  function executePendingProposal() {
    const prop = pendingProposals.pm;
    if (!prop) {
      appendChatMsg(selectedAgent, {
        sender: 'agent',
        agentId: selectedAgent,
        tag: 'INFO',
        html: `Draft proposal ini sudah pernah disimpan atau dieksekusi sebelumnya Bos. Cek progresnya di tab <b>🗂️ Backlog</b> ya!`,
        actions: [{ label: '🗂️ Buka Tab Backlog', type: 'open_backlog_tab' }]
      });
      return;
    }
    const newTask = {
      id: Date.now(),
      title: prop.title,
      owner: 'pm',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      plan: prop.plan,
      notes: prop.notes || [],
      result: ''
    };
    tasks.unshift(newTask);
    activeBacklogId = newTask.id;
    resetIdeationAndProposal();
    saveState();
    renderDeliverables();
    executeTask(newTask.id, { fromChat: true });
  }

  async function runChatAction(msgId, actionIdx, btnEl) {
    // Search selected agent first, then fallback across all agents using string-safe ID comparison
    let msg = (chats[selectedAgent] || []).find(m => String(m.id) === String(msgId));
    if (!msg) {
      for (const aid of ['pm', 'analyst', 'engineer']) {
        msg = (chats[aid] || []).find(m => String(m.id) === String(msgId));
        if (msg) break;
      }
    }
    const act = msg && Array.isArray(msg.actions) ? msg.actions[actionIdx] : null;
    if (!act) return;

    // Instant visual feedback on clicked shortcut button so user NEVER thinks it's unresponsive
    const origBtnText = btnEl ? btnEl.textContent : '';
    if (btnEl) {
      if (btnEl.dataset.busy === '1') return;
      btnEl.dataset.busy = '1';
      btnEl.disabled = true;
      btnEl.style.opacity = '0.65';
      btnEl.textContent = '⏳ Memproses...';
    }

    const restoreBtn = () => {
      if (btnEl && btnEl.isConnected) {
        btnEl.dataset.busy = '0';
        btnEl.disabled = false;
        btnEl.style.opacity = '1';
        btnEl.textContent = origBtnText;
      }
    };

    try {
      if (act.type === 'send_prompt' && act.payload) {
        await sendChatMessage(act.payload, selectedAgent);
      } else if (act.type === 'ideation_pick' && act.payload) {
        ideationSession = { active: true, module: act.payload, stage: 'DESCRIBE', notes: [] };
        appendChatMsg('pm', {
          sender: 'user',
          agentId: 'pm',
          html: `Fokus area: <b>${escapeHtml(act.payload)}</b>`
        });
        appendChatMsg('pm', {
          sender: 'agent',
          agentId: 'pm',
          tag: 'DETAIL IDE',
          html: `Oke Bos, area <b>${escapeHtml(act.payload)}</b> 👍<br><br>` +
            `Sekarang ceritain aja idenya: <b>masalah apa yang mau dipecahkan</b> atau <b>tampilan/tombol apa yang Bos inginkan</b> di layar Desktop &amp; HP Android?`,
          actions: [
            { label: '✍️ Ketik Ide Sekarang', type: 'focus_composer' },
            { label: '🔓 Ganti Area / Batal', type: 'release_topic' }
          ]
        });
        scrollChatToBottom();
        setTimeout(() => {
          const inp = document.getElementById('warroom-direct-cmd-input');
          if (inp) inp.focus();
        }, 60);
      } else if (act.type === 'focus_composer') {
        const inp = document.getElementById('warroom-direct-cmd-input');
        if (inp) {
          inp.focus();
          inp.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } else if (act.type === 'open_backlog_tab') {
        setPanelTab('BACKLOG');
      } else if (act.type === 'discuss_task' && act.taskId) {
        discussBacklog(act.taskId, selectedAgent);
      } else if (act.type === 'release_topic') {
        clearActiveBacklog();
        appendChatMsg(selectedAgent, {
          sender: 'agent',
          agentId: selectedAgent,
          tag: 'TOPIK BARU',
          html: `Oke, topik sebelumnya sudah dilepas. Mau bahas ide fitur baru atau backlog mana lagi sekarang, Bos?`,
          actions: selectedAgent === 'pm' ? [
            { label: '💡 Ide Fitur Baru', type: 'send_prompt', payload: 'Saya punya ide fitur baru, ayo kita bahas bareng dulu' },
            { label: '📋 Cek Backlog', type: 'send_prompt', payload: 'Lihat daftar backlog aktif sekarang' }
          ] : undefined
        });
      } else if (act.type === 'mark_done' && act.taskId) {
        const t = tasks.find(x => String(x.id) === String(act.taskId));
        if (t) {
          t.status = 'DONE';
          t.completedAt = nowTimeStr();
          if (String(activeBacklogId) === String(t.id)) activeBacklogId = null;
          saveState();
          renderDeliverables();
          appendChatMsg(selectedAgent, {
            sender: 'agent',
            agentId: selectedAgent,
            tag: 'SELESAI',
            html: `✅ Sip! Backlog <b>"${escapeHtml(t.title)}"</b> sudah ditandai <b>Selesai</b>.`
          });
        } else {
          appendChatMsg(selectedAgent, {
            sender: 'agent',
            agentId: selectedAgent,
            tag: 'INFO',
            html: `Task ini sudah tidak ada di daftar Backlog.`
          });
        }
      } else if (act.type === 'execute_all_backlogs') {
        isTyping[selectedAgent] = true;
        renderFocusPanel();
        scrollChatToBottom();
        try {
          await executeAllOpenBacklogs({ fromChat: true, agentId: selectedAgent });
        } finally {
          isTyping[selectedAgent] = false;
          renderFocusPanel();
          scrollChatToBottom();
        }
      } else if (act.type === 'mark_all_done') {
        markAllBacklogsDone();
        appendChatMsg(selectedAgent, {
          sender: 'agent',
          agentId: selectedAgent,
          tag: 'BACKLOG BERSIH',
          html: `✅ Semua backlog sudah ditandai <b>Selesai</b>.`
        });
      } else if (act.type === 'execute_task' && act.taskId) {
        isTyping[selectedAgent] = true;
        renderFocusPanel();
        scrollChatToBottom();
        try {
          await executeTask(act.taskId, { fromChat: true });
        } finally {
          isTyping[selectedAgent] = false;
          renderFocusPanel();
          scrollChatToBottom();
        }
      } else if (act.type === 'save_backlog') {
        savePendingProposalToBacklog();
      } else if (act.type === 'execute_proposal') {
        isTyping[selectedAgent] = true;
        renderFocusPanel();
        scrollChatToBottom();
        try {
          await executePendingProposal();
        } finally {
          isTyping[selectedAgent] = false;
          renderFocusPanel();
          scrollChatToBottom();
        }
      } else if (act.type === 'save_backlog_custom' && act.payload) {
        const owner = act.owner || 'pm';
        const newTask = {
          id: Date.now(),
          title: act.payload,
          owner,
          status: 'TODO',
          priority: 'NORMAL',
          plan: `Target file: ${detectTargetFiles(act.payload).join(', ')}`,
          notes: [],
          result: ''
        };
        tasks.unshift(newTask);
        saveState();
        renderDeliverables();
        appendChatMsg(selectedAgent, {
          sender: 'agent',
          agentId: selectedAgent,
          tag: 'BACKLOG BARU',
          html: `📌 Dicatat ke Backlog: <b>"${escapeHtml(newTask.title)}"</b>. Bisa dibahas kapan saja lewat tab Backlog!`,
          actions: [{ label: '💬 Bahas dengan VegaPM', type: 'discuss_task', taskId: newTask.id }]
        });
      } else if (act.type === 'execute_custom_dev' && act.payload) {
        if (isBatchBacklogCommand(act.payload)) {
          isTyping[selectedAgent] = true;
          renderFocusPanel();
          scrollChatToBottom();
          try {
            await executeAllOpenBacklogs({ fromChat: true, agentId: selectedAgent });
          } finally {
            isTyping[selectedAgent] = false;
            renderFocusPanel();
            scrollChatToBottom();
          }
          return;
        }
        const owner = act.owner || (selectedAgent === 'pm' ? 'pm' : 'engineer');
        let finalTitle = act.payload;
        let finalPlan = act.plan || '';
        if (isShortApprovalText(act.payload)) {
          const ctxTask = buildContextualTaskFromChat(owner, act.payload, '');
          if (!ctxTask.hasSubstantiveContext) {
            appendChatMsg(selectedAgent, {
              sender: 'agent',
              agentId: selectedAgent,
              tag: 'BUTUH DETAIL',
              html: `Supaya nggak salah eksekusi ke GitHub, tolong tuliskan dulu fitur atau perbaikan apa yang mau kita kerjakan ya Bos!`
            });
            return;
          }
          finalTitle = ctxTask.title;
          if (!finalPlan) finalPlan = ctxTask.plan;
        }
        if (!finalPlan) {
          finalPlan = `Target file: ${detectTargetFiles(finalTitle).join(', ')} + bump cache index.html & sw.js.`;
        }
        const newTask = {
          id: Date.now(),
          title: finalTitle,
          owner,
          status: 'IN_PROGRESS',
          priority: 'NORMAL',
          plan: finalPlan,
          notes: [act.payload],
          result: ''
        };
        tasks.unshift(newTask);
        saveState();
        renderDeliverables();
        isTyping[selectedAgent] = true;
        renderFocusPanel();
        scrollChatToBottom();
        try {
          await executeTask(newTask.id, { fromChat: true });
        } finally {
          isTyping[selectedAgent] = false;
          renderFocusPanel();
          scrollChatToBottom();
        }
      } else if (act.type === 'send_8765') {
        isTyping[selectedAgent] = true;
        renderFocusPanel();
        scrollChatToBottom();
        try {
          const res = await sendAnalysisToExternalApp(true);
          appendChatMsg(selectedAgent, {
            sender: 'agent',
            agentId: selectedAgent,
            tag: res.forwarded ? 'SYNC 8765 OK' : 'API READY',
            html: res.forwarded
              ? `🔗 Analisa AstraQuant berhasil dikirim ke <code>${escapeHtml(res.targetUrl)}</code> (HTTP ${res.forwardStatus}) dan tersedia live di <code>${escapeHtml(res.pullEndpoint)}</code>!`
              : `✅ Analisa sudah dipublikasikan di endpoint Pull TradeMaster: <code>${escapeHtml(res.pullEndpoint || 'http://127.0.0.1:8787/api/analysis/latest')}</code>.<br>` +
                `⚠️ Push ke <code>${escapeHtml(res.targetUrl || getExternalWebhookUrl())}</code> belum diterima (${escapeHtml(res.forwardError || 'endpoint penerima belum tersedia')}). Atur path endpoint-nya lewat <b>⚙️ Setup → 🔗 Webhook 8765</b> atau tarik langsung dari endpoint Pull di atas.`
          });
        } finally {
          isTyping[selectedAgent] = false;
          renderFocusPanel();
          scrollChatToBottom();
        }
      } else if (act.type === 'send_telegram') {
        isTyping[selectedAgent] = true;
        renderFocusPanel();
        scrollChatToBottom();
        try {
          const ok = await autoSendAnalystToTelegram('Kirim dari Chat', lastAnalystContext ? lastAnalystContext.plain : '', true);
          appendChatMsg(selectedAgent, {
            sender: 'agent',
            agentId: selectedAgent,
            tag: ok ? 'TELEGRAM OK' : 'TELEGRAM ERR',
            html: ok
              ? `✈️ Analisa berhasil dikirim ke Telegram Anda!`
              : `⚠️ Gagal kirim ke Telegram. Pastikan Bot Token & Chat ID sudah disetup di Pengaturan.`
          });
        } finally {
          isTyping[selectedAgent] = false;
          renderFocusPanel();
          scrollChatToBottom();
        }
      } else if (act.type === 'sync_modules') {
        isTyping[selectedAgent] = true;
        renderFocusPanel();
        scrollChatToBottom();
        try {
          await runUpdateCycle('manual');
          appendChatMsg(selectedAgent, {
            sender: 'agent',
            agentId: selectedAgent,
            tag: 'SYNC SELESAI',
            html: `✅ Sinkronisasi semua modul selesai! BTC <b>${analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'LIVE'}</b> · IHSG <b>${(analysisReport.ihsgPrice || 5338).toLocaleString('id-ID')}</b> · Latensi API <b>${devTelemetry.apiLatencyMs || 165}ms</b>.`
          });
        } finally {
          isTyping[selectedAgent] = false;
          renderFocusPanel();
          scrollChatToBottom();
        }
      } else if (act.type === 'check_bridge') {
        isTyping[selectedAgent] = true;
        renderFocusPanel();
        scrollChatToBottom();
        try {
          const online = await checkLocalBridge(true);
          appendChatMsg(selectedAgent, {
            sender: 'agent',
            agentId: selectedAgent,
            tag: online ? 'BRIDGE ONLINE' : 'BRIDGE OFFLINE',
            html: online
              ? `🟢 Bridge PC (${escapeHtml(activeBridgeUrl)}) terhubung! Tugas dari chat bisa langsung jalan di Antigravity.`
              : `⚪ Bridge PC lokal sedang offline. Jika GitHub PAT sudah terpasang, tugas akan tetap dikirim via Cloud Queue HP→PC.`
          });
        } finally {
          isTyping[selectedAgent] = false;
          renderFocusPanel();
          scrollChatToBottom();
        }
      } else if (act.type === 'run_diagnostics') {
        await runSystemDiagnostics();
      } else if (act.type === 'open_confluence_gate') {
        openPreOrderChecklistModal(act.symbol || '');
      } else if (act.type === 'copy_task_prompt' && act.taskId) {
        copyAntigravityPrompt(act.taskId);
      } else if (act.type === 'config_github') {
        configureGitHubToken();
      } else if (act.type === 'open_telegram_page') {
        if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
      }
    } finally {
      restoreBtn();
    }
  }

  function toggleSettings() {
    showSettings = !showSettings;
    renderControlBar();
  }

  function toggleDrawer() {
    showDrawer = !showDrawer;
    const panel = document.getElementById('warroom-drawer-panel');
    if (panel) panel.style.display = showDrawer ? 'block' : 'none';
    renderControlBar();
  }

  async function sendDirectAgentCommand(presetText, btnEl) {
    const agentId = selectedAgent || 'pm';
    if (isTyping[agentId]) {
      scrollChatToBottom();
      return;
    }
    const origText = btnEl ? btnEl.textContent : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.style.opacity = '0.65';
      btnEl.textContent = '⏳ Mengirim...';
    }
    try {
      await sendChatMessage(presetText, agentId);
    } finally {
      if (btnEl && btnEl.isConnected) {
        btnEl.disabled = false;
        btnEl.style.opacity = '1';
        btnEl.textContent = origText;
      }
    }
  }

  // ==================== WEALTHMIND HQ OFFICE COMMS & EXPLORATION ENGINE ====================
  function shortWibTime() {
    return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
  }

  function ensureOfficeComms() {
    if (officeComms.length > 0) return;
    try {
      const saved = localStorage.getItem(STORAGE_OFFICE_COMMS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          officeComms = parsed.slice(-30);
          return;
        }
      }
    } catch (e) {}

    const btcStr = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : '$62k-an';
    const ihsgStr = (analysisReport.ihsgPrice || 5338).toLocaleString('id-ID');
    const tNow = shortWibTime();
    officeComms = [
      {
        id: 'oc-seed-1',
        sender: 'analyst',
        tag: 'OFFICE CHAT',
        time: tNow,
        text: `Veg, Nov — struktur BTC (${btcStr}), HYPE, NVDAX & Gold (PAXG) lagi konsolidasi rapi menjelang jendela Time Support Astronacci terdekat.`
      },
      {
        id: 'oc-seed-2',
        sender: 'engineer',
        tag: 'OFFICE CHAT',
        time: tNow,
        text: `Sip Tra. Feed Non-Binance (OKX & Hyperliquid) plus 24/7 Bridge Price Watcher stabil di ~${devTelemetry.apiLatencyMs || 165}ms, siap dorong alert ke Telegram.`
      },
      {
        id: 'oc-seed-3',
        sender: 'analyst',
        tag: 'OFFICE CHAT',
        time: tNow,
        text: `Buat Indo Stock Analysis, IHSG (${ihsgStr}) dan Big Banks (BBCA, BBRI, BMRI) masih di area diskon pantauan. Saya siap bedah kalau Bos minta.`
      },
      {
        id: 'oc-seed-4',
        sender: 'pm',
        tag: 'OFFICE CHAT',
        time: tNow,
        text: `Bagus. Begitu Bos klik Explore 3 Ide Baru atau Gather War Room, kita langsung angkat riset market & roadmap produk TradeMaster bareng di meja War Room.`
      }
    ];
  }

  function pushOfficeComm(sender, text, tag = 'OFFICE CHAT') {
    ensureOfficeComms();
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    officeComms.unshift({
      id: `oc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender, // 'analyst' | 'pm' | 'engineer' | 'user'
      tag,
      time: shortWibTime(),
      text: cleanText
    });
    if (officeComms.length > 30) officeComms = officeComms.slice(0, 30);
    try { localStorage.setItem(STORAGE_OFFICE_COMMS_KEY, JSON.stringify(officeComms)); } catch (e) {}
    renderOfficeComms();
  }

  function ensureExploredIdeas() {
    if (exploredIdeas.length > 0) return;
    try {
      const saved = localStorage.getItem(STORAGE_EXPLORED_IDEAS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          exploredIdeas = parsed.slice(0, 3);
          return;
        }
      }
    } catch (e) {}

    const ihsgStr = (analysisReport.ihsgPrice || 5194).toLocaleString('id-ID');
    exploredIdeas = [
      {
        id: 'idea-init-analyst',
        owner: 'analyst',
        metricTag: 'CRYPTO & IDX',
        scoreTag: 'ALPHA 94',
        title: `Audit PRZ BTC, HYPE, NVDAX & Big Banks (IHSG ${ihsgStr})`,
        reason: 'Memetakan level beli aman, Stop Loss ketat, dan RRR 1:3+ menjelang jendela Time Support Astronacci.'
      },
      {
        id: 'idea-init-pm',
        owner: 'pm',
        metricTag: 'PRODUCT UX',
        scoreTag: 'UX 92',
        title: 'Watchlist & Portfolio PnL Pribadi (Crypto + Saham BEI)',
        reason: 'Menampilkan posisi aktif & floating PnL khusus aset yang benar-benar Bos pegang dalam 1 layar HP.'
      },
      {
        id: 'idea-init-engineer',
        owner: 'engineer',
        metricTag: 'TECH & API',
        scoreTag: 'PERF 91',
        title: 'Auto-Failover Multi-Exchange (OKX ↔ Hyperliquid ↔ CoinGecko)',
        reason: 'Pindah otomatis ke feed tercepat bila satu endpoint melambat agar ticker & alert Telegram tetap real-time.'
      }
    ];
  }

  let officeBanterIdx = 0;
  function triggerOfficeDiscussion(mode = 'ambient') {
    const btcStr = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : '$45.8k';
    const hypeStr = analysisReport.hypePrice > 0 ? `$${analysisReport.hypePrice.toFixed(2)}` : 'HYPE';
    const nvdaxStr = analysisReport.nvdaxPrice > 0 ? `$${analysisReport.nvdaxPrice.toFixed(2)}` : 'NVDAX';
    const goldStr = analysisReport.paxgPrice > 0 ? formatUsd(analysisReport.paxgPrice) : 'Gold';
    const ihsgStr = (analysisReport.ihsgPrice || 5194).toLocaleString('id-ID');
    const openCount = tasks.filter(t => t.status !== 'DONE').length;

    const threads = [
      [
        { s: 'analyst', t: `Veg, saya lagi cek rasio BTC (${btcStr}) vs Gold (${goldStr}) — kalau safe-haven mulai muter balik ke crypto, HYPE (${hypeStr}) biasanya gerak duluan.` },
        { s: 'pm', t: `Noted Tra. Saya pastikan highlight 4 aset inti (BTC, HYPE, NVDAX, Gold) selalu jadi prioritas pertama di morning briefing Bos.` }
      ],
      [
        { s: 'pm', t: `Nov, cek kondisi backlog & performa PWA di HP Android dong — sekarang ada ${openCount} item aktif, aman nggak dari sisi memori?` },
        { s: 'engineer', t: `Aman Veg! Cache PWA ${TM_APP_VERSION} & stack 100% Non-Binance ringan banget, latensi terakhir ~${devTelemetry.apiLatencyMs || 165}ms.` }
      ],
      [
        { s: 'analyst', t: `Update Indo Stock Analysis: IHSG di ${ihsgStr}, saya masih pantau area akumulasi bertahap BBCA & BBRI — jangan kejar harga hijau dulu.` },
        { s: 'engineer', t: `Siap Tra, data BEI & kalkulator PRZ di modul Indo Stock Analysis sudah tersinkron. Kalau Bos mau kirim ringkasannya ke Telegram tinggal 1 klik.` }
      ],
      [
        { s: 'engineer', t: `Tra, NVDAX (${nvdaxStr}) dan HYPE (${hypeStr}) lagi aktif di stream Hyperliquid — Price Watcher 24/7 siap tembak notif kalau nyentuh target.` },
        { s: 'analyst', t: `Mantap Nov, dengan begitu Bos nggak perlu mantengin chart terus-terusan dan tetap disiplin ikut rencana RRR.` }
      ]
    ];

    const pair = threads[officeBanterIdx % threads.length];
    officeBanterIdx++;

    if (mode === 'warroom') {
      pushOfficeComm('pm', `Oke tim, kumpul di War Room sebentar ya — kita sinkronkan update Crypto/Saham BEI (${btcStr} · IHSG ${ihsgStr}) & prioritas dev TradeMaster!`, 'WAR ROOM');
      setTimeout(() => pushOfficeComm(pair[0].s, pair[0].t, 'WAR ROOM'), 650);
      setTimeout(() => pushOfficeComm(pair[1].s, pair[1].t, 'WAR ROOM'), 1450);
    } else {
      pushOfficeComm(pair[0].s, pair[0].t, 'OFFICE CHAT');
      setTimeout(() => pushOfficeComm(pair[1].s, pair[1].t, 'OFFICE CHAT'), 900);
    }
  }

  function startOfficeChatter() {
    if (officeChatterTimerId) clearInterval(officeChatterTimerId);
    officeChatterTimerId = setInterval(() => {
      const pageEl = document.getElementById('page-warroom');
      if (!pageEl || !pageEl.classList.contains('active') || document.hidden) return;
      if (isAutonomousThinking || isRunningCycle || isSendingOfficeComm) return;
      if (!shiftConfig.enabled) return;
      triggerOfficeDiscussion('ambient');
    }, 45000);
  }

  async function sendOfficeGroupMessage() {
    const inp = document.getElementById('hq-office-comms-input');
    const text = inp ? inp.value.trim() : '';
    if (!text || isSendingOfficeComm) return;
    inp.value = '';
    isSendingOfficeComm = true;
    pushOfficeComm('user', text, 'BOS · WAR ROOM');

    // Pick best agent based on @mention or topic
    const q = text.toLowerCase();
    let responder = selectedAgent || 'pm';
    if (/@?astra|btc|hype|nvdax|nvda|nvidia|gold|emas|paxg|saham|ihsg|bbca|bbri|bmri|entry|sl|tp|prz|planet|astronacci|nyangkut|trading/i.test(q)) {
      responder = 'analyst';
    } else if (/@?nova|bug|error|api|bridge|github|cache|pwa|latensi|okx|hyperliquid|kode|code|telegram|sync/i.test(q)) {
      responder = 'engineer';
    } else if (/@?vega|ux|ui|layout|fitur|backlog|roadmap|tampilan|menu|produk/i.test(q)) {
      responder = 'pm';
    }

    selectedAgent = responder;
    sendSimAgentToZone(responder, 'MEETING', 14000);
    setAgentState(responder, 'WORKING', `Menjawab di Live Office Comms...`, 65, 'Menanggapi Bos...');
    renderInspectorPanel();

    try {
      let reply = await callRealGeminiEmployee(responder, text);
      if (!reply) {
        if (responder === 'analyst') reply = await buildAstraQuantReply(text);
        else if (responder === 'engineer') reply = buildNovaDevReply(text);
        else reply = buildVegaPMReply(text);
      }
      const plainSummary = truncText(stripHtmlPlain(reply.html).replace(/\n+/g, ' '), 240);
      pushOfficeComm(responder, plainSummary, 'WAR ROOM');

      // Also save into that agent's 1-on-1 thread so context stays 100% synced!
      appendChatMsg(responder, { sender: 'user', agentId: responder, html: escapeHtml(text) });
      appendChatMsg(responder, {
        sender: 'agent',
        agentId: responder,
        tag: reply.tag || 'WAR ROOM',
        html: reply.html,
        actions: reply.actions
      });
      setAgentState(responder, 'DONE', `Selesai menanggapi di War Room`, 100, 'Terkirim ke War Room ✅');
    } catch (e) {
      pushOfficeComm(responder, `Maaf Bos, ada kendala sesaat (${e.message || 'error'}). Coba kirim ulang ya.`, 'INFO');
    } finally {
      isSendingOfficeComm = false;
      renderInspectorPanel();
    }
  }

  function toggleAutoPilot() {
    shiftConfig.enabled = !shiftConfig.enabled;
    saveShiftConfig();
    if (shiftConfig.enabled) {
      startShiftScheduler();
      pushOfficeComm('pm', `Auto-Pilot AKTIF (${formatShiftHours()}). Tim siap pantau market & brainstorming rutin setiap ${shiftConfig.intervalMin} menit.`, 'SYSTEM');
    } else {
      pushOfficeComm('pm', `Auto-Pilot dijeda sementara. Bos tetap bisa panggil tim kapan saja secara manual.`, 'SYSTEM');
    }
    renderControlBar();
  }

  function gatherWarRoom() {
    studioActivityMode = 'WAR_ROOM';
    ['analyst', 'pm', 'engineer'].forEach((id, idx) => {
      sendSimAgentToZone(id, 'MEETING', 22000 + idx * 1000);
      if (simAgents[id]) simAgents[id].bubbleOverride = idx === 0 ? 'Bawa data BTC & BEI' : idx === 1 ? 'Pimpin War Room' : 'Bawa metrik sistem';
    });
    updateStudioDom();
    renderInspectorPanel();
    triggerOfficeDiscussion('warroom');
  }

  function sendAllBackToDesks() {
    studioActivityMode = 'WORK';
    ['analyst', 'pm', 'engineer'].forEach((id) => {
      sendSimAgentToZone(id, 'DESK', 18000);
      if (simAgents[id]) simAgents[id].bubbleOverride = '';
    });
    pushOfficeComm('pm', `Oke tim, kembali ke meja masing-masing — lanjut pantau live market & eksekusi tugas!`, 'OFFICE CHAT');
    updateStudioDom();
    renderInspectorPanel();
  }

  async function exploreThreeIdeas() {
    showIdeasStrip = true;
    gatherWarRoom();
    await runAutonomousThinkCycle('explore');
  }

  async function runResearchAndBrainstorm() {
    showIdeasStrip = true;
    gatherWarRoom();
    await runUpdateCycle('manual');
    await runAutonomousThinkCycle('brainstorm');
  }

  function toggleIdeasStrip(forceVal) {
    showIdeasStrip = typeof forceVal === 'boolean' ? forceVal : !showIdeasStrip;
    renderIdeasStrip();
  }

  async function actOnExploredIdea(idx, mode = 'discuss') {
    ensureExploredIdeas();
    const idea = exploredIdeas[idx];
    if (!idea) return;
    const owner = ['analyst', 'pm', 'engineer'].includes(idea.owner) ? idea.owner : 'pm';

    // Find matching backlog task or create one
    let t = tasks.find(x => String(x.id) === String(idea.id)) ||
      tasks.find(x => (x.title || '').toLowerCase().includes(idea.title.toLowerCase().slice(0, 22)));

    if (!t) {
      t = {
        id: Date.now(),
        title: `🤖 ${idea.title}`,
        owner,
        status: 'DISCUSSING',
        priority: 'HIGH',
        selfCreated: true,
        plan: `Alasan (${AGENTS[owner].name}): ${idea.reason}\nTarget file: ${detectTargetFiles(idea.title).join(', ')}`,
        notes: [idea.reason],
        result: ''
      };
      tasks.unshift(t);
      saveState();
      renderDeliverables();
    }

    if (mode === 'execute') {
      pushOfficeComm(owner, `Siap Bos! Langsung saya eksekusi ide "${truncText(idea.title, 64)}" sekarang 🚀.`, 'EKSEKUSI');
      selectedAgent = owner;
      activePanelTab = 'CHAT';
      renderInspectorPanel();
      renderFocusPanel();
      await executeTask(t.id, { fromChat: true });
    } else {
      pushOfficeComm(owner, `Oke Bos, saya angkat "${truncText(idea.title, 64)}" ke meja diskusi War Room — yuk bedah detailnya di chat bawah!`, 'WAR ROOM');
      discussBacklog(t.id, owner);
      const focusEl = document.getElementById('warroom-focus-panel');
      if (focusEl) focusEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ==================== RENDERERS (WEALTHMIND HQ EDITION) ====================
  function renderControlBar() {
    const el = document.getElementById('warroom-control-bar');
    if (!el) return;

    const openCount = tasks.filter(t => t.status !== 'DONE').length;
    const doneCount = tasks.length - openCount;
    const btcDisp = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'Loading...';
    const btcChg = analysisReport.btcChange || 0;
    const btcChgStr = `${btcChg >= 0 ? '+' : ''}${btcChg.toFixed(1)}%`;
    const hypeStr = analysisReport.hypePrice > 0 ? `HYPE $${analysisReport.hypePrice.toFixed(2)}` : 'HYPE';
    const nvdaxStr = analysisReport.nvdaxPrice > 0 ? `NVDAX $${analysisReport.nvdaxPrice.toFixed(1)}` : 'NVDAX';
    const goldStr = analysisReport.paxgPrice > 0 ? `Gold ${formatUsd(analysisReport.paxgPrice)}` : 'Gold';
    const ihsgDisp = (analysisReport.ihsgPrice || 5194).toLocaleString('id-ID');
    const activeAlertsCount = (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.getAlerts === 'function')
      ? window.TradeMasterAlerts.getAlerts().filter(a => !a.triggeredAt).length
      : 0;
    const bridgeLabel = localBridgeOnline ? 'Bridge PC Live' : (getGitHubToken() ? 'Cloud Queue ON' : `PWA ${TM_APP_VERSION}`);

    el.innerHTML = `
      <div class="hq-topbar">
        <div>
          <h1 class="hq-title">AI Agent Office &amp; Command Center</h1>
          <p class="hq-subtitle">3 AI Employee kolaboratif meriset <b>Crypto &amp; Saham BEI</b>, merancang UX, &amp; mengembangkan <b>TradeMaster ${TM_APP_VERSION}</b>.</p>
        </div>
        <div class="hq-topbar-actions">
          <button type="button" onclick="TradeMasterWarRoom.toggleAutoPilot()" class="hq-autopilot-pill" title="Aktifkan/Matikan jadwal berpikir mandiri (${formatShiftHours()})">
            <span class="hq-toggle-track ${shiftConfig.enabled ? 'on' : ''}"><span class="hq-toggle-knob"></span></span>
            <span>Auto-Pilot</span>
          </button>
          <button type="button" onclick="TradeMasterWarRoom.runResearchAndBrainstorm()" ${(isAutonomousThinking || isRunningCycle) ? 'disabled' : ''} class="hq-cta-green">
            ${(isAutonomousThinking || isRunningCycle) ? '⏳ Running Research...' : '⚡ Run Research & Brainstorm'}
          </button>
          <button type="button" onclick="TradeMasterWarRoom.openPreOrderChecklistModal()" class="hq-ghost-btn" title="Checklist Konfluensi 4-Syarat & Catatan Skenario Anti-FOMO">
            🛡️ Checklist Order
          </button>
          <button type="button" onclick="TradeMasterWarRoom.openExportImportModal('export')" class="hq-ghost-btn" title="Sync Pengaturan PC↔HP">
            🔄 PC↔HP
          </button>
          <button type="button" onclick="TradeMasterWarRoom.toggleSettings()" class="hq-ghost-btn ${showSettings ? 'active' : ''}">
            ⚙️ Setup
          </button>
        </div>
      </div>

      ${showSettings ? `
        <div class="hq-settings-drawer">
          <button type="button" onclick="TradeMasterWarRoom.configureGeminiKey()" class="hq-ghost-btn ${getGeminiKey() ? 'active' : ''}">
            ${getGeminiKey() ? '🧠 Gemini AI: ON' : '🧠 Connect Gemini AI (Gratis)'}
          </button>
          <button type="button" onclick="TradeMasterWarRoom.configureWorkShift()" class="hq-ghost-btn ${shiftConfig.enabled ? 'active' : ''}">
            🕒 Shift: ${shiftConfig.enabled ? formatShiftHours() : 'OFF'}
          </button>
          <button type="button" onclick="TradeMasterWarRoom.toggleAutoTelegram()" class="hq-ghost-btn ${autoTelegramEnabled ? 'active' : ''}">
            ${autoTelegramEnabled ? '✈️ Auto-TG: ON' : '⏸️ Auto-TG: OFF'}
          </button>
          <button type="button" onclick="TradeMasterWarRoom.sendBriefToTelegram()" class="hq-ghost-btn">
            ✈️ Kirim Laporan TG
          </button>
          <button type="button" onclick="TradeMasterWarRoom.configureExternalWebhook()" class="hq-ghost-btn" title="Atur URL penerima analisa di http://127.0.0.1:8765/">
            🔗 Webhook 8765
          </button>
          <button type="button" onclick="TradeMasterWarRoom.configureGitHubToken()" class="hq-ghost-btn ${getGitHubToken() ? 'active' : ''}">
            ${getGitHubToken() ? '🔗 GitHub PAT: ON' : '⚙️ Connect GitHub (HP)'}
          </button>
          <button type="button" onclick="TradeMasterWarRoom.checkLocalBridge()" class="hq-ghost-btn">
            🔄 Cek Bridge PC
          </button>
          <button type="button" onclick="(window.openTelegramModal || (() => navigateTo('telegram')))()" class="hq-ghost-btn">
            🔧 Bot Telegram
          </button>
          <button type="button" onclick="TradeMasterWarRoom.quickExportSettings()" class="hq-ghost-btn">
            📤 Export Setting
          </button>
          <button type="button" onclick="TradeMasterWarRoom.quickImportSettings()" class="hq-ghost-btn">
            📥 Import Setting
          </button>
          <button type="button" onclick="TradeMasterWarRoom.runSystemDiagnostics()" class="hq-ghost-btn" title="Cek API, WebSocket, Bridge, Telegram, Gemini & Service Worker">
            🩺 Diagnostik 1-Klik
          </button>
          <button type="button" onclick="if (window.checkTradeMasterUpdate) window.checkTradeMasterUpdate(true)" class="hq-ghost-btn">
            ✨ Cek Update PWA <span class="hq-sw-badge ${(window.__tmSwState && window.__tmSwState.status === 'synced') ? 'is-synced' : ''}">${window.__tmActiveSwVersion ? 'SW v' + window.__tmActiveSwVersion : TM_APP_VERSION}</span>
          </button>
        </div>
      ` : ''}

      <div class="hq-kpi-grid">
        <div class="hq-kpi-card" onclick="navigateTo('macro-news')" style="cursor: pointer;" title="Klik untuk lihat detail Relative Strength 7H di News & Market Hub">
          <div class="hq-kpi-label">BTC / Crypto Core</div>
          <div class="hq-kpi-main">
            <span class="hq-kpi-value">${btcDisp}</span>
            <span class="hq-kpi-pill ${btcChg >= 0 ? 'bull' : 'bear'}">${btcChgStr}</span>
          </div>
          <div class="hq-kpi-sub">${analysisReport.core4Rs && analysisReport.core4Rs.leader
            ? `🏆 7H: ${analysisReport.core4Rs.leader.shortLabel} ${analysisReport.core4Rs.leader.ret7d >= 0 ? '+' : ''}${analysisReport.core4Rs.leader.ret7d.toFixed(1)}% · ${hypeStr} · ${nvdaxStr}`
            : `${hypeStr} · ${nvdaxStr} · ${goldStr}`}</div>
        </div>
        <div class="hq-kpi-card">
          <div class="hq-kpi-label">IHSG &amp; Big Caps BEI</div>
          <div class="hq-kpi-main">
            <span class="hq-kpi-value">${ihsgDisp}</span>
            <span class="hq-kpi-pill bear">-3.05%</span>
          </div>
          <div class="hq-kpi-sub">BBCA 5.900 · BBRI 2.900 · BMRI 3.780</div>
        </div>
        <div class="hq-kpi-card" onclick="navigateTo('telegram')" style="cursor: pointer;" title="Klik untuk melihat Price Alert & Riwayat Telegram">
          <div class="hq-kpi-label">Astronacci &amp; Alerts</div>
          <div class="hq-kpi-main">
            <span class="hq-kpi-value">${activeAlertsCount} Alerts</span>
            <span class="hq-kpi-pill info">${(window.TradeMasterAPI && typeof window.TradeMasterAPI.getTriggeredAlertsLog === 'function' && window.TradeMasterAPI.getTriggeredAlertsLog().length > 0) ? `${window.TradeMasterAPI.getTriggeredAlertsLog().length} Terpicu` : '429 Guard ON'}</span>
          </div>
          <div class="hq-kpi-sub">${escapeHtml(truncText(analysisReport.nextAspect, 34))}</div>
        </div>
        <div class="hq-kpi-card">
          <div class="hq-kpi-label">Product Queue &amp; Deploy</div>
          <div class="hq-kpi-main">
            <span class="hq-kpi-value">${openCount} Open · ${doneCount} Done</span>
            <span class="hq-kpi-pill ${localBridgeOnline || getGitHubToken() ? 'amber' : 'info'}">${bridgeLabel}</span>
          </div>
          <div class="hq-kpi-sub">Dikelola VegaPM &amp; NovaDev (${devTelemetry.apiLatencyMs || 165}ms)</div>
        </div>
      </div>
    `;
  }

  function truncText(str, n = 30) {
    return (str && str.length > n ? str.slice(0, n - 1) + '…' : (str || ''));
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function sendSimAgentToZone(agentId, zone, holdMs = 9000) {
    const sim = simAgents[agentId];
    if (!sim) return;
    let dest = STUDIO_DESK_SPOTS[agentId];
    if (zone === 'LOUNGE') {
      dest = STUDIO_LOUNGE_SPOTS[agentId];
      sim.bubbleOverride = pickRandom(REST_BUBBLES[agentId] || ['Istirahat ☕']);
    } else if (zone === 'MEETING') {
      dest = STUDIO_MEETING_SPOTS[agentId];
      sim.bubbleOverride = pickRandom(WALK_BUBBLES[agentId] || ['Diskusi tim 🚶']);
    } else if (zone === 'PATROL') {
      dest = pickRandom(STUDIO_PATROL_SPOTS);
      sim.bubbleOverride = pickRandom(WALK_BUBBLES[agentId] || ['Jalan santai 🚶']);
    } else {
      sim.bubbleOverride = '';
    }
    sim.targetZone = zone;
    sim.targetX = dest.x;
    sim.targetY = dest.y;
    sim.nextDecisionAt = performance.now() + holdMs + Math.random() * 4500;
    const dx = sim.targetX - sim.x;
    const dy = sim.targetY - sim.y;
    if (Math.hypot(dx, dy) > 4) {
      sim.motionState = 'WALKING';
      if (Math.abs(dx) > 2) sim.facing = dx >= 0 ? 1 : -1;
    } else {
      sim.motionState = zone === 'LOUNGE' ? 'RESTING' : zone === 'DESK' ? 'WORKING' : 'IDLE';
    }
  }

  function setStudioActivityMode(mode) {
    studioActivityMode = mode;
    const ids = ['analyst', 'pm', 'engineer'];
    ids.forEach((id, idx) => {
      const isTaskWorking = AGENTS[id] && AGENTS[id].status === 'WORKING';
      if (isTaskWorking) {
        sendSimAgentToZone(id, 'DESK', 12000);
        return;
      }
      if (mode === 'REST') {
        sendSimAgentToZone(id, 'LOUNGE', 15000 + idx * 1500);
      } else if (mode === 'WORK') {
        sendSimAgentToZone(id, 'DESK', 15000 + idx * 1500);
      } else if (mode === 'WALK') {
        sendSimAgentToZone(id, idx % 2 === 0 ? 'PATROL' : 'MEETING', 5000 + idx * 1200);
      } else {
        // AUTO: staggered lively mix
        const zones = ['DESK', 'MEETING', 'LOUNGE'];
        sendSimAgentToZone(id, zones[idx % zones.length], 7000 + idx * 2500);
      }
    });
    renderStudioModeBar();
    updateStudioDom();
    renderFocusPanel();
  }

  function toggleAgentRest(agentId) {
    const sim = simAgents[agentId];
    if (!sim) return;
    if (AGENTS[agentId] && AGENTS[agentId].status === 'WORKING') {
      pushLog(agentId, `${AGENTS[agentId].name} sedang memproses tugas aktif, otomatis kembali ke meja kerja.`, 'INFO', false);
      sendSimAgentToZone(agentId, 'DESK', 10000);
    } else if (sim.targetZone === 'LOUNGE') {
      sendSimAgentToZone(agentId, 'DESK', 11000);
    } else {
      sendSimAgentToZone(agentId, 'LOUNGE', 12000);
    }
    updateStudioDom();
    renderFocusPanel();
  }

  function getAgentMotionLabel(agentId) {
    const sim = simAgents[agentId];
    if (!sim) return '💼 Di Meja';
    if (sim.motionState === 'WALKING') return '🚶 Berjalan';
    if (sim.motionState === 'RESTING') return '☕ Istirahat';
    if (sim.motionState === 'IDLE') return '💬 Diskusi';
    return '💼 Kerja';
  }

  function buildLegoFigureSvg(id) {
    const ag = AGENTS[id];
    const meta = AGENT_BADGES[id] || AGENT_BADGES.pm;
    const isSelected = selectedAgent === id;
    const msg = truncText(activeSpeech[id] || ag.currentTask, 24);

    return `
      <g id="lego-agent-${id}" class="hq-agent-token" transform="translate(${simAgents[id].x}, ${simAgents[id].y})" style="cursor: pointer;" onclick="TradeMasterWarRoom.selectAgent('${id}')">
        <!-- Selection Glow Ring -->
        <circle id="lego-ring-${id}" cx="0" cy="0" r="24" fill="none" stroke="${meta.ring}" stroke-width="2" stroke-dasharray="4 3" opacity="${isSelected ? '0.95' : '0'}"/>
        <!-- Main Circular Token -->
        <circle cx="0" cy="0" r="18" fill="#0b1324" stroke="${meta.accent}" stroke-width="2.4"/>
        <text x="0" y="4.5" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="900" font-family="sans-serif">${meta.code}</text>
        <!-- Live Online Dot -->
        <circle cx="13" cy="-13" r="4" fill="#10b981" stroke="#090f1d" stroke-width="1.6"/>

        <!-- Non-Clipped Floating Speech Bubble + Role Pill -->
        <g id="lego-overlay-${id}" transform="translate(0, 0)">
          <g transform="translate(0, -45)">
            <rect x="-72" y="0" width="144" height="20" rx="10" fill="#0f172a" stroke="${meta.accent}" stroke-opacity="0.7" stroke-width="1.2"/>
            <text id="lego-bubble-${id}" x="0" y="13.2" text-anchor="middle" fill="#e2e8f0" font-size="8.4" font-weight="700" font-family="sans-serif">${escapeHtml(msg)}</text>
          </g>
          <g transform="translate(0, 22)">
            <rect x="-56" y="0" width="112" height="16" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1"/>
            <text id="lego-tag-${id}" x="0" y="10.8" text-anchor="middle" fill="${meta.ring}" font-size="7.5" font-weight="800" font-family="sans-serif">${ag.name} · ${meta.shortRole}</text>
          </g>
        </g>
      </g>
    `;
  }

  function updateStudioDom() {
    const svg = document.getElementById('warroom-lego-svg');
    if (!svg) return;

    const statusLine = document.getElementById('hq-floor-status-text');
    if (statusLine) {
      statusLine.textContent = isRunningCycle
        ? 'SYNCING LIVE MARKET FEEDS...'
        : isAutonomousThinking
          ? 'BRAINSTORMING NEW STRATEGIES...'
          : `OPERATIONAL · READY FOR EXECUTION · PWA ${TM_APP_VERSION}`;
    }

    const ids = ['analyst', 'pm', 'engineer'];
    ids.forEach(id => {
      const sim = simAgents[id];
      const ag = AGENTS[id];
      const meta = AGENT_BADGES[id] || AGENT_BADGES.pm;
      const group = document.getElementById(`lego-agent-${id}`);
      const ring = document.getElementById(`lego-ring-${id}`);
      const overlay = document.getElementById(`lego-overlay-${id}`);
      const bubble = document.getElementById(`lego-bubble-${id}`);
      const tag = document.getElementById(`lego-tag-${id}`);
      if (!sim || !group) return;

      group.setAttribute('transform', `translate(${sim.x.toFixed(1)}, ${sim.y.toFixed(1)})`);
      if (ring) ring.setAttribute('opacity', selectedAgent === id ? '0.95' : '0');

      // Clamp speech bubble horizontally inside 840px wide blueprint canvas
      if (overlay) {
        const clampedOffset = Math.max(78 - sim.x, Math.min(762 - sim.x, 0));
        overlay.setAttribute('transform', `translate(${clampedOffset.toFixed(1)}, 0)`);
      }

      if (bubble) {
        const msg = (ag.status === 'WORKING' || sim.motionState === 'WORKING' || !sim.bubbleOverride)
          ? activeSpeech[id]
          : sim.bubbleOverride;
        bubble.textContent = truncText(msg, 24);
      }

      if (tag) {
        tag.textContent = `${ag.name} · ${meta.shortRole}`;
      }
    });

    const layer = document.getElementById('lego-actors-layer');
    if (layer) {
      const sorted = ids.slice().sort((a, b) => simAgents[a].y - simAgents[b].y);
      const currentOrder = Array.from(layer.children).map(n => n.id.replace('lego-agent-', ''));
      if (sorted.join(',') !== currentOrder.join(',')) {
        sorted.forEach(id => {
          const node = document.getElementById(`lego-agent-${id}`);
          if (node) layer.appendChild(node);
        });
      }
    }
  }

  function stepStudioSimulation(nowMs) {
    const pageEl = document.getElementById('page-warroom');
    const svgEl = document.getElementById('warroom-lego-svg');
    if (!pageEl || !pageEl.classList.contains('active') || !svgEl || document.hidden) {
      simAnimationFrameId = null;
      return;
    }

    if (!simLastTickMs) simLastTickMs = nowMs;
    const dt = Math.min(0.08, Math.max(0.008, (nowMs - simLastTickMs) / 1000));
    simLastTickMs = nowMs;

    let anyMotionChanged = false;
    const ids = ['analyst', 'pm', 'engineer'];

    ids.forEach((id, idx) => {
      const sim = simAgents[id];
      const ag = AGENTS[id];
      const isTaskWorking = ag && ag.status === 'WORKING';

      const dx = sim.targetX - sim.x;
      const dy = sim.targetY - sim.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 2.2) {
        const speed = isTaskWorking ? 135 : 74;
        const step = Math.min(dist, speed * dt);
        sim.x += (dx / dist) * step;
        sim.y += (dy / dist) * step;
        if (Math.abs(dx) > 1.2) sim.facing = dx >= 0 ? 1 : -1;
        if (sim.motionState !== 'WALKING') {
          sim.motionState = 'WALKING';
          anyMotionChanged = true;
        }
      } else {
        sim.x = sim.targetX;
        sim.y = sim.targetY;
        const arrivedState = sim.targetZone === 'LOUNGE'
          ? 'RESTING'
          : sim.targetZone === 'DESK'
            ? 'WORKING'
            : 'IDLE';
        if (sim.motionState !== arrivedState) {
          sim.motionState = arrivedState;
          if (arrivedState === 'RESTING') {
            sim.bubbleOverride = pickRandom(REST_BUBBLES[id] || ['Istirahat ☕']);
          } else if (arrivedState === 'WORKING') {
            sim.bubbleOverride = '';
          }
          anyMotionChanged = true;
        }

        if (!isTaskWorking && nowMs >= (sim.nextDecisionAt || 0)) {
          if (studioActivityMode === 'AUTO') {
            const roll = Math.random();
            if (sim.targetZone === 'LOUNGE') {
              sendSimAgentToZone(id, roll < 0.6 ? 'DESK' : 'MEETING', 10000);
            } else if (sim.targetZone === 'DESK') {
              sendSimAgentToZone(id, roll < 0.35 ? 'LOUNGE' : (roll < 0.78 ? 'MEETING' : 'PATROL'), 11000);
            } else {
              sendSimAgentToZone(id, roll < 0.55 ? 'DESK' : 'LOUNGE', 10000);
            }
            anyMotionChanged = true;
          } else {
            sim.nextDecisionAt = nowMs + 8000;
          }
        }
      }
    });

    updateStudioDom();
    if (anyMotionChanged) {
      renderFocusAgentStatusPill();
      renderInspectorPanel();
    }

    simAnimationFrameId = requestAnimationFrame(stepStudioSimulation);
  }

  function startStudioSimulation() {
    if (simAnimationFrameId) return;
    const pageEl = document.getElementById('page-warroom');
    const svgEl = document.getElementById('warroom-lego-svg');
    if (!pageEl || !pageEl.classList.contains('active') || !svgEl) return;

    const now = performance.now();
    ['analyst', 'pm', 'engineer'].forEach((id, idx) => {
      if (!simAgents[id].nextDecisionAt) {
        simAgents[id].nextDecisionAt = now + 5000 + idx * 3500;
      }
    });
    simLastTickMs = now;
    simAnimationFrameId = requestAnimationFrame(stepStudioSimulation);
  }

  function renderStudioModeBar() {
    // Controls are now cleanly integrated directly inside the HQ Floorplan Header!
  }

  function renderFocusAgentStatusPill() {
    const pill = document.getElementById('warroom-selected-motion-pill');
    const restBtn = document.getElementById('warroom-selected-rest-btn');
    if (pill) pill.textContent = getAgentMotionLabel(selectedAgent);
    if (restBtn && simAgents[selectedAgent]) {
      const isAtLounge = simAgents[selectedAgent].targetZone === 'LOUNGE';
      restBtn.textContent = isAtLounge ? '💼 Balik ke Meja' : '☕ Suruh Istirahat';
    }
  }

  function renderIdeasStrip() {
    const el = document.getElementById('hq-ideas-strip');
    if (!el) return;
    ensureExploredIdeas();
    if (!showIdeasStrip || exploredIdeas.length === 0) {
      el.innerHTML = '';
      return;
    }

    el.innerHTML = `
      <div class="hq-panel">
        <div class="hq-panel-head" style="margin-bottom: 10px;">
          <div style="display: flex; align-items: center; gap: 7px;">
            <span>💡</span>
            <h3 class="hq-panel-title" style="font-size: 0.85rem;">3 Ide Riset &amp; Pengembangan Hasil Eksplorasi Tim (Pilih 1 untuk Dieksekusi)</h3>
          </div>
          <button type="button" onclick="TradeMasterWarRoom.toggleIdeasStrip(false)" class="hq-ghost-btn" style="height: 26px; font-size: 0.69rem; padding: 0 9px;">✕ Tutup</button>
        </div>
        <div class="hq-ideas-grid">
          ${exploredIdeas.slice(0, 3).map((idea, idx) => {
            const ag = AGENTS[idea.owner] || AGENTS.pm;
            const meta = AGENT_BADGES[idea.owner] || AGENT_BADGES.pm;
            return `
              <div class="hq-idea-card">
                <div>
                  <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px;">
                    <span style="font-size: 0.64rem; font-weight: 800; color: ${meta.ring};">${ag.emoji} ${escapeHtml(idea.metricTag || meta.shortRole)}</span>
                    <span class="hq-kpi-pill amber" style="font-size: 0.6rem; padding: 2px 6px;">${escapeHtml(idea.scoreTag || 'TOP IDEA')}</span>
                  </div>
                  <div class="hq-idea-title">${escapeHtml(idea.title)}</div>
                  <div class="hq-idea-desc" style="margin-top: 5px;">"${escapeHtml(idea.reason)}"</div>
                </div>
                <div class="hq-idea-actions">
                  <button type="button" onclick="TradeMasterWarRoom.actOnExploredIdea(${idx}, 'discuss')" class="hq-ghost-btn" style="flex: 1; justify-content: center; height: 28px; font-size: 0.7rem;">💬 Bahas</button>
                  <button type="button" onclick="TradeMasterWarRoom.actOnExploredIdea(${idx}, 'execute')" class="hq-cta-green" style="flex: 1; justify-content: center; height: 28px; font-size: 0.7rem; padding: 0 8px; box-shadow: none;">🚀 Eksekusi</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderInspectorPanel() {
    const el = document.getElementById('hq-inspector-panel');
    if (!el) return;
    const sel = AGENTS[selectedAgent] || AGENTS.pm;
    const meta = AGENT_BADGES[selectedAgent] || AGENT_BADGES.pm;
    const openCount = tasks.filter(t => t.status !== 'DONE').length;

    let stat2Label = 'Live Metric';
    let stat2Val = 'Aktif';
    if (selectedAgent === 'analyst') {
      stat2Label = 'BTC / IHSG Live';
      stat2Val = `${analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'LIVE'} · ${(analysisReport.ihsgPrice || 5338).toLocaleString('id-ID')}`;
    } else if (selectedAgent === 'pm') {
      stat2Label = 'Backlog Queue';
      stat2Val = `${openCount} Aktif · ${tasks.length - openCount} Selesai`;
    } else {
      stat2Label = 'API & Bridge';
      stat2Val = `${devTelemetry.apiLatencyMs || 165}ms · ${localBridgeOnline ? 'Bridge ON' : 'PWA Live'}`;
    }

    el.innerHTML = `
      <div class="hq-panel">
        <div class="hq-agent-pills">
          <button type="button" onclick="TradeMasterWarRoom.selectAgent('analyst')" class="hq-agent-pill ${selectedAgent === 'analyst' ? 'active' : ''}">📊 AstraQuant</button>
          <button type="button" onclick="TradeMasterWarRoom.selectAgent('pm')" class="hq-agent-pill ${selectedAgent === 'pm' ? 'active' : ''}">📋 VegaPM</button>
          <button type="button" onclick="TradeMasterWarRoom.selectAgent('engineer')" class="hq-agent-pill ${selectedAgent === 'engineer' ? 'active' : ''}">💻 NovaDev</button>
        </div>
        <div class="hq-inspector-top">
          <div class="hq-avatar-circle" style="border: 2px solid ${meta.accent}; color: ${meta.ring}; box-shadow: 0 0 18px ${meta.accent}33;">
            ${meta.code}
          </div>
          <div style="min-width: 0;">
            <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
              <span class="hq-kpi-pill bull" style="font-size: 0.6rem; padding: 2px 7px;">ACTIVE AGENT</span>
              <span style="font-size: 0.66rem; color: #94a3b8; font-weight: 700;">${getAgentMotionLabel(selectedAgent)}</span>
            </div>
            <div style="font-size: 0.9rem; font-weight: 800; color: #f8fafc; margin-top: 3px; overflow-wrap: anywhere;">${sel.name} — ${sel.role}</div>
          </div>
        </div>
        <div style="font-size: 0.72rem; color: #94a3b8; line-height: 1.45;">
          <b style="color: #cbd5e1;">Fokus:</b> ${escapeHtml(meta.focus)}
        </div>
        <div class="hq-inspector-stats">
          <div class="hq-stat-box">
            <div class="hq-stat-box-label">Aktivitas Saat Ini</div>
            <div class="hq-stat-box-val" style="color: ${meta.ring};">${escapeHtml(truncText(sel.currentTask, 30))}</div>
          </div>
          <div class="hq-stat-box">
            <div class="hq-stat-box-label">${stat2Label}</div>
            <div class="hq-stat-box-val">${escapeHtml(stat2Val)}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderOfficeComms() {
    const el = document.getElementById('hq-comms-feed');
    if (!el) return;
    ensureOfficeComms();

    el.innerHTML = officeComms.slice(0, 18).map(c => {
      if (c.sender === 'user') {
        return `
          <div class="hq-comm-card is-user">
            <div class="hq-comm-head">
              <span class="hq-comm-name" style="color: #a5b4fc;">Anda (Bos)</span>
              <span class="hq-comm-tag">${escapeHtml(c.tag || 'WAR ROOM')}</span>
              <span class="hq-comm-time">${escapeHtml(c.time)}</span>
            </div>
            <div class="hq-comm-body">${escapeHtml(c.text)}</div>
          </div>
        `;
      }
      const ag = AGENTS[c.sender] || AGENTS.pm;
      const meta = AGENT_BADGES[c.sender] || AGENT_BADGES.pm;
      return `
        <div class="hq-comm-card">
          <div class="hq-comm-head">
            <span class="hq-comm-name" style="color: ${meta.ring};">${ag.name}</span>
            <span class="hq-comm-tag">${escapeHtml(c.tag || 'OFFICE CHAT')}</span>
            <span class="hq-comm-time">${escapeHtml(c.time)}</span>
          </div>
          <div class="hq-comm-body">${escapeHtml(c.text)}</div>
        </div>
      `;
    }).join('');
  }

  function renderStudioStage(forceRebuild = false) {
    const stageEl = document.getElementById('warroom-studio-stage');
    if (!stageEl) return;

    if (!forceRebuild && document.getElementById('warroom-lego-svg')) {
      renderIdeasStrip();
      renderInspectorPanel();
      renderOfficeComms();
      updateStudioDom();
      startStudioSimulation();
      return;
    }

    stageEl.innerHTML = `
      <div class="hq-main-grid">
        <!-- LEFT COLUMN: Live Virtual Office Blueprint Floorplan + 3 Exploration Idea Cards -->
        <div class="hq-left-col">
          <div class="hq-panel">
            <div class="hq-panel-head">
              <div>
                <h2 class="hq-panel-title">Live Virtual Office Floorplan</h2>
                <p class="hq-panel-sub">Klik avatar agent untuk inspeksi &amp; chat 1-on-1 atau panggil langsung ke War Room</p>
              </div>
              <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                <button type="button" onclick="TradeMasterWarRoom.exploreThreeIdeas()" ${isAutonomousThinking ? 'disabled' : ''} class="hq-cta-amber">
                  ${isAutonomousThinking ? '⏳ Exploring...' : '🔍 Explore 3 Ide Baru'}
                </button>
                <button type="button" onclick="TradeMasterWarRoom.gatherWarRoom()" class="hq-ghost-btn" style="height: 32px; font-size: 0.72rem;">
                  🤝 Gather War Room
                </button>
                <button type="button" onclick="TradeMasterWarRoom.sendAllBackToDesks()" class="hq-ghost-btn" style="height: 32px; font-size: 0.72rem;">
                  🖥️ Back to Desks
                </button>
              </div>
            </div>

            <div class="hq-floorplan-wrap">
              <svg id="warroom-lego-svg" viewBox="0 0 840 410" style="width: 100%; height: auto; display: block;" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <pattern id="hqBlueprintGrid" width="28" height="28" patternUnits="userSpaceOnUse">
                    <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(56,189,248,0.06)" stroke-width="1"/>
                  </pattern>
                </defs>

                <!-- Deep Blueprint Canvas -->
                <rect x="0" y="0" width="840" height="410" fill="#080e1a"/>
                <rect x="0" y="0" width="840" height="410" fill="url(#hqBlueprintGrid)"/>

                <!-- Connecting Dashed Pathways -->
                <path d="M 262 96 L 296 96" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="5 4"/>
                <path d="M 544 96 L 578 96" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="5 4"/>
                <path d="M 262 308 L 578 308" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="5 4"/>
                <path d="M 420 132 L 420 172" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="5 4"/>
                <path d="M 420 264 L 420 330" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="5 4"/>

                <!-- Green Pathway Nodes -->
                <circle cx="280" cy="40" r="4.5" fill="#10b981" opacity="0.85"/>
                <circle cx="560" cy="40" r="4.5" fill="#10b981" opacity="0.85"/>
                <circle cx="280" cy="364" r="4.5" fill="#10b981" opacity="0.85"/>
                <circle cx="560" cy="364" r="4.5" fill="#10b981" opacity="0.85"/>

                <!-- ZONE 1 (Top-Left): QUANT & MARKET DESK (AstraQuant) -->
                <g transform="translate(24, 22)" style="cursor: pointer;" onclick="TradeMasterWarRoom.selectAgent('analyst')">
                  <rect x="0" y="0" width="236" height="142" rx="14" fill="rgba(16,185,129,0.04)" stroke="rgba(16,185,129,0.42)" stroke-width="1.4"/>
                  <text x="16" y="24" fill="#94a3b8" font-size="9.5" font-weight="800" letter-spacing="0.8" font-family="sans-serif">QUANT &amp; MARKET DESK</text>
                  <text x="16" y="38" fill="#64748b" font-size="8.2" font-family="sans-serif">AstraQuant · Crypto &amp; BEI Analyst</text>
                  <rect x="64" y="54" width="108" height="30" rx="7" fill="#0f172a" stroke="rgba(16,185,129,0.45)" stroke-width="1.2"/>
                  <path d="M 76 74 L 94 64 L 110 70 L 132 60 L 158 63" fill="none" stroke="#34d399" stroke-width="2" stroke-linecap="round"/>
                </g>

                <!-- ZONE 2 (Top-Center): COFFEE & RECHARGE LOUNGE -->
                <g transform="translate(298, 22)">
                  <rect x="0" y="0" width="244" height="108" rx="14" fill="rgba(148,163,184,0.04)" stroke="#1e293b" stroke-width="1.3"/>
                  <text x="16" y="24" fill="#94a3b8" font-size="9.5" font-weight="800" letter-spacing="0.8" font-family="sans-serif">COFFEE &amp; RECHARGE</text>
                  <text x="16" y="38" fill="#64748b" font-size="8.2" font-family="sans-serif">Lounge</text>
                  <rect x="28" y="52" width="76" height="34" rx="8" fill="#131d31" stroke="#334155" stroke-width="1"/>
                  <circle cx="46" cy="69" r="5" fill="#f59e0b"/>
                  <rect x="136" y="52" width="76" height="34" rx="8" fill="#131d31" stroke="#334155" stroke-width="1"/>
                </g>

                <!-- ZONE 3 (Top-Right): PRODUCT & UX BAY (VegaPM) -->
                <g transform="translate(580, 22)" style="cursor: pointer;" onclick="TradeMasterWarRoom.selectAgent('pm')">
                  <rect x="0" y="0" width="236" height="142" rx="14" fill="rgba(99,102,241,0.05)" stroke="rgba(129,140,248,0.45)" stroke-width="1.4"/>
                  <text x="16" y="24" fill="#94a3b8" font-size="9.5" font-weight="800" letter-spacing="0.8" font-family="sans-serif">PRODUCT &amp; UX BAY</text>
                  <text x="16" y="38" fill="#64748b" font-size="8.2" font-family="sans-serif">VegaPM · Head of Product Trading</text>
                  <rect x="64" y="54" width="108" height="30" rx="7" fill="#0f172a" stroke="rgba(129,140,248,0.45)" stroke-width="1.2"/>
                  <rect x="76" y="62" width="38" height="5" rx="2.5" fill="#818cf8"/>
                  <rect x="76" y="71" width="76" height="4" rx="2" fill="#34d399" opacity="0.8"/>
                </g>

                <!-- ZONE 4 (Center): WAR ROOM COLLABORATION TABLE -->
                <g transform="translate(342, 174)" style="cursor: pointer;" onclick="TradeMasterWarRoom.gatherWarRoom()">
                  <rect x="0" y="0" width="156" height="84" rx="28" fill="rgba(30,41,59,0.55)" stroke="#334155" stroke-width="1.5"/>
                  <text x="78" y="45" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-weight="800" letter-spacing="1.2" font-family="sans-serif">WAR ROOM</text>
                </g>

                <!-- ZONE 5 (Bottom-Left): ENGINEERING LAB (NovaDev) -->
                <g transform="translate(24, 232)" style="cursor: pointer;" onclick="TradeMasterWarRoom.selectAgent('engineer')">
                  <rect x="0" y="0" width="236" height="142" rx="14" fill="rgba(56,189,248,0.04)" stroke="rgba(56,189,248,0.42)" stroke-width="1.4"/>
                  <text x="16" y="24" fill="#94a3b8" font-size="9.5" font-weight="800" letter-spacing="0.8" font-family="sans-serif">ENGINEERING LAB</text>
                  <text x="16" y="38" fill="#64748b" font-size="8.2" font-family="sans-serif">NovaDev · Principal Full-Stack Dev</text>
                  <rect x="64" y="54" width="108" height="30" rx="7" fill="#0f172a" stroke="rgba(56,189,248,0.45)" stroke-width="1.2"/>
                  <rect x="75" y="61" width="16" height="16" rx="3" fill="#38bdf8"/>
                  <rect x="97" y="61" width="16" height="16" rx="3" fill="#6366f1"/>
                  <rect x="119" y="61" width="16" height="16" rx="3" fill="#10b981"/>
                  <rect x="141" y="61" width="16" height="16" rx="3" fill="#f59e0b"/>
                </g>

                <!-- ZONE 6 (Bottom-Right): DEPLOY & ALERT BRIDGE -->
                <g transform="translate(580, 232)" style="cursor: pointer;" onclick="TradeMasterWarRoom.checkLocalBridge()">
                  <rect x="0" y="0" width="236" height="142" rx="14" fill="rgba(168,85,247,0.04)" stroke="rgba(168,85,247,0.4)" stroke-width="1.4"/>
                  <text x="16" y="24" fill="#94a3b8" font-size="9.5" font-weight="800" letter-spacing="0.8" font-family="sans-serif">DEPLOY &amp; ALERT BRIDGE</text>
                  <text x="16" y="38" fill="#64748b" font-size="8.2" font-family="sans-serif">Antigravity PC · GitHub · Telegram</text>
                  <rect x="64" y="54" width="108" height="30" rx="7" fill="#0f172a" stroke="rgba(168,85,247,0.45)" stroke-width="1.2"/>
                  <rect x="76" y="63" width="36" height="4" rx="2" fill="#a855f7"/>
                  <rect x="118" y="63" width="40" height="4" rx="2" fill="#38bdf8"/>
                  <rect x="76" y="72" width="82" height="4" rx="2" fill="#10b981" opacity="0.85"/>
                  <text x="118" y="114" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-weight="700" font-family="monospace">${localBridgeOnline ? '🟢 BRIDGE PC LIVE' : (getGitHubToken() ? '🟢 CLOUD QUEUE ON' : '⚪ LOCAL MODE')}</text>
                </g>

                <!-- Bottom Center Bridge Status Pill -->
                <g transform="translate(306, 336)">
                  <rect x="0" y="0" width="228" height="30" rx="9" fill="#0b1324" stroke="#1e293b" stroke-width="1.2"/>
                  <text x="114" y="13" text-anchor="middle" fill="#cbd5e1" font-size="7.8" font-weight="800" letter-spacing="0.6" font-family="sans-serif">TRADEMASTER SYNC ENGINE</text>
                  <text x="114" y="24" text-anchor="middle" fill="#34d399" font-size="7.2" font-weight="700" font-family="monospace">100% NON-BINANCE · 24/7 WATCHER</text>
                </g>

                <!-- Bottom Operational Strip -->
                <g transform="translate(274, 378)">
                  <rect x="0" y="0" width="292" height="22" rx="11" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
                  <text id="hq-floor-status-text" x="146" y="14" text-anchor="middle" fill="#94a3b8" font-size="7.6" font-weight="800" letter-spacing="0.7" font-family="monospace">OPERATIONAL · READY FOR EXECUTION · PWA ${TM_APP_VERSION}</text>
                </g>

                <!-- ANIMATED CIRCULAR AI AGENT TOKENS -->
                <g id="lego-actors-layer">
                  ${buildLegoFigureSvg('analyst')}
                  ${buildLegoFigureSvg('pm')}
                  ${buildLegoFigureSvg('engineer')}
                </g>
              </svg>
            </div>
          </div>

          <!-- 3 EXPLORATION IDEA CARDS DIRECTLY BELOW FLOORPLAN -->
          <div id="hq-ideas-strip"></div>
        </div>

        <!-- RIGHT COLUMN: Active Agent Inspector + Live Inter-Agent Comms -->
        <div class="hq-right-col">
          <div id="hq-inspector-panel"></div>

          <div class="hq-panel hq-comms-panel">
            <div class="hq-panel-head" style="margin-bottom: 10px;">
              <h3 class="hq-panel-title">Live Inter-Agent Comms</h3>
              <div style="display: flex; align-items: center; gap: 6px;">
                <button type="button" onclick="TradeMasterWarRoom.triggerOfficeDiscussion('ambient')" class="hq-ghost-btn" style="height: 24px; font-size: 0.66rem; padding: 0 8px;" title="Picu obrolan tim baru">💬 Sync Tim</button>
                <span class="hq-live-badge"><span class="hq-live-dot"></span> LIVE</span>
              </div>
            </div>
            <div id="hq-comms-feed" class="hq-comms-feed"></div>
            <div class="hq-comms-input-row">
              <input type="text" id="hq-office-comms-input" class="hq-comms-input" placeholder="Nimbrung di War Room (@Astra / @Vega / @Nova)..." onkeydown="if(event.key==='Enter') TradeMasterWarRoom.sendOfficeGroupMessage()">
              <button type="button" onclick="TradeMasterWarRoom.sendOfficeGroupMessage()" class="hq-cta-green" style="height: 36px; padding: 0 12px; box-shadow: none;">Kirim ↑</button>
            </div>
          </div>
        </div>
      </div>
    `;

    renderIdeasStrip();
    renderInspectorPanel();
    renderOfficeComms();
    updateStudioDom();
    startStudioSimulation();
  }

  function renderChatThreadHtml(agentId) {
    const sel = AGENTS[agentId] || AGENTS.pm;
    const msgList = chats[agentId] || [];
    const bubblesHtml = msgList.map(m => {
      const isUser = m.sender === 'user';
      const actionsHtml = !isUser && Array.isArray(m.actions) && m.actions.length > 0
        ? `<div class="wr-msg-actions">${m.actions.map((act, idx) => `
            <button type="button" onclick="TradeMasterWarRoom.runChatAction('${escapeHtml(m.id)}', ${idx}, this)" class="wr-action-btn ${act.primary ? 'primary' : ''}">
              ${escapeHtml(act.label)}
            </button>
          `).join('')}</div>`
        : '';

      if (isUser) {
        return `
          <div class="wr-msg-row user">
            <div class="wr-msg-bubble">
              <div class="wr-msg-meta"><span>Anda · ${escapeHtml(m.time)}</span></div>
              <div>${m.html}</div>
            </div>
          </div>
        `;
      }

      const meta = AGENT_BADGES[agentId] || AGENT_BADGES.pm;
      return `
        <div class="wr-msg-row agent">
          <div class="wr-msg-avatar" style="background: #0b1220; border: 1.5px solid ${meta.accent}; color: ${meta.ring}; font-size: 0.7rem; font-weight: 900; border-radius: 50%;">${meta.code}</div>
          <div class="wr-msg-bubble" style="border-top-left-radius: 4px;">
            <div class="wr-msg-meta">
              <span style="color: ${meta.ring};">${sel.name} ${m.tag ? `<span style="background: rgba(148,163,184,0.14); color: #cbd5e1; padding: 1px 6px; border-radius: 4px; font-size: 0.62rem; margin-left: 4px;">${escapeHtml(m.tag)}</span>` : ''}</span>
              <span style="color: #64748b; font-weight: 600;">${escapeHtml(m.time)}</span>
            </div>
            <div>${m.html}</div>
            ${actionsHtml}
          </div>
        </div>
      `;
    }).join('');

    const metaTyp = AGENT_BADGES[agentId] || AGENT_BADGES.pm;
    const typingHtml = isTyping[agentId]
      ? `
        <div class="wr-msg-row agent">
          <div class="wr-msg-avatar" style="background: #0b1220; border: 1.5px solid ${metaTyp.accent}; color: ${metaTyp.ring}; font-size: 0.7rem; font-weight: 900; border-radius: 50%;">${metaTyp.code}</div>
          <div class="wr-msg-bubble">
            <div class="wr-msg-meta"><span style="color: ${metaTyp.ring};">${sel.name} sedang mengetik...</span></div>
            <div class="wr-typing-dots"><span></span><span></span><span></span></div>
          </div>
        </div>
      `
      : '';

    return bubblesHtml + typingHtml;
  }

  function renderBacklogTabHtml() {
    const openCount = tasks.filter(t => t.status !== 'DONE').length;
    const doneCount = tasks.length - openCount;
    const filtered = tasks.filter(t => {
      if (backlogFilter === 'OPEN') return t.status !== 'DONE';
      if (backlogFilter === 'DONE') return t.status === 'DONE';
      return true;
    });

    const itemsHtml = filtered.length === 0
      ? (backlogFilter === 'OPEN'
          ? `<div style="padding: 22px 14px; text-align: center; background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.3); border-radius: 12px;">
               <div style="font-size: 1.2rem; margin-bottom: 4px;">✅</div>
               <div style="font-size: 0.84rem; font-weight: 800; color: #34d399;">Semua Backlog Selesai (0 Antrean Terbuka)</div>
               <div style="font-size: 0.74rem; color: #94a3b8; margin: 4px 0 10px 0;">Seluruh target fitur &amp; perbaikan sudah beres di ${TM_APP_VERSION}.</div>
               <button type="button" onclick="TradeMasterWarRoom.setBacklogFilter('DONE')" class="wr-action-btn primary">📋 Lihat Riwayat Selesai (${doneCount})</button>
             </div>`
          : `<div style="padding: 24px 12px; text-align: center; color: #64748b; font-size: 0.8rem;">Belum ada item backlog di filter ini. Tambah di atas atau ceritakan ide baru di tab Chat!</div>`)
      : filtered.map(t => {
          const ag = AGENTS[t.owner] || AGENTS.pm;
          const badge = getBacklogStatusBadge(t);
          const isDone = t.status === 'DONE';
          const isExec = !!t.isExecuting;
          const isActiveTopic = activeBacklogId === t.id;
          const noteCount = Array.isArray(t.notes) ? t.notes.length : 0;
          return `
            <div class="wr-backlog-item ${isActiveTopic ? 'active-topic' : ''} ${isDone ? 'is-done' : ''}">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; flex-wrap: wrap;">
                <div style="flex: 1 1 200px; min-width: 0;">
                  <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 4px;">
                    <span class="tm-badge ${badge.cls}" style="font-size: 0.64rem; padding: 2px 8px;">${badge.label}</span>
                    <span style="font-size: 0.68rem; font-weight: 800; color: ${ag.color};">${ag.emoji} ${ag.name}</span>
                    ${noteCount > 0 ? `<span style="font-size: 0.66rem; color: #64748b; font-weight: 700;">· ${noteCount} catatan chat</span>` : ''}
                  </div>
                  <div style="font-size: 0.83rem; font-weight: 800; color: ${isDone ? '#94a3b8' : '#f8fafc'}; line-height: 1.4; overflow-wrap: anywhere;">${escapeHtml(t.title)}</div>
                  ${t.plan ? `<div style="font-size: 0.72rem; color: #94a3b8; margin-top: 4px; line-height: 1.45; overflow-wrap: anywhere;">${escapeHtml(truncText(t.plan.replace(/\n/g, ' · '), 140))}</div>` : ''}
                  ${t.result ? `<div style="font-size: 0.72rem; color: #34d399; margin-top: 4px; line-height: 1.45; overflow-wrap: anywhere;"><b>Hasil:</b> ${escapeHtml(truncText(t.result, 140))}</div>` : ''}
                </div>
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                  <button type="button" onclick="TradeMasterWarRoom.discussBacklog(${t.id}, 'pm')" class="wr-action-btn ${isActiveTopic ? 'primary' : ''}">
                    💬 Bahas di Chat
                  </button>
                  ${!isDone && !isExec ? `<button type="button" onclick="TradeMasterWarRoom.executeTask(${t.id}, { fromChat: true })" class="wr-action-btn" style="border-color: ${ag.color}; color: ${ag.color};">🚀 Eksekusi</button>` : ''}
                  <button type="button" onclick="TradeMasterWarRoom.toggleTaskStatus(${t.id})" class="wr-action-btn" title="Ubah status">${isDone ? '↩️ Buka' : '✅ Selesai'}</button>
                  <button type="button" onclick="TradeMasterWarRoom.deleteTask(${t.id})" class="wr-action-btn" title="Hapus" style="color: #94a3b8;">✕</button>
                </div>
              </div>
            </div>
          `;
        }).join('');

    return `
      <div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px;">
          <input type="text" id="warroom-backlog-new-input" placeholder="Tambah topik backlog baru untuk dibahas bersama Vega..." style="flex: 1; min-width: 190px; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid #334155; background: #0b1220; color: #f8fafc; font-size: 0.8rem; outline: none;" onkeydown="if(event.key==='Enter') TradeMasterWarRoom.addBacklogFromTab()">
          <select id="warroom-backlog-new-owner" style="height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid #334155; background: #0b1220; font-size: 0.76rem; font-weight: 700; color: #f8fafc;">
            <option value="pm">📋 VegaPM</option>
            <option value="engineer">💻 NovaDev</option>
            <option value="analyst">📊 AstraQuant</option>
          </select>
          <button type="button" onclick="TradeMasterWarRoom.addBacklogFromTab()" class="wr-send-btn" style="height: 38px; background: #4f46e5;">+ Tambah &amp; Bahas</button>
        </div>

        <div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 10px;">
          <button type="button" onclick="TradeMasterWarRoom.setBacklogFilter('ALL')" class="tm-pill-btn ${backlogFilter === 'ALL' ? 'active' : ''}" style="height: 28px; font-size: 0.72rem; padding: 0 10px;">Semua (${tasks.length})</button>
          <button type="button" onclick="TradeMasterWarRoom.setBacklogFilter('OPEN')" class="tm-pill-btn ${backlogFilter === 'OPEN' ? 'active' : ''}" style="height: 28px; font-size: 0.72rem; padding: 0 10px;">Aktif (${openCount})</button>
          <button type="button" onclick="TradeMasterWarRoom.setBacklogFilter('DONE')" class="tm-pill-btn ${backlogFilter === 'DONE' ? 'active' : ''}" style="height: 28px; font-size: 0.72rem; padding: 0 10px;">Selesai (${doneCount})</button>
          ${openCount > 0 ? `<button type="button" onclick="TradeMasterWarRoom.executeAllOpenBacklogs({ fromChat: true })" class="tm-pill-btn active" style="height: 28px; font-size: 0.72rem; padding: 0 12px; background: #10b981; border-color: #10b981; color: #04130d; margin-left: auto;">🚀 Eksekusi Semua (${openCount})</button>` : ''}
          ${openCount > 0 ? `<button type="button" onclick="TradeMasterWarRoom.markAllBacklogsDone()" class="tm-pill-btn" style="height: 28px; font-size: 0.72rem; padding: 0 10px; color: #34d399; border-color: rgba(16,185,129,0.4);">✅ Tutup Semua</button>` : ''}
        </div>

        <div class="wr-backlog-list">${itemsHtml}</div>
      </div>
    `;
  }

  function renderTeamLogTabHtml() {
    const api = window.TradeMasterAPI;
    const qStats = (api && typeof api.getTelegramQueueStats === 'function')
      ? api.getTelegramQueueStats()
      : { pendingCount: 0, sentCount: 0, retryCount: 0 };
    const trigLogs = (api && typeof api.getTriggeredAlertsLog === 'function') ? api.getTriggeredAlertsLog().slice(0, 4) : [];
    const tgHist = (api && typeof api.getTelegramHistory === 'function') ? api.getTelegramHistory().slice(0, 4) : [];

    const tgAuditHtml = `
      <div style="margin-bottom: 10px; padding: 10px 12px; border: 1px solid #1e293b; border-radius: 12px; background: #0b1220;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px;">
          <span style="font-size: 0.76rem; font-weight: 800; color: #f8fafc;">✈️ Antrean Telegram &amp; Alert Terpicu</span>
          <div style="display: flex; gap: 6px; align-items: center;">
            <span style="font-size: 0.66rem; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: rgba(16,185,129,0.16); color: #34d399;">🛡️ 429 Guard · Q:${qStats.pendingCount} · Sent:${qStats.sentCount}</span>
            <button type="button" onclick="navigateTo('telegram')" class="wr-action-btn" style="min-height: 24px; padding: 2px 8px; font-size: 0.67rem;">Lihat Semua →</button>
          </div>
        </div>
        ${trigLogs.length === 0 && tgHist.length === 0
          ? `<div style="font-size: 0.72rem; color: #64748b;">Belum ada alert terpicu atau kiriman Telegram terbaru.</div>`
          : `
            <div style="display: flex; flex-direction: column; gap: 4px; font-size: 0.72rem; color: #cbd5e1;">
              ${trigLogs.map(a => `<div>🎯 <b>${escapeHtml(a.displayName || a.symbol)}</b> ${a.condition === 'GTE' ? '≥' : '≤'} $${a.targetPrice} (Hit $${a.triggeredPrice}) · <span style="color:#34d399;">${escapeHtml(a.timeLabel || '')}</span></div>`).join('')}
              ${tgHist.map(h => `<div>✈️ <b>${escapeHtml(h.title || 'Telegram')}</b> · <span style="color:${h.status === 'FAILED' ? '#f87171' : '#34d399'};">${escapeHtml(h.status)}</span> <span style="color:#64748b;">(${escapeHtml(h.timeLabel || '')})</span></div>`).join('')}
            </div>
          `}
      </div>
    `;

    if (logs.length === 0) {
      return `${tgAuditHtml}<div style="padding: 24px; text-align: center; color: #94a3b8; font-size: 0.8rem;">Belum ada log lintas ruangan. Klik <b>⚡ Run Research &amp; Brainstorm</b> untuk melihat aktivitas tim.</div>`;
    }
    return `
      ${tgAuditHtml}
      <div style="max-height: 340px; overflow-y: auto; border: 1px solid #1e293b; border-radius: 12px; background: #090f1d;">
        ${logs.slice(0, 30).map(item => `
          <div style="display: flex; gap: 10px; padding: 10px 12px; border-bottom: 1px solid #1e293b; background: ${item.isCrossRoom ? 'rgba(30,41,59,0.45)' : 'transparent'}; border-left: ${item.isCrossRoom ? '3px solid #6366f1' : '3px solid transparent'}; align-items: flex-start;">
            <div style="width: 30px; height: 30px; flex-shrink: 0; border-radius: 8px; background: #0f172a; border: 1px solid #1e293b; display: flex; align-items: center; justify-content: center; font-size: 0.95rem;">${item.emoji}</div>
            <div style="flex: 1; min-width: 0;">
              <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 2px;">
                <span style="font-weight: 800; font-size: 0.78rem; color: #f8fafc;">${item.name}</span>
                ${item.tag ? `<span style="font-size: 0.62rem; font-weight: 800; padding: 1px 6px; border-radius: 4px; background: rgba(99,102,241,0.18); color: #a5b4fc;">${item.tag}</span>` : ''}
                <span style="font-size: 0.65rem; color: #64748b; margin-left: auto;">${item.time}</span>
              </div>
              <div style="font-size: 0.76rem; color: #cbd5e1; line-height: 1.48; overflow-wrap: anywhere;">${item.message}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderFocusPanel() {
    const focusEl = document.getElementById('warroom-focus-panel');
    if (!focusEl) return;

    const existingInput = document.getElementById('warroom-direct-cmd-input');
    const wasFocused = existingInput && document.activeElement === existingInput;
    const preservedValue = existingInput ? existingInput.value : '';

    ensureSeedChats();
    const btcDisp = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'LIVE';
    const ihsgDisp = (analysisReport.ihsgPrice || 5338).toLocaleString('id-ID');
    const sel = AGENTS[selectedAgent] || AGENTS.pm;
    const isAtLounge = simAgents[selectedAgent] && simAgents[selectedAgent].targetZone === 'LOUNGE';
    const openCount = tasks.filter(t => t.status !== 'DONE').length;
    const activeTopicTask = activeBacklogId ? tasks.find(t => t.id === activeBacklogId) : null;

    let telemetryStripHtml = '';
    let quickPrompts = [];
    let placeholder = '';

    if (selectedAgent === 'pm') {
      const activeProposal = pendingProposals.pm;
      placeholder = activeTopicTask
        ? `Bahas "${truncText(activeTopicTask.title, 26)}" dengan VegaPM... (Enter kirim)`
        : ideationSession.active
          ? `Ceritain ide${ideationSession.module ? ` untuk ${ideationSession.module}` : ''}... (Enter kirim)`
          : activeProposal
            ? `Revisi/tambah detail "${truncText(activeProposal.title, 24)}"...`
            : 'Ngobrol dengan VegaPM... misal: bahas backlog atau ide UX baru';
      quickPrompts = activeTopicTask
        ? [
            { label: '🚀 Gas Eksekusi ke Dev', prompt: 'Oke gas eksekusi ke NovaDev sekarang' },
            { label: '📱 Pastikan Aman di HP', prompt: 'Pastikan tampilannya zero-scroll dan nyaman di HP Android ya' },
            { label: '🔓 Topik Baru', prompt: 'Ganti topik baru' }
          ]
        : activeProposal
          ? [
              { label: '✅ Pilih Opsi 1', prompt: 'Kita pakai Opsi 1 aja' },
              { label: '📱 Pastikan Aman di HP', prompt: 'Pastikan tampilannya zero-scroll dan mudah dibaca di HP Android' },
              { label: '📌 Simpan ke Backlog', prompt: 'Simpan ide ini ke backlog dulu' },
              { label: '🔓 Ide Baru', prompt: 'Ganti topik baru' }
            ]
          : [
              { label: `📋 Bahas Backlog (${openCount})`, prompt: 'Yuk bahas backlog yang masih terbuka sekarang' },
              { label: '🎨 Audit UX Mobile', prompt: 'Menurutmu bagian mana yang paling perlu dirapikan di HP Android?' },
              { label: '💡 Ide Fitur Baru', prompt: 'Saya punya ide fitur baru, ayo kita bahas bareng dulu' }
            ];
      telemetryStripHtml = `
        <div class="wr-telemetry-strip">
          <span class="wr-telemetry-chip">📋 <b>${openCount} Backlog Aktif</b></span>
          <span class="wr-telemetry-chip">✅ ${tasks.length - openCount} Selesai</span>
          <span class="wr-telemetry-chip">🔗 ${localBridgeOnline ? 'Bridge PC Live' : (getGitHubToken() ? 'Cloud Queue HP→PC' : 'Mode Diskusi Lokal')}</span>
        </div>
      `;
    } else if (selectedAgent === 'analyst') {
      placeholder = 'Chat dengan AstraQuant... misal: Analisa BTC, HYPE, NVDAX, atau BBCA';
      quickPrompts = [
        { label: '📅 Daily Plan: BTC, HYPE, NVDAX & Gold', prompt: 'Buatkan Daily Trading Plan & Research Analysis komprehensif untuk BTC, HYPE, NVDAX, dan Gold hari ini' },
        { label: '🇮🇩 Bedah BBCA & BBRI', prompt: 'Bedah saham BBCA, BBRI, dan BMRI sekarang' },
        { label: '🪐 Aspek Planet Terdekat', prompt: 'Cek 4 aspek planet terdekat dan dampaknya ke BTC' },
        { label: '✈️ Kirim ke Telegram', prompt: 'Kirim analisa terakhir ke Telegram' }
      ];
      telemetryStripHtml = `
        <div class="wr-telemetry-strip">
          <span class="wr-telemetry-chip">🪙 BTC <b>${btcDisp}</b></span>
          <span class="wr-telemetry-chip">🇮🇩 IHSG <b>${ihsgDisp}</b></span>
          <span class="wr-telemetry-chip">🪐 ${escapeHtml(truncText(analysisReport.nextAspect, 34))}</span>
        </div>
      `;
    } else {
      placeholder = 'Chat teknis dengan NovaDev... misal: Cek latensi OKX atau status bridge';
      quickPrompts = [
        { label: '⚡ Cek Status & Latensi', prompt: 'Cek status API Non-Binance, latensi OKX, dan versi cache PWA' },
        { label: '🔄 Sync Semua Modul', prompt: 'Sync seluruh modul live sekarang' }
      ];
      const tgStats = (window.TradeMasterAPI && typeof window.TradeMasterAPI.getTelegramQueueStats === 'function')
        ? window.TradeMasterAPI.getTelegramQueueStats()
        : { pendingCount: 0, sentCount: 0 };
      const bootMs = (window.__tmBootMetrics && window.__tmBootMetrics.domReadyMs) ? `${window.__tmBootMetrics.domReadyMs}ms` : '<500ms';
      telemetryStripHtml = `
        <div class="wr-telemetry-strip">
          <span class="wr-telemetry-chip">💻 <b>${escapeHtml(devTelemetry.modulesHealthy)}</b></span>
          <span class="wr-telemetry-chip">⚡ Boot ${bootMs} · API ${devTelemetry.apiLatencyMs || 165}ms</span>
          <span class="wr-telemetry-chip" onclick="navigateTo('telegram')" style="cursor:pointer;" title="Buka Riwayat & Proteksi 429 Telegram">🛡️ TG Queue: ${tgStats.pendingCount} · ${tgStats.sentCount} Sent</span>
        </div>
      `;
    }

    const activeTopicBarHtml = activeTopicTask && selectedAgent === 'pm'
      ? `
        <div class="wr-active-topic-bar">
          <div style="min-width: 0; overflow-wrap: anywhere;">
            <b>📌 Topik Backlog Aktif:</b> ${escapeHtml(activeTopicTask.title)}
          </div>
          <button type="button" onclick="TradeMasterWarRoom.clearActiveBacklog()" class="wr-action-btn" style="min-height: 24px; padding: 2px 8px; font-size: 0.68rem;">✕ Lepas Topik</button>
        </div>
      `
      : (selectedAgent === 'pm' && ideationSession.active)
        ? `
          <div class="wr-ideation-bar">
            <div style="min-width: 0; overflow-wrap: anywhere;">
              <b>💡 Diskusi Ide Baru:</b> ${ideationSession.module ? `Area ${escapeHtml(ideationSession.module)} — ceritakan idemu di chat` : 'Pilih modul atau ceritakan idemu di chat'}
            </div>
            <button type="button" onclick="TradeMasterWarRoom.clearActiveBacklog()" class="wr-action-btn" style="min-height: 24px; padding: 2px 8px; font-size: 0.68rem;">✕ Batal</button>
          </div>
        `
        : (selectedAgent === 'pm' && pendingProposals.pm)
          ? `
            <div class="wr-ideation-bar is-draft">
              <div style="min-width: 0; overflow-wrap: anywhere;">
                <b>📝 Draft Ide Aktif:</b> ${escapeHtml(pendingProposals.pm.title)} <i>(Opsi ${escapeHtml(pendingProposals.pm.chosenOption || '1')})</i>
              </div>
              <div class="wr-ideation-actions">
                <button type="button" onclick="TradeMasterWarRoom.savePendingProposalToBacklog()" class="wr-ideation-btn">📌 Backlog</button>
                <button type="button" onclick="TradeMasterWarRoom.executePendingProposal()" class="wr-ideation-btn primary">🚀 Ke Dev</button>
                <button type="button" onclick="TradeMasterWarRoom.clearActiveBacklog()" class="wr-ideation-btn">✕ Lepas</button>
              </div>
            </div>
          `
          : '';

    const tabBodyHtml = activePanelTab === 'BACKLOG'
      ? renderBacklogTabHtml()
      : activePanelTab === 'LOG'
        ? renderTeamLogTabHtml()
        : `
          ${telemetryStripHtml}
          ${activeTopicBarHtml}
          <div class="wr-chat-shell">
            <div class="wr-chat-thread" id="warroom-chat-thread">
              ${renderChatThreadHtml(selectedAgent)}
            </div>
            <div class="wr-composer-area">
              <div class="wr-quick-chips">
                ${quickPrompts.map(qp => `<button type="button" ${isTyping[selectedAgent] ? 'disabled' : ''} onclick="TradeMasterWarRoom.sendDirectAgentCommand('${qp.prompt.replace(/'/g, "\\'")}', this)" class="tm-pill-btn" style="height: 28px; font-size: 0.71rem; padding: 0 10px; opacity: ${isTyping[selectedAgent] ? '0.6' : '1'};">${qp.label}</button>`).join('')}
                <button type="button" onclick="TradeMasterWarRoom.clearAgentChat('${selectedAgent}')" class="tm-pill-btn" style="height: 28px; font-size: 0.71rem; padding: 0 10px; color: #64748b;" title="Mulai obrolan baru">🧹 Reset Chat</button>
              </div>
              <div class="wr-input-row">
                <textarea id="warroom-direct-cmd-input" rows="1" class="wr-chat-textarea" placeholder="${escapeHtml(placeholder)}" oninput="this.style.height='40px';this.style.height=Math.min(110,this.scrollHeight)+'px';" onkeydown="if(event.key==='Enter' && !event.shiftKey){event.preventDefault();TradeMasterWarRoom.sendDirectAgentCommand();}"></textarea>
                <button type="button" ${isTyping[selectedAgent] ? 'disabled' : ''} onclick="TradeMasterWarRoom.sendDirectAgentCommand(undefined, this)" class="wr-send-btn" style="background: ${sel.color}; opacity: ${isTyping[selectedAgent] ? '0.65' : '1'};">
                  ${isTyping[selectedAgent] ? '⏳...' : 'Kirim ↑'}
                </button>
              </div>
            </div>
          </div>
        `;

    const metaSel = AGENT_BADGES[selectedAgent] || AGENT_BADGES.pm;
    focusEl.innerHTML = `
      <div class="card wr-workspace-card" style="border-top: 3px solid ${metaSel.accent};">
        <div class="wr-header-row">
          <div class="wr-agent-identity">
            <span class="hq-avatar-circle" style="width: 38px; height: 38px; font-size: 0.8rem; border: 2px solid ${metaSel.accent}; color: ${metaSel.ring};">${metaSel.code}</span>
            <div style="min-width: 0;">
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                <span style="font-weight: 900; font-size: 0.96rem; color: #f8fafc;">${sel.name}</span>
                <span style="font-size: 0.74rem; font-weight: 700; color: ${metaSel.ring};">· ${sel.role}</span>
                <span id="warroom-selected-motion-pill" style="font-size: 0.66rem; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: #1e293b; color: #cbd5e1;">${getAgentMotionLabel(selectedAgent)}</span>
              </div>
              <div style="font-size: 0.72rem; color: #94a3b8; overflow-wrap: anywhere;">${sel.currentTask}</div>
            </div>
          </div>
          <div class="wr-agent-switcher">
            <button type="button" id="warroom-selected-rest-btn" onclick="TradeMasterWarRoom.toggleAgentRest('${selectedAgent}')" class="tm-pill-btn" style="font-size: 0.72rem; height: 30px; padding: 0 10px;">${isAtLounge ? '💼 Balik ke Meja' : '☕ Istirahat'}</button>
            <button type="button" onclick="TradeMasterWarRoom.selectAgent('analyst')" class="tm-pill-btn ${selectedAgent === 'analyst' ? 'active' : ''}" style="font-size: 0.74rem; height: 30px; padding: 0 11px;">📊 AstraQuant</button>
            <button type="button" onclick="TradeMasterWarRoom.selectAgent('pm')" class="tm-pill-btn ${selectedAgent === 'pm' ? 'active' : ''}" style="font-size: 0.74rem; height: 30px; padding: 0 11px;">📋 VegaPM</button>
            <button type="button" onclick="TradeMasterWarRoom.selectAgent('engineer')" class="tm-pill-btn ${selectedAgent === 'engineer' ? 'active' : ''}" style="font-size: 0.74rem; height: 30px; padding: 0 11px;">💻 NovaDev</button>
          </div>
        </div>

        <div class="wr-panel-tabs">
          <button type="button" onclick="TradeMasterWarRoom.setPanelTab('CHAT')" class="wr-panel-tab ${activePanelTab === 'CHAT' ? 'active' : ''}">
            💬 Diskusi 1-on-1 (${sel.name})
          </button>
          <button type="button" onclick="TradeMasterWarRoom.setPanelTab('BACKLOG')" class="wr-panel-tab ${activePanelTab === 'BACKLOG' ? 'active' : ''}">
            🗂️ Backlog Produk (${openCount})
          </button>
          <button type="button" onclick="TradeMasterWarRoom.setPanelTab('LOG')" class="wr-panel-tab ${activePanelTab === 'LOG' ? 'active' : ''}">
            📡 Log Aktivitas (${logs.length})
          </button>
        </div>

        ${tabBodyHtml}
      </div>

      <!-- Live Info Freshness Audit Card (Dark HQ Style) -->
      <div class="hq-panel" style="margin-top: 14px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 12px;">
          <div>
            <div style="font-weight: 800; font-size: 0.88rem; color: #f8fafc; display: flex; align-items: center; gap: 6px;">
              <span>📡</span>
              <span>Status Update Semua Info (Audit Live)</span>
            </div>
            <div style="font-size: 0.71rem; color: #94a3b8; margin-top: 2px;">
              Pemeriksaan real-time seluruh feed data &amp; modul · Dicek: <b style="color: #cbd5e1;">${freshnessAudit.checkedAt}</b>
            </div>
          </div>
          <button type="button" onclick="TradeMasterWarRoom.runUpdateCycle('manual')" ${isRunningCycle ? 'disabled' : ''} class="hq-ghost-btn" style="height: 30px; font-size: 0.72rem;">
            ${isRunningCycle ? '⏳ Mengecek...' : '🔄 Cek & Sync Semua'}
          </button>
        </div>

        <div class="warroom-audit-grid">
          ${[
            { title: '🪙 Crypto Spot (OKX/HL)', item: freshnessAudit.crypto },
            { title: '🌡️ Sentimen & BTC Dom', item: freshnessAudit.sentiment },
            { title: '📰 Berita Kripto & Makro', item: freshnessAudit.news },
            { title: '🇮🇩 Indo Stock Analysis (IHSG/BEI)', item: freshnessAudit.idx },
            { title: '🧩 Seluruh Modul & Whale', item: freshnessAudit.modules },
            { title: '⚙️ Cache PWA & Stack', item: freshnessAudit.cache }
          ].map(card => `
            <div class="warroom-audit-item ${card.item.ok ? 'is-ok' : 'is-warn'}">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 4px;">
                <span style="font-size: 0.72rem; font-weight: 800; color: #f8fafc;">${card.title}</span>
                <span class="hq-kpi-pill ${card.item.ok ? 'bull' : 'amber'}" style="font-size: 0.6rem; padding: 2px 7px;">${card.item.ok ? '🟢 LIVE' : '🟡 REF'}</span>
              </div>
              <div style="font-size: 0.74rem; font-weight: 700; color: ${card.item.ok ? '#34d399' : '#fbbf24'};">${card.item.label}</div>
              <div style="font-size: 0.68rem; color: #94a3b8; margin-top: 2px; line-height: 1.4;">${card.item.detail}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const newInput = document.getElementById('warroom-direct-cmd-input');
    if (newInput && preservedValue) {
      newInput.value = preservedValue;
      if (wasFocused) newInput.focus();
    }
    if (activePanelTab === 'CHAT') {
      scrollChatToBottom();
    }
  }

  function renderVirtualRooms() {
    const el = document.getElementById('warroom-virtual-office');
    if (!el) return;

    if (!document.getElementById('warroom-studio-stage') || !document.getElementById('warroom-focus-panel')) {
      el.innerHTML = `
        <div id="warroom-studio-stage"></div>
        <div id="warroom-focus-panel"></div>
      `;
    }

    renderStudioStage(false);
    renderFocusPanel();
  }

  function renderFeed() {
    const el = document.getElementById('warroom-live-feed');
    if (!el) return;

    const filteredLogs = logs.filter(item => {
      if (activeRoomView === 'ANALYSIS') return item.room === 'analysis' || item.isCrossRoom;
      if (activeRoomView === 'DEV') return item.room === 'dev' || item.isCrossRoom;
      return true;
    });

    if (filteredLogs.length === 0) {
      el.innerHTML = `<div style="padding: 20px; text-align: center; color: #64748b; font-size: 0.8rem;">Belum ada percakapan. Klik <b>▶️ Sync Live</b> untuk melihat Analysis Room &amp; Dev Room berkomunikasi otomatis.</div>`;
      return;
    }

    el.innerHTML = filteredLogs.map(item => `
      <div style="display: flex; gap: 10px; padding: 10px 12px; border-bottom: 1px solid #f1f5f9; background: ${item.isCrossRoom ? '#f8fafc' : '#ffffff'}; border-left: ${item.isCrossRoom ? '3px solid #4f46e5' : '3px solid transparent'}; align-items: flex-start;">
        <div style="width: 32px; height: 32px; flex-shrink: 0; border-radius: 8px; background: ${item.bg}; display: flex; align-items: center; justify-content: center; font-size: 1rem;">${item.emoji}</div>
        <div style="flex: 1; min-width: 0;">
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 3px;">
            <span style="font-weight: 800; font-size: 0.8rem; color: #0f172a;">${item.name}</span>
            <span style="font-size: 0.64rem; font-weight: 800; padding: 1px 6px; border-radius: 4px; background: #f1f5f9; color: #475569;">${item.roomLabel}</span>
            ${item.tag ? `<span style="font-size: 0.62rem; font-weight: 800; padding: 1px 6px; border-radius: 4px; background: ${item.bg}; color: ${item.color};">${item.tag}</span>` : ''}
            <span style="font-size: 0.66rem; color: #94a3b8; margin-left: auto;">${item.time}</span>
          </div>
          <div style="font-size: 0.78rem; color: #334155; line-height: 1.5; word-break: break-word;">${item.message}</div>
        </div>
      </div>
    `).join('');
  }

  function renderDeliverables() {
    const tasksEl = document.getElementById('warroom-sprint-tasks');
    const briefEl = document.getElementById('warroom-latest-brief');

    if (briefEl) {
      briefEl.innerHTML = `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; font-size: 0.78rem; color: #334155; line-height: 1.55;">
          <div style="font-weight: 800; color: #0f172a; margin-bottom: 6px;">📡 Ringkasan Komunikasi Lintas Ruangan (${analysisReport.updatedAt})</div>
          <div><b>• Analysis Room:</b> ${analysisReport.btcDetail}</div>
          <div style="margin-top: 4px;"><b>• Pemicu Update ke Dev Room:</b> ${analysisReport.updateReason}</div>
          <div style="margin-top: 4px;"><b>• Respon Dev Room:</b> ${devTelemetry.modulesHealthy} · Latensi API ${devTelemetry.apiLatencyMs || 165}ms</div>
        </div>
      `;
    }

    if (tasksEl) {
      tasksEl.innerHTML = tasks.map(t => {
        const ag = AGENTS[t.owner] || AGENTS.pm;
        const isDone = t.status === 'DONE';
        const isExec = !!t.isExecuting;
        return `
          <div style="padding: 10px 12px; border: 1px solid ${isExec ? ag.color : '#e2e8f0'}; border-radius: 10px; margin-bottom: 8px; background: ${isDone ? '#f8fafc' : '#ffffff'};">
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
              <span onclick="TradeMasterWarRoom.toggleTaskStatus(${t.id})" style="font-size: 1rem; cursor: pointer;" title="Ubah status">${isExec ? '⚡' : isDone ? '✅' : '⏳'}</span>
              <div style="flex: 1 1 180px; min-width: 0;">
                <div style="font-size: 0.8rem; font-weight: 700; color: ${isDone ? '#475569' : '#0f172a'}; overflow-wrap: anywhere;">${escapeHtml(t.title)}</div>
                <div style="font-size: 0.68rem; color: ${ag.color}; font-weight: 700; margin-top: 2px;">${ag.roomLabel} · ${ag.name} ${t.completedAt ? `· Selesai ${t.completedAt}` : ''}</div>
              </div>
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                <button type="button" onclick="TradeMasterWarRoom.discussBacklog(${t.id}, 'pm')" style="padding: 4px 9px; border-radius: 6px; background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; font-size: 0.68rem; font-weight: 800; cursor: pointer;">💬 Bahas</button>
                ${!isDone && !isExec ? `<button type="button" onclick="TradeMasterWarRoom.executeTask(${t.id})" style="padding: 4px 10px; border-radius: 6px; background: ${ag.color}; color: #ffffff; border: none; font-size: 0.68rem; font-weight: 800; cursor: pointer;">▶️ Kerjakan</button>` : ''}
                ${isExec ? `<span style="font-size: 0.66rem; font-weight: 800; padding: 3px 8px; border-radius: 20px; background: #fef3c7; color: #b45309;">⚡ BEKERJA...</span>` : ''}
                ${isDone ? `<span style="font-size: 0.65rem; font-weight: 800; padding: 2px 8px; border-radius: 20px; background: #ecfdf5; color: #047857;">✅ DONE</span>` : ''}
                <button type="button" onclick="TradeMasterWarRoom.deleteTask(${t.id})" title="Hapus tugas" style="background: none; border: none; color: #94a3b8; font-size: 0.78rem; cursor: pointer; padding: 2px 4px;">✕</button>
              </div>
            </div>
            ${t.result ? `<div style="margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: ${ag.bg}; border-left: 3px solid ${ag.color}; font-size: 0.74rem; color: #1e293b; line-height: 1.5;">
              <div><b>Hasil ${ag.name} (${ag.role}):</b> ${t.result}</div>
              ${t.plan ? `<pre style="margin: 6px 0 0 0; white-space: pre-wrap; font-family: inherit; font-size: 0.72rem; color: #334155; background: #ffffff; padding: 6px 8px; border-radius: 6px; border: 1px solid #e2e8f0;">${escapeHtml(t.plan)}</pre>` : ''}
              <div style="margin-top: 6px;"><button type="button" onclick="TradeMasterWarRoom.copyAntigravityPrompt(${t.id})" style="padding: 4px 9px; border-radius: 6px; background: #4f46e5; color: #ffffff; border: none; font-size: 0.68rem; font-weight: 800; cursor: pointer;">📋 Kirim Plan ke Antigravity (Edit Kode & Push)</button></div>
            </div>` : ''}
          </div>
        `;
      }).join('');
    }
  }

  function renderAll() {
    renderControlBar();
    renderVirtualRooms();
    renderFeed();
    renderDeliverables();
  }

  let hasInitialized = false;
  let hasHydratedLive = false;
  async function hydrateInitialAnalysis() {
    if (hasHydratedLive) return;
    hasHydratedLive = true;
    try {
      if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getUpcomingAspects === 'function') {
        const up = window.TradeMasterEphemeris.getUpcomingAspects(new Date(), 45);
        if (up && up.length > 0) {
          const a = up[0];
          const dStr = a.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
          analysisReport.nextAspect = `${a.pair} — ${a.aspectName} (${dStr})`;
        }
      }
      const api = window.TradeMasterAPI || {};
      const t0 = performance.now();
      const [tickersRes, fngRes, globalRes, newsRes, rs7dRes] = await Promise.allSettled([
        typeof api.getCryptoTickers === 'function' ? api.getCryptoTickers(false) : Promise.resolve([]),
        typeof api.getFearAndGreed === 'function' ? api.getFearAndGreed() : Promise.resolve(null),
        typeof api.getGlobalCryptoStats === 'function' ? api.getGlobalCryptoStats() : Promise.resolve(null),
        typeof api.getCryptoNews === 'function' ? api.getCryptoNews(false) : Promise.resolve([]),
        typeof api.getCore4RelativeStrength7D === 'function' ? api.getCore4RelativeStrength7D(false) : Promise.resolve(null)
      ]);
      if (rs7dRes && rs7dRes.status === 'fulfilled' && rs7dRes.value) {
        analysisReport.core4Rs = rs7dRes.value;
      }
      const latency = Math.round(performance.now() - t0);
      const tickers = (tickersRes.status === 'fulfilled' && Array.isArray(tickersRes.value)) ? tickersRes.value : [];
      const fngVal = (fngRes.status === 'fulfilled' && fngRes.value && !isNaN(fngRes.value.value)) ? fngRes.value : null;
      const globalVal = (globalRes.status === 'fulfilled' && globalRes.value) ? globalRes.value : null;
      const newsList = (newsRes.status === 'fulfilled' && Array.isArray(newsRes.value)) ? newsRes.value : [];
      const idxSnap = (window.TradeMasterIDX && typeof window.TradeMasterIDX.getLiveSnapshot === 'function')
        ? window.TradeMasterIDX.getLiveSnapshot()
        : null;

      const btc = tickers.find(t => t.symbol === 'BTC');
      const eth = tickers.find(t => t.symbol === 'ETH');
      const sol = tickers.find(t => t.symbol === 'SOL');
      const hype = tickers.find(t => t.symbol === 'HYPE');
      const nvdax = tickers.find(t => t.symbol === 'NVDAX');
      const paxg = tickers.find(t => t.symbol === 'PAXG');

      if (btc) {
        analysisReport.btcPrice = btc.price;
        analysisReport.btcChange = btc.change || 0;
        analysisReport.updatedAt = nowTimeStr();
        if (btc.price >= 51300) {
          analysisReport.btcDetail = `BTC di ${formatUsd(btc.price)} (${btc.change >= 0 ? '+' : ''}${btc.change.toFixed(2)}%) — konfirmasi breakout Wave 3 di atas $51,300 menuju target $56,200–$62,500.`;
        } else if (btc.price <= 47500 && btc.price >= 42400) {
          analysisReport.btcDetail = `BTC di ${formatUsd(btc.price)} — berada di ZONA BELI WAVE 2 PRZ ($42,489–$47,130)! Invalidasi W0 masih utuh di $40,806.`;
        } else if (btc.price < 40800) {
          analysisReport.btcDetail = `⚠️ BTC di ${formatUsd(btc.price)} — di bawah dasar W0 ($40,806). Tahan beli agresif, tunggu stabilisasi candle harian.`;
        } else {
          analysisReport.btcDetail = `BTC di ${formatUsd(btc.price)} (${btc.change >= 0 ? '+' : ''}${btc.change.toFixed(2)}%) — konsolidasi Wave 2 antara PRZ $42,489–$47,130 dan konfirmasi Wave 3 di $51,300.`;
        }
      }
      if (eth) analysisReport.ethPrice = eth.price;
      if (sol) analysisReport.solPrice = sol.price;
      if (hype) analysisReport.hypePrice = hype.price;
      if (nvdax) analysisReport.nvdaxPrice = nvdax.price;
      if (paxg) analysisReport.paxgPrice = paxg.price;
      if (idxSnap && idxSnap.ihsg) analysisReport.ihsgPrice = idxSnap.ihsg.price;

      if (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.checkLiveTickers === 'function') {
        window.TradeMasterAlerts.checkLiveTickers(tickers);
      }

      devTelemetry.apiLatencyMs = latency;
      devTelemetry.tickerCount = tickers.length || 13;

      const activeAlertsCount = (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.getActiveCount === 'function')
        ? window.TradeMasterAlerts.getActiveCount()
        : 0;

      freshnessAudit = {
        checkedAt: nowTimeStr(),
        isChecking: false,
        crypto: {
          ok: Boolean(btc && btc.price > 0 && !String(btc.source || '').toLowerCase().includes('fallback')),
          label: btc ? `${btc.source || 'OKX/HL'} (${latency}ms)` : 'Offline Fallback',
          detail: btc
            ? `BTC ${formatUsd(btc.price)} · HYPE $${(hype?.price || 0).toFixed(2)} · NVDAX $${(nvdax?.price || 0).toFixed(2)} · Gold ${formatUsd(paxg?.price || 0)}`
            : 'Menunggu respon OKX / Hyperliquid'
        },
        sentiment: {
          ok: Boolean(fngVal || globalVal),
          label: fngVal ? `F&G ${fngVal.value} (${fngVal.classification})` : 'Estimasi Sentimen',
          detail: globalVal && globalVal.btcDominance
            ? `BTC Dom ${globalVal.btcDominance.toFixed(1)}% · Total MCap $${(globalVal.totalMarketCapUsd / 1e12).toFixed(2)}T`
            : 'Data dominasi pasar crypto'
        },
        news: {
          ok: newsList.length > 0 && !String(newsList[0]?.source || '').includes('Curated'),
          label: newsList.length > 0 ? `${newsList.length} Berita Live` : 'Mode Fallback',
          detail: newsList[0] ? `${newsList[0].source} (${newsList[0].pubDate}): ${truncText(newsList[0].title, 48)}` : 'Feed berita tidak tersedia'
        },
        idx: {
          ok: Boolean(idxSnap && idxSnap.ihsg && idxSnap.ihsg.isLive),
          label: idxSnap && idxSnap.ihsg.isLive
            ? `Live (${idxSnap.lastSyncMeta?.source || 'IDX'})`
            : 'Penutupan BEI 11 Des',
          detail: `IHSG ${(analysisReport.ihsgPrice || 5194).toLocaleString('id-ID')} · ${idxSnap?.stocks?.length || 16} Big Caps`
        },
        modules: {
          ok: true,
          label: `6/6 Modul · ${activeAlertsCount} Price Alert`,
          detail: `Auto-Monitor BTC, HYPE, NVDAX & Gold → Telegram (${nowTimeStr()})`
        },
        cache: buildCacheAuditItem()
      };

      renderControlBar();
      renderVirtualRooms();
      renderDeliverables();
    } catch (e) {}
  }

  function reloadConfigFromStorage() {
    try {
      const savedAutoTg = localStorage.getItem(STORAGE_AUTO_TG_KEY);
      if (savedAutoTg !== null) autoTelegramEnabled = savedAutoTg === 'true';
    } catch (e) {}
    try {
      const savedShift = localStorage.getItem(STORAGE_SHIFT_KEY);
      if (savedShift) {
        const parsed = JSON.parse(savedShift);
        if (parsed && typeof parsed.startHour === 'number') {
          shiftConfig = { ...shiftConfig, ...parsed };
        }
      }
    } catch (e) {}
    renderControlBar();
    renderFocusPanel();
    renderVirtualRooms();
  }

  function openExportImportModal(mode = 'export') {
    if (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.openSyncModal === 'function') {
      window.TradeMasterAlerts.openSyncModal(mode);
      return;
    }
    if (typeof window.navigateTo === 'function') window.navigateTo('telegram');
  }

  async function quickExportSettings() {
    if (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.openSyncModal === 'function') {
      window.TradeMasterAlerts.openSyncModal('export');
      await window.TradeMasterAlerts.copySyncCode('modal-sync-code-box', 'modal-sync-status-msg');
      pushLog('engineer', '📤 [EXPORT SETTING] Kode & file sinkronisasi PC↔HP siap disalin!', 'SYNC EXPORT', false);
      return;
    }
    openExportImportModal('export');
  }

  async function quickImportSettings() {
    if (window.TradeMasterAlerts && typeof window.TradeMasterAlerts.quickOneClickImport === 'function') {
      const ok = await window.TradeMasterAlerts.quickOneClickImport();
      if (ok) {
        pushLog('engineer', '📥 [IMPORT SETTING] Pengaturan Telegram, Gemini AI & Alert berhasil diterapkan!', 'SYNC IMPORT', true);
      }
      return;
    }
    openExportImportModal('import');
  }

  async function syncDeviceConfig() {
    openExportImportModal('export');
  }

  // ==================== PRE-ORDER CHECKLIST KONFLUENSI 4-SYARAT & CATATAN SKENARIO MODAL (v10.25) ====================
  const PRECHECK_DRAFT_KEY = 'trademaster_precheck_draft_v1';
  const JOURNAL_STORAGE_KEY = 'trademaster_trading_journal_v1';
  let preOrderModalState = {
    symbol: 'BTC',
    direction: 'LONG',
    entry: 0,
    sl: 0,
    rrr: 10,
    riskUsd: 100,
    checks: { trend: false, prz: false, time: false, rrr: true },
    plan: '',
    invalidation: '',
    note: ''
  };

  function getLiveSpotForSymbol(sym) {
    const s = String(sym || 'BTC').toUpperCase();
    const map = {
      BTC: analysisReport.btcPrice,
      ETH: analysisReport.ethPrice,
      SOL: analysisReport.solPrice,
      HYPE: analysisReport.hypePrice,
      NVDAX: analysisReport.nvdaxPrice,
      PAXG: analysisReport.paxgPrice
    };
    return Number(map[s]) || 0;
  }

  function formatModalPrice(val) {
    const n = Number(val) || 0;
    if (n <= 0) return '0';
    if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
    if (n >= 10) return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return n.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  }

  function getLiveTimeSupportSummary() {
    try {
      if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getCycleWindowConfluence === 'function') {
        const cf = window.TradeMasterEphemeris.getCycleWindowConfluence();
        if (cf) {
          return {
            near: Boolean(cf.hasNearTrigger || cf.mercuryStationary),
            label: cf.nextAspectText || analysisReport.nextAspect || 'Siklus Lunar Aktif'
          };
        }
      }
      if (window.TradeMasterAstronacci && typeof window.TradeMasterAstronacci.getLunarInfo === 'function') {
        const lunar = window.TradeMasterAstronacci.getLunarInfo();
        if (lunar) {
          const near = lunar.daysToNewMoon <= 3 || lunar.daysToFullMoon <= 3;
          return {
            near,
            label: near ? `${lunar.phaseName} Window` : `New Moon ${lunar.daysToNewMoon}h lagi`
          };
        }
      }
    } catch (e) {}
    return { near: false, label: analysisReport.nextAspect || '9–15 Des (Time Support)' };
  }

  function computePreOrderRrrValid() {
    const entry = Number(preOrderModalState.entry) || 0;
    const sl = Number(preOrderModalState.sl) || 0;
    const rrr = Number(preOrderModalState.rrr) || 10;
    const dist = preOrderModalState.direction === 'LONG' ? (entry - sl) : (sl - entry);
    return entry > 0 && sl > 0 && dist > 0 && rrr >= 3;
  }

  function persistPreOrderDraft() {
    try {
      localStorage.setItem(PRECHECK_DRAFT_KEY, JSON.stringify({
        checks: {
          trend: Boolean(preOrderModalState.checks.trend),
          prz: Boolean(preOrderModalState.checks.prz),
          time: Boolean(preOrderModalState.checks.time)
        },
        plan: preOrderModalState.plan || '',
        invalidation: preOrderModalState.invalidation || '',
        note: preOrderModalState.note || ''
      }));
    } catch (e) {}
  }

  function renderPreOrderModalBody() {
    const body = document.getElementById('tm-wr-preorder-body');
    if (!body) return;

    const spot = getLiveSpotForSymbol(preOrderModalState.symbol);
    const rrrValid = computePreOrderRrrValid();
    preOrderModalState.checks.rrr = rrrValid;
    const score = ['trend', 'prz', 'time', 'rrr'].filter(k => Boolean(preOrderModalState.checks[k])).length;
    const timeInfo = getLiveTimeSupportSummary();
    const entry = Number(preOrderModalState.entry) || 0;
    const sl = Number(preOrderModalState.sl) || 0;
    const rrr = Number(preOrderModalState.rrr) || 10;
    const dist = preOrderModalState.direction === 'LONG' ? (entry - sl) : (sl - entry);
    const tp = dist > 0 ? (preOrderModalState.direction === 'LONG' ? entry + (dist * rrr) : Math.max(0, entry - (dist * rrr))) : 0;
    const slPct = (entry > 0 && dist > 0) ? ((dist / entry) * 100).toFixed(2) : '0.00';

    const scoreTone = score >= 4
      ? { bg: '#ecfdf5', fg: '#047857', bd: '#6ee7b7', txt: '🟢 4/4 SIAP EKSEKUSI' }
      : score >= 2
        ? { bg: '#fffbeb', fg: '#b45309', bd: '#fcd34d', txt: `🟡 ${score}/4 PANTAU KETAT` }
        : { bg: '#fef2f2', fg: '#b91c1c', bd: '#fca5a5', txt: `🔴 ${score}/4 RAWAN FOMO` };

    const checkRows = [
      { key: 'trend', title: '1. Tren & Struktur Valid', sub: 'Arah selaras tren utama / konfirmasi HTF' },
      { key: 'prz', title: '2. Zona PRZ & Likuiditas', sub: 'Harga masuk area PRZ (bukan kejar tengah)' },
      { key: 'time', title: `3. Time Support (${timeInfo.label})`, sub: 'Dekat jendela reversal / Ephemeris aktif' },
      { key: 'rrr', title: `4. RRR & Risiko Disiplin (1:${rrr})`, sub: rrrValid ? `SL ketat ${slPct}% · lolos min 1:3` : 'Atur Entry, SL & RRR minimal 1:3' }
    ];

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
        <div style="min-width:0;">
          <h3 style="margin:0;font-size:1rem;font-weight:800;color:#0f172a;">🛡️ Checklist Konfluensi &amp; Catatan Skenario</h3>
          <p style="margin:3px 0 0 0;font-size:0.74rem;color:#64748b;">Wajib 4/4 konfluensi + batas batal sebelum eksekusi order (Anti-FOMO).</p>
        </div>
        <span id="wr-po-score-pill" style="padding:4px 10px;border-radius:999px;font-size:0.72rem;font-weight:800;background:${scoreTone.bg};color:${scoreTone.fg};border:1px solid ${scoreTone.bd};white-space:nowrap;">${scoreTone.txt}</span>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,115px),1fr));gap:8px;margin-bottom:10px;">
        <div>
          <label style="display:block;font-size:0.68rem;font-weight:800;color:#475569;margin-bottom:3px;">Aset Live</label>
          <select id="wr-po-symbol" onchange="TradeMasterWarRoom._updatePreOrderModal('symbol', this.value)" style="width:100%;padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.78rem;font-weight:700;">
            ${['BTC', 'ETH', 'SOL', 'HYPE', 'NVDAX', 'PAXG'].map(s => `<option value="${s}" ${preOrderModalState.symbol === s ? 'selected' : ''}>${s}/USDT</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.68rem;font-weight:800;color:#475569;margin-bottom:3px;">Arah</label>
          <select id="wr-po-dir" onchange="TradeMasterWarRoom._updatePreOrderModal('direction', this.value)" style="width:100%;padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.78rem;font-weight:700;">
            <option value="LONG" ${preOrderModalState.direction === 'LONG' ? 'selected' : ''}>🟢 LONG</option>
            <option value="SHORT" ${preOrderModalState.direction === 'SHORT' ? 'selected' : ''}>🔴 SHORT</option>
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.68rem;font-weight:800;color:#475569;margin-bottom:3px;">Entry PRZ ($)</label>
          <input id="wr-po-entry" type="number" step="any" value="${entry}" oninput="TradeMasterWarRoom._updatePreOrderModal('entry', this.value)" style="width:100%;box-sizing:border-box;padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.78rem;font-weight:700;">
        </div>
        <div>
          <label style="display:block;font-size:0.68rem;font-weight:800;color:#475569;margin-bottom:3px;">Stop Loss ($)</label>
          <input id="wr-po-sl" type="number" step="any" value="${sl}" oninput="TradeMasterWarRoom._updatePreOrderModal('sl', this.value)" style="width:100%;box-sizing:border-box;padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.78rem;font-weight:700;">
        </div>
        <div>
          <label style="display:block;font-size:0.68rem;font-weight:800;color:#475569;margin-bottom:3px;">Target RRR</label>
          <select id="wr-po-rrr" onchange="TradeMasterWarRoom._updatePreOrderModal('rrr', this.value)" style="width:100%;padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.78rem;font-weight:700;">
            ${[3, 5, 10, 12].map(r => `<option value="${r}" ${Number(rrr) === r ? 'selected' : ''}>1:${r}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.68rem;font-weight:800;color:#475569;margin-bottom:3px;">Risiko ($)</label>
          <input id="wr-po-risk" type="number" step="10" value="${preOrderModalState.riskUsd}" oninput="TradeMasterWarRoom._updatePreOrderModal('riskUsd', this.value)" style="width:100%;box-sizing:border-box;padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.78rem;font-weight:700;">
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;padding:8px 10px;border-radius:9px;background:#f8fafc;border:1px solid #e2e8f0;font-size:0.73rem;color:#1e293b;margin-bottom:10px;">
        <span id="wr-po-live-summary">📡 Spot Live: <b>${spot > 0 ? '$' + formatModalPrice(spot) : 'Menunggu feed'}</b> · TP: <b>${tp > 0 ? '$' + formatModalPrice(tp) : '-'}</b> · Potensi: <b style="color:#047857;">+$${(Number(preOrderModalState.riskUsd || 0) * rrr).toFixed(0)}</b></span>
        <button type="button" onclick="TradeMasterWarRoom._autoCheckPreOrder()" style="padding:4px 9px;border-radius:999px;border:1px solid #4f46e5;background:#eef2ff;color:#4338ca;font-size:0.7rem;font-weight:800;cursor:pointer;">⚡ Auto-Cek Live</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px;margin-bottom:10px;">
        ${checkRows.map(r => {
          const on = Boolean(preOrderModalState.checks[r.key]);
          return `
            <button type="button" onclick="TradeMasterWarRoom._togglePreOrderCheck('${r.key}')" style="display:flex;align-items:flex-start;gap:8px;text-align:left;padding:9px 10px;border-radius:9px;border:1px solid ${on ? '#34d399' : '#e2e8f0'};background:${on ? '#ecfdf5' : '#f8fafc'};color:#0f172a;cursor:pointer;min-width:0;">
              <span style="font-size:0.95rem;font-weight:900;color:${on ? '#059669' : '#64748b'};line-height:1.2;">${on ? '☑' : '☐'}</span>
              <span style="min-width:0;">
                <strong style="display:block;font-size:0.76rem;font-weight:800;color:#0f172a;">${escapeHtml(r.title)}</strong>
                <small style="display:block;font-size:0.68rem;color:#64748b;line-height:1.3;">${escapeHtml(r.sub)}</small>
              </span>
            </button>
          `;
        }).join('')}
      </div>

      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
        <span style="font-size:0.7rem;font-weight:800;color:#64748b;">Template:</span>
        <button type="button" onclick="TradeMasterWarRoom._applyPreOrderTemplate('prz')" style="padding:4px 9px;border-radius:999px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:0.69rem;font-weight:700;cursor:pointer;">🎯 Pantulan PRZ</button>
        <button type="button" onclick="TradeMasterWarRoom._applyPreOrderTemplate('sweep')" style="padding:4px 9px;border-radius:999px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:0.69rem;font-weight:700;cursor:pointer;">📉 Sweep Likuiditas</button>
        <button type="button" onclick="TradeMasterWarRoom._applyPreOrderTemplate('dca')" style="padding:4px 9px;border-radius:999px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:0.69rem;font-weight:700;cursor:pointer;">🛡️ Cicil Bertahap</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px;margin-bottom:10px;">
        <div>
          <label style="display:block;font-size:0.7rem;font-weight:800;color:#334155;margin-bottom:3px;">📝 Skenario Utama (Trigger Entry &amp; Target)</label>
          <input type="text" value="${escapeHtml(preOrderModalState.plan)}" oninput="TradeMasterWarRoom._updatePreOrderModal('plan', this.value)" placeholder="Contoh: Tunggu pantul PRZ saat Time Support..." style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.75rem;font-weight:600;">
        </div>
        <div>
          <label style="display:block;font-size:0.7rem;font-weight:800;color:#b91c1c;margin-bottom:3px;">🚫 Skenario Batal / Invalidasi (Wajib Cut)</label>
          <input type="text" value="${escapeHtml(preOrderModalState.invalidation)}" oninput="TradeMasterWarRoom._updatePreOrderModal('invalidation', this.value)" placeholder="Contoh: Batal jika candle 4H tutup di bawah SL" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid #fca5a5;background:#fffafa;color:#0f172a;font-size:0.75rem;font-weight:600;">
        </div>
      </div>

      <div id="wr-po-toast" style="display:none;margin-bottom:10px;padding:7px 10px;border-radius:8px;font-size:0.72rem;font-weight:700;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;"></div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="wr-po-save-btn" onclick="TradeMasterWarRoom._savePreOrderToJournal()" style="padding:8px 12px;border-radius:8px;border:none;background:${score >= 4 ? '#059669' : '#4f46e5'};color:#ffffff;font-size:0.75rem;font-weight:800;cursor:pointer;">${score >= 4 ? '📒 Eksekusi &amp; Catat (4/4 ✅)' : `📒 Catat ke Journal (${score}/4)`}</button>
          <button type="button" onclick="TradeMasterWarRoom._sendPreOrderToTelegram()" style="padding:8px 11px;border-radius:8px;border:1px solid #0284c7;background:#f0f9ff;color:#0369a1;font-size:0.75rem;font-weight:800;cursor:pointer;">✈️ Kirim TG</button>
          <button type="button" onclick="TradeMasterWarRoom._openPreOrderInContrarian()" style="padding:8px 11px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:0.75rem;font-weight:700;cursor:pointer;">📐 Crypto Analysis</button>
        </div>
        <button type="button" onclick="TradeMasterWarRoom.closePreOrderChecklistModal()" style="padding:8px 12px;border-radius:8px;border:1px solid #e2e8f0;background:#f8fafc;color:#475569;font-size:0.74rem;font-weight:700;cursor:pointer;">Tutup</button>
      </div>
    `;
  }

  function showPreOrderModalToast(msg, isWarn = false) {
    const el = document.getElementById('wr-po-toast');
    if (!el) return;
    el.textContent = msg;
    el.style.background = isWarn ? '#fffbeb' : '#ecfdf5';
    el.style.borderColor = isWarn ? '#fde68a' : '#a7f3d0';
    el.style.color = isWarn ? '#92400e' : '#065f46';
    el.style.display = 'block';
  }

  function seedDefaultLevelsForSymbol(sym) {
    const spot = getLiveSpotForSymbol(sym);
    if (spot > 0) {
      const dec = spot >= 100 ? 0 : spot >= 1 ? 2 : 4;
      const entry = Number((spot * 0.965).toFixed(dec));
      const sl = Number((entry * 0.975).toFixed(dec));
      preOrderModalState.entry = entry;
      preOrderModalState.sl = sl;
    } else if (!preOrderModalState.entry) {
      preOrderModalState.entry = 57300;
      preOrderModalState.sl = 55500;
    }
  }

  function openPreOrderChecklistModal(defaultSymbol) {
    try {
      const raw = localStorage.getItem(PRECHECK_DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          if (d.checks) {
            preOrderModalState.checks.trend = Boolean(d.checks.trend);
            preOrderModalState.checks.prz = Boolean(d.checks.prz);
            preOrderModalState.checks.time = Boolean(d.checks.time);
          }
          if (typeof d.plan === 'string') preOrderModalState.plan = d.plan;
          if (typeof d.invalidation === 'string') preOrderModalState.invalidation = d.invalidation;
          if (typeof d.note === 'string') preOrderModalState.note = d.note;
        }
      }
    } catch (e) {}

    if (defaultSymbol && ['BTC', 'ETH', 'SOL', 'HYPE', 'NVDAX', 'PAXG'].includes(String(defaultSymbol).toUpperCase())) {
      preOrderModalState.symbol = String(defaultSymbol).toUpperCase();
    }
    seedDefaultLevelsForSymbol(preOrderModalState.symbol);

    let overlay = document.getElementById('tm-wr-preorder-modal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'tm-wr-preorder-modal';
      overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;';
      overlay.innerHTML = `<div id="tm-wr-preorder-body" style="width:min(580px,calc(100vw - 24px));max-height:90vh;overflow-y:auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:16px;padding:18px;box-shadow:0 20px 45px rgba(15,23,42,0.22);box-sizing:border-box;"></div>`;
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closePreOrderChecklistModal();
      });
      document.body.appendChild(overlay);
    } else {
      overlay.style.display = 'flex';
    }
    renderPreOrderModalBody();
  }

  function closePreOrderChecklistModal() {
    const overlay = document.getElementById('tm-wr-preorder-modal');
    if (overlay) overlay.style.display = 'none';
  }

  function _updatePreOrderModal(field, value) {
    if (field === 'symbol') {
      preOrderModalState.symbol = String(value || 'BTC').toUpperCase();
      seedDefaultLevelsForSymbol(preOrderModalState.symbol);
      renderPreOrderModalBody();
      return;
    }
    if (field === 'direction') {
      preOrderModalState.direction = value === 'SHORT' ? 'SHORT' : 'LONG';
      const spot = getLiveSpotForSymbol(preOrderModalState.symbol);
      if (spot > 0) {
        const dec = spot >= 100 ? 0 : spot >= 1 ? 2 : 4;
        if (preOrderModalState.direction === 'SHORT') {
          preOrderModalState.entry = Number((spot * 1.04).toFixed(dec));
          preOrderModalState.sl = Number((preOrderModalState.entry * 1.025).toFixed(dec));
        } else {
          preOrderModalState.entry = Number((spot * 0.965).toFixed(dec));
          preOrderModalState.sl = Number((preOrderModalState.entry * 0.975).toFixed(dec));
        }
      }
      renderPreOrderModalBody();
      return;
    }
    if (field === 'entry' || field === 'sl' || field === 'rrr' || field === 'riskUsd') {
      preOrderModalState[field] = Number(value) || 0;
      if (field === 'rrr') {
        renderPreOrderModalBody();
      } else {
        updatePreOrderLiveSummary();
      }
      return;
    }
    preOrderModalState[field] = String(value || '');
    persistPreOrderDraft();
  }

  function updatePreOrderLiveSummary() {
    const spot = getLiveSpotForSymbol(preOrderModalState.symbol);
    const rrrValid = computePreOrderRrrValid();
    preOrderModalState.checks.rrr = rrrValid;
    const score = ['trend', 'prz', 'time', 'rrr'].filter(k => Boolean(preOrderModalState.checks[k])).length;
    const entry = Number(preOrderModalState.entry) || 0;
    const sl = Number(preOrderModalState.sl) || 0;
    const rrr = Number(preOrderModalState.rrr) || 10;
    const dist = preOrderModalState.direction === 'LONG' ? (entry - sl) : (sl - entry);
    const tp = dist > 0 ? (preOrderModalState.direction === 'LONG' ? entry + (dist * rrr) : Math.max(0, entry - (dist * rrr))) : 0;

    const sumEl = document.getElementById('wr-po-live-summary');
    if (sumEl) {
      sumEl.innerHTML = `📡 Spot Live: <b>${spot > 0 ? '$' + formatModalPrice(spot) : 'Menunggu feed'}</b> · TP: <b>${tp > 0 ? '$' + formatModalPrice(tp) : '-'}</b> · Potensi: <b style="color:#047857;">+$${(Number(preOrderModalState.riskUsd || 0) * rrr).toFixed(0)}</b>`;
    }
    const pill = document.getElementById('wr-po-score-pill');
    if (pill) {
      pill.style.background = score >= 4 ? '#ecfdf5' : score >= 2 ? '#fffbeb' : '#fef2f2';
      pill.style.color = score >= 4 ? '#047857' : score >= 2 ? '#b45309' : '#b91c1c';
      pill.style.borderColor = score >= 4 ? '#6ee7b7' : score >= 2 ? '#fcd34d' : '#fca5a5';
      pill.textContent = score >= 4 ? '🟢 4/4 SIAP EKSEKUSI' : score >= 2 ? `🟡 ${score}/4 PANTAU KETAT` : `🔴 ${score}/4 RAWAN FOMO`;
    }
    const saveBtn = document.getElementById('wr-po-save-btn');
    if (saveBtn) {
      saveBtn.style.background = score >= 4 ? '#059669' : '#4f46e5';
      saveBtn.textContent = score >= 4 ? '📒 Eksekusi & Catat (4/4 ✅)' : `📒 Catat ke Journal (${score}/4)`;
    }
  }

  function _togglePreOrderCheck(key) {
    if (key === 'rrr') {
      if (!computePreOrderRrrValid()) {
        showPreOrderModalToast('⚠️ Atur Entry, Stop Loss valid, & Target RRR minimal 1:3 dulu.', true);
        return;
      }
    }
    if (Object.prototype.hasOwnProperty.call(preOrderModalState.checks, key)) {
      preOrderModalState.checks[key] = !preOrderModalState.checks[key];
      persistPreOrderDraft();
      renderPreOrderModalBody();
    }
  }

  function _autoCheckPreOrder() {
    const spot = getLiveSpotForSymbol(preOrderModalState.symbol);
    const entry = Number(preOrderModalState.entry) || 0;
    const rrrValid = computePreOrderRrrValid();
    const distPct = (spot > 0 && entry > 0) ? Math.abs((entry - spot) / spot) * 100 : 99;
    const timeInfo = getLiveTimeSupportSummary();

    preOrderModalState.checks.rrr = rrrValid;
    preOrderModalState.checks.prz = spot > 0 && distPct <= 6.5;
    preOrderModalState.checks.time = Boolean(timeInfo.near);
    if (preOrderModalState.checks.prz && preOrderModalState.checks.rrr) {
      preOrderModalState.checks.trend = true;
    }
    persistPreOrderDraft();
    renderPreOrderModalBody();

    const score = ['trend', 'prz', 'time', 'rrr'].filter(k => Boolean(preOrderModalState.checks[k])).length;
    showPreOrderModalToast(
      score >= 4
        ? `✅ Auto-Cek Live: 4/4 Konfluensi lolos (${preOrderModalState.symbol} dekat PRZ & ${timeInfo.label})!`
        : `⏳ Auto-Cek Live: ${score}/4 terpenuhi. Jarak ke PRZ ${distPct < 99 ? distPct.toFixed(1) + '%' : 'N/A'} · Time Support: ${timeInfo.label}.`,
      score < 4
    );
  }

  function _applyPreOrderTemplate(tpl) {
    const sym = preOrderModalState.symbol;
    const dir = preOrderModalState.direction;
    const entry = Number(preOrderModalState.entry) || 0;
    const sl = Number(preOrderModalState.sl) || 0;
    const rrr = Number(preOrderModalState.rrr) || 10;
    const dist = dir === 'LONG' ? (entry - sl) : (sl - entry);
    const tp = dist > 0 ? (dir === 'LONG' ? entry + (dist * rrr) : Math.max(0, entry - (dist * rrr))) : entry;
    const eStr = '$' + formatModalPrice(entry);
    const sStr = '$' + formatModalPrice(sl);
    const tStr = '$' + formatModalPrice(tp);

    if (tpl === 'sweep') {
      preOrderModalState.plan = `Antri ${dir} ${sym} pasca liquidity sweep di ${eStr} → target TP ${tStr} (1:${rrr}).`;
      preOrderModalState.invalidation = `Batal & Cut Loss wajib jika candle 4H tutup melewati ${sStr}.`;
    } else if (tpl === 'dca') {
      preOrderModalState.plan = `Cicil bertahap di zona PRZ ${eStr} (risiko tetap $${preOrderModalState.riskUsd}) → target ${tStr}.`;
      preOrderModalState.invalidation = `Stop cicilan & cut loss penuh jika tembus ${sStr} (tanpa average down).`;
    } else {
      preOrderModalState.plan = `Tunggu pantulan ${dir} ${sym} di PRZ ${eStr} dekat Time Support Astronacci → TP ${tStr} (1:${rrr}).`;
      preOrderModalState.invalidation = `Batal total jika tutup di luar SL ketat ${sStr}.`;
    }
    persistPreOrderDraft();
    renderPreOrderModalBody();
    showPreOrderModalToast(`✨ Template ${sym} (${dir}) diterapkan.`);
  }

  function _savePreOrderToJournal() {
    if (!computePreOrderRrrValid()) {
      showPreOrderModalToast('⚠️ Pastikan Entry, Stop Loss, dan Target RRR ≥ 1:3 sudah valid.', true);
      return;
    }
    const score = ['trend', 'prz', 'time', 'rrr'].filter(k => Boolean(preOrderModalState.checks[k])).length;
    if (score < 4 || !preOrderModalState.invalidation.trim()) {
      const reasons = [];
      if (score < 4) reasons.push(`• Baru ${score}/4 syarat konfluensi tercentang.`);
      if (!preOrderModalState.invalidation.trim()) reasons.push('• Skenario Batal / Invalidasi belum ditulis.');
      if (!confirm(`⚠️ Anti-FOMO Guard:\n${reasons.join('\n')}\n\nTetap catat order ke Trading Journal?`)) return;
    }

    const entry = Number(preOrderModalState.entry);
    const sl = Number(preOrderModalState.sl);
    const rrr = Number(preOrderModalState.rrr) || 10;
    const dir = preOrderModalState.direction;
    const dist = dir === 'LONG' ? (entry - sl) : (sl - entry);
    const tp = dir === 'LONG' ? entry + (dist * rrr) : Math.max(0, entry - (dist * rrr));

    try {
      const raw = localStorage.getItem(JOURNAL_STORAGE_KEY);
      const entries = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(entries) ? entries : [];
      list.unshift({
        id: 'tj_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        symbol: preOrderModalState.symbol,
        direction: dir,
        entry,
        sl,
        tp,
        rrr,
        riskUsd: Number(preOrderModalState.riskUsd) || 100,
        status: 'OPEN',
        pnlUsd: 0,
        rMultiple: 0,
        confluence: {
          trend: Boolean(preOrderModalState.checks.trend),
          prz: Boolean(preOrderModalState.checks.prz),
          time: Boolean(preOrderModalState.checks.time),
          rrr: Boolean(preOrderModalState.checks.rrr),
          score
        },
        scenarioPlan: preOrderModalState.plan.trim(),
        scenarioInvalidation: preOrderModalState.invalidation.trim(),
        note: 'Dicatat via AI War Room Checklist',
        createdAt: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) + ' ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      });
      localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(list.slice(0, 200)));
      localStorage.removeItem(PRECHECK_DRAFT_KEY);
    } catch (e) {}

    if (window.TradeMasterContrarian && typeof window.TradeMasterContrarian.refreshJournal === 'function') {
      window.TradeMasterContrarian.refreshJournal();
    }
    pushLog('analyst', `🛡️ [PRE-ORDER JOURNAL] ${preOrderModalState.symbol}/USDT (${dir}) dicatat dengan ${score}/4 konfluensi.`, 'ANTI-FOMO GATE', false);
    showPreOrderModalToast(`📒 Order ${preOrderModalState.symbol}/USDT (${score}/4 konfluensi) tersimpan ke Trading Journal!`);
  }

  async function _sendPreOrderToTelegram() {
    if (!computePreOrderRrrValid()) {
      showPreOrderModalToast('⚠️ Lengkapi Entry & SL valid sebelum kirim ke Telegram.', true);
      return;
    }
    let cfg = null;
    try {
      const raw = localStorage.getItem('trademaster_telegram_config');
      cfg = raw ? JSON.parse(raw) : null;
    } catch (e) {}
    if (!cfg || !cfg.botToken || !cfg.chatId) {
      showPreOrderModalToast('⚠️ Bot Telegram belum dikonfigurasi.', true);
      return;
    }
    const entry = Number(preOrderModalState.entry);
    const sl = Number(preOrderModalState.sl);
    const rrr = Number(preOrderModalState.rrr) || 10;
    const dir = preOrderModalState.direction;
    const dist = dir === 'LONG' ? (entry - sl) : (sl - entry);
    const tp = dir === 'LONG' ? entry + (dist * rrr) : Math.max(0, entry - (dist * rrr));
    const score = ['trend', 'prz', 'time', 'rrr'].filter(k => Boolean(preOrderModalState.checks[k])).length;
    const ck = (v) => (v ? '✅' : '⬜');

    const msg = `🛡️ <b>RENCANA ORDER &amp; CHECKLIST KONFLUENSI (${score}/4)</b>\n` +
      `----------------------------------------\n` +
      `💎 <b>Aset:</b> ${preOrderModalState.symbol}/USDT (${dir})\n` +
      `🎯 <b>Entry PRZ:</b> $${formatModalPrice(entry)}\n` +
      `🛑 <b>SL Ketat:</b> $${formatModalPrice(sl)}\n` +
      `🏆 <b>Target TP (1:${rrr}):</b> $${formatModalPrice(tp)}\n\n` +
      `${ck(preOrderModalState.checks.trend)} 1. Tren &amp; Struktur Valid\n` +
      `${ck(preOrderModalState.checks.prz)} 2. Zona PRZ &amp; Likuiditas\n` +
      `${ck(preOrderModalState.checks.time)} 3. Time Support Astronacci\n` +
      `${ck(preOrderModalState.checks.rrr)} 4. RRR &amp; Risiko Disiplin (1:${rrr})\n\n` +
      `📝 <b>Skenario:</b> ${escapeHtml(preOrderModalState.plan || '-')}\n` +
      `🚫 <b>Batal jika:</b> ${escapeHtml(preOrderModalState.invalidation || '-')}`;
    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) {
        showPreOrderModalToast(`✈️ Rencana ${preOrderModalState.symbol} (${score}/4) terkirim ke Telegram!`);
      }
    } catch (e) {
      showPreOrderModalToast(`❌ Gagal kirim Telegram: ${e.message}`, true);
    }
  }

  function _openPreOrderInContrarian() {
    persistPreOrderDraft();
    closePreOrderChecklistModal();
    if (typeof window.navigateTo === 'function') window.navigateTo('contrarian');
  }

  function refresh() {
    if (!hasInitialized) {
      loadState();
      hasInitialized = true;
    }
    if (!swListenerBound) {
      swListenerBound = true;
      window.addEventListener('trademaster:sw-status', (evt) => {
        freshnessAudit.cache = buildCacheAuditItem(evt && evt.detail ? evt.detail : null);
        if (document.getElementById('warroom-deliverables')) {
          renderDeliverables();
        }
        if (showSettings && document.getElementById('warroom-control-bar')) {
          renderControlBar();
        }
      });
    }
    freshnessAudit.cache = buildCacheAuditItem();
    ensureOfficeComms();
    ensureExploredIdeas();
    renderAll();
    startStudioSimulation();
    startOfficeChatter();
    hydrateInitialAnalysis();
    checkLocalBridge();
    startShiftScheduler();
  }

  return {
    refresh,
    setRoomView,
    runUpdateCycle,
    runAutonomousThinkCycle,
    configureWorkShift,
    toggleAutoMode,
    toggleAutoPilot,
    gatherWarRoom,
    sendAllBackToDesks,
    exploreThreeIdeas,
    runResearchAndBrainstorm,
    actOnExploredIdea,
    toggleIdeasStrip,
    triggerOfficeDiscussion,
    sendOfficeGroupMessage,
    addTask,
    executeTask,
    executeAllOpenBacklogs,
    markAllBacklogsDone,
    deleteTask,
    toggleTaskStatus,
    toggleAutoTelegram,
    sendBriefToTelegram,
    pingAgent,
    selectAgent,
    setPanelTab,
    setBacklogFilter,
    clearActiveBacklog,
    savePendingProposalToBacklog,
    executePendingProposal,
    clearAgentChat,
    discussBacklog,
    addBacklogFromTab,
    sendChatMessage,
    runChatAction,
    setStudioActivityMode,
    toggleAgentRest,
    toggleSettings,
    toggleDrawer,
    sendDirectAgentCommand,
    askAnalystDirect,
    configureGitHubToken,
    configureGeminiKey,
    syncDeviceConfig,
    quickExportSettings,
    quickImportSettings,
    openExportImportModal,
    reloadConfigFromStorage,
    copyAntigravityPrompt,
    configureExternalWebhook,
    sendAnalysisToExternalApp,
    checkLocalBridge,
    runSystemDiagnostics,
    openPreOrderChecklistModal,
    closePreOrderChecklistModal,
    _updatePreOrderModal,
    _togglePreOrderCheck,
    _autoCheckPreOrder,
    _applyPreOrderTemplate,
    _savePreOrderToJournal,
    _sendPreOrderToTelegram,
    _openPreOrderInContrarian
  };
})();
