# -*- coding: utf-8 -*-
"""Optional, loopback-only relay for the HealthInfo model demonstration."""

import http.client
import http.server
import json
import re
from urllib.parse import urlsplit

PORT = 11435
ORIGINS = {
    "https://health-info-demo.vercel.app",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
}
ROUTES = {("GET", "/api/tags"), ("POST", "/api/generate")}
LIMIT = 128 * 1024


def valid_request(origin, host, method, path):
    return (
        origin in ORIGINS
        and host == f"127.0.0.1:{PORT}"
        and (method, path) in ROUTES
        and urlsplit(path).path == path
    )


def generation(body):
    obj = json.loads(body)
    if not isinstance(obj, dict):
        raise ValueError
    model = obj.get("model")
    prompt = obj.get("prompt")
    if not isinstance(model, str) or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,95}", model):
        raise ValueError
    if "cloud" in model.lower() or not isinstance(prompt, str) or not prompt:
        raise ValueError
    request = {
        "model": model, "prompt": prompt, "stream": False,
        "options": {"temperature": 0.2, "num_predict": 1200},
    }
    if obj.get("format") == "json":
        request["format"] = "json"
    return json.dumps(request).encode()


class Relay(http.server.BaseHTTPRequestHandler):
    timeout = 15

    def _send(self, status, body=b"", allowed=False):
        self.send_response(status)
        if allowed:
            self.send_header("Access-Control-Allow-Origin", self.headers["Origin"])
            self.send_header("Vary", "Origin")
            if self.command == "OPTIONS":
                self.send_header("Access-Control-Allow-Methods", self.headers["Access-Control-Request-Method"])
                self.send_header("Access-Control-Allow-Headers", "Content-Type")
                self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _handle(self):
        method = self.command
        if method == "OPTIONS":
            method = self.headers.get("Access-Control-Request-Method")
        if not valid_request(self.headers.get("Origin"), self.headers.get("Host"), method, self.path):
            return self._send(403)
        if self.command == "OPTIONS":
            return self._send(204, allowed=True)
        body = None
        if method == "POST":
            if self.headers.get_content_type() != "application/json" or "Transfer-Encoding" in self.headers:
                return self._send(415)
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if not 0 < size <= LIMIT:
                    return self._send(413)
                body = generation(self.rfile.read(size))
            except (ValueError, RecursionError):
                return self._send(400)
        # No system HTTP proxy, redirect following or forwarded client headers.
        conn = http.client.HTTPConnection("127.0.0.1", 11434, timeout=120)
        try:
            conn.request(method, self.path, body, {"Content-Type": "application/json"})
            response = conn.getresponse()
            data = response.read(2 * 1024 * 1024 + 1)
            if response.status != 200 or len(data) > 2 * 1024 * 1024:
                return self._send(502, allowed=True)
            self._send(200, data, allowed=True)
        except (OSError, http.client.HTTPException):
            self._send(502, allowed=True)
        finally:
            conn.close()

    do_GET = do_POST = do_OPTIONS = _handle

    def log_message(self, *_):
        pass


if __name__ == "__main__":
    print(f"HealthInfo · 127.0.0.1:{PORT} · Ctrl+C de dung")
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Relay) as server:
        server.serve_forever()
