#!/bin/bash
# Baut das Spiel und legt das Ergebnis in die Spielesammlung (../games/games/elmos-sky).
# Die Spielesammlung hat keinen Build-Schritt: ausgeliefert wird dort genau diese Kopie.
# Danach in ../games committen (in der Nachricht den Commit von hier nennen) und dort deployen.
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="../games/games/elmos-sky"
test -d ../games/games || { echo "❌ ../games/games fehlt – Abbruch." >&2; exit 1; }
npm run build
rm -rf "$TARGET"
mkdir -p "$TARGET"
cp -R dist/. "$TARGET/"
echo "✅ $(du -sh "$TARGET" | cut -f1) nach $TARGET kopiert ($(git rev-parse --short HEAD))"
