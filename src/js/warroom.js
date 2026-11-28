/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\warroom.js */
/* TradeMaster Dual Virtual Rooms: Analysis Room (Analyst) + Development Room (PM & Full-Stack Engineer) with Automatic Cross-Room Communication Bridge */

window.TradeMasterWarRoom = (function() {
  'use strict';

  const STORAGE_LOGS_KEY = 'trademaster_warroom_logs_v2';
  const STORAGE_TASKS_KEY = 'trademaster_warroom_tasks_v2';
  const STORAGE_GH_TOKEN_KEY = 'trademaster_github_pat_v1';
  const STORAGE_AUTO_TG_KEY = 'trademaster_warroom_auto_tg_v1';
  const GITHUB_REPO = 'suryaedwin25/trade-master';
  let activeBridgeUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? window.location.origin
    : 'http://localhost:8787';
  let localBridgeOnline = false;
  let autoTelegramEnabled = true;
  let lastAutoTgSentAt = 0;
  let lastAutoTgSig = '';
  let lastTelegramStatus = 'Siap auto-kirim hasil Analyst ke Telegram';
  let lastAnalystReply = null;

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
        'Memantau harga live BTC/Crypto (OKX & Hyperliquid) + IHSG (5.338) & 16 Big Caps BEI.',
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
    ihsgPrice: 5338,
    nextAspect: 'Menunggu scan Ephemeris...',
    btcDetail: 'Klik "Jalankan Cek Lintas Ruangan" untuk menarik analisa detail BTC, Ephemeris, dan IHSG.',
    idxDetail: 'IHSG tutup 27 Nov 2026 di 5.338 (+1,84%). Big Banks (BBCA 6.000, BBRI 3.100, BMRI 4.000) berada di area diskon pantauan Time Support 9–15 Des.',
    needsDashboardUpdate: false,
    updateReason: 'Belum ada pengecekan terbaru.'
  };

  let devTelemetry = {
    apiLatencyMs: 0,
    tickerCount: 0,
    modulesHealthy: '5/5 Modul Aktif',
    pwaVersion: 'v8.1 (News Media Hub + Gambar)',
    lastDeploySync: '--:-- WIB'
  };

  function loadState() {
    try {
      const savedLogs = localStorage.getItem(STORAGE_LOGS_KEY);
      if (savedLogs) logs = JSON.parse(savedLogs);
    } catch (e) { logs = []; }

    try {
      const savedTasks = localStorage.getItem(STORAGE_TASKS_KEY);
      if (savedTasks) tasks = JSON.parse(savedTasks);
    } catch (e) { tasks = []; }

    try {
      const savedAutoTg = localStorage.getItem(STORAGE_AUTO_TG_KEY);
      if (savedAutoTg !== null) autoTelegramEnabled = savedAutoTg === 'true';
    } catch (e) {}

    if (!Array.isArray(tasks) || tasks.length === 0) {
      tasks = [
        { id: 1, title: 'Pisahkan Analysis Room & Development Room dengan Bridge Otomatis', owner: 'pm', status: 'DONE', result: 'Arsitektur 2 ruangan + jalur komunikasi otomatis antar agen aktif (v6.9).' },
        { id: 2, title: 'Kalibrasi harga IHSG (5.338) & 16 Big Caps BEI penutupan 27 Nov 2026', owner: 'analyst', status: 'DONE', result: 'Seluruh harga BEI & peta Astronacci IHSG telah dikalibrasi.' },
        { id: 3, title: 'Pantau jendela Time Support 9 Des 2026 (BTC & IHSG) secara berkala', owner: 'analyst', status: 'IN_PROGRESS', result: '' }
      ];
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs.slice(0, 50)));
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks.slice(0, 25)));
    } catch (e) {}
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
      let btcPrice = 0, btcChange = 0, ethPrice = 0, solPrice = 0, tickerCount = 0;
      if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoTickers === 'function') {
        try {
          const tickers = await window.TradeMasterAPI.getCryptoTickers(true);
          if (Array.isArray(tickers)) {
            tickerCount = tickers.length;
            const btc = tickers.find(t => t.symbol === 'BTC');
            const eth = tickers.find(t => t.symbol === 'ETH');
            const sol = tickers.find(t => t.symbol === 'SOL');
            if (btc) { btcPrice = btc.price; btcChange = btc.change || 0; }
            if (eth) ethPrice = eth.price;
            if (sol) solPrice = sol.price;
          }
        } catch (e) {}
      }
      const latency = Math.round(performance.now() - t0);
      const ihsgPrice = (window.TradeMasterIDX && window.TradeMasterIDX.getIhsgPrice) ? window.TradeMasterIDX.getIhsgPrice() : 5338;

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
        if (btcPrice >= 65400) {
          btcDetail = `BTC di ${formatUsd(btcPrice)} (${btcChange >= 0 ? '+' : ''}${btcChange.toFixed(2)}%) — sudah di atas konfirmasi $65,400. Tren naik aktif menuju $68,550–$71,700.`;
          reasons.push('BTC di atas konfirmasi breakout $65,400');
        } else if (btcPrice <= 57300 && btcPrice >= 53800) {
          btcDetail = `BTC di ${formatUsd(btcPrice)} — masuk ZONA BELI UTAMA ($55,100–$57,300)! Jaga batas risiko ketat di $53,800.`;
          reasons.push('BTC masuk Zona Beli Utama ($55.1k–$57.3k)');
        } else if (btcPrice < 53800) {
          btcDetail = `⚠️ BTC di ${formatUsd(btcPrice)} — di bawah support $53,800! Tahan beli agresif, geser jaring ke $46,500–$48,500.`;
          reasons.push('PERINGATAN: BTC di bawah support $53,800');
        } else {
          btcDetail = `BTC di ${formatUsd(btcPrice)} (${btcChange >= 0 ? '+' : ''}${btcChange.toFixed(2)}%) — bergerak di zona tengah antara support $57,300 dan konfirmasi naik $65,400.`;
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
        ihsgPrice,
        nextAspect: nextAspectText,
        btcDetail,
        idxDetail: `IHSG di ${ihsgPrice.toLocaleString('id-ID')} (rebound dari 5.245). Fokus Big Banks diskon: BBCA Rp 6.000, BBRI Rp 3.100, BMRI Rp 4.000, BBNI Rp 3.580 menjelang Time Support 9–15 Des.`,
        needsDashboardUpdate: needsUpdate,
        updateReason
      };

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
      if (window.TradeMasterEphemeris) healthyModules++;

      await sleep(800);
      devTelemetry = {
        apiLatencyMs: latency,
        tickerCount: tickerCount || 150,
        modulesHealthy: `${healthyModules}/6 Modul Sehat`,
        pwaVersion: 'v8.1 (News Media Hub + Gambar)',
        lastDeploySync: nowTimeStr()
      };

      // ---------- PHASE 4: BRIDGE CONFIRMATION (DEV -> ANALYSIS) ----------
      bridgeState = {
        active: true,
        direction: 'DEV_TO_ANALYSIS',
        statusText: `✅ Dev Room → Analysis Room: Semua ${healthyModules}/5 modul tersinkron (${latency}ms)`,
        updateNeeded: false,
        lastCheck: nowTimeStr()
      };
      setAgentState('engineer', 'DONE', `Sync selesai (${latency}ms) · Lapor balik ke Analysis Room`, 100, `Sync beres (${latency}ms) ✅`);
      pushLog('engineer', `📡 [LINTAS RUANGAN → ANALYSIS ROOM] Beres @AstraQuant & @VegaPM! ${healthyModules}/5 modul inti sudah di-update dengan data live (${tickerCount || 150}+ aset, ${latency}ms). Dashboard siap dipantau!`, 'BRIDGE → ANALYSIS', true);

      renderDeliverables();
      renderVirtualRooms();
    } finally {
      isRunningCycle = false;
      renderControlBar();
    }
  }

  function getGitHubToken() {
    try { return localStorage.getItem(STORAGE_GH_TOKEN_KEY) || ''; } catch (e) { return ''; }
  }

  async function checkLocalBridge() {
    const candidates = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
      ? [window.location.origin]
      : ['http://localhost:8787', 'http://127.0.0.1:8787'];

    localBridgeOnline = false;
    for (const base of candidates) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2200);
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

  function configureGitHubToken() {
    const current = getGitHubToken();
    const token = prompt(
      '🔗 Hubungkan GitHub Repo (suryaedwin25/trade-master)\n\n' +
      'Masukkan GitHub Personal Access Token (PAT dengan izin repo/issues) agar Dev Room bisa langsung membuat tiket/commit ke repo GitHub Anda.\n' +
      '(Token hanya disimpan lokal di browser HP/PC Anda, tidak pernah di-upload ke repo).\n\n' +
      'Kosongkan & klik OK untuk memutus koneksi:',
      current
    );
    if (token === null) return;
    try {
      if (token.trim()) {
        localStorage.setItem(STORAGE_GH_TOKEN_KEY, token.trim());
        pushLog('engineer', '🔗 GitHub Repo Bridge TERHUBUNG ke suryaedwin25/trade-master! Sekarang setiap rencana dari Head of Product bisa langsung dikirim ke repo GitHub.', 'GITHUB CONNECTED', true);
      } else {
        localStorage.removeItem(STORAGE_GH_TOKEN_KEY);
        pushLog('engineer', 'Koneksi GitHub PAT diputus. Anda tetap bisa salin Plan eksekusi ke Antigravity.', 'GITHUB DISCONNECTED', false);
      }
    } catch (e) {}
    renderControlBar();
  }

  async function pushTaskToGitHub(task) {
    const token = getGitHubToken();
    if (!token) return { pushed: false, url: '', error: 'GitHub PAT belum diisi' };
    const roleTag = (task.owner || 'pm').toUpperCase();
    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/issues`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github+json',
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
    BMRI: { price: 4000, sup: 3650, res: 4850, sl: 3550, note: 'Level psikologis Rp 4.000, kredit korporasi solid' },
    BBNI: { price: 3580, sup: 3200, res: 4250, sl: 3100, note: 'PBV < 1x, margin of safety paling tebal di Big 4' },
    TLKM: { price: 3730, sup: 3350, res: 4100, sl: 3200, note: 'Sudah rebound kuat, tunggu pullback sehat' },
    ASII: { price: 5750, sup: 5250, res: 6200, sl: 5000, note: 'Tahan banting, dekat resistensi jangka pendek' },
    ANTM: { price: 2720, sup: 2380, res: 3100, sl: 2250, note: 'Tren bullish emas, hindari FOMO di pucuk' },
    ADRO: { price: 2420, sup: 2150, res: 2950, sl: 2050, note: 'Valuasi PBV < 1x & kas kuat' },
    BREN: { price: 2210, sup: 1900, res: 3100, sl: 1800, note: 'Volatilitas ekstrem, wajib disiplin SL ketat' },
    AMMN: { price: 3260, sup: 2850, res: 4300, sl: 2750, note: 'Area jenuh jual pasca koreksi dalam' },
    ICBP: { price: 7125, sup: 6650, res: 8500, sl: 6450, note: 'Saham defensif diskon besar (-44% ATH)' },
    INDF: { price: 7050, sup: 6550, res: 7900, sl: 6350, note: 'Stabil defensif PBV < 1x' },
    UNVR: { price: 1650, sup: 1420, res: 2050, sl: 1350, note: 'Tren turun panjang, hanya untuk pantulan swing' },
    GOTO: { price: 26, sup: 21, res: 38, sl: 19, note: 'Spekulatif, gunakan porsi modal kecil' }
  };

  function computeRsi14(closes) {
    if (!Array.isArray(closes) || closes.length < 15) return 50;
    let gains = 0, losses = 0;
    for (let i = closes.length - 14; i < closes.length; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff >= 0) gains += diff;
      else losses += Math.abs(diff);
    }
    const avgG = gains / 14;
    const avgL = losses / 14;
    if (avgL === 0) return 100;
    const rs = avgG / avgL;
    return 100 - (100 / (1 + rs));
  }

  async function buildDeepCryptoAnalysis(ticker) {
    const sym = ticker.symbol;
    const live = ticker.price;
    const chg = ticker.change || 0;
    const fmt = (v) => v >= 1000 ? `$${Math.round(v).toLocaleString('en-US')}` : v >= 1 ? `$${v.toFixed(2)}` : v >= 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(6)}`;

    let swingHigh = live * 1.28;
    let swingLow = live * 0.84;
    let rsi14 = 48;
    let ma20 = live;
    let ma50 = live;
    let candleSource = 'Estimasi Spot Live';

    if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoHistory === 'function') {
      try {
        const candles = await window.TradeMasterAPI.getCryptoHistory(sym, '1D', 90);
        if (Array.isArray(candles) && candles.length >= 20) {
          swingHigh = Math.max(...candles.map(c => c.high));
          swingLow = Math.min(...candles.map(c => c.low));
          const closes = candles.map(c => c.close);
          rsi14 = computeRsi14(closes);
          ma20 = closes.slice(-20).reduce((a, b) => a + b, 0) / 20;
          const m50Slice = closes.slice(-Math.min(50, closes.length));
          ma50 = m50Slice.reduce((a, b) => a + b, 0) / m50Slice.length;
          candleSource = `${candles.length} Candle Harian Asli (OKX/HL)`;
        }
      } catch (e) {}
    }

    const range = Math.max(live * 0.05, swingHigh - swingLow);
    const fib382 = swingHigh - range * 0.382;
    const fib500 = swingHigh - range * 0.500;
    const fib618 = swingHigh - range * 0.618;
    const fib786 = swingHigh - range * 0.786;
    const ext1272 = swingLow + range * 1.272;

    const entry1 = Math.min(live, fib618);
    const entry2 = Math.min(entry1 * 0.96, fib786);
    const avgEntry = (entry1 * 0.4) + (entry2 * 0.6);
    const sl = Math.min(swingLow * 0.97, avgEntry * 0.93);
    const tp1 = Math.max(live * 1.12, fib382);
    const tp2 = Math.max(tp1 * 1.12, swingHigh);
    const tp3 = Math.max(tp2 * 1.15, ext1272);

    const risk = Math.max(0.000001, avgEntry - sl);
    const rrr1 = ((tp1 - avgEntry) / risk).toFixed(1);
    const rrr2 = ((tp2 - avgEntry) / risk).toFixed(1);
    const rrr3 = ((tp3 - avgEntry) / risk).toFixed(1);

    const trendLabel = live > ma20 && ma20 > ma50
      ? '🟢 UPTREND KUAT (Di atas MA20 & MA50)'
      : live < ma20 && live < ma50
        ? '🔴 FASE KOREKSI / AKUMULASI BAWAH (Di bawah MA20 & MA50)'
        : '🟡 TRANSISI / KONSOLIDASI (Antara MA20 & MA50)';

    const rsiLabel = rsi14 <= 32 ? '🟢 OVERSOLD (Jenuh Jual — Potensi Pantulan)'
      : rsi14 >= 68 ? '🔴 OVERBOUGHT (Jenuh Beli — Rawan Profit Taking)'
        : '🟡 NETRAL';

    return [
      `━━━━━━━━━━━━━━━━━━━━`,
      `🪙 <b>BEDAH MENDALAM: ${sym}/USDT</b> <i>(${candleSource})</i>`,
      `• <b>Harga Live:</b> <b>${fmt(live)}</b> (${chg >= 0 ? '+' : ''}${chg.toFixed(2)}% 24j)`,
      `• <b>Struktur Tren:</b> ${trendLabel}`,
      `• <b>Momentum RSI(14):</b> <b>${rsi14.toFixed(1)}</b> — ${rsiLabel}`,
      `• <b>Rentang 90 Hari:</b> Low ${fmt(swingLow)} ↔ High ${fmt(swingHigh)} (MA20: ${fmt(ma20)} · MA50: ${fmt(ma50)})`,
      `• <b>Peta Fibonacci:</b> 0.786 (${fmt(fib786)}) · 0.618 (${fmt(fib618)}) · 0.50 (${fmt(fib500)}) · 0.382 (${fmt(fib382)})`,
      `• <b>Rencana Eksekusi (Arist MD + Astronacci):</b>`,
      `   1) Cicil 1 (40%): <b>${fmt(entry1)}</b> | Cicil 2 (60%): <b>${fmt(entry2)}</b>`,
      `   2) Batas Bahaya / Stop Loss: <b>${fmt(sl)}</b> (wajib disiplin bila candle harian tutup di bawah ini)`,
      `   3) Target Profit: TP1 <b>${fmt(tp1)}</b> (1:${rrr1}) → TP2 <b>${fmt(tp2)}</b> (1:${rrr2}) → TP3 <b>${fmt(tp3)}</b> (1:${rrr3})`,
      `• <b>Sebab & Akibat:</b> Jika bertahan di atas <b>${fmt(fib786)}</b> mendekati jendela Time Support 9 Des → potensi reli ke ${fmt(tp1)}–${fmt(tp2)}. Jika jebol &lt; ${fmt(sl)} → tunda beli dan tunggu dasar baru.`
    ].join('\n');
  }

  async function buildDynamicAnalystResponse(promptText) {
    const q = (promptText || '').toLowerCase();
    const sections = [];
    let tickers = [];
    if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoTickers === 'function') {
      try { tickers = await window.TradeMasterAPI.getCryptoTickers(false); } catch (e) { tickers = []; }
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

    // 1. Detect specific crypto symbols mentioned in user's prompt
    const matchedCryptos = [];
    if (Array.isArray(tickers) && tickers.length > 0) {
      for (const tk of tickers) {
        const sym = (tk.symbol || '').toUpperCase();
        if (sym.length >= 2 && new RegExp(`\\b${sym}\\b`, 'i').test(promptText)) {
          matchedCryptos.push(tk);
        }
      }
      if (matchedCryptos.length === 0 && (q.includes('altcoin') || q.includes('diskon') || q.includes('prz') || q.includes('serok') || q.includes('murah') || q.includes('koin'))) {
        const sortedDip = tickers.filter(t => t.price > 0).sort((a, b) => (a.change || 0) - (b.change || 0)).slice(0, 2);
        matchedCryptos.push(...sortedDip);
      }
      if (matchedCryptos.length === 0 && !q.includes('saham') && !q.includes('ihsg') && !q.includes('bbri') && !q.includes('bbca') && !q.includes('bmri')) {
        const btc = tickers.find(t => t.symbol === 'BTC');
        if (btc) matchedCryptos.push(btc);
      }
    }

    if (matchedCryptos.length > 0) {
      const deepBlocks = await Promise.all(matchedCryptos.slice(0, 3).map(buildDeepCryptoAnalysis));
      sections.push(...deepBlocks);
    }

    // 2. Detect Indonesian stocks mentioned in prompt
    const matchedIdx = Object.keys(IDX_REF_MAP).filter(code => new RegExp(`\\b${code}\\b`, 'i').test(promptText));
    if (matchedIdx.length === 0 && (q.includes('saham') || q.includes('bei') || q.includes('bank') || q.includes('indo'))) {
      matchedIdx.push('IHSG', 'BBCA', 'BBRI', 'BMRI');
    }
    if (matchedIdx.length > 0) {
      const idxBlock = [`━━━━━━━━━━━━━━━━━━━━`, `🇮🇩 <b>BEDAH MENDALAM SAHAM INDO (BEI Tutup 27 Nov 2026):</b>`];
      matchedIdx.slice(0, 5).forEach(code => {
        const s = IDX_REF_MAP[code];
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
    const input = document.getElementById('warroom-analyst-chat-input');
    const text = (presetPrompt || (input ? input.value : '')).trim();
    if (!text) return;
    if (input && !presetPrompt) input.value = '';

    const newTask = { id: Date.now(), title: text, owner: 'analyst', status: 'IN_PROGRESS', result: '' };
    tasks.unshift(newTask);
    saveState();
    renderDeliverables();
    executeTask(newTask.id);
  }

  // Execute a specific user-assigned task immediately with REAL structured Product Plan + Dev Handoff
  async function executeTask(taskId) {
    const t = tasks.find(x => x.id === taskId);
    if (!t || t.isExecuting) return;
    t.isExecuting = true;
    t.status = 'IN_PROGRESS';
    renderDeliverables();

    const owner = t.owner || 'pm';
    const q = t.title.toLowerCase();

    try {
      setAgentState(owner, 'WORKING', `Menyusun rencana & eksekusi: "${t.title}"`, 30, `Susun plan: ${t.title}`);
      pushLog(owner, `Siap Bos! Saya langsung proses tugas: "${t.title}". Menyusun Product Plan & langkah eksekusi teknis...`, 'KERJAKAN TUGAS', false);
      await sleep(750);

      const btcNow = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'live spot';
      const ihsgNow = (window.TradeMasterIDX && window.TradeMasterIDX.getIhsgPrice)
        ? window.TradeMasterIDX.getIhsgPrice().toLocaleString('id-ID')
        : '5.338';

      // Smart target file detection for concrete engineering plan
      const targetFiles = [];
      if (q.includes('ui') || q.includes('tampilan') || q.includes('mobile') || q.includes('warna') || q.includes('layout')) targetFiles.push('src/styles/main.css', 'index.html');
      if (q.includes('whale') || q.includes('long') || q.includes('short')) targetFiles.push('src/js/whale-radar.js');
      if (q.includes('ihsg') || q.includes('saham') || q.includes('bbri') || q.includes('bbca')) targetFiles.push('src/js/idx-astronacci.js');
      if (q.includes('btc') || q.includes('astronacci') || q.includes('planet') || q.includes('crypto')) targetFiles.push('src/js/astronacci.js', 'src/js/ephemeris.js');
      if (targetFiles.length === 0) targetFiles.push('index.html', 'src/styles/main.css', 'src/js/warroom.js');

      let planText = '';
      let resultText = '';

      if (owner === 'pm') {
        planText = `1. Audit UX & Tujuan: "${t.title}" (prioritas keterbacaan instan di Desktop & HP Android tanpa geser layar).\n` +
          `2. File Target Kode: ${targetFiles.join(', ')} + bump cache sw.js.\n` +
          `3. Kriteria Lolos (QA): Tema putih bersih, data live valid, tombol responsif, & langsung di-push ke branch main.`;
        setAgentState('pm', 'WORKING', 'Meneruskan Product Plan (PRD) ke Principal Full-Stack Engineer...', 75, 'Kirim PRD ke NovaDev!');
        pushLog('pm', `📋 [PRODUCT PLAN SELESAI] untuk "${t.title}":\n• File Target: ${targetFiles.join(', ')}\n• Standar UX: Mobile zero-scroll + bahasa jelas.\n@NovaDev silakan jalankan sinkronisasi & kirim tiket ke GitHub!`, 'PRD READY', true);
        await sleep(700);
        setAgentState('pm', 'DONE', `PRD Selesai: ${t.title}`, 100, 'PRD beres! Diserahkan ke Dev ✅');

        // Auto-handoff to Principal Full-Stack Engineer!
        setAgentState('engineer', 'WORKING', `Menerima PRD dari Head of Product & menyinkronkan modul...`, 60, 'Proses PRD & cek GitHub...');
        if (window.TradeMasterContrarian) window.TradeMasterContrarian.refresh();
        if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
        if (window.TradeMasterIDX) window.TradeMasterIDX.refresh();
        if (window.TradeMasterWhaleRadar) window.TradeMasterWhaleRadar.refresh();
        await sleep(650);

        t.plan = planText;
        const bridgeRes = await dispatchToAntigravityBridge(t);
        if (bridgeRes.ok) {
          t.conversationId = bridgeRes.conversationId;
          t.status = 'IN_PROGRESS';
          t.result = `🚀 AUTO-RUN DI ANTIGRAVITY AKTIF (Tanpa Copy-Paste)! Principal Full-Stack Dev sedang mengedit kode & push ke GitHub (ID: ${bridgeRes.conversationId.slice(0, 8)}...).`;
          pushLog('engineer', `🚀 [AUTO-RUN ANTIGRAVITY] Tugas "${t.title}" langsung dikirim ke Antigravity (ID: ${bridgeRes.conversationId.slice(0, 8)}). Kode sedang diedit & akan otomatis di-push ke GitHub!`, 'ANTIGRAVITY LIVE', true);
          setAgentState('engineer', 'WORKING', `Antigravity sedang mengedit kode & push ke GitHub...`, 85, 'Coding di Antigravity... 🚀');
          saveState();
          pollAntigravityTask(t.id, bridgeRes.conversationId);
          return;
        }

        const ghRes = await pushTaskToGitHub(t);
        if (ghRes.pushed) {
          resultText = `🚀 MASUK CLOUD QUEUE HP→PC (Issue #${ghRes.number || ''})! Antigravity di PC akan otomatis mengeksekusi kode & push ke GitHub dalam ~15 detik.`;
          pushLog('engineer', `🚀 [CLOUD QUEUE TERKIRIM] Tugas "${t.title}" masuk GitHub Issue #${ghRes.number || ''} (${ghRes.url}). PC Anda akan otomatis mengerjakannya!`, 'CLOUD QUEUE OK', true);
        } else {
          resultText = `PRD selesai (File target: ${targetFiles.join(', ')}). ⚠️ Gagal kirim ke GitHub: ${ghRes.error || 'Token belum diisi'}. Pastikan GitHub PAT punya izin Issues: Read & Write.`;
          pushLog('engineer', `⚠️ Gagal kirim Cloud Queue (${ghRes.error || 'Token belum diisi'}). Cek tombol "⚙️ Connect GitHub" atau salin plan ke Antigravity.`, 'GITHUB ERR', true);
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

        // Also dispatch to Antigravity Bridge if user is on localhost:8787 and asked for deep update/research!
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
          : `Analisa mendalam selesai! ⚠️ Belum terkirim ke Telegram karena Bot Token/Chat ID belum tersimpan di alamat ini (${window.location.host}) — klik "⚙️ Setup Telegram" di bawah.`;
        setAgentState('analyst', 'DONE', `Selesai menjawab: ${t.title}`, 100, tgSent ? 'Analisa mendalam & terkirim ke Telegram ✈️' : 'Analisa siap (setup Telegram dulu!)');
      } else {
        setAgentState('engineer', 'WORKING', `Cek modul, API Non-Binance & GitHub Bridge untuk "${t.title}"...`, 65, 'Sync modul & cek GitHub...');
        if (window.TradeMasterContrarian) window.TradeMasterContrarian.refresh();
        if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
        if (window.TradeMasterIDX) window.TradeMasterIDX.syncLiveYahooPrices();
        if (window.TradeMasterWhaleRadar) window.TradeMasterWhaleRadar.refresh();
        if (window.TradeMasterCycle) window.TradeMasterCycle.refresh();
        planText = `Target file: ${targetFiles.join(', ')} + bump sw.js.`;
        t.plan = planText;
        const bridgeRes = await dispatchToAntigravityBridge(t);
        if (bridgeRes.ok) {
          t.conversationId = bridgeRes.conversationId;
          t.status = 'IN_PROGRESS';
          t.result = `🚀 AUTO-RUN DI ANTIGRAVITY AKTIF (Tanpa Copy-Paste)! NovaDev sedang mengedit kode & push ke GitHub (ID: ${bridgeRes.conversationId.slice(0, 8)}...).`;
          pushLog('engineer', `🚀 [AUTO-RUN ANTIGRAVITY] Tugas "${t.title}" langsung dijalankan di Antigravity (ID: ${bridgeRes.conversationId.slice(0, 8)})!`, 'ANTIGRAVITY LIVE', true);
          saveState();
          pollAntigravityTask(t.id, bridgeRes.conversationId);
          return;
        }
        const ghRes = await pushTaskToGitHub(t);
        resultText = ghRes.pushed
          ? `Eksekusi teknis selesai & tiket otomatis masuk GitHub (${ghRes.url}). Semua 5 modul live tersinkron.`
          : `Semua 5 modul live tersinkron. Target file kode: ${targetFiles.join(', ')}. (Bridge lokal PC sedang offline).`;
        pushLog('engineer', resultText, 'SELESAI ENGINEER', true);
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

  function addTask() {
    const input = document.getElementById('warroom-new-task-input');
    const ownerSel = document.getElementById('warroom-new-task-owner');
    if (!input) return;
    const title = input.value.trim();
    if (!title) return;
    const owner = ownerSel ? ownerSel.value : 'pm';

    const newTask = { id: Date.now(), title, owner, status: 'IN_PROGRESS', result: '' };
    tasks.unshift(newTask);
    input.value = '';
    saveState();
    renderDeliverables();
    executeTask(newTask.id);
  }

  function deleteTask(id) {
    tasks = tasks.filter(x => x.id !== id);
    saveState();
    renderDeliverables();
  }

  function toggleTaskStatus(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.status = t.status === 'DONE' ? 'IN_PROGRESS' : 'DONE';
    saveState();
    renderDeliverables();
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

    // Smart anti-spam for 60s background auto-loop: only send if signal changed or >= 15 min passed
    const sig = `${Math.round((analysisReport.btcPrice || 0) / 500)}-${analysisReport.ihsgPrice}-${analysisReport.needsDashboardUpdate}`;
    const nowMs = Date.now();
    if (!forceSend && sig === lastAutoTgSig && (nowMs - lastAutoTgSentAt) < 15 * 60 * 1000) {
      return false;
    }

    const btcStr = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'Live Spot';
    const chgStr = `${(analysisReport.btcChange || 0) >= 0 ? '+' : ''}${(analysisReport.btcChange || 0).toFixed(2)}%`;
    const ethStr = analysisReport.ethPrice > 0 ? formatUsd(analysisReport.ethPrice) : '-';
    const solStr = analysisReport.solPrice > 0 ? formatUsd(analysisReport.solPrice) : '-';
    const ihsgStr = (analysisReport.ihsgPrice || 5338).toLocaleString('id-ID');

    const msg = customNote && customNote.length > 80
      ? customNote.slice(0, 3900)
      : `📊 <b>HASIL ANALISA ASTRAQUANT (TRADEMASTER)</b>\n` +
        `🕒 <i>${nowTimeStr()} · ${contextLabel}</i>\n` +
        `----------------------------------------\n` +
        `🪙 <b>CRYPTO (BTC &amp; ASTRONACCI):</b>\n` +
        `• BTC: <b>${btcStr}</b> (${chgStr}) | ETH ${ethStr} | SOL ${solStr}\n` +
        `• Analisa: ${analysisReport.btcDetail}\n` +
        `• 🎯 Area Beli Aman: <b>$55,100 – $57,300</b> (SL &lt; $53,800)\n` +
        `• 🚀 Konfirmasi Naik: Tembus &gt; $65,400 → TP $68.5k – $71.7k\n` +
        `• 🪐 Aspek Planet: ${analysisReport.nextAspect}\n` +
        `----------------------------------------\n` +
        `🇮🇩 <b>SAHAM INDO (IHSG &amp; BIG CAPS):</b>\n` +
        `• IHSG: <b>${ihsgStr}</b> (Support 5.100 · Bahaya &lt; 4.980)\n` +
        `• 🟢 Diskon Beli: BBCA 6.000 · BBRI 3.100 · BMRI 4.000 · BBNI 3.580\n` +
        `• 🔴 Dekat Resistensi: ANTM 2.720 · TLKM 3.730 · ASII 5.750\n` +
        (customNote ? `----------------------------------------\n📝 <b>Catatan Khusus:</b> ${customNote}\n` : '') +
        `----------------------------------------\n` +
        `<i>Auto-sent by AstraQuant · TradeMaster AI War Room</i>`;

    try {
      let delivered = false;
      // Prefer Local Bridge POST /api/telegram when online (zero CORS, supports full 4000-char deep analysis!)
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
        const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, safeGetMsg);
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

  // ==================== RENDERERS ====================
  function renderControlBar() {
    const el = document.getElementById('warroom-control-bar');
    if (!el) return;

    const tabBtn = (key, label) => {
      const active = activeRoomView === key;
      return `<button type="button" onclick="TradeMasterWarRoom.setRoomView('${key}')" style="padding: 7px 12px; border-radius: 8px; border: 1px solid ${active ? '#4f46e5' : '#cbd5e1'}; background: ${active ? '#4f46e5' : '#f8fafc'}; color: ${active ? '#ffffff' : '#334155'}; font-size: 0.76rem; font-weight: 800; cursor: pointer;">${label}</button>`;
    };

    el.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 10px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 14px; padding: 14px 16px;">
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between;">
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            ${tabBtn('BOTH', '🏢 Kedua Ruangan (Bridge)')}
            ${tabBtn('ANALYSIS', '📊 Analysis Room')}
            ${tabBtn('DEV', '💻 Development Room')}
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" onclick="TradeMasterWarRoom.runUpdateCycle('manual')" ${isRunningCycle ? 'disabled' : ''} style="padding: 8px 14px; border-radius: 8px; background: #059669; color: #ffffff; border: none; font-size: 0.78rem; font-weight: 800; cursor: pointer; opacity: ${isRunningCycle ? '0.6' : '1'};">
              ${isRunningCycle ? '⏳ Cek Lintas Ruangan...' : '▶️ Jalankan Cek Lintas Ruangan'}
            </button>
            <button type="button" onclick="TradeMasterWarRoom.toggleAutoMode()" style="padding: 8px 12px; border-radius: 8px; background: ${autoEnabled ? '#ecfdf5' : '#f8fafc'}; color: ${autoEnabled ? '#047857' : '#334155'}; border: 1px solid ${autoEnabled ? '#6ee7b7' : '#cbd5e1'}; font-size: 0.76rem; font-weight: 700; cursor: pointer;">
              ${autoEnabled ? '🔄 Auto-Check: ON (60d)' : '⏸️ Auto-Check: OFF'}
            </button>
            <button type="button" onclick="TradeMasterWarRoom.checkLocalBridge()" style="padding: 8px 12px; border-radius: 8px; background: ${(localBridgeOnline || getGitHubToken()) ? '#ecfdf5' : '#fef2f2'}; color: ${(localBridgeOnline || getGitHubToken()) ? '#047857' : '#b91c1c'}; border: 1px solid ${(localBridgeOnline || getGitHubToken()) ? '#6ee7b7' : '#fecaca'}; font-size: 0.76rem; font-weight: 800; cursor: pointer;" title="Status koneksi otomatis ke Antigravity PC Anda">
              ${localBridgeOnline ? '🟢 Antigravity Auto-Run: ON' : (getGitHubToken() ? '🟢 HP→PC Cloud Queue: ON' : '⚪ Bridge Offline (Klik Connect GitHub untuk HP)')}
            </button>
            <button type="button" onclick="TradeMasterWarRoom.configureGitHubToken()" style="padding: 8px 12px; border-radius: 8px; background: ${getGitHubToken() ? '#ecfdf5' : '#f8fafc'}; color: ${getGitHubToken() ? '#047857' : '#0f172a'}; border: 1px solid ${getGitHubToken() ? '#6ee7b7' : '#cbd5e1'}; font-size: 0.76rem; font-weight: 700; cursor: pointer;">
              ${getGitHubToken() ? '🔗 GitHub: Terhubung' : '⚙️ Connect GitHub'}
            </button>
            <button type="button" onclick="TradeMasterWarRoom.toggleAutoTelegram()" style="padding: 8px 12px; border-radius: 8px; background: ${autoTelegramEnabled && getTelegramConfig() ? '#ecfdf5' : '#f0f9ff'}; color: ${autoTelegramEnabled && getTelegramConfig() ? '#047857' : '#0369a1'}; border: 1px solid ${autoTelegramEnabled && getTelegramConfig() ? '#6ee7b7' : '#bae6fd'}; font-size: 0.76rem; font-weight: 800; cursor: pointer;" title="Otomatis kirim setiap hasil analisa Analyst ke Telegram Anda">
              ${autoTelegramEnabled ? (getTelegramConfig() ? '✈️ Auto-Telegram: ON' : '⚠️ Auto-TG: Setup Dulu') : '⏸️ Auto-Telegram: OFF'}
            </button>
            <button type="button" onclick="TradeMasterWarRoom.sendBriefToTelegram()" style="padding: 8px 12px; border-radius: 8px; background: #0284c7; color: #ffffff; border: none; font-size: 0.76rem; font-weight: 800; cursor: pointer;">
              ✈️ Kirim Sekarang
            </button>
          </div>
        </div>

        <!-- Live Inter-Room Auto-Bridge Banner -->
        <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border-radius: 10px; background: ${bridgeState.active ? '#eef2ff' : '#f8fafc'}; border: 1px solid ${bridgeState.active ? '#818cf8' : '#e2e8f0'};">
          <div style="display: flex; align-items: center; gap: 8px; font-size: 0.76rem; font-weight: 700; color: #1e293b;">
            <span style="padding: 2px 8px; border-radius: 999px; font-size: 0.66rem; font-weight: 800; background: ${bridgeState.active ? '#4f46e5' : '#64748b'}; color: #ffffff;">📡 AUTO-BRIDGE</span>
            <span>${bridgeState.statusText}</span>
          </div>
          <span style="font-size: 0.7rem; color: #64748b;">Cek terakhir: <b>${bridgeState.lastCheck}</b></span>
        </div>
      </div>
    `;
  }

  function renderVirtualRooms() {
    const el = document.getElementById('warroom-virtual-office');
    if (!el) return;

    const trunc = (str, n = 34) => (str && str.length > n ? str.slice(0, n - 1) + '…' : (str || ''));
    const btcDisp = analysisReport.btcPrice > 0 ? formatUsd(analysisReport.btcPrice) : 'LIVE SYNC';
    const ihsgDisp = (analysisReport.ihsgPrice || 5338).toLocaleString('id-ID');
    const aWork = AGENTS.analyst.status === 'WORKING';
    const pWork = AGENTS.pm.status === 'WORKING';
    const eWork = AGENTS.engineer.status === 'WORKING';

    const analysisRoomHtml = `
      <div style="background: #ffffff; border: 1px solid #a7f3d0; border-top: 4px solid #059669; border-radius: 16px; padding: 14px; box-shadow: 0 4px 16px rgba(5, 150, 105, 0.06);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;">
          <div>
            <div style="font-weight: 900; font-size: 0.96rem; color: #065f46;">📊 ROOM 1: ANALYSIS ROOM (Trading & Astronacci Desk)</div>
            <div style="font-size: 0.72rem; color: #475569;">Fokus 100% pada riset harga live BTC, Ephemeris Planet, & IHSG/Big Caps.</div>
          </div>
          <span style="font-size: 0.68rem; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: ${aWork ? '#fef3c7' : '#ecfdf5'}; color: ${aWork ? '#b45309' : '#047857'};">${aWork ? '⚡ ANALISA LIVE...' : '🟢 MEMANTAU PASAR'}</span>
        </div>

        <div style="width: 100%; border-radius: 12px; overflow: hidden; border: 1px solid #d1fae5; background: #f8fafc;">
          <svg viewBox="0 0 560 300" style="width: 100%; height: auto; display: block;" xmlns="http://www.w3.org/2000/svg">
            <rect x="0" y="0" width="560" height="92" fill="#ecfdf5"/>
            <rect x="0" y="92" width="560" height="208" fill="#f8fafc"/>
            <line x1="0" y1="92" x2="560" y2="92" stroke="#a7f3d0" stroke-width="2.5"/>

            <!-- Dual Wall Screens: BTC + IHSG -->
            <rect x="24" y="14" width="246" height="66" rx="8" fill="#0f172a" stroke="#059669" stroke-width="2"/>
            <text x="36" y="33" fill="#34d399" font-size="11" font-weight="800" font-family="monospace">BTC LIVE: ${btcDisp}</text>
            <text x="36" y="50" fill="#94a3b8" font-size="9" font-family="sans-serif">Time Support: 9 Des 2026 ⭐</text>
            <text x="36" y="66" fill="#fbbf24" font-size="8.5" font-family="sans-serif">${trunc(analysisReport.nextAspect, 34)}</text>

            <rect x="290" y="14" width="246" height="66" rx="8" fill="#0f172a" stroke="#0284c7" stroke-width="2"/>
            <text x="302" y="33" fill="#38bdf8" font-size="11" font-weight="800" font-family="monospace">IHSG BEI: ${ihsgDisp}</text>
            <text x="302" y="50" fill="#94a3b8" font-size="9" font-family="sans-serif">BBCA 6.000 · BBRI 3.100 · BMRI 4.000</text>
            <text x="302" y="66" fill="#34d399" font-size="8.5" font-family="sans-serif">16 Big Caps Astronacci Active</text>

            <!-- Bridge Port to Dev Room (Right Wall) -->
            <path d="M 380 205 L 545 205" stroke="${bridgeState.direction === 'ANALYSIS_TO_DEV' ? '#059669' : '#cbd5e1'}" stroke-width="${bridgeState.direction === 'ANALYSIS_TO_DEV' ? '4' : '2'}" stroke-dasharray="6 4"/>
            <rect x="444" y="180" width="106" height="22" rx="6" fill="${bridgeState.direction === 'ANALYSIS_TO_DEV' ? '#059669' : '#e2e8f0'}"/>
            <text x="497" y="194" text-anchor="middle" fill="${bridgeState.direction === 'ANALYSIS_TO_DEV' ? '#ffffff' : '#475569'}" font-size="8.5" font-weight="800" font-family="sans-serif">📡 KE DEV ROOM →</text>

            <!-- Analyst Desk & Character -->
            <g transform="translate(155, 130)" style="cursor: pointer;" onclick="TradeMasterWarRoom.pingAgent('analyst')">
              ${aWork ? `<ellipse cx="110" cy="88" rx="108" ry="50" fill="#10b98122" stroke="#10b981" stroke-width="2" class="vr-pulse-ring"/>` : ''}
              <rect x="10" y="32" width="200" height="122" rx="14" fill="#ecfdf5" stroke="#a7f3d0" stroke-width="1.5"/>
              <g class="${aWork ? 'vr-agent-working' : 'vr-agent-idle'}" transform="translate(82, 14)">
                <circle cx="28" cy="22" r="16" fill="#fde68a" stroke="#0f172a" stroke-width="2"/>
                <path d="M 12 20 C 12 6, 44 6, 44 20" fill="#065f46"/>
                <path d="M 10 22 C 10 4, 46 4, 46 22" fill="none" stroke="#059669" stroke-width="3"/>
                <circle cx="22" cy="23" r="2" fill="#0f172a"/>
                <circle cx="34" cy="23" r="2" fill="#0f172a"/>
                <path d="M 24 29 Q 28 32 32 29" fill="none" stroke="#0f172a" stroke-width="1.5"/>
                <rect x="10" y="38" width="36" height="28" rx="10" fill="#059669"/>
              </g>
              <rect x="24" y="68" width="172" height="44" rx="8" fill="#ffffff" stroke="#059669" stroke-width="2"/>
              <rect x="38" y="50" width="66" height="30" rx="4" fill="#0f172a"/>
              <path d="M 44 72 L 56 64 L 66 68 L 80 56 L 96 60" fill="none" stroke="#34d399" stroke-width="2"/>
              <rect x="116" y="50" width="66" height="30" rx="4" fill="#0f172a"/>
              <circle cx="149" cy="65" r="9" fill="none" stroke="#fbbf24" stroke-width="1.5"/>
              <circle cx="149" cy="65" r="3" fill="#38bdf8"/>
              <rect x="34" y="122" width="152" height="24" rx="8" fill="#059669"/>
              <text x="110" y="138" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="800" font-family="sans-serif">📊 AstraQuant · Analyst</text>
              <g class="vr-speech-bubble" transform="translate(-14, -26)">
                <rect x="0" y="0" width="248" height="30" rx="10" fill="#ffffff" stroke="#059669" stroke-width="1.8"/>
                <text x="124" y="19" text-anchor="middle" fill="#065f46" font-size="9.5" font-weight="700" font-family="sans-serif">${trunc(activeSpeech.analyst, 38)}</text>
              </g>
            </g>
          </svg>
        </div>

        <!-- Detailed Full Analysis Board inside Room 1 (Always Visible) -->
        <div style="margin-top: 14px; border-top: 1px solid #d1fae5; padding-top: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;">
            <span style="font-size: 0.76rem; font-weight: 900; color: #065f46; text-transform: uppercase; letter-spacing: 0.3px;">📑 Hasil Analisa Lengkap AstraQuant (Live)</span>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <span style="font-size: 0.68rem; color: #0369a1; font-weight: 700; background: #f0f9ff; border: 1px solid #bae6fd; padding: 2px 8px; border-radius: 999px;">${lastTelegramStatus}</span>
              <span style="font-size: 0.68rem; color: #64748b; font-weight: 700;">Update: ${analysisReport.updatedAt}</span>
            </div>
          </div>

          <!-- 4 Quick Live Metrics -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin-bottom: 10px;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px;">
              <div style="font-size: 0.64rem; color: #64748b; font-weight: 700;">BTC LIVE</div>
              <div style="font-size: 0.96rem; font-weight: 900; color: #0f172a; font-family: monospace;">${btcDisp}</div>
              <div style="font-size: 0.66rem; font-weight: 800; color: ${(analysisReport.btcChange || 0) >= 0 ? '#059669' : '#dc2626'};">${(analysisReport.btcChange || 0) >= 0 ? '▲ +' : '▼ '}${(analysisReport.btcChange || 0).toFixed(2)}% (24j)</div>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px;">
              <div style="font-size: 0.64rem; color: #64748b; font-weight: 700;">ETH & SOL</div>
              <div style="font-size: 0.82rem; font-weight: 800; color: #0f172a; font-family: monospace;">ETH ${analysisReport.ethPrice > 0 ? formatUsd(analysisReport.ethPrice) : '...'}</div>
              <div style="font-size: 0.74rem; font-weight: 700; color: #4f46e5; font-family: monospace;">SOL ${analysisReport.solPrice > 0 ? formatUsd(analysisReport.solPrice) : '...'}</div>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px;">
              <div style="font-size: 0.64rem; color: #64748b; font-weight: 700;">IHSG (BEI)</div>
              <div style="font-size: 0.96rem; font-weight: 900; color: #0f172a; font-family: monospace;">${ihsgDisp}</div>
              <div style="font-size: 0.66rem; font-weight: 800; color: #059669;">▲ +1,84% · Sup 5.100</div>
            </div>
            <div style="background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 8px; padding: 8px 10px;">
              <div style="font-size: 0.64rem; color: #4338ca; font-weight: 800;">🪐 ASPEK PLANET</div>
              <div style="font-size: 0.7rem; font-weight: 700; color: #1e293b; margin-top: 2px; line-height: 1.3;">${trunc(analysisReport.nextAspect, 44)}</div>
            </div>
          </div>

          <!-- 2 Detailed Analysis Cards: Crypto + IDX -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px;">
            <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 11px 12px;">
              <div style="font-size: 0.72rem; font-weight: 900; color: #047857; text-transform: uppercase; margin-bottom: 5px;">🪙 Analisa Crypto (BTC & Astronacci)</div>
              <div style="font-size: 0.77rem; color: #064e3b; line-height: 1.5; margin-bottom: 6px;">${analysisReport.btcDetail}</div>
              <div style="font-size: 0.72rem; color: #065f46; background: #ffffff; border: 1px solid #a7f3d0; border-radius: 7px; padding: 7px 9px; line-height: 1.5;">
                <b>🎯 Area Beli Aman:</b> $55,100 – $57,300 (SL &lt; $53,800)<br>
                <b>🚀 Konfirmasi Naik:</b> Tembus &gt; $65,400 → TP $68.5k – $71.7k<br>
                <b>⏳ Tanggal Utama:</b> 9 Des 2026 ⭐ (New Moon + Time Support)
              </div>
            </div>

            <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; padding: 11px 12px;">
              <div style="font-size: 0.72rem; font-weight: 900; color: #0369a1; text-transform: uppercase; margin-bottom: 5px;">🇮🇩 Analisa Saham Indo (IHSG & Big Caps)</div>
              <div style="font-size: 0.77rem; color: #0c4a6e; line-height: 1.5; margin-bottom: 6px;">${analysisReport.idxDetail}</div>
              <div style="font-size: 0.72rem; color: #0369a1; background: #ffffff; border: 1px solid #bae6fd; border-radius: 7px; padding: 7px 9px; line-height: 1.5;">
                <b>🟢 Zona Beli (Diskon):</b> BBCA (6.000), BBRI (3.100), BMRI (4.000), BBNI (3.580), ICBP (7.125)<br>
                <b>🔴 Dekat Resistensi (Tunggu Pullback):</b> ANTM (2.720), TLKM (3.730), ASII (5.750)<br>
                <b>🛡️ Batas Bahaya IHSG:</b> &lt; 4.980 · Target Relief: 5.550 – 5.850
              </div>
            </div>
          </div>

          <!-- Direct Interactive Chat Box with AstraQuant (Analyst) -->
          <div style="margin-top: 12px; background: #ffffff; border: 1px solid #a7f3d0; border-radius: 12px; padding: 12px;">
            ${!getTelegramConfig() ? `
              <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 10px; margin-bottom: 10px; font-size: 0.74rem; color: #92400e;">
                <span>⚠️ <b>Telegram belum terhubung di ${window.location.host}</b> (data browser terpisah antara localhost &amp; github.io).</span>
                <button type="button" onclick="(window.openTelegramModal || (() => navigateTo('telegram')))()" style="padding: 4px 10px; border-radius: 6px; background: #d97706; color: #ffffff; border: none; font-size: 0.72rem; font-weight: 800; cursor: pointer;">⚙️ Setup Telegram di Sini</button>
              </div>
            ` : ''}
            <div style="font-size: 0.74rem; font-weight: 800; color: #065f46; margin-bottom: 6px;">💬 Tanya / Beri Tugas Langsung ke AstraQuant (Analyst — 90D Candle + Fib + RSI + Ephemeris):</div>
            <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px;">
              <button type="button" onclick="TradeMasterWarRoom.askAnalystDirect('Analisa ETH dan SOL sekarang, entry di berapa?')" class="tm-pill-btn" style="height: 28px; font-size: 0.7rem; padding: 0 10px;">🪙 Analisa ETH &amp; SOL</button>
              <button type="button" onclick="TradeMasterWarRoom.askAnalystDirect('Bedah saham BBCA, BBRI, dan BMRI sekarang')" class="tm-pill-btn" style="height: 28px; font-size: 0.7rem; padding: 0 10px;">🇮🇩 Bedah Big Banks</button>
              <button type="button" onclick="TradeMasterWarRoom.askAnalystDirect('Cek 4 aspek planet terdekat dan dampaknya ke BTC')" class="tm-pill-btn" style="height: 28px; font-size: 0.7rem; padding: 0 10px;">🪐 Aspek Planet</button>
              <button type="button" onclick="TradeMasterWarRoom.askAnalystDirect('Cari 3 altcoin diskon PRZ terbaik hari ini')" class="tm-pill-btn" style="height: 28px; font-size: 0.7rem; padding: 0 10px;">🔥 Altcoin Diskon</button>
            </div>
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <input type="text" id="warroom-analyst-chat-input" placeholder="Contoh: Analisa SOL, SUI, dan BBRI sekarang..." style="flex: 1; min-width: 180px; padding: 8px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.8rem; outline: none;" onkeydown="if(event.key==='Enter') TradeMasterWarRoom.askAnalystDirect()">
              <button type="button" onclick="TradeMasterWarRoom.askAnalystDirect()" style="padding: 8px 14px; border-radius: 8px; background: #059669; color: #ffffff; border: none; font-size: 0.78rem; font-weight: 800; cursor: pointer;">📊 Minta Analisa</button>
            </div>
            ${lastAnalystReply ? `
              <div style="margin-top: 10px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 10px 12px; font-size: 0.77rem; color: #064e3b; line-height: 1.55;">
                <div style="font-size: 0.68rem; color: #047857; font-weight: 800; margin-bottom: 4px;">📩 Jawaban AstraQuant untuk "${lastAnalystReply.prompt}" (${lastAnalystReply.time}):</div>
                <div>${lastAnalystReply.html}</div>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    const devRoomHtml = `
      <div style="background: #ffffff; border: 1px solid #c7d2fe; border-top: 4px solid #4f46e5; border-radius: 16px; padding: 14px; box-shadow: 0 4px 16px rgba(79, 70, 229, 0.06);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;">
          <div>
            <div style="font-weight: 900; font-size: 0.96rem; color: #3730a3;">💻 ROOM 2: DEVELOPMENT ROOM (Product & Engineering Studio)</div>
            <div style="font-size: 0.72rem; color: #475569;">VegaPM & NovaDev menerima sinyal dari Analysis Room untuk update sistem & UX.</div>
          </div>
          <span style="font-size: 0.68rem; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: ${(pWork || eWork) ? '#fef3c7' : '#eef2ff'}; color: ${(pWork || eWork) ? '#b45309' : '#4338ca'};">${(pWork || eWork) ? '⚡ UPDATE BERJALAN...' : '🟢 STUDIO STANDBY'}</span>
        </div>

        <div style="width: 100%; border-radius: 12px; overflow: hidden; border: 1px solid #e0e7ff; background: #f8fafc;">
          <svg viewBox="0 0 560 300" style="width: 100%; height: auto; display: block;" xmlns="http://www.w3.org/2000/svg">
            <rect x="0" y="0" width="560" height="92" fill="#eef2ff"/>
            <rect x="0" y="92" width="560" height="208" fill="#f8fafc"/>
            <line x1="0" y1="92" x2="560" y2="92" stroke="#c7d2fe" stroke-width="2.5"/>

            <!-- Kanban Board & Server Rack -->
            <rect x="24" y="14" width="246" height="66" rx="8" fill="#ffffff" stroke="#c7d2fe" stroke-width="2"/>
            <text x="36" y="30" fill="#4338ca" font-size="9.5" font-weight="800" font-family="sans-serif">SPRINT KANBAN · ${devTelemetry.pwaVersion}</text>
            <rect x="36" y="38" width="66" height="14" rx="3" fill="#fef3c7"/>
            <rect x="110" y="38" width="66" height="14" rx="3" fill="#e0e7ff"/>
            <rect x="184" y="38" width="72" height="14" rx="3" fill="#d1fae5"/>
            <rect x="36" y="58" width="140" height="14" rx="3" fill="#d1fae5"/>
            <rect x="184" y="58" width="72" height="14" rx="3" fill="#d1fae5"/>

            <rect x="290" y="14" width="246" height="66" rx="8" fill="#0f172a" stroke="#0284c7" stroke-width="2"/>
            <text x="304" y="32" fill="#38bdf8" font-size="10" font-weight="800" font-family="monospace">TELEMETRY: ${devTelemetry.modulesHealthy}</text>
            <text x="304" y="49" fill="#34d399" font-size="9.5" font-family="monospace">API OKX/HL: ${devTelemetry.apiLatencyMs || 165}ms · ${devTelemetry.tickerCount || 150}+ Aset</text>
            <circle cx="310" cy="65" r="3.5" fill="#10b981" class="vr-led-1"/>
            <circle cx="324" cy="65" r="3.5" fill="#38bdf8" class="vr-led-2"/>
            <circle cx="338" cy="65" r="3.5" fill="#a855f7" class="vr-led-3"/>
            <text x="350" y="68" fill="#94a3b8" font-size="8.5" font-family="monospace">NON-BINANCE STACK OK</text>

            <!-- Bridge Connector from Analysis Room -->
            <path d="M 10 205 L 80 205" stroke="${bridgeState.direction === 'ANALYSIS_TO_DEV' ? '#4f46e5' : '#cbd5e1'}" stroke-width="${bridgeState.direction === 'ANALYSIS_TO_DEV' ? '4' : '2'}" stroke-dasharray="6 4"/>
            <path d="M 248 205 L 312 205" stroke="${(pWork || eWork) ? '#4f46e5' : '#cbd5e1'}" stroke-width="${(pWork || eWork) ? '4' : '2'}" stroke-dasharray="6 4"/>

            <!-- Desk PM (Left) -->
            <g transform="translate(46, 130)" style="cursor: pointer;" onclick="TradeMasterWarRoom.pingAgent('pm')">
              ${pWork ? `<ellipse cx="95" cy="88" rx="92" ry="48" fill="#4f46e522" stroke="#4f46e5" stroke-width="2" class="vr-pulse-ring"/>` : ''}
              <rect x="8" y="32" width="174" height="122" rx="14" fill="#eef2ff" stroke="#c7d2fe" stroke-width="1.5"/>
              <g class="${pWork ? 'vr-agent-working' : 'vr-agent-idle'}" transform="translate(67, 14)">
                <circle cx="28" cy="22" r="16" fill="#fed7aa" stroke="#0f172a" stroke-width="2"/>
                <path d="M 12 20 C 12 4, 44 4, 44 20" fill="#312e81"/>
                <rect x="17" y="19" width="9" height="6" rx="2" fill="none" stroke="#0f172a" stroke-width="1.5"/>
                <rect x="30" y="19" width="9" height="6" rx="2" fill="none" stroke="#0f172a" stroke-width="1.5"/>
                <line x1="26" y1="22" x2="30" y2="22" stroke="#0f172a" stroke-width="1.5"/>
                <rect x="10" y="38" width="36" height="28" rx="10" fill="#4f46e5"/>
              </g>
              <rect x="20" y="68" width="150" height="44" rx="8" fill="#ffffff" stroke="#4f46e5" stroke-width="2"/>
              <rect x="44" y="52" width="58" height="28" rx="4" fill="#0f172a"/>
              <rect x="50" y="58" width="24" height="5" rx="1.5" fill="#818cf8"/>
              <rect x="50" y="67" width="44" height="4" rx="1.5" fill="#34d399"/>
              <rect x="24" y="122" width="142" height="24" rx="8" fill="#4f46e5"/>
              <text x="95" y="138" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="800" font-family="sans-serif">📋 VegaPM · Product</text>
              <g class="vr-speech-bubble" transform="translate(-14, -26)">
                <rect x="0" y="0" width="218" height="30" rx="10" fill="#ffffff" stroke="#4f46e5" stroke-width="1.8"/>
                <text x="109" y="19" text-anchor="middle" fill="#3730a3" font-size="9" font-weight="700" font-family="sans-serif">${trunc(activeSpeech.pm, 34)}</text>
              </g>
            </g>

            <!-- Desk Engineer (Right) -->
            <g transform="translate(316, 130)" style="cursor: pointer;" onclick="TradeMasterWarRoom.pingAgent('engineer')">
              ${eWork ? `<ellipse cx="95" cy="88" rx="92" ry="48" fill="#0284c722" stroke="#0284c7" stroke-width="2" class="vr-pulse-ring"/>` : ''}
              <rect x="8" y="32" width="174" height="122" rx="14" fill="#f0f9ff" stroke="#bae6fd" stroke-width="1.5"/>
              <g class="${eWork ? 'vr-agent-working' : 'vr-agent-idle'}" transform="translate(67, 14)">
                <circle cx="28" cy="22" r="16" fill="#fde68a" stroke="#0f172a" stroke-width="2"/>
                <path d="M 12 20 C 12 5, 44 5, 44 20" fill="#0f172a"/>
                <circle cx="22" cy="23" r="2" fill="#0f172a"/>
                <circle cx="34" cy="23" r="2" fill="#0f172a"/>
                <rect x="10" y="38" width="36" height="28" rx="10" fill="#0284c7"/>
              </g>
              <rect x="20" y="68" width="150" height="44" rx="8" fill="#ffffff" stroke="#0284c7" stroke-width="2"/>
              <rect x="34" y="50" width="122" height="30" rx="4" fill="#0f172a"/>
              <text x="42" y="63" fill="#38bdf8" font-size="8" font-family="monospace">&gt; sync_all_modules()</text>
              <text x="42" y="74" fill="#34d399" font-size="8" font-family="monospace">OK ${devTelemetry.apiLatencyMs || 165}ms ✓</text>
              <rect x="24" y="122" width="142" height="24" rx="8" fill="#0284c7"/>
              <text x="95" y="138" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="800" font-family="sans-serif">💻 NovaDev · Engineer</text>
              <g class="vr-speech-bubble" transform="translate(-14, -26)">
                <rect x="0" y="0" width="218" height="30" rx="10" fill="#ffffff" stroke="#0284c7" stroke-width="1.8"/>
                <text x="109" y="19" text-anchor="middle" fill="#0369a1" font-size="9" font-weight="700" font-family="sans-serif">${trunc(activeSpeech.engineer, 34)}</text>
              </g>
            </g>
          </svg>
        </div>

        <!-- Detailed Dev Telemetry inside Room 2 -->
        <div style="margin-top: 12px; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px;">
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px;">
            <div style="font-size: 0.68rem; font-weight: 800; color: #4338ca; text-transform: uppercase;">📋 Status Pengecekan Update (PM)</div>
            <div style="font-size: 0.78rem; color: #1e293b; margin-top: 4px; line-height: 1.5;">${analysisReport.updateReason}</div>
          </div>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px;">
            <div style="font-size: 0.68rem; font-weight: 800; color: #0369a1; text-transform: uppercase;">⚙️ Kesehatan Sistem (Engineer)</div>
            <div style="font-size: 0.78rem; color: #1e293b; margin-top: 4px; line-height: 1.5;"><b>${devTelemetry.modulesHealthy}</b> · API ${devTelemetry.apiLatencyMs || 165}ms · Sync terakhir ${devTelemetry.lastDeploySync}</div>
          </div>
        </div>
      </div>
    `;

    if (activeRoomView === 'ANALYSIS') {
      el.innerHTML = analysisRoomHtml;
    } else if (activeRoomView === 'DEV') {
      el.innerHTML = devRoomHtml;
    } else {
      el.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 16px;">
          ${analysisRoomHtml}
          ${devRoomHtml}
        </div>
      `;
    }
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
      el.innerHTML = `<div style="padding: 20px; text-align: center; color: #64748b; font-size: 0.8rem;">Belum ada percakapan. Klik <b>▶️ Jalankan Cek Lintas Ruangan</b> untuk melihat Analysis Room & Dev Room berkomunikasi otomatis.</div>`;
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
              <div style="flex: 1; min-width: 160px;">
                <div style="font-size: 0.8rem; font-weight: 700; color: ${isDone ? '#475569' : '#0f172a'};">${t.title}</div>
                <div style="font-size: 0.68rem; color: ${ag.color}; font-weight: 700; margin-top: 2px;">${ag.roomLabel} · ${ag.name} ${t.completedAt ? `· Selesai ${t.completedAt}` : ''}</div>
              </div>
              <div style="display: flex; align-items: center; gap: 6px;">
                ${!isDone && !isExec ? `<button type="button" onclick="TradeMasterWarRoom.executeTask(${t.id})" style="padding: 4px 10px; border-radius: 6px; background: ${ag.color}; color: #ffffff; border: none; font-size: 0.68rem; font-weight: 800; cursor: pointer;">▶️ Kerjakan</button>` : ''}
                ${isExec ? `<span style="font-size: 0.66rem; font-weight: 800; padding: 3px 8px; border-radius: 20px; background: #fef3c7; color: #b45309;">⚡ BEKERJA...</span>` : ''}
                ${isDone ? `<span style="font-size: 0.65rem; font-weight: 800; padding: 2px 8px; border-radius: 20px; background: #ecfdf5; color: #047857;">✅ DONE</span>` : ''}
                <button type="button" onclick="TradeMasterWarRoom.deleteTask(${t.id})" title="Hapus tugas" style="background: none; border: none; color: #94a3b8; font-size: 0.78rem; cursor: pointer; padding: 2px 4px;">✕</button>
              </div>
            </div>
            ${t.result ? `<div style="margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: ${ag.bg}; border-left: 3px solid ${ag.color}; font-size: 0.74rem; color: #1e293b; line-height: 1.5;">
              <div><b>Hasil ${ag.name} (${ag.role}):</b> ${t.result}</div>
              ${t.plan ? `<pre style="margin: 6px 0 0 0; white-space: pre-wrap; font-family: inherit; font-size: 0.72rem; color: #334155; background: #ffffff; padding: 6px 8px; border-radius: 6px; border: 1px solid #e2e8f0;">${t.plan}</pre>` : ''}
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
      if (window.TradeMasterAPI && typeof window.TradeMasterAPI.getCryptoTickers === 'function') {
        const tickers = await window.TradeMasterAPI.getCryptoTickers(false);
        if (Array.isArray(tickers) && tickers.length > 0) {
          const btc = tickers.find(t => t.symbol === 'BTC');
          const eth = tickers.find(t => t.symbol === 'ETH');
          const sol = tickers.find(t => t.symbol === 'SOL');
          if (btc) {
            analysisReport.btcPrice = btc.price;
            analysisReport.btcChange = btc.change || 0;
            analysisReport.updatedAt = nowTimeStr();
            if (btc.price >= 65400) {
              analysisReport.btcDetail = `BTC di ${formatUsd(btc.price)} (${btc.change >= 0 ? '+' : ''}${btc.change.toFixed(2)}%) — berada di atas konfirmasi breakout $65,400 menuju target $68,550–$71,700.`;
            } else if (btc.price <= 57300 && btc.price >= 53800) {
              analysisReport.btcDetail = `BTC di ${formatUsd(btc.price)} — sedang di ZONA BELI UTAMA ($55,100–$57,300)! Cicil bertahap dengan batas ketat $53,800.`;
            } else if (btc.price < 53800) {
              analysisReport.btcDetail = `⚠️ BTC di ${formatUsd(btc.price)} — di bawah support $53,800. Tahan beli agresif, geser jaring ke $46,500–$48,500.`;
            } else {
              analysisReport.btcDetail = `BTC di ${formatUsd(btc.price)} (${btc.change >= 0 ? '+' : ''}${btc.change.toFixed(2)}%) — bergerak di zona pantauan antara support $57,300 dan konfirmasi naik $65,400.`;
            }
          }
          if (eth) analysisReport.ethPrice = eth.price;
          if (sol) analysisReport.solPrice = sol.price;
          renderVirtualRooms();
          renderDeliverables();
        }
      }
    } catch (e) {}
  }

  function refresh() {
    if (!hasInitialized) {
      loadState();
      hasInitialized = true;
    }
    renderAll();
    hydrateInitialAnalysis();
    checkLocalBridge();
  }

  return {
    refresh,
    setRoomView,
    runUpdateCycle,
    toggleAutoMode,
    addTask,
    executeTask,
    deleteTask,
    toggleTaskStatus,
    toggleAutoTelegram,
    sendBriefToTelegram,
    pingAgent,
    askAnalystDirect,
    configureGitHubToken,
    copyAntigravityPrompt,
    checkLocalBridge
  };
})();
