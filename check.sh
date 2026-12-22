#!/bin/bash
# baut und prüft die Syntax des zusammengefügten Moduls
cd "$(dirname "$0")" && bash build.sh && python3 -c "
s=open('dist/index.html').read();i=s.index('<script type=\"module\">')+22;open('/tmp/zs_check.mjs','w').write(s[i:s.rindex('</script>')])" && node --check /tmp/zs_check.mjs
