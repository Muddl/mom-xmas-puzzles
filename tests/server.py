# Serves this folder to the tests: python3 tests/server.py 4173  (0 picks a free port)
# Python's own server lets only 5 connections wait, so a page with more files than that can stall for seconds.
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ThreadingHTTPServer.request_queue_size = 128
server = ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), SimpleHTTPRequestHandler)
print("port", server.server_port, flush=True)
server.serve_forever()
