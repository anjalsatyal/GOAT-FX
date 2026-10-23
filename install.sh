#!/bin/bash
set -euo pipefail
project_dir="$(cd "$(dirname "$0")" && pwd)"
source_file="$project_dir/dist/BokaChoda.jsx"
if [[ ! -f "$source_file" ]]; then
    echo "Build first: cd \"$project_dir\" && npm run build" >&2
    exit 1
fi
# Compare the version reported by each installed application, not glob order.
best_folder=""
best_version="0"
version_is_newer() {
    /usr/bin/awk -v a="$1" -v b="$2" 'BEGIN {
        na=split(a, aa, /[^0-9]+/); nb=split(b, bb, /[^0-9]+/);
        n=(na>nb?na:nb);
        for(i=1;i<=n;i++){if(aa[i]+0>bb[i]+0)exit 0;if(aa[i]+0<bb[i]+0)exit 1;}
        exit 1;
    }'
}
shopt -s nullglob
for folder in /Applications/Adobe\ After\ Effects*/Scripts/ScriptUI\ Panels; do
    install_root="${folder%/Scripts/ScriptUI Panels}"
    for application in "$install_root"/Adobe\ After\ Effects*.app; do
        version="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$application/Contents/Info.plist" 2>/dev/null || true)"
        [[ "$version" =~ ^[0-9]+([.][0-9]+)*$ ]] || continue
        if [[ -z "$best_folder" ]] || version_is_newer "$version" "$best_version"; then
            best_folder="$folder"
            best_version="$version"
        fi
    done
done
if [[ -z "$best_folder" ]]; then
    echo "No After Effects installation with a ScriptUI Panels folder found under /Applications." >&2
    exit 1
fi
if ! cp "$source_file" "$best_folder/BokaChoda.jsx"; then
    echo "Copy failed. If permission was denied, run: sudo bash \"$project_dir/install.sh\"" >&2
    exit 1
fi
# Assemble the retired filename only for migration cleanup.
legacy_filename="Anime"
legacy_filename="${legacy_filename}ComposerPro.jsx"
if [[ -f "$best_folder/$legacy_filename" ]]; then
    if ! rm "$best_folder/$legacy_filename"; then
        echo "BokaChoda was installed, but the retired panel could not be removed. Run: sudo bash \"$project_dir/install.sh\"" >&2
        exit 1
    fi
    echo "Removed retired panel: $best_folder/$legacy_filename"
fi
echo "Installed After Effects $best_version panel: $best_folder/BokaChoda.jsx"
echo "Restart After Effects, then open Window > BokaChoda."
