# The game's local server (npm run servers): like `python -m http.server`,
# but it tells the browser to check for a newer copy every time, so a
# change shows up on a normal reload instead of an old saved page.
import http.server
import sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # how many requests can wait in line. The normal 5 is too few: the game asks
    # for 40-odd files at once, and Windows refuses the rest, so the page breaks.
    request_queue_size = 128


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
server = Server(("", port), NoCache)
# `serve-nocache.py 8443 cert.pem key.pem`: over https, which phones need before
# they share their tilt (?tilt, blockdash-controls.js)
if len(sys.argv) > 3:
    import ssl
    tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls.load_cert_chain(sys.argv[2], sys.argv[3])
    server.socket = tls.wrap_socket(server.socket, server_side=True, do_handshake_on_connect=False)
server.serve_forever()
