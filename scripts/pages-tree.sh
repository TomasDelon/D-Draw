#!/bin/sh
# Prepare a Pages commit without changing the working tree or pushing it.
set -eu
root=$(git rev-parse --show-toplevel)
cd "$root"
stage=$(cd "${1:?Pass the directory printed by scripts/stage-pages.py}" && pwd)
case "$stage" in "$root"/output/pages-*) ;; *) echo 'Unexpected staging directory' >&2; exit 1 ;; esac
parent=$(git rev-parse refs/remotes/origin/gh-pages)
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
export GIT_DIR="$(git rev-parse --absolute-git-dir)"
export GIT_WORK_TREE="$stage"
export GIT_INDEX_FILE="$temp/index"
cd "$stage"
sha256sum --quiet -c SHA256SUMS
git read-tree --empty
# Allow cached copies of the previous index to load their hashed assets.
git show "$parent:index.html" | grep -Eo '(drawings/|compiler-)[a-f0-9]{64}\.bin' | sort -u > "$temp/old"
git ls-tree -r "$parent" | awk 'NR==FNR { names[$1]=1; next } $4 in names' "$temp/old" - | git update-index --index-info
# Only files in the manifest and the manifest itself may be added.
cut -c67- SHA256SUMS > "$temp/current"
echo SHA256SUMS >> "$temp/current"
git --literal-pathspecs add -f --pathspec-from-file="$temp/current"
git commit-tree "$(git write-tree)" -p "$parent" -m "Publish gallery from $(git rev-parse --short HEAD)"
