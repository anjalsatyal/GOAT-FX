#!/bin/bash
set -euo pipefail
project_dir="$(cd "$(dirname "$0")" && pwd)"
# CEP is now the primary UI. Keep install-scriptui.sh for the legacy fallback.
exec bash "$project_dir/install-cep.sh" "$@"
