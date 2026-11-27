#!/usr/bin/env python3
"""Serve this local PWA at a stable, loopback-only origin. Python 3.8+."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import threading
import webbrowser

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=5173)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("Port must be between 1 and 65535.")
    root = Path(__file__).resolve().parent
    if not (root / "index.html").exists():
        raise SystemExit("The app entry point is missing. Extract the complete ZIP first.")
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as exc:
        raise SystemExit("Could not start the server: %s\nStop the previous server and try again. Do not change ports casually: saved progress belongs to the old origin." % exc)
    url = "http://localhost:%s" % args.port
    print("Little Explorer: Animal Quest v3.06\nOpen " + url + "\nKeep this window open. Press Ctrl+C to stop.\nThis server is available only on this computer.", flush=True)
    if not args.no_browser:
        opener = threading.Timer(0.6, lambda: webbrowser.open(url))
        opener.daemon = True
        opener.start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped. Your browser data has not been deleted.")
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
