#!/bin/bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
    echo 'Usage: bash build-probe.sh "/path/to/Premiere Pro C++ SDK"' >&2
    exit 1
fi

source_dir="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$source_dir/../../.." && pwd)"
headers="${1%/}/Examples/Headers"
bundle="$repo/dist/native/GOAT FX Frame Probe.bundle"

if [[ ! -f "$headers/PrSDKTransmit.h" ]]; then
    echo "PrSDKTransmit.h was not found in $headers" >&2
    exit 1
fi

mkdir -p "$bundle/Contents/MacOS"
cp "$source_dir/Info.plist" "$bundle/Contents/Info.plist"
xcrun clang++ -std=c++17 -fobjc-arc -fvisibility=hidden -arch arm64 \
    -mmacosx-version-min=14.0 -isystem "$headers" -Wall -Wextra -Werror -O2 \
    -bundle "$source_dir/FrameProbe.mm" \
    -framework Foundation -framework CoreGraphics -framework ImageIO \
    -framework UniformTypeIdentifiers -o "$bundle/Contents/MacOS/GoatFXFrameProbe"
# Seal the local arm64 test bundle with an ad hoc signature.
codesign --force --sign - "$bundle"
codesign --verify --strict "$bundle"
plutil -lint "$bundle/Contents/Info.plist"
file "$bundle/Contents/MacOS/GoatFXFrameProbe"
echo "Built $bundle"
