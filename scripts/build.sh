#!/usr/bin/env bash
# Builds one zip per browser into dist/, so neither browser warns about the
# keys that only the other one uses.
#   Chrome, Edge, Brave: no background.scripts, no browser_specific_settings.
#   Firefox: no background.service_worker, no offscreen permission or files.
# Usage: scripts/build.sh [version]   (default: version from manifest.json)
set -euo pipefail

cd "$(dirname "$0")/.."
VERSION="${1:-$(jq -r .version manifest.json)}"
DIST=dist

rm -rf "$DIST"
mkdir -p "$DIST/chrome" "$DIST/firefox"

for target in chrome firefox; do
  cp -R ./*.html ./*.js icons "$DIST/$target/"
done

jq --arg v "$VERSION" '.version = $v
  | del(.background.scripts, .browser_specific_settings)' \
  manifest.json > "$DIST/chrome/manifest.json"

jq --arg v "$VERSION" '.version = $v
  | del(.background.service_worker)
  | .permissions -= ["offscreen"]' \
  manifest.json > "$DIST/firefox/manifest.json"
rm "$DIST/firefox/offscreen.html" "$DIST/firefox/offscreen.js"

for target in chrome firefox; do
  (cd "$DIST/$target" && zip -qr "../tabocalypse-$target-$VERSION.zip" .)
done

ls -1 "$DIST"/*.zip
