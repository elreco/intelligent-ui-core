#!/usr/bin/env bash
# Bootstrap a NEW public project under the authenticated personal account.
set -euo pipefail
cd "$(dirname "$0")/.."
gh auth status --hostname github.com >/dev/null
owner=$(gh api user --jq .login)
repo="$owner/intelligent-ui-core"
if gh repo view "$repo" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing repository: $repo" >&2
  exit 1
fi
if [[ ! -d .git ]]; then
  git init -b main
  git add .github .gitignore LICENSE NOTICE README.md package*.json index.html tsconfig*.json vite.config.ts src site tests scripts
  git -c user.name="$owner" -c user.email="$(gh api user --jq .id)+$owner@users.noreply.github.com" commit -m "Initial release of Intelligent UI Core"
fi
[[ "$(git branch --show-current)" == main && -z "$(git status --porcelain)" ]] || { echo "Expected a clean main branch"; exit 1; }
gh repo create "$repo" --public --description 'Validated, replayable JSON interfaces for React and LLMs' --homepage "https://$owner.github.io/intelligent-ui-core/"
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push "https://github.com/$repo.git" main:main
gh api -X POST "repos/$repo/pages" -f build_type=workflow --silent
echo "Pages configured. Check https://github.com/$repo/actions for the deployment result."
