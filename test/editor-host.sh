#!/usr/bin/env bash
# Test the actual VSIX without installing into a developer's normal profile.
set -euo pipefail
archive=${1:?Pass the local VSIX path}
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
unzip -q "$archive" -d "$root/package"
mkdir -p "$root/extensions" "$root/fixture/node_modules/playroom-theme"
cp package.json catalog.json "$root/fixture/node_modules/playroom-theme/"
mkdir -p "$root/fixture/legacy/node_modules/playroom-theme"
printf '%s\n' '{"name":"playroom-theme","version":"0.14.0"}' > "$root/fixture/legacy/node_modules/playroom-theme/package.json"
extra=()
if [[ -n "${ASTRO_VSCODE_PATH:-}" ]]; then
  extra+=("--extensionDevelopmentPath=$ASTRO_VSCODE_PATH")
  touch "$root/fixture/astro.config.mjs"
fi
code --wait --verbose --user-data-dir "$root/profile" --extensions-dir "$root/extensions" \
  --disable-updates --disable-telemetry --skip-welcome --skip-release-notes \
  --extensionDevelopmentPath="$root/package/extension" ${extra[@]+"${extra[@]}"} \
  --extensionTestsPath="$PWD/test/editor-host.cjs" "$root/fixture"
cat "$root/fixture/result.txt"
if [[ -n "${ASTRO_VSCODE_PATH:-}" ]]; then
  grep -q Astro "$root/fixture/result.txt"
fi
