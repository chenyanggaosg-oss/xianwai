#!/usr/bin/env bash
# Downloads the two OFL source fonts into .fonts-src/ (git-ignored) and rebuilds css/fonts.css.
# Run this after adding ANY new Chinese characters to js/*.js or index.html, or they render as blanks.
set -e
cd "$(dirname "$0")/.."
mkdir -p .fonts-src && cd .fonts-src
[ -f MaShanZheng.ttf ] || curl -sSL -o MaShanZheng.ttf https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/MaShanZheng-Regular.ttf
if [ ! -d wk/package ]; then curl -sSL -o wk.tgz https://registry.npmjs.org/lxgw-wenkai-screen-web/-/lxgw-wenkai-screen-web-1.530.0.tgz; mkdir -p wk; tar xzf wk.tgz -C wk; fi
cd ..
python3 -c "import fontTools, brotli" 2>/dev/null || pip install -q fonttools brotli
python3 tools/build_fonts.py .fonts-src/MaShanZheng.ttf .fonts-src/wk/package/lxgwwenkaigbscreen
