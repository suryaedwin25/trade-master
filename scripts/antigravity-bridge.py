# C:\Users\surya\.gemini\antigravity\scratch\trademaster\scripts\antigravity-bridge.py
# Local Same-Origin + CORS Bridge connecting TradeMaster AI War Room -> Antigravity ConversationService

import json
import mimetypes
import os
import tempfile
import threading
import time
import urllib.request
import urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

HOST = "127.0.0.1"
PORT = 8787
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
GITHUB_REPO = "suryaedwin25/trade-master"
STATE_FILE = os.path.join(tempfile.gettempdir(), "trademaster_dispatched_issues.json")
ALERTS_STATE_FILE = os.path.join(tempfile.gettempdir(), "trademaster_bridge_alerts.json")
ANALYSIS_STATE_FILE = os.path.join(tempfile.gettempdir(), "trademaster_latest_analysis.json")
DEFAULT_EXT_TARGET = "http://127.0.0.1:8765/api/trademaster/analysis"
analysis_lock = threading.Lock()
watcher_lock = threading.Lock()
watcher_status = {
    "lastCheck": "--:-- WIB",
    "lastError": "",
    "activeCount": 0,
    "triggeredTotal": 0,
}

LS_ADDRESS = os.environ.get("ANTIGRAVITY_LS_ADDRESS", "").strip()
CSRF_TOKEN = os.environ.get("ANTIGRAVITY_CSRF_TOKEN", "").strip()
PROJECT_ID = os.environ.get("ANTIGRAVITY_PROJECT_ID", "").strip()


def load_dispatched_issues():
    try:
        if os.path.isfile(STATE_FILE):
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                return set(json.load(f))
    except Exception:
        pass
    return set()


def save_dispatched_issues(ids_set):
    try:
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(sorted(list(ids_set)), f)
    except Exception:
        pass


def load_bridge_alerts():
    with watcher_lock:
        try:
            if os.path.isfile(ALERTS_STATE_FILE):
                with open(ALERTS_STATE_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, dict):
                        return data
        except Exception:
            pass
    return {"botToken": "", "chatId": "", "alerts": []}


