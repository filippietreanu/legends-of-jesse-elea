# A tiny web server that serves the built game the way GitHub Pages does (under /legends-of-jesse-elea/), for the app tests.
import http.server, os, shutil, tempfile, threading
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'source', os.environ.get('GAME_DIST', 'dist'))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json', '.js': 'text/javascript'}
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'max-age=600'); super().end_headers()
def serve(port=8099):
    root = tempfile.mkdtemp(); site = os.path.join(root, 'legends-of-jesse-elea'); shutil.copytree(SRC, site)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), lambda *a, **k: H(*a, directory=root, **k)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://localhost:{port}/legends-of-jesse-elea/', site, srv
