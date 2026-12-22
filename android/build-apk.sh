#!/bin/bash
# Baut die signierte APK. Braucht JDK, Android build-tools 36 und platform 36 (Pfad in ASDK).
set -e; ASDK=${ASDK:-/opt/asdk}; BT=$ASDK/bt/android-16; JAR=$ASDK/pf/android-36/android.jar; VC=${1:-1}; VN=${2:-1.0}
cd "$(dirname "$0")"; bash ../check.sh; rm -rf out; mkdir -p out/assets/www out/cls
python3 - <<'P'
import re
s=open('../dist/index.html').read();i=s.index('<script type="module">')+22;j=s.rindex('</script>')
open('out/app.src.js','w').write(s[i:j]);h=s[:i-22]+'<script type="module" src="/app.js"></script>'+s[j+9:]
h=re.sub(r'<link rel="preconnect"[^>]*>\n','',h);h=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>','<link rel="stylesheet" href="/fonts.css">',h);h=re.sub(r'<script type="importmap">.*?</script>\n','',h);h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h)
h=re.sub(r'<a href="(https://[^"]*)"[^>]*>(.*?)</a>',r'\2',h)
assert 'https://' not in h, re.findall(r'https://\S+',h)
open('out/assets/www/index.html','w').write(h)
P
cp out/app.src.js ../.app.src.js; (cd .. && node_modules/.bin/esbuild .app.src.js --bundle --format=esm --target=chrome100 --legal-comments=inline --outfile=android/out/assets/www/app.js); rm ../.app.src.js
cp fonts/* LIZENZEN.txt out/assets/www/
$BT/aapt2 compile --dir res -o out/res.zip
$BT/aapt2 link -o out/base.apk -I $JAR --manifest AndroidManifest.xml -A out/assets --min-sdk-version 29 --target-sdk-version 35 --version-code $VC --version-name $VN --java out out/res.zip
javac -nowarn --release 17 -cp $JAR -d out/cls java/de/zauberschach/spiel/*.java
$BT/d8 --release --lib $JAR --min-api 29 --output out out/cls/de/zauberschach/spiel/*.class
(cd out && zip -q base.apk classes.dex); $BT/zipalign -f -P 16 4 out/base.apk out/al.apk
[ -f schluessel.jks ] || { openssl rand -hex 16 > schluessel.txt; keytool -genkeypair -keystore schluessel.jks -alias spiel -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Zauberschach" -storepass "$(cat schluessel.txt)" 2>/dev/null; chmod 600 schluessel.*; }
$BT/apksigner sign --ks schluessel.jks --ks-pass file:schluessel.txt --out ../Zauberschach.apk out/al.apk; rm -f ../Zauberschach.apk.idsig
$BT/apksigner verify --print-certs ../Zauberschach.apk | head -2; $BT/aapt2 dump badging ../Zauberschach.apk | grep -E "^package|sdkVersion|targetSdk|uses-perm|launchable|application:"; ls -la ../Zauberschach.apk
