#!/usr/bin/env bash
# Assembles website/_site into Vercel's prebuilt output layout at .vercel/output.
# Deploy with: vercel deploy --prebuilt [--prod]
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(dirname "$here")"
site="$here/_site"
output="$root/.vercel/output"

if [[ ! -f "$site/index.html" ]]; then
  echo "no built site at $site; run website/build.sh first" >&2
  exit 1
fi

rm -rf "$output"
mkdir -p "$output/static"
cp -R "$site/." "$output/static/"

# Security headers apply to every response. Generated assets are fingerprint-free,
# so they revalidate; banners and fonts change only with a rebuild and cache for a day.
cat > "$output/config.json" <<'JSON'
{
  "version": 3,
  "routes": [
    {
      "src": "/(.*)",
      "headers": {
        "x-content-type-options": "nosniff",
        "referrer-policy": "strict-origin-when-cross-origin",
        "x-frame-options": "DENY",
        "permissions-policy": "camera=(), microphone=(), geolocation=()",
        "strict-transport-security": "max-age=63072000; includeSubDomains; preload"
      },
      "continue": true
    },
    { "src": "^/public/banners/(.*)$", "headers": { "cache-control": "public, max-age=86400, stale-while-revalidate=604800" }, "continue": true },
    { "src": "^/(?:public|_assets)/(.*)$", "headers": { "cache-control": "public, max-age=0, must-revalidate" }, "continue": true },
    { "handle": "filesystem" },
    { "src": "^/(.+?)/?$", "dest": "/$1.html", "check": true },
    { "src": "^/(.+?)/?$", "dest": "/$1/index.html", "check": true },
    { "handle": "error" },
    { "status": 404, "src": "^(?!/api).*$", "dest": "/404.html" }
  ]
}
JSON

echo "prebuilt output ready at $output"
