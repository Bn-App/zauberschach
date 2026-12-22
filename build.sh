#!/bin/bash
# fügt die Quelldateien zu einer lesbaren index.html zusammen
cd "$(dirname "$0")"; mkdir -p dist; { cat src/00_head.html src/0[1-7]*.js; echo '</script></body></html>'; } > dist/index.html; wc -c dist/index.html
