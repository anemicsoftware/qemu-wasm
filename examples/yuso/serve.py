from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        super().end_headers()


root = Path(__file__).resolve().parent / "build/site"
ThreadingHTTPServer(("127.0.0.1", 8090), partial(Handler, directory=root)).serve_forever()
