# Zauberschach

3D-Schach mit lebendigen Figuren, gebaut mit three.js. Wird eine Figur geschlagen, zoomt die Kamera auf den Zweikampf, und jede Figur kämpft mit ihrer eigenen Waffe.

- **Schach:** zu zweit an einem Gerät oder gegen den Computer
- **Seelenjagd (Roguelite):** Als Held über wechselnde Bretter ziehen, Seelen als Karten sammeln, im richtigen Moment tippen, drei Endgegner besiegen

## Spielen

- **Im Browser:** über GitHub Pages, Ordner `docs/` (Settings → Pages → Branch `main`, Ordner `/docs`)
- **Auf Android:** `Zauberschach.apk` herunterladen und installieren (ab Android 10)

## Selbst bauen

```bash
npm install
```

```bash
bash build-pages.sh
```

Das baut die Browser-Fassung nach `docs/`. Die APK baut `android/build-apk.sh <versionCode> <versionName>`. Dafür braucht es ein JDK und die Android-Build-Tools 36. Fehlt ein Signaturschlüssel, wird ein neuer erzeugt. Eine damit signierte APK lässt sich nicht über die vorhandene installieren.

## Lizenzen

Die Klänge sind bearbeitete Aufnahmen aus [0 A.D.](https://www.wildfiregames.com) (Wildfire Games) und [Flare](https://flarerpg.org) (Clint Bellanger und Mitwirkende) und stehen unter [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Alle weiteren Lizenzen stehen in [LIZENZEN.txt](docs/LIZENZEN.txt).