def save_bridge_alerts(data):
    with watcher_lock:
        try:
            with open(ALERTS_STATE_FILE, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
        except Exception:
            pass


def load_latest_analysis():
    with analysis_lock:
        try:
            if os.path.isfile(ANALYSIS_STATE_FILE):
                with open(ANALYSIS_STATE_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, dict):
                        return data
        except Exception:
            pass
    return {
        "ok": True,
        "source": "TradeMaster AstraQuant",
        "agent": "AstraQuant",
        "topic": "Menunggu analisa terbaru",
        "updatedAt": "--:-- WIB",
        "plain": "",
        "html": "",
        "assets": {},
        "targetUrl": DEFAULT_EXT_TARGET,
    }


def save_latest_analysis(data):
    with analysis_lock:
        try:
            with open(ANALYSIS_STATE_FILE, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
        except Exception:
            pass


def fetch_live_prices_non_binance():
    prices = {}
    # 1. OKX Spot Public Tickers
    try:
        req = urllib.request.Request(
            "https://www.okx.com/api/v5/market/tickers?instType=SPOT",
            headers={"User-Agent": "TradeMaster-Bridge"},
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        for row in payload.get("data") or []:
            inst = str(row.get("instId") or "")
            if inst.endswith("-USDT"):
                sym = inst[:-5].upper()
                try:
                    last_px = float(row.get("last") or 0)
                    if last_px > 0:
                        prices[sym] = last_px
                except Exception:
                    pass
    except Exception:
        pass

    # 2. Hyperliquid AllMids fallback / supplement (ideal for HYPE & majors)
    try:
        req = urllib.request.Request(
            "https://api.hyperliquid.xyz/info",
            data=json.dumps({"type": "allMids"}).encode("utf-8"),
            method="POST",
            headers={"Content-Type": "application/json", "User-Agent": "TradeMaster-Bridge"},
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            mids = json.loads(resp.read().decode("utf-8"))
        if isinstance(mids, dict):
            for k, v in mids.items():
                sym = str(k).upper()
                if sym not in prices:
                    try:
                        px = float(v)
                        if px > 0:
                            prices[sym] = px
                    except Exception:
                        pass
    except Exception:
        pass

    # 2b. Hyperliquid HIP-3 xyz dex supplement (NVDAX -> xyz:NVDA)
    try:
        req = urllib.request.Request(
            "https://api.hyperliquid.xyz/info",
            data=json.dumps({"type": "allMids", "dex": "xyz"}).encode("utf-8"),
            method="POST",
            headers={"Content-Type": "application/json", "User-Agent": "TradeMaster-Bridge"},
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            xyz_mids = json.loads(resp.read().decode("utf-8"))
        if isinstance(xyz_mids, dict):
            nvda_px = float(xyz_mids.get("xyz:NVDA") or 0)
            if nvda_px > 0:
                prices["NVDAX"] = nvda_px
    except Exception:
        pass

    return prices


def send_telegram_html(bot_token: str, chat_id: str, html_text: str):
    token = (bot_token or "").strip()
    if token.lower().startswith("bot"):
        token = token[3:]
    if not token or not chat_id or not html_text:
        return False
    tg_url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = json.dumps({
        "chat_id": str(chat_id).strip(),
        "text": html_text[:4000],
        "parse_mode": "HTML",
        "disable_web_page_preview": True,
    }).encode("utf-8")
    req = urllib.request.Request(tg_url, data=payload, method="POST", headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        res_data = json.loads(resp.read().decode("utf-8"))
        return bool(res_data.get("ok"))


def background_price_watcher():
    """24/7 Non-Binance background Price Watcher on PC (OKX + Hyperliquid -> Telegram)."""
    while True:
        try:
            state = load_bridge_alerts()
            alerts = state.get("alerts") or []
            active_alerts = [a for a in alerts if isinstance(a, dict) and not a.get("triggeredAt")]
            watcher_status["activeCount"] = len(active_alerts)
            bot_token = (state.get("botToken") or "").strip()
            chat_id = str(state.get("chatId") or "").strip()

            if active_alerts and bot_token and chat_id:
                prices = fetch_live_prices_non_binance()
                if prices:
                    changed = False
                    for a in alerts:
                        if not isinstance(a, dict) or a.get("triggeredAt"):
                            continue
                        sym = str(a.get("symbol") or "").upper()
                        if sym == "GOLD":
                            sym = "PAXG"
                        live = prices.get(sym)
                        target = float(a.get("targetPrice") or 0)
                        cond = str(a.get("condition") or "LTE").upper()
                        if not live or target <= 0:
                            continue
                        hit = (live <= target) if cond == "LTE" else (live >= target)
                        if hit:
                            now_str = time.strftime("%H:%M:%S WIB")
                            a["triggeredAt"] = now_str
                            changed = True
                            watcher_status["triggeredTotal"] += 1
                            live_str = f"${live:,.0f}" if live >= 100 else f"${live:.2f}"
                            tgt_str = f"${target:,.0f}" if target >= 100 else f"${target:.2f}"
                            dir_txt = "TURUN menyentuh / di bawah" if cond == "LTE" else "NAIK menyentuh / di atas"
                            note_txt = str(a.get("note") or "Target Price Alert")
                            msg = (
                                f"🔔 <b>PRICE ALERT TERPICU (24/7 PC WATCHER)</b>\n"
                                f"----------------------------------------\n"
                                f"💎 <b>Aset:</b> {sym}/USDT\n"
                                f"💵 <b>Harga Live:</b> {live_str}\n"
                                f"🎯 <b>Kondisi:</b> {dir_txt} {tgt_str}\n"
                                f"📝 <b>Catatan:</b> {note_txt}\n"
                                f"----------------------------------------\n"
                                f"🕒 <i>{now_str} · Stack Non-Binance (OKX/HL)</i>"
                            )
                            try:
                                send_telegram_html(bot_token, chat_id, msg)
                            except Exception as tg_err:
                                watcher_status["lastError"] = str(tg_err)
                    if changed:
                        state["alerts"] = alerts
                        save_bridge_alerts(state)
                    watcher_status["lastCheck"] = time.strftime("%H:%M:%S WIB")
                    watcher_status["lastError"] = ""
        except Exception as e:
            watcher_status["lastError"] = str(e)
        time.sleep(30)


def dispatch_to_antigravity(title: str, owner: str = "pm", plan: str = "", source_label: str = "TRADEMASTER AI WAR ROOM"):
    role_map = {
        "pm": "Head of Product Trading (VegaPM) + Principal Full-Stack Engineer (NovaDev)",
        "engineer": "Principal Full-Stack Engineer (NovaDev)",
        "analyst": "Elite Quant & Astronacci Analyst (AstraQuant) + Principal Full-Stack Engineer (NovaDev)",
    }
    role_desc = role_map.get(owner, role_map["pm"])

    if owner == "analyst":
        prompt_text = (
            f"[AUTO-DISPATCH ANALYST DARI {source_label}]\n"
            f"Role Aktif: Elite Quant & Astronacci Analyst (AstraQuant) + Principal Full-Stack Engineer\n"
            f"Workspace: c:\\Users\\surya\\.gemini\\antigravity\\scratch\\trademaster\n"
            f"Repo: https://github.com/suryaedwin25/trade-master.git (branch main)\n\n"
            f"PROMPT / TUGAS USER UNTUK ANALYST:\n{title}\n\n"
            f"ANALISA AWAL:\n{plan or 'Lakukan riset data live terbaru.'}\n\n"
            f"INSTRUKSI WAJIB:\n"
            f"1. Jawab prompt user secara akurat dengan data pasar terbaru (Crypto/IHSG/Ephemeris).\n"
            f"2. Jika prompt meminta pembaruan analisa/data di dashboard TradeMaster, langsung edit file terkait, naikkan versi cache di index.html & sw.js, lalu jalankan git add -A; git commit; git push origin main.\n"
            f"3. Berikan ringkasan analisa yang jelas dalam bahasa Indonesia."
        )
    else:
        prompt_text = (
            f"[AUTO-DISPATCH DARI {source_label}]\n"
            f"Role Aktif: {role_desc}\n"
            f"Workspace: c:\\Users\\surya\\.gemini\\antigravity\\scratch\\trademaster\n"
            f"Repo: https://github.com/suryaedwin25/trade-master.git (branch main)\n\n"
            f"TUGAS USER:\n{title}\n\n"
            f"PRODUCT PLAN AWAL:\n{plan or 'Susun rencana UI/UX yang sangat rapi dan langsung implementasikan.'}\n\n"
            f"INSTRUKSI WAJIB:\n"
            f"1. Kerjakan langsung perubahan kode pada file terkait di workspace TradeMaster (tetap pertahankan tema putih bersih, mobile zero-scroll, bahasa Indonesia jelas, dan stack Non-Binance).\n"
            f"2. Naikkan nomor versi cache di index.html (?v=...) dan sw.js.\n"
            f"3. Jalankan git add -A; git commit; git push origin main agar langsung live di GitHub Pages.\n"
            f"4. Laporkan ringkasan hasil pengerjaan secara singkat."
        )

    req_payload = {
        "title": f"[War Room] {title[:60]}",
        "model": "flash",
        "tags": ["trademaster-warroom", owner],
        "prompt": [{"text": prompt_text}],
    }
    if PROJECT_ID:
        req_payload["projectId"] = PROJECT_ID
    return call_antigravity("CreateConversation", req_payload)


def github_cloud_queue_poller():
    """Polls open GitHub Issues starting with '[AI War Room]' using ETag (304 = 0 rate-limit cost!)."""
    dispatched = load_dispatched_issues()
    last_etag = ""
    while True:
        try:
            url = f"https://api.github.com/repos/{GITHUB_REPO}/issues?state=open&per_page=10"
            headers = {
                "Accept": "application/vnd.github+json",
                "User-Agent": "TradeMaster-Bridge",
                "X-GitHub-Api-Version": "2022-11-28",
            }
            if last_etag:
                headers["If-None-Match"] = last_etag
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=12) as resp:
                etag = resp.headers.get("ETag")
                if etag:
                    last_etag = etag
                issues = json.loads(resp.read().decode("utf-8"))
            if isinstance(issues, list):
                for iss in reversed(issues):
                    if iss.get("pull_request"):
                        continue
                    num = iss.get("number")
                    raw_title = (iss.get("title") or "").strip()
                    if not num or num in dispatched:
                        continue
                    if "[AI War Room]" not in raw_title:
                        continue
                    clean_title = raw_title.replace("[AI War Room]", "").replace("[PM]", "").replace("[DEV]", "").replace("[ENGINEER]", "").replace("[ANALYST]", "").strip()
                    body_text = (iss.get("body") or "").strip()
                    upper_t = raw_title.upper()
                    owner = "analyst" if "[ANALYST]" in upper_t else ("engineer" if ("[DEV]" in upper_t or "[ENGINEER]" in upper_t) else "pm")
                    res = dispatch_to_antigravity(clean_title, owner, body_text, f"HP ANDROID (GitHub Issue #{num})")
                    if res.get("ok"):
                        dispatched.add(num)
                        save_dispatched_issues(dispatched)
                        print(f"[Cloud Queue] Auto-dispatched GitHub Issue #{num} ({owner}) -> Antigravity!", flush=True)
        except urllib.error.HTTPError as e:
            if e.code == 304:
                pass  # Not Modified — zero rate-limit cost!
            elif e.code == 403:
                time.sleep(120)  # Back off cleanly if rate-limited
        except Exception:
            pass
        time.sleep(65)


def call_antigravity(method: str, payload: dict):
    if not LS_ADDRESS or not CSRF_TOKEN:
        return {"ok": False, "error": "ANTIGRAVITY_LS_ADDRESS or ANTIGRAVITY_CSRF_TOKEN not set."}

    url = f"http://{LS_ADDRESS}/product.v1.ConversationService/{method}"
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Connect-Protocol-Version": "1",
            "x-antigravity-csrf-token": CSRF_TOKEN,
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = resp.read().decode("utf-8")
            return {"ok": True, "data": json.loads(body) if body else {}}
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        return {"ok": False, "error": f"HTTP {e.code}: {err_body}"}
    except Exception as e:
        return {"ok": False, "error": str(e)}


class BridgeHandler(BaseHTTPRequestHandler):
    def _send_cors_headers(self):
        origin = self.headers.get("Origin") or "*"
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def _send_json(self, code: int, obj: dict):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def _serve_static(self, req_path: str):
        rel = req_path.lstrip("/")
        if not rel or rel.endswith("/"):
            rel = "index.html"
        full_path = os.path.abspath(os.path.join(ROOT_DIR, rel))
        if not full_path.startswith(ROOT_DIR) or not os.path.isfile(full_path):
            self._send_json(404, {"ok": False, "error": "File not found"})
            return
        ctype, _ = mimetypes.guess_type(full_path)
        ctype = ctype or "application/octet-stream"
        try:
            with open(full_path, "rb") as f:
                data = f.read()
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
        except Exception as e:
            self._send_json(500, {"ok": False, "error": str(e)})

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json(200, {
                "ok": True,
                "connected": bool(LS_ADDRESS and CSRF_TOKEN),
                "hasProjectId": bool(PROJECT_ID),
                "port": PORT,
                "watcher247": True,
                "watcherStatus": watcher_status,
            })
            return

        if parsed.path == "/api/analysis/latest":
            self._send_json(200, load_latest_analysis())
            return

        if parsed.path == "/api/alerts/status":
            state = load_bridge_alerts()
            self._send_json(200, {
                "ok": True,
                "watcherRunning": True,
                "hasTelegram": bool(state.get("botToken") and state.get("chatId")),
                "alertsCount": len(state.get("alerts") or []),
                "watcherStatus": watcher_status,
            })
            return

        if parsed.path == "/api/status":
            qs = parse_qs(parsed.query)
            conv_id = (qs.get("id") or [""])[0].strip()
            if not conv_id:
                self._send_json(400, {"ok": False, "error": "Missing id"})
                return
            res = call_antigravity("GetConversation", {"conversationId": conv_id})
            if not res["ok"]:
                self._send_json(500, res)
                return
            conv = res["data"].get("conversation") or res["data"]
            state = conv.get("state") or {}
            self._send_json(200, {
                "ok": True,
                "conversationId": conv_id,
                "runState": state.get("runState", "RUN_STATE_IDLE"),
                "summary": state.get("summary", ""),
            })
            return

        self._serve_static(parsed.path)

    def do_POST(self):
        parsed = urlparse(self.path)

        # Direct Telegram POST relay (supports long deep analysis up to 4096 chars with zero CORS/URL-limit issues)
        if parsed.path == "/api/telegram":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8", errors="replace") if length > 0 else "{}"
            try:
                body = json.loads(raw)
            except Exception:
                self._send_json(400, {"ok": False, "error": "Invalid JSON"})
                return
            token = (body.get("botToken") or "").strip()
            if token.lower().startswith("bot"):
                token = token[3:]
            chat_id = str(body.get("chatId") or "").strip()
            text = (body.get("text") or "").strip()
            if not token or not chat_id or not text:
                self._send_json(400, {"ok": False, "error": "Missing botToken, chatId, or text"})
                return
            tg_url = f"https://api.telegram.org/bot{token}/sendMessage"
            payload = json.dumps({
                "chat_id": chat_id,
                "text": text[:4000],
                "parse_mode": "HTML",
                "disable_web_page_preview": True,
            }).encode("utf-8")
            req = urllib.request.Request(tg_url, data=payload, method="POST", headers={"Content-Type": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=15) as resp:
                    res_data = json.loads(resp.read().decode("utf-8"))
                    self._send_json(200, {"ok": bool(res_data.get("ok")), "result": res_data})
            except urllib.error.HTTPError as e:
                err_body = e.read().decode("utf-8", errors="replace")
                self._send_json(e.code, {"ok": False, "error": f"Telegram HTTP {e.code}: {err_body}"})
            except Exception as e:
                self._send_json(500, {"ok": False, "error": str(e)})
            return

        if parsed.path == "/api/analysis/publish":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8", errors="replace") if length > 0 else "{}"
            try:
                body = json.loads(raw)
            except Exception:
                self._send_json(400, {"ok": False, "error": "Invalid JSON"})
                return
            existing = load_latest_analysis()
            target_url = (body.get("targetUrl") or existing.get("targetUrl") or DEFAULT_EXT_TARGET).strip()
            record = {
                "ok": True,
                "source": "TradeMaster AstraQuant",
                "agent": body.get("agent") or "AstraQuant",
                "topic": (body.get("topic") or existing.get("topic") or "Analisa Pasar Live").strip(),
                "updatedAt": body.get("updatedAt") or time.strftime("%Y-%m-%d %H:%M:%S WIB"),
                "plain": body.get("plain") if body.get("plain") is not None else existing.get("plain", ""),
                "html": body.get("html") if body.get("html") is not None else existing.get("html", ""),
                "assets": body.get("assets") if isinstance(body.get("assets"), dict) else existing.get("assets", {}),
                "targetUrl": target_url,
            }
            save_latest_analysis(record)

            forwarded = False
            forward_status = 0
            forward_error = ""
            if bool(body.get("forward")) and target_url.startswith(("http://127.0.0.1:", "http://localhost:")):
                try:
                    fwd_payload = json.dumps(record, ensure_ascii=False).encode("utf-8")
                    req = urllib.request.Request(
                        target_url,
                        data=fwd_payload,
                        method="POST",
                        headers={"Content-Type": "application/json", "User-Agent": "TradeMaster-Bridge"},
                    )
                    with urllib.request.urlopen(req, timeout=5) as resp:
                        forward_status = getattr(resp, "status", 200)
                        forwarded = 200 <= forward_status < 300
                except urllib.error.HTTPError as e:
                    forward_status = e.code
                    forward_error = f"HTTP {e.code} dari {target_url}"
                except Exception as e:
                    forward_error = str(e)

            self._send_json(200, {
                "ok": True,
                "saved": True,
                "pullEndpoint": f"http://127.0.0.1:{PORT}/api/analysis/latest",
                "targetUrl": target_url,
                "forwarded": forwarded,
                "forwardStatus": forward_status,
                "forwardError": forward_error,
            })
            return

        if parsed.path == "/api/alerts/sync":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8", errors="replace") if length > 0 else "{}"
            try:
                body = json.loads(raw)
            except Exception:
                self._send_json(400, {"ok": False, "error": "Invalid JSON"})
                return
            incoming_alerts = body.get("alerts") if isinstance(body.get("alerts"), list) else []
            existing = load_bridge_alerts()
            merged = [dict(a) for a in incoming_alerts if isinstance(a, dict)]
            new_state = {
                "botToken": (body.get("botToken") or existing.get("botToken") or "").strip(),
                "chatId": str(body.get("chatId") or existing.get("chatId") or "").strip(),
                "alerts": merged,
                "syncedAt": time.strftime("%H:%M:%S WIB"),
            }
            save_bridge_alerts(new_state)
            watcher_status["activeCount"] = len([a for a in merged if not a.get("triggeredAt")])
            self._send_json(200, {
                "ok": True,
                "activeCount": watcher_status["activeCount"],
                "totalAlerts": len(merged),
            })
            return

        if parsed.path != "/api/dispatch":
            self._send_json(404, {"ok": False, "error": "Not found"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8", errors="replace") if length > 0 else "{}"
        try:
            body = json.loads(raw)
        except Exception:
            self._send_json(400, {"ok": False, "error": "Invalid JSON"})
            return

        title = (body.get("title") or "").strip()
        owner = (body.get("owner") or "pm").strip()
        plan = (body.get("plan") or "").strip()
        if not title:
            self._send_json(400, {"ok": False, "error": "Missing task title"})
            return

        res = dispatch_to_antigravity(title, owner, plan, "TRADEMASTER AI WAR ROOM")
        if not res["ok"]:
            self._send_json(500, res)
            return

        conv = res["data"].get("conversation") or {}
        conv_id = conv.get("id", "")
        state = conv.get("state") or {}
        self._send_json(200, {
            "ok": True,
            "conversationId": conv_id,
            "runState": state.get("runState", "RUN_STATE_RUNNING"),
        })

    def log_message(self, format, *args):
        pass


if __name__ == "__main__":
    if LS_ADDRESS and CSRF_TOKEN:
        threading.Thread(target=github_cloud_queue_poller, daemon=True).start()
    threading.Thread(target=background_price_watcher, daemon=True).start()
    server = ThreadingHTTPServer((HOST, PORT), BridgeHandler)
    print(f"TradeMaster Local App & Antigravity Bridge listening on http://localhost:{PORT} (LS={bool(LS_ADDRESS)}, CloudQueue=ON, Watcher247=ON)", flush=True)
    server.serve_forever()
