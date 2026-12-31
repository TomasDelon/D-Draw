#!/bin/sh
# Check the public build against a staged release after GitHub Pages finishes.
# Invoke from repository root with the staging directory and Pages commit.
set -eu
stage=$(cd "${1:?Pass the stage-pages.py output directory}" && pwd)
revision=$(git rev-parse --verify "${2:?Pass the Pages commit}^{commit}")
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
base=https://tomasdelon.github.io/D-Draw/
(cd "$stage" && sha256sum --quiet -c SHA256SUMS)
git show "$revision:SHA256SUMS" >"$tmp/manifest"
cmp "$tmp/manifest" "$stage/SHA256SUMS"
# A staged file can still be missing from the commit. Check the entire
# committed tree, including assets that were unchanged since the last push.
mkdir "$tmp/tree"
git archive --format=tar "$revision" >"$tmp/tree.tar"
tar -xf "$tmp/tree.tar" -C "$tmp/tree"
(cd "$tmp/tree" && sha256sum --quiet -c "$tmp/manifest")
echo "Verified $(wc -l <"$tmp/manifest") manifest entries in the Pages commit"
# Content-addressed drawings retained from the previous release need no repeat download.
git diff --name-only --diff-filter=AM "$revision^" "$revision" -- drawings/ >"$tmp/new"
{
 printf '%s\n' SHA256SUMS index.html inter-latin.woff2 Inter-LICENSE.txt latest.html tl.html rs1/index.html studio.html rs1/sources.zip offline.zip
 sed -n 's/^[0-9a-f]*  \(compiler-[a-f0-9]*\.bin\)$/\1/p' "$tmp/manifest"
 grep -E '^drawings/[0-9a-f]{64}\.bin$' "$tmp/new" || true
} >"$tmp/paths"
while IFS= read -r file; do
 curl -fsSL --retry 2 --max-time 120 "$base${file%index.html}?v=$revision" -o "$tmp/live"
 cmp "$stage/$file" "$tmp/live"
 echo "Verified $file"
done <"$tmp/paths"
