#!/bin/bash
set -euo pipefail
project_dir="$(cd "$(dirname "$0")" && pwd)"
source_dir="$project_dir/dist/cep/BokaChoda"
if [[ "${EUID}" -eq 0 ]]; then
    echo "Run this installer as your normal user, without sudo. CEP installs into your user Library." >&2
    exit 1
fi
if [[ ! -f "$source_dir/CSXS/manifest.xml" || ! -f "$source_dir/host.jsx" ]]; then
    echo "Build first: cd \"$project_dir\" && npm run build" >&2
    exit 1
fi
extensions_dir="$HOME/Library/Application Support/Adobe/CEP/extensions"
target_dir="$extensions_dir/com.bokachoda.panel"
mkdir -p "$extensions_dir"
# Stage a complete copy; preserve the previous local build for rollback.
staging_dir="$(mktemp -d "$extensions_dir/.bokachoda-stage.XXXXXX")"
trap 'if [[ -d "$staging_dir" ]]; then rm -rf "$staging_dir"; fi' EXIT
cp -R "$source_dir/." "$staging_dir/"
backup_dir=""
previous_debug="$(defaults read com.adobe.CSXS.12 PlayerDebugMode 2>/dev/null || true)"
if [[ -f "$target_dir/.previous-debug-mode" ]]; then previous_debug="$(cat "$target_dir/.previous-debug-mode")"; fi
if [[ -e "$target_dir" ]]; then
    backup_dir="$(mktemp -d "$extensions_dir/.bokachoda-backup.XXXXXX")"
    mv "$target_dir" "$backup_dir/previous"
fi
if ! mv "$staging_dir" "$target_dir"; then
    if [[ -n "$backup_dir" ]]; then mv "$backup_dir/previous" "$target_dir"; fi
    exit 1
fi
# Local development build is unsigned. CEP 12 is bundled with AE 2026.
printf '%s\n' "$previous_debug" > "$target_dir/.previous-debug-mode"
defaults write com.adobe.CSXS.12 PlayerDebugMode -string 1
echo "Installed CEP panel: $target_dir"
echo "Enabled CEP 12 unsigned development panels (PlayerDebugMode=1)."
if [[ -n "$backup_dir" ]]; then echo "Previous build retained: $backup_dir/previous"; fi
echo "Open Window > Extensions > BokaChoda (Extensions (Legacy) on some hosts)."
echo "Click Reload (or Update) in the panel to load updated tools."
echo "If the old panel has no Reload button, save your work and restart After Effects once."
echo "The old Window > BokaChoda entry is ScriptUI. Close it and use the Extensions entry."
echo "Two-finger scrolling now uses the browser's native scroll area. No Shift key is needed."
