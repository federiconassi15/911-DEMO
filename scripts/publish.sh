#!/usr/bin/env bash
# Publish only the static files. Preserve branch ancestry and unrelated additions.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
node scripts/version.mjs --check
node --test tests/*.mjs
git fetch origin gh-pages
dir="$(mktemp -d)"
git worktree add --detach "$dir" origin/gh-pages
trap 'git worktree remove --force "$dir"' EXIT
cp -R site/. "$dir/"
git -C "$dir" add --all
if git -C "$dir" diff --cached --quiet; then
  echo 'The site is already up to date.'
  exit 0
fi
git -C "$dir" commit -m "Publish exhibit from $(git rev-parse --short HEAD)"
git -C "$dir" push origin HEAD:gh-pages
