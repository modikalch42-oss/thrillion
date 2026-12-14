"""Local dev server for Thrillion: no caching, and PUT /__shot/<name>.png saves a canvas capture to tools/shots/."""
import functools
import http.server
import os
import re
import sys

SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_PUT(self):
        # dev only: save a canvas capture sent from the page into the scratchpad
        m = re.fullmatch(r"/__shot/([a-z0-9_-]{1,40})\.png", self.path)
        if not m:
            self.send_error(404)
            return
        n = int(self.headers.get("Content-Length", 0))
        data = self.rfile.read(min(n, 20_000_000))
        os.makedirs(SHOTS, exist_ok=True)
        with open(os.path.join(SHOTS, m.group(1) + ".png"), "wb") as f:
            f.write(data)
        self.send_response(204)
        self.end_headers()

    def log_message(self, *args):
        pass


root = sys.argv[1]
port = int(sys.argv[2]) if len(sys.argv) > 2 else 8765
server = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(NoCache, directory=root))
server.serve_forever()
