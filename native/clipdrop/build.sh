#!/bin/bash
set -euo pipefail
dir="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
for arch in arm64 x86_64; do
    swiftc -module-cache-path "${TMPDIR:-/tmp}/goatfx-swift-cache" -target "$arch-apple-macosx12.0" "$dir/main.swift" -o "$tmp/$arch"
done
lipo -create "$tmp/arm64" "$tmp/x86_64" -output "$1"
