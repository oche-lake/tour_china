"""Serve the static site to Playwright, including parallel offline downloads."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os


class TestServer(ThreadingHTTPServer):
    # Chromium workers can open more connections at once than Python's default queue of five.
    request_queue_size = 64


if __name__ == '__main__':
    handler = partial(SimpleHTTPRequestHandler, directory=os.getenv('SITE_ROOT', '.'))
    with TestServer(('127.0.0.1', 4173), handler) as server:
        server.serve_forever()
