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
    import socket
    import ssl
    tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls.load_cert_chain(sys.argv[2], sys.argv[3])

    class Secure(NoCache):
        def setup(self):
            self.request.settimeout(20)
            self.plain = self.request.recv(1, socket.MSG_PEEK) != b"\x16"  # typed http:// by mistake
            if not self.plain:
                self.request = tls.wrap_socket(self.request, server_side=True)
            super().setup()

        def do_GET(self):
            if not self.plain:
                return super().do_GET()
            self.send_response(302)  # the same page, over https
            self.send_header("Location", f"https://{self.headers.get('Host', 'localhost')}{self.path}")
            self.end_headers()

        def finish(self):
            super().finish()
            if not self.plain:
                try:
                    self.request.close()
                except OSError:
                    pass


    class Quiet(Server):
        def handle_error(self, request, client_address):
            if not isinstance(sys.exc_info()[1], (OSError, ssl.SSLError)):  # a phone that hung up, or didn't like the certificate
                super().handle_error(request, client_address)

    server.server_close()
    server = Quiet(("", port), Secure)
server.serve_forever()
