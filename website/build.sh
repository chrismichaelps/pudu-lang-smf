#!/usr/bin/env bash
# Builds the Pudu SMF documentation site into website/_site using pudu-lang-docgen.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(dirname "$here")"
generator="$(cd "${1:?usage: build.sh <path to pudu-lang-docgen>}" && pwd)"

cd "$root"
# The release notes live at the repository root as history; the generator reads content only inside website/.
rm -rf website/release-notes
cp -R release-notes website/release-notes
mkdir -p website/template/public/banners
pudu run website/Banners.pudu
pudu run website/Styles.pudu
pudu run website/Scripts.pudu
pudu run website/Catalogue.pudu
rsvg-convert -w 1200 -h 630 website/template/public/social.svg -o website/template/public/social.png

cache="$here/.cache/docgen"
rm -rf "$cache"
mkdir -p "$here/.cache"
cp -R "$generator" "$cache"
sed -i.bak 's/written.concat(&answered.body)/written.concat(answered.body)/' "$cache/src/PuduLangDocgen/Serve.pudu"

rm -rf "$here/_site" "$here/.docgen/cache"

cd "$cache"
pudu run examples/Cli.pudu build "$here"
