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
    """Polls GitHub Issues labeled 'ai-warroom' every 20s so tasks sent from Android HP auto-run in Antigravity PC!"""
    dispatched = load_dispatched_issues()
    while True:
        try:
            url = f"https://api.github.com/repos/{GITHUB_REPO}/issues?labels=ai-warroom&state=open&per_page=10"
            req = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json", "User-Agent": "TradeMaster-Bridge"})
            with urllib.request.urlopen(req, timeout=12) as resp:
                issues = json.loads(resp.read().decode("utf-8"))
            if isinstance(issues, list):
                for iss in reversed(issues):
                    num = iss.get("number")
                    if not num or num in dispatched:
                        continue
                    raw_title = (iss.get("title") or "").replace("[AI War Room]", "").strip()
                    body_text = (iss.get("body") or "").strip()
                    labels = [lb.get("name", "") for lb in (iss.get("labels") or [])]
                    owner = "analyst" if "analyst" in labels else "engineer" if "engineer" in labels else "pm"
                    res = dispatch_to_antigravity(raw_title, owner, body_text, f"HP ANDROID (GitHub Issue #{num})")
                    if res.get("ok"):
                        dispatched.add(num)
                        save_dispatched_issues(dispatched)
                        print(f"[Cloud Queue] Auto-dispatched GitHub Issue #{num} -> Antigravity!", flush=True)
        except Exception:
            pass
        time.sleep(20)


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

        role_map = {
            "pm": "Head of Product Trading (VegaPM) + Principal Full-Stack Engineer (NovaDev)",
            "engineer": "Principal Full-Stack Engineer (NovaDev)",
            "analyst": "Elite Quant & Astronacci Analyst (AstraQuant) + Principal Full-Stack Engineer (NovaDev)",
        }
        role_desc = role_map.get(owner, role_map["pm"])

        if owner == "analyst":
            prompt_text = (
                f"[AUTO-DISPATCH ANALYST DARI TRADEMASTER AI WAR ROOM]\n"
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
                f"[AUTO-DISPATCH DARI TRADEMASTER AI WAR ROOM]\n"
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

        res = call_antigravity("CreateConversation", req_payload)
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
    server = ThreadingHTTPServer((HOST, PORT), BridgeHandler)
    print(f"TradeMaster Local App & Antigravity Bridge listening on http://localhost:{PORT} (LS={bool(LS_ADDRESS)})", flush=True)
    server.serve_forever()
