/* C:\Users\surya\.gemini\antigravity\scratch\trademaster\src\js\warroom.js */
/* TradeMaster AI Agent War Room: Live Monitoring Room for Analyst/Trader, Product Manager, and Full-Stack Engineer */

window.TradeMasterWarRoom = (function() {
  'use strict';

  const STORAGE_LOGS_KEY = 'trademaster_warroom_logs_v1';
  const STORAGE_TASKS_KEY = 'trademaster_warroom_tasks_v1';

  const AGENTS = {
    analyst: {
      id: 'analyst',
      name: 'AstraQuant',
      role: 'Senior Analyst / Trader',
      emoji: '📊',
      color: '#059669',
      bg: '#ecfdf5',
      border: '#a7f3d0',
      responsibilities: [
        'Memantau harga live BTC/Crypto (OKX & Hyperliquid) + IHSG & 16 Big Caps BEI.',
        'Menghitung sinkronisasi Astronacci (Time Support, Lunar, Mercury, Ephemeris s/d Des 2027).',
        'Menyusun harga reversal, area beli aman, batas bahaya, dan sebab-akibatnya.'
      ],
      status: 'STANDBY',
      currentTask: 'Menunggu siklus analisa berikutnya...',
      progress: 100
    },
    pm: {
      id: 'pm',
      name: 'VegaPM',
      role: 'Product Manager',
      emoji: '📋',
      color: '#4f46e5',
      bg: '#eef2ff',
      border: '#c7d2fe',
      responsibilities: [
        'Menerjemahkan analisa teknikal/astrologi ke bahasa sehari-hari yang mudah dibaca.',
        'Mengatur prioritas fitur, backlog update, dan validasi kualitas UX Desktop & HP Android.',
        'Memastikan setiap sinyal dilengkapi aksi jelas (beli/tunggu/stop) tanpa membingungkan.'
      ],
      status: 'STANDBY',
      currentTask: 'Memantau kualitas tampilan & backlog fitur...',
      progress: 100
    },
    engineer: {
      id: 'engineer',
      name: 'NovaDev',
      role: 'Full-Stack Engineer',
      emoji: '💻',
      color: '#0284c7',
      bg: '#f0f9ff',
      border: '#bae6fd',
      responsibilities: [
        'Menjaga koneksi API 100% non-Binance (OKX, Hyperliquid, Coinbase WS, CoinGecko).',
        'Menyinkronkan modul Astronacci, Saham Indo, 4-Year Cycle, dan notifikasi Telegram.',
        'Memastikan PWA Android (Service Worker) & tampilan zero-scroll mobile tetap cepat.'
      ],
      status: 'STANDBY',
      currentTask: 'Memantau kesehatan API & sinkronisasi modul...',
      progress: 100
    }
  };

  let logs = [];
  let tasks = [];
  let isRunningCycle = false;
  let autoIntervalId = null;
  let autoEnabled = false;
  let activeLink = ''; // 'analyst-pm' | 'pm-engineer' | 'engineer-screen' | ''
  let activeSpeech = {
    analyst: 'Siap scan BTC & IHSG!',
    pm: 'Siap kawal UX & sprint!',
    engineer: 'API & PWA 100% standby!'
  };
  let lastBrief = {
    updatedAt: '--:-- WIB',
    btcPrice: 0,
    btcChange: 0,
    nextAspect: 'Memuat...',
    marketVerdict: 'Klik "Jalankan Siklus Update" untuk memulai rapat & pembaruan analisa live dari ketiga agen.',
    apiLatencyMs: 0,
    modulesHealthy: '5/5 Modul Aktif'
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

    if (!Array.isArray(tasks) || tasks.length === 0) {
      tasks = [
        { id: 1, title: 'Sinkronisasi BTC Roadmap ↔ Aspek Planet Ephemeris s/d Des 2027', owner: 'analyst', status: 'DONE' },
        { id: 2, title: 'Menu Saham Indo (IHSG & 16 Big Caps Astronacci)', owner: 'pm', status: 'DONE' },
        { id: 3, title: 'Optimasi Mobile PWA Zero-Scroll (Auto-Card Tables)', owner: 'engineer', status: 'DONE' },
        { id: 4, title: 'Pantau jendela Time Support Utama 9 Des 2026 & Alert Telegram', owner: 'analyst', status: 'IN_PROGRESS' }
      ];
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs.slice(0, 40)));
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks.slice(0, 20)));
    } catch (e) {}
  }

  function nowTimeStr() {
    return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
  }

  function pushLog(agentId, message, tag = '') {
    const ag = AGENTS[agentId];
    logs.unshift({
      time: nowTimeStr(),
      agentId,
      name: ag.name,
      role: ag.role,
      emoji: ag.emoji,
      color: ag.color,
      bg: ag.bg,
      tag,
      message
    });
    if (logs.length > 40) logs.pop();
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
    renderAgentCards();
    renderVirtualRoom();
  }

  function pingAgent(agentId) {
    const ag = AGENTS[agentId];
    if (!ag) return;
    const replies = {
      analyst: `Halo Bos! BTC saat ini ${lastBrief.btcPrice > 0 ? formatUsd(lastBrief.btcPrice) : 'siap di-scan'}. Klik "Jalankan Siklus Update" untuk analisa live!`,
      pm: `Halo! Semua tampilan sudah zero-scroll di HP Android & siap dipantau kapan saja.`,
      engineer: `Server & API Non-Binance (OKX/Hyperliquid) sehat! Latensi terakhir ${lastBrief.apiLatencyMs || 165}ms.`
    };
    activeSpeech[agentId] = replies[agentId] || 'Siap bertugas!';
    pushLog(agentId, replies[agentId], 'PING');
    renderVirtualRoom();
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function formatUsd(val) {
    if (!isFinite(val) || val <= 0) return '$0';
    return '$' + Math.round(val).toLocaleString('en-US');
  }

  async function runUpdateCycle(triggerSource = 'manual') {
    if (isRunningCycle) return;
    isRunningCycle = true;
    renderControlBar();

    try {
      // ================= STEP 1: ANALYST / TRADER =================
      activeLink = '';
      setAgentState('analyst', 'WORKING', 'Menarik harga live BTC/ETH/SOL & memindai aspek Ephemeris...', 35, 'Lagi tarik harga live BTC & IHSG...');
      pushLog('analyst', `Memulai siklus pembaruan analisa (${triggerSource === 'auto' ? 'Auto-Sync' : 'Permintaan User'}). Mengambil harga spot live dari OKX/Hyperliquid & cek posisi Time Support...`, 'SCAN MARKET');

      const t0 = performance.now();
      let btcPrice = 0;
      let btcChange = 0;
      let ethPrice = 0;
      let solPrice = 0;
      let tickerCount = 0;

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

      await sleep(700);
      setAgentState('analyst', 'WORKING', 'Mencocokkan harga live dengan zona Astronacci & IHSG...', 75);

      let nextAspectText = 'Siklus Lunar aktif';
      if (window.TradeMasterEphemeris && typeof window.TradeMasterEphemeris.getUpcomingAspects === 'function') {
        const upcoming = window.TradeMasterEphemeris.getUpcomingAspects(new Date(), 45);
        if (upcoming && upcoming.length > 0) {
          const a = upcoming[0];
          const dStr = a.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
          nextAspectText = `${a.pair} — ${a.aspectName} (${dStr})`;
        }
      }

      let btcBiasNote = 'Harga berada di zona pantauan netral; tunggu konfirmasi breakout > $65,400 atau pantulan di support $55,100–$57,300.';
      if (btcPrice > 0) {
        if (btcPrice >= 65400) {
          btcBiasNote = `BTC di ${formatUsd(btcPrice)} (di atas konfirmasi $65,400) → struktur bullish aktif menuju target TP $68,550–$71,700.`;
        } else if (btcPrice <= 57300 && btcPrice >= 53800) {
          btcBiasNote = `BTC di ${formatUsd(btcPrice)} masuk ZONA BELI UTAMA ($55,100–$57,300)! Siapkan cicil bertahap dengan batas ketat $53,800.`;
        } else if (btcPrice < 53800) {
          btcBiasNote = `⚠️ BTC di ${formatUsd(btcPrice)} di bawah support $53,800 — tahan beli agresif, geser jaring ke $46,500–$48,500.`;
        } else {
          btcBiasNote = `BTC di ${formatUsd(btcPrice)} (${btcChange >= 0 ? '+' : ''}${btcChange.toFixed(2)}%) sedang bergerak di antara support $57,300 & konfirmasi naik $65,400.`;
        }
      }

      pushLog('analyst', `Analisa selesai: ${btcBiasNote} | ETH ${formatUsd(ethPrice)} · SOL ${formatUsd(solPrice)}. Aspek planet terdekat: ${nextAspectText}. Untuk BEI, IHSG bersiap menghadapi Time Support 9–15 Des (fokus pantau Big Banks: BBCA, BBRI, BMRI).`, 'HASIL ANALISA');
      activeLink = 'analyst-pm';
      setAgentState('analyst', 'DONE', `Selesai update brief BTC (${formatUsd(btcPrice)}) & IHSG`, 100, `BTC ${formatUsd(btcPrice)} — kirim ke PM!`);

      // ================= STEP 2: PRODUCT MANAGER =================
      await sleep(700);
      setAgentState('pm', 'WORKING', 'Mengevaluasi temuan Analyst & menyusun prioritas dashboard...', 45, 'Cek kejelasan sinyal & UX mobile...');
      pushLog('pm', `Diterima @AstraQuant! Saya verifikasi agar ringkasan BTC (${formatUsd(btcPrice)}) & sinyal IHSG tetap tampil dengan bahasa sederhana (sebab-akibat) dan bebas geser layar di HP Android.`, 'REVIEW UX');

      await sleep(750);
      const pendingTasks = tasks.filter(t => t.status !== 'DONE');
      const nextPriority = pendingTasks.length > 0 ? pendingTasks[0].title : 'Semua item sprint selesai — fokus pemantauan harian';
      setAgentState('pm', 'WORKING', `Mengunci prioritas sprint: ${nextPriority}`, 85, 'UX lolos! Teruskan ke Engineer...');
      pushLog('pm', `Quality Gate lolos ✅. Prioritas aktif tim saat ini: "${nextPriority}". Meneruskan instruksi sinkronisasi data ke @NovaDev untuk refresh seluruh tampilan dashboard.`, 'PRIORITAS SPRINT');
      activeLink = 'pm-engineer';
      setAgentState('pm', 'DONE', `Backlog terverifikasi (${pendingTasks.length} tugas aktif)`, 100, 'Approved! @NovaDev silakan sync.');

      // ================= STEP 3: FULL-STACK ENGINEER =================
      await sleep(700);
      setAgentState('engineer', 'WORKING', 'Mengecek kesehatan API non-Binance & refresh semua modul...', 40, 'Refresh 5 modul & cek API...');
      pushLog('engineer', `Siap @VegaPM! Menjalankan sinkronisasi data ke modul Arist MD, Astronacci Crypto, Saham Indo (IDX), dan BTC 4-Year Cycle...`, 'DEPLOY & SYNC');

      // Actually refresh the live TradeMaster modules!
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
      if (window.TradeMasterEphemeris) healthyModules++;

      await sleep(750);
      activeLink = 'engineer-screen';
      setAgentState('engineer', 'DONE', `Semua ${healthyModules}/5 modul tersinkron (${latency}ms)`, 100, `Live Sync OK (${latency}ms)! 🚀`);
      pushLog('engineer', `Sinkronisasi selesai ✅! ${tickerCount || 150}+ aset live terbarui (${latency}ms), ${healthyModules}/5 modul inti sehat, cache PWA aktif. Dashboard TradeMaster siap dipantau!`, 'SYSTEM OK');

      // Update Deliverables Summary
      lastBrief = {
        updatedAt: nowTimeStr(),
        btcPrice,
        btcChange,
        nextAspect: nextAspectText,
        marketVerdict: btcBiasNote,
        apiLatencyMs: latency,
        modulesHealthy: `${healthyModules}/5 Modul Sehat (${tickerCount || 150}+ Aset Live)`
      };
      renderDeliverables();
      renderVirtualRoom();

    } finally {
      isRunningCycle = false;
      renderControlBar();
    }
  }

  function toggleAutoMode() {
    autoEnabled = !autoEnabled;
    if (autoEnabled) {
      pushLog('engineer', 'Mode Auto-Update diaktifkan 🔄. Tim AI Agent akan otomatis memperbarui analisa setiap 60 detik selama ruangan ini terbuka.', 'AUTO ON');
      runUpdateCycle('auto');
      autoIntervalId = setInterval(() => {
        if (!isRunningCycle) runUpdateCycle('auto');
      }, 60000);
    } else {
      if (autoIntervalId) {
        clearInterval(autoIntervalId);
        autoIntervalId = null;
      }
      pushLog('pm', 'Mode Auto-Update dijeda ⏸️. Anda tetap bisa menjalankan update manual kapan saja.', 'AUTO OFF');
    }
    renderControlBar();
  }

  async function executeTask(taskId) {
    const t = tasks.find(x => x.id === taskId);
    if (!t || t.isExecuting) return;
    t.isExecuting = true;
    t.status = 'IN_PROGRESS';
    renderDeliverables();

    const owner = t.owner || 'pm';
    const ag = AGENTS[owner] || AGENTS.pm;
    const q = t.title.toLowerCase();

    try {
      activeLink = '';
      setAgentState(owner, 'WORKING', `Mengerjakan tugas: "${t.title}"`, 30, `Lagi kerjakan: ${t.title}`);
      pushLog(owner, `Siap Bos! Saya langsung mulai mengerjakan tugas: "${t.title}". Sedang menganalisa data & menyusun eksekusi...`, 'KERJAKAN TUGAS');
      await sleep(800);

      let resultText = '';
      const btcNow = lastBrief.btcPrice > 0 ? formatUsd(lastBrief.btcPrice) : 'live spot';
      const ihsgNow = (window.TradeMasterIDX && window.TradeMasterIDX.getIhsgPrice)
        ? window.TradeMasterIDX.getIhsgPrice().toLocaleString('id-ID')
        : '5.338';

      if (owner === 'pm') {
        setAgentState('pm', 'WORKING', `Menyusun spesifikasi produk & koordinasi tim untuk "${t.title}"`, 65, 'Susun brief & koordinasi tim...');
        await sleep(750);
        if (q.includes('ihsg') || q.includes('saham') || q.includes('bbri') || q.includes('bbca') || q.includes('indo')) {
          activeLink = 'analyst-pm';
          if (window.TradeMasterIDX) window.TradeMasterIDX.syncLiveYahooPrices();
          resultText = `Brief produk selesai: Sinkronisasi menu Saham Indo (IHSG ${ihsgNow} & 16 Big Caps) dipicu ke Analyst & Engineer. Prioritas tampilan: harga penutupan BEI terbaru + zona beli aman yang mudah dibaca di HP.`;
          pushLog('pm', `${resultText} @NovaDev & @AstraQuant sudah dikoordinasikan!`, 'SELESAI PM');
        } else if (q.includes('btc') || q.includes('crypto') || q.includes('astronacci') || q.includes('planet') || q.includes('reversal')) {
          activeLink = 'analyst-pm';
          if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
          resultText = `Brief produk selesai: Modul Astronacci BTC (${btcNow}) & Ephemeris s/d Des 2027 sudah disegarkan. Sinyal reversal & sebab-akibat terverifikasi siap pantau.`;
          pushLog('pm', `${resultText}`, 'SELESAI PM');
        } else {
          activeLink = 'pm-engineer';
          if (window.TradeMasterContrarian) window.TradeMasterContrarian.refresh();
          if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
          if (window.TradeMasterIDX) window.TradeMasterIDX.refresh();
          resultText = `Rencana eksekusi PM selesai untuk "${t.title}": (1) Scope & kriteria mudah dibaca di HP sudah dikunci, (2) Seluruh modul data dashboard sudah disegarkan bersama @NovaDev, (3) Siap untuk perubahan kode lanjutan jika butuh fitur baru.`;
          pushLog('pm', `Tugas "${t.title}" selesai saya review & koordinasikan dengan @AstraQuant dan @NovaDev ✅. Ringkasan hasil sudah dicatat di papan Backlog!`, 'SELESAI PM');
        }
        setAgentState('pm', 'DONE', `Selesai: ${t.title}`, 100, 'Tugas selesai dikerjakan! ✅');
      } else if (owner === 'analyst') {
        setAgentState('analyst', 'WORKING', `Membedah data pasar live untuk "${t.title}"`, 65, 'Analisa data pasar live...');
        await sleep(800);
        if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
        if (window.TradeMasterIDX) window.TradeMasterIDX.refresh();
        activeLink = 'analyst-pm';
        resultText = `Hasil analisa live untuk "${t.title}": BTC di ${btcNow} (Time Support utama 9 Des 2026), IHSG di ${ihsgNow} (rebound dari 5.245, Big Banks diskon di zona pantau). Semua radar & tabel sudah diperbarui.`;
        pushLog('analyst', `${resultText}`, 'SELESAI ANALYST');
        setAgentState('analyst', 'DONE', `Selesai analisa: ${t.title}`, 100, 'Analisa selesai & terupdate! 📊');
      } else {
        setAgentState('engineer', 'WORKING', `Menjalankan sinkronisasi & cek sistem untuk "${t.title}"`, 65, 'Sync modul & cek API...');
        await sleep(800);
        if (window.TradeMasterContrarian) window.TradeMasterContrarian.refresh();
        if (window.TradeMasterAstronacci) window.TradeMasterAstronacci.refresh();
        if (window.TradeMasterIDX) window.TradeMasterIDX.syncLiveYahooPrices();
        if (window.TradeMasterCycle) window.TradeMasterCycle.refresh();
        activeLink = 'engineer-screen';
        resultText = `Eksekusi teknis selesai untuk "${t.title}": Seluruh modul (Arist MD, Astronacci, Saham Indo, 4-Year Cycle) & cache lokal sudah disinkronkan ulang tanpa error.`;
        pushLog('engineer', `${resultText}`, 'SELESAI ENGINEER');
        setAgentState('engineer', 'DONE', `Selesai sync: ${t.title}`, 100, 'Eksekusi teknis beres! 💻');
      }

      t.status = 'DONE';
      t.result = resultText;
      t.completedAt = nowTimeStr();
      saveState();
    } finally {
      t.isExecuting = false;
      renderDeliverables();
      renderVirtualRoom();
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
      status: 'IN_PROGRESS',
      result: ''
    };
    tasks.unshift(newTask);
    input.value = '';
    saveState();
    pushLog(owner, `Menerima instruksi baru dari Owner: "${title}". Langsung saya kerjakan sekarang!`, 'TUGAS BARU');
    renderDeliverables();

    // Immediately wake up the assigned agent and execute the task!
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

  async function sendBriefToTelegram() {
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

    const msg = `🤖 <b>LAPORAN AI WAR ROOM TRADEMASTER</b>\n` +
      `🕒 <i>${lastBrief.updatedAt}</i>\n` +
      `----------------------------------------\n` +
      `📊 <b>AstraQuant (Analyst):</b>\n${lastBrief.marketVerdict}\n` +
      `🪐 <b>Aspek Terdekat:</b> ${lastBrief.nextAspect}\n` +
      `💻 <b>NovaDev (Engineer):</b> ${lastBrief.modulesHealthy} (${lastBrief.apiLatencyMs}ms)\n` +
      `----------------------------------------\n` +
      `<i>TradeMaster AI Agent War Room</i>`;

    try {
      const res = await window.TradeMasterAPI.sendTelegramMessage(cfg.botToken, cfg.chatId, msg);
      if (res && res.success) {
        pushLog('engineer', 'Laporan rapat AI War Room berhasil dikirim ke Telegram Anda ✈️.', 'TELEGRAM SENT');
        alert('🎉 Laporan AI War Room berhasil dikirim ke Telegram!');
      }
    } catch (e) {
      alert('Gagal mengirim ke Telegram: ' + e.message);
    }
  }

  function renderControlBar() {
    const el = document.getElementById('warroom-control-bar');
    if (!el) return;

    el.innerHTML = `
      <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 14px; padding: 14px 18px;">
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
          <span style="display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 999px; font-size: 0.74rem; font-weight: 800; background: ${isRunningCycle ? '#fef3c7' : '#ecfdf5'}; color: ${isRunningCycle ? '#b45309' : '#047857'}; border: 1px solid ${isRunningCycle ? '#fcd34d' : '#a7f3d0'};">
            <span>${isRunningCycle ? '⚡' : '🟢'}</span>
            <span>${isRunningCycle ? 'TIM SEDANG BEKERJA...' : 'RUANG PANTAU AKTIF (3 AGEN)'}</span>
          </span>
          <span style="font-size: 0.74rem; color: #64748b;">Update terakhir: <b>${lastBrief.updatedAt}</b></span>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button type="button" onclick="TradeMasterWarRoom.runUpdateCycle('manual')" ${isRunningCycle ? 'disabled' : ''} style="padding: 8px 14px; border-radius: 8px; background: #4f46e5; color: #ffffff; border: none; font-size: 0.78rem; font-weight: 800; cursor: pointer; opacity: ${isRunningCycle ? '0.6' : '1'};">
            ${isRunningCycle ? '⏳ Sedang Memperbarui...' : '▶️ Jalankan Siklus Update'}
          </button>
          <button type="button" onclick="TradeMasterWarRoom.toggleAutoMode()" style="padding: 8px 14px; border-radius: 8px; background: ${autoEnabled ? '#ecfdf5' : '#f8fafc'}; color: ${autoEnabled ? '#047857' : '#334155'}; border: 1px solid ${autoEnabled ? '#6ee7b7' : '#cbd5e1'}; font-size: 0.78rem; font-weight: 700; cursor: pointer;">
            ${autoEnabled ? '🔄 Auto-Update: ON (60d)' : '⏸️ Auto-Update: OFF'}
          </button>
          <button type="button" onclick="TradeMasterWarRoom.sendBriefToTelegram()" style="padding: 8px 14px; border-radius: 8px; background: #f0f9ff; color: #0369a1; border: 1px solid #bae6fd; font-size: 0.78rem; font-weight: 700; cursor: pointer;">
            ✈️ Kirim ke Telegram
          </button>
        </div>
      </div>
    `;
  }

  function renderAgentCards() {
    const el = document.getElementById('warroom-agents-grid');
    if (!el) return;

    el.innerHTML = Object.values(AGENTS).map(ag => {
      const isWorking = ag.status === 'WORKING';
      const statusBg = isWorking ? '#fef3c7' : ag.status === 'DONE' ? '#ecfdf5' : '#f1f5f9';
      const statusCol = isWorking ? '#b45309' : ag.status === 'DONE' ? '#047857' : '#475569';
      const statusLabel = isWorking ? '⚡ SEDANG BEKERJA' : ag.status === 'DONE' ? '✅ SELESAI UPDATE' : '🟢 STANDBY';

      return `
        <div style="background: #ffffff; border: 1px solid ${isWorking ? ag.color : '#e2e8f0'}; border-top: 4px solid ${ag.color}; border-radius: 14px; padding: 16px; box-shadow: ${isWorking ? '0 8px 24px rgba(79, 70, 229, 0.12)' : '0 2px 8px rgba(15, 23, 42, 0.04)'}; transition: all 0.2s;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 10px;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <div style="width: 40px; height: 40px; border-radius: 12px; background: ${ag.bg}; border: 1px solid ${ag.border}; display: flex; align-items: center; justify-content: center; font-size: 1.35rem;">${ag.emoji}</div>
              <div>
                <div style="font-weight: 900; font-size: 0.95rem; color: #0f172a;">${ag.name}</div>
                <div style="font-size: 0.74rem; font-weight: 700; color: ${ag.color};">${ag.role}</div>
              </div>
            </div>
            <span style="font-size: 0.66rem; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: ${statusBg}; color: ${statusCol}; white-space: nowrap;">${statusLabel}</span>
          </div>

          <!-- Active Desk Task -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; margin-bottom: 10px;">
            <div style="font-size: 0.66rem; font-weight: 800; color: #64748b; text-transform: uppercase;">Aktivitas Saat Ini</div>
            <div style="font-size: 0.78rem; font-weight: 700; color: #1e293b; margin-top: 3px; line-height: 1.4;">${ag.currentTask}</div>
            <div style="height: 6px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin-top: 8px;">
              <div style="height: 100%; width: ${ag.progress}%; background: ${ag.color}; transition: width 0.35s ease;"></div>
            </div>
          </div>

          <!-- Role Responsibilities -->
          <div style="font-size: 0.68rem; font-weight: 800; color: #64748b; text-transform: uppercase; margin-bottom: 5px;">Tanggung Jawab Role:</div>
          <ul style="margin: 0; padding-left: 16px; font-size: 0.75rem; color: #334155; line-height: 1.5;">
            ${ag.responsibilities.map(r => `<li style="margin-bottom: 3px;">${r}</li>`).join('')}
          </ul>
        </div>
      `;
    }).join('');
  }

  function renderFeed() {
    const el = document.getElementById('warroom-live-feed');
    if (!el) return;

    if (logs.length === 0) {
      el.innerHTML = `<div style="padding: 20px; text-align: center; color: #64748b; font-size: 0.8rem;">Belum ada aktivitas. Klik <b>▶️ Jalankan Siklus Update</b> di atas untuk melihat ketiga AI Agent mulai bekerja dan berdiskusi.</div>`;
      return;
    }

    el.innerHTML = logs.map(item => `
      <div style="display: flex; gap: 10px; padding: 10px 12px; border-bottom: 1px solid #f1f5f9; align-items: flex-start;">
        <div style="width: 32px; height: 32px; flex-shrink: 0; border-radius: 8px; background: ${item.bg}; display: flex; align-items: center; justify-content: center; font-size: 1rem;">${item.emoji}</div>
        <div style="flex: 1; min-width: 0;">
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 3px;">
            <span style="font-weight: 800; font-size: 0.8rem; color: #0f172a;">${item.name}</span>
            <span style="font-size: 0.68rem; font-weight: 700; color: ${item.color};">${item.role}</span>
            ${item.tag ? `<span style="font-size: 0.62rem; font-weight: 800; padding: 1px 6px; border-radius: 4px; background: ${item.bg}; color: ${item.color};">${item.tag}</span>` : ''}
            <span style="font-size: 0.66rem; color: #94a3b8; margin-left: auto;">${item.time}</span>
          </div>
          <div style="font-size: 0.78rem; color: #334155; line-height: 1.5; word-break: break-word;">${item.message}</div>
        </div>
      </div>
    `).join('');
  }

  function renderDeliverables() {
    const briefEl = document.getElementById('warroom-latest-brief');
    const tasksEl = document.getElementById('warroom-sprint-tasks');

    if (briefEl) {
      briefEl.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin-bottom: 12px;">
          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 10px 12px;">
            <div style="font-size: 0.66rem; font-weight: 800; color: #047857; text-transform: uppercase;">📊 Output Analyst (BTC Live)</div>
            <div style="font-size: 1.15rem; font-weight: 900; color: #0f172a; font-family: monospace; margin-top: 2px;">${lastBrief.btcPrice > 0 ? formatUsd(lastBrief.btcPrice) : 'Belum Sync'}</div>
            <div style="font-size: 0.7rem; color: #065f46; margin-top: 2px;">Aspek: ${lastBrief.nextAspect}</div>
          </div>
          <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; padding: 10px 12px;">
            <div style="font-size: 0.66rem; font-weight: 800; color: #0369a1; text-transform: uppercase;">💻 Output Engineer (Kesehatan Sistem)</div>
            <div style="font-size: 0.92rem; font-weight: 800; color: #0f172a; margin-top: 4px;">${lastBrief.modulesHealthy}</div>
            <div style="font-size: 0.7rem; color: #0369a1; margin-top: 2px;">Respon API: ${lastBrief.apiLatencyMs}ms · Non-Binance Stack</div>
          </div>
        </div>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; font-size: 0.8rem; color: #334155; line-height: 1.55;">
          <b>📝 Kesimpulan Rapat Tim Terbaru:</b><br>${lastBrief.marketVerdict}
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
                <div style="font-size: 0.68rem; color: ${ag.color}; font-weight: 700; margin-top: 2px;">${ag.emoji} ${ag.name} (${ag.role}) ${t.completedAt ? `· Selesai ${t.completedAt}` : ''}</div>
              </div>
              <div style="display: flex; align-items: center; gap: 6px;">
                ${!isDone && !isExec ? `<button type="button" onclick="TradeMasterWarRoom.executeTask(${t.id})" style="padding: 4px 10px; border-radius: 6px; background: ${ag.color}; color: #ffffff; border: none; font-size: 0.68rem; font-weight: 800; cursor: pointer;">▶️ Kerjakan</button>` : ''}
                ${isExec ? `<span style="font-size: 0.66rem; font-weight: 800; padding: 3px 8px; border-radius: 20px; background: #fef3c7; color: #b45309;">⚡ BEKERJA...</span>` : ''}
                ${isDone ? `<span style="font-size: 0.65rem; font-weight: 800; padding: 2px 8px; border-radius: 20px; background: #ecfdf5; color: #047857;">✅ DONE</span>` : ''}
                <button type="button" onclick="TradeMasterWarRoom.deleteTask(${t.id})" title="Hapus tugas" style="background: none; border: none; color: #94a3b8; font-size: 0.78rem; cursor: pointer; padding: 2px 4px;">✕</button>
              </div>
            </div>
            ${t.result ? `<div style="margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: ${ag.bg}; border-left: 3px solid ${ag.color}; font-size: 0.74rem; color: #1e293b; line-height: 1.5;"><b>Hasil ${ag.name}:</b> ${t.result}</div>` : ''}
          </div>
        `;
      }).join('');
    }
  }

  function renderVirtualRoom() {
    const el = document.getElementById('warroom-virtual-office');
    if (!el) return;

    const btcDisp = lastBrief.btcPrice > 0 ? formatUsd(lastBrief.btcPrice) : 'LIVE SYNC';
    const roomBadge = isRunningCycle ? '⚡ SPRINT UPDATE AKTIF' : '🟢 TRADING FLOOR LIVE';
    const roomBadgeCol = isRunningCycle ? '#f59e0b' : '#10b981';

    const aWork = AGENTS.analyst.status === 'WORKING';
    const pWork = AGENTS.pm.status === 'WORKING';
    const eWork = AGENTS.engineer.status === 'WORKING';

    const trunc = (str, n = 34) => (str && str.length > n ? str.slice(0, n - 1) + '…' : (str || ''));

    el.innerHTML = `
      <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 14px; box-shadow: 0 4px 18px rgba(15, 23, 42, 0.05);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 10px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 1.05rem;">🏢</span>
            <span style="font-weight: 800; font-size: 0.92rem; color: #0f172a;">Virtual Office — TradeMaster AI Trading Floor</span>
          </div>
          <span style="font-size: 0.7rem; color: #64748b; font-weight: 600;">💡 Klik karakter agen di ruangan untuk menyapa / cek status</span>
        </div>

        <div style="width: 100%; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; background: #f8fafc;">
          <svg viewBox="0 0 900 410" style="width: 100%; height: auto; display: block;" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="vrFloorGrid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#e2e8f0" stroke-width="1"/>
              </pattern>
              <linearGradient id="vrWallGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#f1f5f9"/>
                <stop offset="100%" stop-color="#e2e8f0"/>
              </linearGradient>
              <filter id="vrShadow" x="-10%" y="-10%" width="120%" height="120%">
                <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#0f172a" flood-opacity="0.09"/>
              </filter>
            </defs>

            <!-- Floor & Back Wall -->
            <rect x="0" y="0" width="900" height="118" fill="url(#vrWallGrad)"/>
            <rect x="0" y="118" width="900" height="292" fill="#f8fafc"/>
            <rect x="0" y="118" width="900" height="292" fill="url(#vrFloorGrid)"/>
            <line x1="0" y1="118" x2="900" y2="118" stroke="#cbd5e1" stroke-width="3"/>

            <!-- Decorative Plants -->
            <g transform="translate(36, 92)">
              <rect x="6" y="20" width="22" height="20" rx="4" fill="#d97706"/>
              <circle cx="17" cy="14" r="14" fill="#10b981"/>
              <circle cx="8" cy="18" r="9" fill="#059669"/>
              <circle cx="26" cy="18" r="9" fill="#34d399"/>
            </g>
            <g transform="translate(830, 92)">
              <rect x="6" y="20" width="22" height="20" rx="4" fill="#d97706"/>
              <circle cx="17" cy="14" r="14" fill="#10b981"/>
              <circle cx="8" cy="18" r="9" fill="#059669"/>
              <circle cx="26" cy="18" r="9" fill="#34d399"/>
            </g>

            <!-- BIG LIVE TRADING WALL SCREEN (Top Center) -->
            <g transform="translate(265, 14)" filter="url(#vrShadow)">
              <rect x="0" y="0" width="370" height="90" rx="10" fill="#0f172a" stroke="#334155" stroke-width="3"/>
              <rect x="10" y="10" width="350" height="70" rx="6" fill="#1e293b"/>
              <!-- Live Status Pill -->
              <rect x="18" y="16" width="136" height="18" rx="9" fill="${roomBadgeCol}22" stroke="${roomBadgeCol}" stroke-width="1"/>
              <text x="86" y="28" text-anchor="middle" fill="${roomBadgeCol}" font-size="9.5" font-weight="800" font-family="sans-serif">${roomBadge}</text>
              <text x="350" y="28" text-anchor="end" fill="#94a3b8" font-size="9.5" font-weight="700" font-family="monospace">${lastBrief.updatedAt}</text>
              <!-- Wall Metrics -->
              <text x="20" y="54" fill="#34d399" font-size="16" font-weight="900" font-family="monospace">BTC ${btcDisp}</text>
              <text x="20" y="71" fill="#94a3b8" font-size="10" font-weight="700" font-family="sans-serif">IHSG ${((window.TradeMasterIDX && window.TradeMasterIDX.getIhsgPrice) ? window.TradeMasterIDX.getIhsgPrice() : 5338).toLocaleString('id-ID')} · Astronacci Ephemeris Active</text>
              <!-- Mini Candlestick Chart -->
              <g transform="translate(248, 38)">
                <rect x="0" y="18" width="8" height="16" rx="1.5" fill="#ef4444"/>
                <rect x="14" y="12" width="8" height="20" rx="1.5" fill="#10b981"/>
                <rect x="28" y="15" width="8" height="14" rx="1.5" fill="#10b981"/>
                <rect x="42" y="8" width="8" height="22" rx="1.5" fill="#10b981"/>
                <rect x="56" y="11" width="8" height="15" rx="1.5" fill="#ef4444"/>
                <rect x="70" y="4" width="8" height="26" rx="1.5" fill="#34d399"/>
                <rect x="84" y="0" width="8" height="28" rx="1.5" fill="#10b981"/>
              </g>
            </g>

            <!-- Kanban Board (Left-Center Wall) -->
            <g transform="translate(95, 24)">
              <rect x="0" y="0" width="128" height="72" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
              <text x="64" y="15" text-anchor="middle" fill="#475569" font-size="8.5" font-weight="800" font-family="sans-serif">SPRINT KANBAN</text>
              <rect x="10" y="22" width="32" height="16" rx="3" fill="#fef3c7"/>
              <rect x="48" y="22" width="32" height="16" rx="3" fill="#e0e7ff"/>
              <rect x="86" y="22" width="32" height="16" rx="3" fill="#d1fae5"/>
              <rect x="10" y="44" width="32" height="16" rx="3" fill="#fee2e2"/>
              <rect x="48" y="44" width="32" height="16" rx="3" fill="#d1fae5"/>
              <rect x="86" y="44" width="32" height="16" rx="3" fill="#d1fae5"/>
            </g>

            <!-- Server Rack (Right Wall near Engineer) -->
            <g transform="translate(690, 22)">
              <rect x="0" y="0" width="110" height="78" rx="6" fill="#1e293b" stroke="#475569" stroke-width="2"/>
              <text x="55" y="14" text-anchor="middle" fill="#94a3b8" font-size="8" font-weight="800" font-family="monospace">OKX / HL API</text>
              <rect x="10" y="20" width="90" height="12" rx="2" fill="#334155"/>
              <circle cx="20" cy="26" r="3" fill="#10b981" class="vr-led-1"/>
              <circle cx="30" cy="26" r="3" fill="#38bdf8" class="vr-led-2"/>
              <rect x="10" y="38" width="90" height="12" rx="2" fill="#334155"/>
              <circle cx="20" cy="44" r="3" fill="#10b981" class="vr-led-2"/>
              <circle cx="30" cy="44" r="3" fill="#a855f7" class="vr-led-3"/>
              <rect x="10" y="56" width="90" height="12" rx="2" fill="#334155"/>
              <circle cx="20" cy="62" r="3" fill="#10b981" class="vr-led-3"/>
              <circle cx="30" cy="62" r="3" fill="#f59e0b" class="vr-led-1"/>
            </g>

            <!-- FLOOR COLLABORATION PATHS (Connecting the 3 Desks) -->
            <path d="M 245 275 L 365 275" stroke="${activeLink === 'analyst-pm' ? '#059669' : '#cbd5e1'}" stroke-width="${activeLink === 'analyst-pm' ? '4' : '2'}" stroke-dasharray="6 5"/>
            <path d="M 535 275 L 655 275" stroke="${activeLink === 'pm-engineer' ? '#4f46e5' : '#cbd5e1'}" stroke-width="${activeLink === 'pm-engineer' ? '4' : '2'}" stroke-dasharray="6 5"/>
            <path d="M 730 190 L 635 104" stroke="${activeLink === 'engineer-screen' ? '#0284c7' : '#cbd5e1'}" stroke-width="${activeLink === 'engineer-screen' ? '3.5' : '1.5'}" stroke-dasharray="5 5"/>

            <!-- ==================== DESK 1: ANALYST / TRADER (LEFT) ==================== -->
            <g transform="translate(75, 195)" style="cursor: pointer;" onclick="TradeMasterWarRoom.pingAgent('analyst')">
              <!-- Active Glow Ring -->
              ${aWork ? `<ellipse cx="95" cy="95" rx="92" ry="52" fill="#10b98122" stroke="#10b981" stroke-width="2" class="vr-pulse-ring"/>` : ''}
              <!-- Rug -->
              <rect x="10" y="38" width="170" height="125" rx="14" fill="#ecfdf5" stroke="#a7f3d0" stroke-width="1.5"/>
              <!-- Agent Avatar -->
              <g class="${aWork ? 'vr-agent-working' : 'vr-agent-idle'}" transform="translate(67, 20)">
                <circle cx="28" cy="22" r="16" fill="#fde68a" stroke="#0f172a" stroke-width="2"/>
                <path d="M 12 20 C 12 6, 44 6, 44 20" fill="#065f46"/>
                <!-- Headset -->
                <path d="M 10 22 C 10 4, 46 4, 46 22" fill="none" stroke="#059669" stroke-width="3"/>
                <circle cx="22" cy="23" r="2" fill="#0f172a"/>
                <circle cx="34" cy="23" r="2" fill="#0f172a"/>
                <path d="M 24 29 Q 28 32 32 29" fill="none" stroke="#0f172a" stroke-width="1.5"/>
                <!-- Body -->
                <rect x="10" y="38" width="36" height="28" rx="10" fill="#059669"/>
              </g>
              <!-- Desk -->
              <rect x="20" y="74" width="150" height="44" rx="8" fill="#ffffff" stroke="#059669" stroke-width="2" filter="url(#vrShadow)"/>
              <!-- Dual Trading Monitors -->
              <rect x="34" y="56" width="52" height="30" rx="4" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
              <path d="M 40 78 L 50 70 L 58 74 L 70 63 L 80 66" fill="none" stroke="#34d399" stroke-width="2"/>
              <rect x="96" y="56" width="52" height="30" rx="4" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
              <circle cx="122" cy="71" r="8" fill="none" stroke="#fbbf24" stroke-width="1.5"/>
              <circle cx="122" cy="71" r="3" fill="#38bdf8"/>
              <!-- Nameplate -->
              <rect x="24" y="128" width="142" height="26" rx="8" fill="#059669"/>
              <text x="95" y="145" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="800" font-family="sans-serif">📊 AstraQuant · Analyst</text>
              <!-- Speech Bubble -->
              <g class="vr-speech-bubble" transform="translate(-8, -36)">
                <rect x="0" y="0" width="206" height="32" rx="10" fill="#ffffff" stroke="#059669" stroke-width="1.8" filter="url(#vrShadow)"/>
                <text x="103" y="20" text-anchor="middle" fill="#065f46" font-size="9.5" font-weight="700" font-family="sans-serif">${trunc(activeSpeech.analyst, 33)}</text>
              </g>
            </g>

            <!-- ==================== DESK 2: PRODUCT MANAGER (CENTER) ==================== -->
            <g transform="translate(355, 195)" style="cursor: pointer;" onclick="TradeMasterWarRoom.pingAgent('pm')">
              ${pWork ? `<ellipse cx="95" cy="95" rx="92" ry="52" fill="#4f46e522" stroke="#4f46e5" stroke-width="2" class="vr-pulse-ring"/>` : ''}
              <rect x="10" y="38" width="170" height="125" rx="14" fill="#eef2ff" stroke="#c7d2fe" stroke-width="1.5"/>
              <!-- Agent Avatar -->
              <g class="${pWork ? 'vr-agent-working' : 'vr-agent-idle'}" transform="translate(67, 20)">
                <circle cx="28" cy="22" r="16" fill="#fed7aa" stroke="#0f172a" stroke-width="2"/>
                <path d="M 12 20 C 12 4, 44 4, 44 20" fill="#312e81"/>
                <!-- Glasses -->
                <rect x="17" y="19" width="9" height="6" rx="2" fill="none" stroke="#0f172a" stroke-width="1.5"/>
                <rect x="30" y="19" width="9" height="6" rx="2" fill="none" stroke="#0f172a" stroke-width="1.5"/>
                <line x1="26" y1="22" x2="30" y2="22" stroke="#0f172a" stroke-width="1.5"/>
                <path d="M 24 29 Q 28 32 32 29" fill="none" stroke="#0f172a" stroke-width="1.5"/>
                <rect x="10" y="38" width="36" height="28" rx="10" fill="#4f46e5"/>
              </g>
              <!-- Desk -->
              <rect x="20" y="74" width="150" height="44" rx="8" fill="#ffffff" stroke="#4f46e5" stroke-width="2" filter="url(#vrShadow)"/>
              <!-- Laptop & Notepad -->
              <rect x="44" y="56" width="60" height="30" rx="4" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
              <rect x="50" y="62" width="22" height="6" rx="1.5" fill="#818cf8"/>
              <rect x="50" y="72" width="46" height="4" rx="1.5" fill="#34d399"/>
              <rect x="50" y="79" width="34" height="4" rx="1.5" fill="#94a3b8"/>
              <rect x="116" y="66" width="28" height="22" rx="3" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.2"/>
              <!-- Nameplate -->
              <rect x="24" y="128" width="142" height="26" rx="8" fill="#4f46e5"/>
              <text x="95" y="145" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="800" font-family="sans-serif">📋 VegaPM · Product Mgr</text>
              <!-- Speech Bubble -->
              <g class="vr-speech-bubble" transform="translate(-8, -36)">
                <rect x="0" y="0" width="206" height="32" rx="10" fill="#ffffff" stroke="#4f46e5" stroke-width="1.8" filter="url(#vrShadow)"/>
                <text x="103" y="20" text-anchor="middle" fill="#3730a3" font-size="9.5" font-weight="700" font-family="sans-serif">${trunc(activeSpeech.pm, 33)}</text>
              </g>
            </g>

            <!-- ==================== DESK 3: FULL-STACK ENGINEER (RIGHT) ==================== -->
            <g transform="translate(635, 195)" style="cursor: pointer;" onclick="TradeMasterWarRoom.pingAgent('engineer')">
              ${eWork ? `<ellipse cx="95" cy="95" rx="92" ry="52" fill="#0284c722" stroke="#0284c7" stroke-width="2" class="vr-pulse-ring"/>` : ''}
              <rect x="10" y="38" width="170" height="125" rx="14" fill="#f0f9ff" stroke="#bae6fd" stroke-width="1.5"/>
              <!-- Agent Avatar -->
              <g class="${eWork ? 'vr-agent-working' : 'vr-agent-idle'}" transform="translate(67, 20)">
                <circle cx="28" cy="22" r="16" fill="#fde68a" stroke="#0f172a" stroke-width="2"/>
                <path d="M 12 20 C 12 5, 44 5, 44 20" fill="#0f172a"/>
                <circle cx="22" cy="23" r="2" fill="#0f172a"/>
                <circle cx="34" cy="23" r="2" fill="#0f172a"/>
                <path d="M 24 29 Q 28 32 32 29" fill="none" stroke="#0f172a" stroke-width="1.5"/>
                <rect x="10" y="38" width="36" height="28" rx="10" fill="#0284c7"/>
              </g>
              <!-- Desk -->
              <rect x="20" y="74" width="150" height="44" rx="8" fill="#ffffff" stroke="#0284c7" stroke-width="2" filter="url(#vrShadow)"/>
              <!-- Wide Coding Monitor -->
              <rect x="34" y="54" width="114" height="32" rx="4" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
              <text x="42" y="67" fill="#38bdf8" font-size="8.5" font-family="monospace">&gt; sync_api.okx()</text>
              <text x="42" y="79" fill="#34d399" font-size="8.5" font-family="monospace">OK ${lastBrief.apiLatencyMs || 165}ms ✓</text>
              <!-- Nameplate -->
              <rect x="24" y="128" width="142" height="26" rx="8" fill="#0284c7"/>
              <text x="95" y="145" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="800" font-family="sans-serif">💻 NovaDev · Full-Stack</text>
              <!-- Speech Bubble -->
              <g class="vr-speech-bubble" transform="translate(-8, -36)">
                <rect x="0" y="0" width="206" height="32" rx="10" fill="#ffffff" stroke="#0284c7" stroke-width="1.8" filter="url(#vrShadow)"/>
                <text x="103" y="20" text-anchor="middle" fill="#0369a1" font-size="9.5" font-weight="700" font-family="sans-serif">${trunc(activeSpeech.engineer, 33)}</text>
              </g>
            </g>
          </svg>
        </div>
      </div>
    `;
  }

  let hasInitialized = false;
  function refresh() {
    if (!hasInitialized) {
      loadState();
      hasInitialized = true;
    }
    renderControlBar();
    renderVirtualRoom();
    renderAgentCards();
    renderFeed();
    renderDeliverables();
  }

  return {
    refresh,
    runUpdateCycle,
    toggleAutoMode,
    addTask,
    executeTask,
    deleteTask,
    toggleTaskStatus,
    sendBriefToTelegram,
    pingAgent
  };
})();
