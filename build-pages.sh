#!/bin/bash
# Baut die Browser-Fassung für GitHub Pages nach docs/. Alles liegt lokal, es wird nichts von fremden Servern geladen.
set -e; cd "$(dirname "$0")"; bash check.sh; rm -rf docs; mkdir docs
python3 - <<'P'
import re
s=open('dist/index.html').read();i=s.index('<script type="module">')+22;j=s.rindex('</script>')
open('.app.src.js','w').write(s[i:j]);h=s[:i-22]+'<script type="module" src="app.js"></script>'+s[j+9:]
h=re.sub(r'<link rel="preconnect"[^>]*>\n','',h);h=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>','<link rel="stylesheet" href="fonts.css">',h);h=re.sub(r'<script type="importmap">.*?</script>\n','',h);h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h)
if not h.lstrip().lower().startswith('<!doctype'): h='<!DOCTYPE html>\n'+h
open('docs/index.html','w').write(h)
P
node_modules/.bin/esbuild .app.src.js --bundle --minify --format=esm --target=chrome100 --legal-comments=eof --outfile=docs/app.js; rm .app.src.js
cp android/fonts/* android/LIZENZEN.txt docs/; sed -i 's#url(\(["'"'"']\?\)/#url(\1#g' docs/fonts.css; touch docs/.nojekyll
