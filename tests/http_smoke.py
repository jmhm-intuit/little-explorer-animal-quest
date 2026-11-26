#!/usr/bin/env python3
"""Verify static root and GitHub-style project-path serving using HTTP (stdlib only)."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import urlopen
from urllib.parse import urlsplit, unquote
import argparse, hashlib, json, re, threading
ROOT=Path(__file__).resolve().parents[1]

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site',default='.')
    args=parser.parse_args()
    site=(ROOT/args.site).resolve()
    sw=(site/'sw.js').read_text()
    paths=json.loads(re.search(r'const CORE_ASSETS = (\[.*?\]);',sw,re.S).group(1))
    class Handler(SimpleHTTPRequestHandler):
        def translate_path(self,path):
            rel=unquote(urlsplit(path).path)
            if rel.startswith('/animal-quest/'):rel=rel[len('/animal-quest/'):]
            else:rel=rel.lstrip('/')
            target=(site/rel).resolve()
            return str(target if target.is_relative_to(site) else site/'__not_found__')
        def log_message(self,*args):pass
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    checked=0
    try:
        for prefix in ['/','/animal-quest/']:
            for path in paths+['./sw.js']:
                base='http://127.0.0.1:'+str(server.server_port)+prefix
                with urlopen(base+path.removeprefix('./'),timeout=10) as r:
                    actual=r.read()
                    local=site/('index.html' if path=='./' else path.removeprefix('./'))
                    assert actual==local.read_bytes(),path
                    if path.endswith('.js'):assert 'javascript' in r.headers.get_content_type()
                    if path.endswith('.css'):assert r.headers.get_content_type()=='text/css'
                    checked+=1
        print('PASS: %d HTTP responses exactly match source bytes at root and project subpath.'%checked)
        report={'result':'PASS','checks':checked,'browser':False,'paths':['/','/animal-quest/']}
        (ROOT/'test-results').mkdir(exist_ok=True)
        (ROOT/'test-results/http-results.json').write_text(json.dumps(report,indent=2)+'\n')
    finally:
        server.shutdown();server.server_close()
if __name__=='__main__':main()
