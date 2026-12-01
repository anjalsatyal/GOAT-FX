#!/bin/bash
set -euo pipefail
project_dir="$(cd "$(dirname "$0")" && pwd)"
source_dir="$project_dir/dist/cep/EditSuite"
if [[ "${EUID}" -eq 0 ]]; then
    echo "Run this installer as your normal user, without sudo. CEP installs into your user Library." >&2
    exit 1
fi
if [[ ! -f "$source_dir/CSXS/manifest.xml" || ! -f "$source_dir/host.jsx" ]]; then
    echo "Build first: cd \"$project_dir\" && npm run build" >&2
    exit 1
fi
extensions_dir="$HOME/Library/Application Support/Adobe/CEP/extensions"
target_dir="$extensions_dir/com.editsuite.panel"
legacy_id="com.boka"
legacy_dir="$extensions_dir/${legacy_id}choda.panel"
previous_dir="$target_dir"
if [[ ! -e "$previous_dir" && -e "$legacy_dir" ]]; then previous_dir="$legacy_dir"; fi
backup_root="${extensions_dir%/*}/EDIT SUITE Backups"
mkdir -p "$extensions_dir"
# Stage a complete copy; preserve the previous local build for rollback.
staging_dir="$(mktemp -d "$extensions_dir/.edit-suite-stage.XXXXXX")"
trap 'if [[ -d "$staging_dir" ]]; then rm -rf "$staging_dir"; fi' EXIT
cp -R "$source_dir/." "$staging_dir/"
backup_dir=""
previous_debug="$(defaults read com.adobe.CSXS.12 PlayerDebugMode 2>/dev/null || true)"
if [[ -f "$previous_dir/.previous-debug-mode" ]]; then previous_debug="$(cat "$previous_dir/.previous-debug-mode")"; fi
if [[ -e "$previous_dir" ]]; then
    mkdir -p "$backup_root"
    backup_dir="$(mktemp -d "$backup_root/build.XXXXXX")"
    mv "$previous_dir" "$backup_dir/previous"
fi
if ! mv "$staging_dir" "$target_dir"; then
    if [[ -n "$backup_dir" ]]; then mv "$backup_dir/previous" "$previous_dir"; fi
    exit 1
fi
if [[ -e "$legacy_dir" ]]; then
    mkdir -p "$backup_root"
    legacy_backup="$(mktemp -d "$backup_root/build.XXXXXX")"
    mv "$legacy_dir" "$legacy_backup/previous"
    echo "Previous installation retained: $legacy_backup/previous"
fi
# Local development build is unsigned. CEP 12 is bundled with AE 2026.
printf '%s\n' "$previous_debug" > "$target_dir/.previous-debug-mode"
defaults write com.adobe.CSXS.12 PlayerDebugMode -string 1
echo "Installed CEP panel: $target_dir"
echo "Enabled CEP 12 unsigned development panels (PlayerDebugMode=1)."
if [[ -n "$backup_dir" ]]; then echo "Previous build retained: $backup_dir/previous"; fi
echo "Open Window > Extensions > EDIT SUITE (Extensions (Legacy) on some hosts)."
echo "Restart After Effects after upgrading from the previous panel name."
echo "For later updates, click Reload (or Update) in the panel."
