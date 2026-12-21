#!/usr/bin/env bash
# Build a minified copy of the site in dist/, ready to upload to the web root.
#   ./build.sh            then preview with: npx serve dist
set -euo pipefail
cd "$(dirname "$0")"

echo "==> Copying site to dist/"
rm -rf dist
rsync -a ./ dist/ \
  --exclude dist/ --exclude .git/ --exclude node_modules/ --exclude new-portfolio/ \
  --exclude README.md --exclude build.sh --exclude deploy.sh --exclude .gitignore --exclude .DS_Store --exclude '_*' \
  --exclude img/profile.jpg   # source photo; the site uses img/profile.webp

echo "==> Minifying CSS and JS"
find dist \( -name '*.css' -o -name '*.js' \) -print0 \
  | xargs -0 npx --yes esbuild@0.24.2 --minify --outdir=dist --outbase=dist --allow-overwrite --log-level=warning

echo "==> Minifying HTML"
# conservative-collapse keeps one space between inline elements so text never runs together
npx --yes html-minifier-terser@7.2.0 --input-dir dist --output-dir dist --file-ext html \
  --collapse-whitespace --conservative-collapse --remove-comments --minify-css true --minify-js true

find dist -type d -exec chmod 755 {} + && find dist -type f -exec chmod 644 {} +   # readable by nginx after upload
echo "==> Built dist/ ($(du -sh dist | cut -f1)). Upload its contents to /var/www/braydonharris"
