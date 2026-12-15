#!/usr/bin/env bash
# Run from the repository root after packing the SDK. No GitHub connection.
set -euo pipefail
out="$PWD/output/dd"
work=$(mktemp -d "$out/restore.XXXXXX")
trap 'rm -rf -- "$work"' EXIT
branch=$(git symbolic-ref --short HEAD)
git bundle create "$work/D-Draw-full.bundle" HEAD "$branch"
git bundle verify "$work/D-Draw-full.bundle"
git clone --bare -q "$work/D-Draw-full.bundle" "$work/repo.git"
test "$(git -C "$work/repo.git" rev-parse HEAD)" = "$(git rev-parse HEAD)"
git -C "$work/repo.git" fsck --full
git -C "$work/repo.git" archive HEAD | tar xf - -C "$work"
(
  cd "$work/sdk"
  node scripts/studio-build.cjs
  npm pack --ignore-scripts --offline --silent --pack-destination "$work"
)
cmp "$out"/release/*.tgz "$work"/*.tgz
sha256sum "$out"/release/*.tgz
tar xf "$work"/*.tgz -C "$work"
DDRAW_SDK="$work/package/index.cjs" node checks/connected-legacy.cjs "$out/prior/sdk"
mv "$work/D-Draw-full.bundle" "$out/"
echo 'Full Git history restored and offline SDK rebuilt byte for byte'
