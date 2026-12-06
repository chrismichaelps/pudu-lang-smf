#!/usr/bin/env bash
# Builds the Pudu SMF documentation site into website/_site using pudu-lang-docgen.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(dirname "$here")"
generator="$(cd "${1:?usage: build.sh <path to pudu-lang-docgen>}" && pwd)"

cd "$root"
pudu run website/Styles.pudu
pudu run website/Scripts.pudu

cache="$here/.cache/docgen"
rm -rf "$cache"
mkdir -p "$here/.cache"
cp -R "$generator" "$cache"
sed -i.bak 's/written.concat(&answered.body)/written.concat(answered.body)/' "$cache/src/PuduLangDocgen/Serve.pudu"

rm -rf "$here/_site" "$here/.docgen/cache"

cd "$cache"
pudu run examples/Cli.pudu build "$here"
