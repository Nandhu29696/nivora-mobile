#!/bin/bash
# Build the website for production. Run from the mobile folder:
#   scripts/build-web.sh https://app.example.com
#
# The site and the API share one domain: the website at /, the API at /api (Caddy in the
# backend's deploy/ folder routes them). So the app calls the API on its own origin, no CORS
# is needed, and the sign-in cookie is same-origin.
# Output: dist/ — copy it to the server's deploy/web folder (see the backend's docs/deploy.md).
set -euo pipefail

site="${1:?usage: scripts/build-web.sh https://your-domain}"
site="${site%/}"
[[ "$site" == https://* ]] || { echo "Use an https:// address for production: $site" >&2; exit 1; }

rm -rf dist
EXPO_PUBLIC_API_BASE_URL="$site" npx expo export --platform web

# Absolute URLs for link previews.
sed -i.bak -e "s#<meta property=\"og:image\" content=\"/og-image.png\" />#<meta property=\"og:image\" content=\"$site/og-image.png\" />\n    <meta property=\"og:url\" content=\"$site/\" />#" dist/index.html
rm -f dist/index.html.bak

cat > dist/robots.txt <<EOF
User-agent: *
Allow: /
Disallow: /api/
Sitemap: $site/sitemap.xml
EOF

today=$(date -u +%Y-%m-%d)
{
  echo '<?xml version="1.0" encoding="UTF-8"?>'
  echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  for path in "" about privacy terms contact login; do
    echo "  <url><loc>$site/$path</loc><lastmod>$today</lastmod></url>"
  done
  echo '</urlset>'
} > dist/sitemap.xml

echo "Built dist/ for $site ($(du -sh dist | cut -f1))."
