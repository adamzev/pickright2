# The game's local server (npm run servers): like `python -m http.server`,
# but it tells the browser to check for a newer copy every time, so a
# change shows up on a normal reload instead of an old saved page.
import http.server
import sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
http.server.ThreadingHTTPServer(("", port), NoCache).serve_forever()
