#!/usr/bin/env bash
set -euo pipefail

# Cloudflare Pages build for this static site.
# It regenerates SEO pages (clean paths + sitemap) from the JSON content and
# copies only public website files into _site.

python3 scripts/generate_static_pages.py

OUT_DIR="_site"
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

# Static site files and assets. Prerendered route directories are not listed
# here: the generator owns them and reports them with --list-output-dirs.
STATIC_PATHS="index.html robots.txt sitemap.xml _headers _redirects css js img assets content"
ROUTE_DIRS="$(python3 scripts/generate_static_pages.py --list-output-dirs | tr -d '\r')"

for path in $STATIC_PATHS $ROUTE_DIRS; do
  if [ -e "$path" ]; then
    cp -R "$path" "$OUT_DIR/"
  fi
done

# Admin V2: never silently skip the CMS on a production deployment.
# Previously Pages could succeed without rebuilding /admin-v2/.
if [ ! -d node_modules/vite ]; then
  echo "Admin V2 dependencies missing: installing from package-lock.json."
  npm ci --no-audit --no-fund
fi

# Readable deployment identifier to verify which CMS build is actually served.
DEPLOY_SHA="${CF_PAGES_COMMIT_SHA:-${GITHUB_SHA:-}}"
if [ -z "$DEPLOY_SHA" ]; then
  DEPLOY_SHA="$(git rev-parse HEAD 2>/dev/null || printf unknown)"
fi
printf 'commit=%s\nbuilt_at_utc=%s\n' "$DEPLOY_SHA" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > cms-v2/public/release.txt

npm run --silent cms:build
test -s cms-v2/dist/index.html
test -s cms-v2/dist/release.txt
rm -rf "$OUT_DIR/admin-v2"
cp -R cms-v2/dist "$OUT_DIR/admin-v2"
echo "Admin V2 published in $OUT_DIR/admin-v2 (commit: $DEPLOY_SHA)"
printf '\n# Old Decap CMS address (removed): Admin V2 replaces it.\n/admin /admin-v2/ 301\n/admin/* /admin-v2/ 301\n' >> "$OUT_DIR/_redirects"

# Toggle both standalone games in js/site-core.js (gamesPublic).
GAMES_PUBLIC="$(python3 -c 'from scripts.site_data import CONFIG; print("yes" if CONFIG.get("gamesPublic") else "no")')"
if [ "$GAMES_PUBLIC" = "yes" ]; then
  # Game "CUS Trento - Si riparte dallo 0-3": source in gioco-src/, published at /game/.
  # A broken game build must never block the website: warn and skip it instead.
  if npm --prefix gioco-src ci --no-audit --no-fund && npm --prefix gioco-src run build && test -s gioco-src/dist/index.html; then
    rm -rf "$OUT_DIR/game"
    cp -R gioco-src/dist "$OUT_DIR/game"
    echo "Game published in $OUT_DIR/game"
  else
    echo "WARNING: game build failed, /game/ not published in this deployment" >&2
  fi

  # CUS Career: sources in career/, published at /career/. The route is owned by
  # this step only (it is not a generator page, so it is never listed in
  # ROUTE_DIRS). Vite writes straight into _site/career and empties that folder
  # alone. The site menu and the sitemap point to /career/, so a broken build
  # must fail the deployment instead of publishing a dead link.
  (cd career && npx vite build --config vite.config.ts --outDir "../$OUT_DIR/career" --emptyOutDir)
  test -s "$OUT_DIR/career/index.html"
  echo "CUS Career published in $OUT_DIR/career"
else
  echo "Games temporarily hidden; /career/ and /game/ not published."
fi

# The frontend loads content/data.json at runtime. The source content/data.json
# is only a base dataset, while current editorial data lives in
# content/cms/*.json. Publish the same merged dataset the generator used so CMS
# edits reach the frontend with every deployment.
python3 scripts/site_data.py merge --root "$OUT_DIR"

# Every URL in the sitemap must be served by a prerendered page, otherwise the
# SPA fallback would silently answer with the home page.
python3 - <<'PY'
import re
import sys
from pathlib import Path

site = Path("_site")
sitemap = (site / "sitemap.xml").read_text(encoding="utf-8")
missing = []
for loc in re.findall(r"<loc>https?://[^/]+(/[^<]*)</loc>", sitemap):
    page = site / loc.strip("/") / "index.html" if loc != "/" else site / "index.html"
    if not page.is_file():
        missing.append(loc)
if missing:
    print(f"ERROR: {len(missing)} sitemap URLs have no prerendered page in _site, e.g. {missing[:5]}", file=sys.stderr)
    sys.exit(1)
print("Sitemap URLs all published.")
PY

# Add Cloudflare Pages response headers in the build output. Keeping this here
# avoids relying on manual dashboard settings and keeps the deployed site safer.
cat >> "$OUT_DIR/_headers" <<'EOF'

/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), document-domain=()
  Content-Security-Policy: base-uri 'self'; object-src 'none'; frame-ancestors 'none'; upgrade-insecure-requests

https://:project.pages.dev/*
  X-Robots-Tag: noindex, nofollow
https://:version.:project.pages.dev/*
  X-Robots-Tag: noindex, nofollow
/admin-v2/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-cache
  Cross-Origin-Opener-Policy: same-origin
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; form-action 'self'; frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'
/admin-v2/assets/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
/career/
  Cache-Control: no-cache
/career/assets/*
  Cache-Control: public, max-age=31536000, immutable
EOF

# Safety: never publish CI/tooling folders if they are accidentally copied later.
rm -rf "$OUT_DIR/.git" "$OUT_DIR/.github" "$OUT_DIR/scripts"

find "$OUT_DIR" -type f | wc -l | awk '{print "Cloudflare Pages public files: " $1}'
du -sh "$OUT_DIR" 2>/dev/null | awk '{print "Cloudflare Pages public size: " $1}' || true
