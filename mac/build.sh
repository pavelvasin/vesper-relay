#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
html="${1:-}"
app="${2:-dist/Vesper Relay.app}"
if [[ -n "$html" && ! -f "$html" ]]; then echo "Build an offline HTML file first with build.py" >&2; exit 1; fi
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" dist/cache dist/AppIcon.iconset
export CLANG_MODULE_CACHE_PATH="$PWD/dist/cache"
if [[ -n "$html" ]]; then
  cp "$html" "$app/Contents/Resources/index.html"
else
  python3 build.py --resources "$app/Contents/Resources"
fi
cp mac/Info.plist "$app/Contents/Info.plist"
swiftc -module-cache-path "$CLANG_MODULE_CACHE_PATH" mac/Icon.swift -o dist/Icon
dist/Icon dist/AppIcon.iconset
iconutil -c icns dist/AppIcon.iconset -o "$app/Contents/Resources/AppIcon.icns"
swiftc -O -module-cache-path "$CLANG_MODULE_CACHE_PATH" -target "$(uname -m)-apple-macosx13.0" mac/App.swift -o "$app/Contents/MacOS/VesperRelay"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
plutil -lint "$app/Contents/Info.plist"
