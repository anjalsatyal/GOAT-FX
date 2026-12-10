#!/bin/bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
    echo 'Usage: bash test-probe.sh "/path/to/Premiere Pro C++ SDK"' >&2
    exit 1
fi

source_dir="$(cd "$(dirname "$0")" && pwd)"
headers="${1%/}/Examples/Headers"
test_dir="$(mktemp -d "${TMPDIR:-/tmp}/goatfx-probe-test.XXXXXX")"
trap 'rm -rf "$test_dir"' EXIT

xcrun clang++ -std=c++17 -fobjc-arc -arch arm64 -mmacosx-version-min=14.0 \
    -isystem "$headers" -Wall -Wextra -Werror -Wno-unused-function \
    "$source_dir/FrameProbeTest.mm" -framework Foundation -framework CoreGraphics \
    -framework ImageIO -framework UniformTypeIdentifiers -o "$test_dir/frame-probe-test"
"$test_dir/frame-probe-test" "$test_dir/frame.jpg"
