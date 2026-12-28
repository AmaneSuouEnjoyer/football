@echo off
setlocal
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY (
  echo Python 3 was not found in PATH. Please install Python 3.
  pause
  exit /b 1
)
%PY% -c "import sys; s=open(sys.argv[1],encoding='utf-8').read().replace('\r\n','\n'); exec(s.split('\n#===PY'+'THON===\n',1)[1],{'__name__':'__main__'})" "%~f0"
pause
exit /b

#===PYTHON===
import json
import os
import shutil
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.getcwd()
DATA_FILE = os.path.join(ROOT, "sl-data.js")
HTML_FILE = "superlig-38-0-0.html"


def rotate_and_save(payload: dict) -> None:
    bak1 = os.path.join(ROOT, "sl-data.bak1.js")
    bak2 = os.path.join(ROOT, "sl-data.bak2.js")
    bak3 = os.path.join(ROOT, "sl-data.bak3.js")
    tmp = os.path.join(ROOT, "sl-data.js.tmp")

    if os.path.exists(bak2):
        os.replace(bak2, bak3)
    if os.path.exists(bak1):
        os.replace(bak1, bak2)
    if os.path.exists(DATA_FILE) and os.path.getsize(DATA_FILE) > 0:
        shutil.copy2(DATA_FILE, bak1)

    js = (
        "window.SL_DEFAULTS="
        + json.dumps(payload, ensure_ascii=True, separators=(",", ":")).replace("<", "\\u003c")
        + ";\n"
    )
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write(js)
    os.replace(tmp, DATA_FILE)


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def guess_type(self, path):
        if str(path).lower().endswith(".js"):
            return "application/javascript; charset=utf-8"
        if str(path).lower().endswith(".html"):
            return "text/html; charset=utf-8"
        if str(path).lower().endswith(".css"):
            return "text/css; charset=utf-8"
        return super().guess_type(path)

    def do_POST(self):
        if self.path.split("?", 1)[0] != "/api/save":
            self.send_error(404, "Not found")
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length)
            data = json.loads(raw.decode("utf-8"))
            if not isinstance(data, dict):
                raise ValueError("Expected JSON object")
            rotate_and_save(data)
            body = b'{"ok":true}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            print(f"[SAVE] Updated sl-data.js ({len(data.get('players', []))} players)")
        except Exception as e:
            msg = json.dumps({"ok": False, "error": str(e)}).encode("utf-8")
            self.send_response(400)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(msg)))
            self.end_headers()
            self.wfile.write(msg)
            print(f"[SAVE ERROR] {e}")

    def log_message(self, fmt, *args):
        pass


def main():
    os.chdir(ROOT)
    server = None
    for port in list(range(8000, 8021)) + [0]:
        try:
            server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
            break
        except OSError:
            continue
    if server is None:
        raise RuntimeError("Could not bind a local port.")

    port = server.server_address[1]
    url = f"http://localhost:{port}/{HTML_FILE}"
    print(f"Super Lig 38-0-0 running at {url}")
    if os.path.exists(DATA_FILE):
        print(f"Loaded: {DATA_FILE}")
    else:
        print("Note: sl-data.js not found yet (game will use built-in SEED until you save).")
    print("Keep this window open while playing. Press Ctrl+C or close it when done.")

    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()