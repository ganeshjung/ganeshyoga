#!/bin/bash
#
# Build the web app on this machine and deploy it as a new release to the VPS.
# The VPS has too little memory to run "next build" itself.
#
# Usage (run on the build machine, from anywhere):
#   self-hosting/06_deploy-release.sh            deploy the current commit (HEAD)
#   self-hosting/06_deploy-release.sh <commit>   deploy a given commit, tag or branch
#   self-hosting/06_deploy-release.sh --list     list the releases on the VPS
#   self-hosting/06_deploy-release.sh --rollback switch back to the previous release
#
# Layout on the VPS (user gbsadmin):
#   ~/ganeshyoga/releases/<release>/   standalone Next.js server, one folder per release
#   ~/ganeshyoga/current               symlink to the active release
#   ~/ganeshyoga/.env                  runtime env, copied into every release
#   ~/ganeshyoga/ecosystem.config.js   PM2 config (app "ganeshyoga", port 3000, cwd ~/ganeshyoga/current)
#
# Requirements on the build machine: git, node/npm, rsync, ssh access to the VPS
# (SSH_HOST below, e.g. an alias in ~/.ssh/config) and a .env next to this repo's
# package.json for the build.

set -euo pipefail

# Script Vars
SSH_HOST="ganeshyoga-vps"                   # ssh alias or user@host of the VPS
BASE_URL="https://book.ganeshyoga.de"       # public URL, built into the app
REMOTE_APP_DIR="ganeshyoga"                 # relative to the remote home directory
PM2_APP_NAME="ganeshyoga"
KEEP_RELEASES=3                             # older releases are deleted

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

log() { printf '\n==> %s\n' "$*"; }
die() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }

# Runs a bash script on the VPS with nvm's node/pm2 on the PATH.
remote() {
  ssh -o BatchMode=yes "$SSH_HOST" "bash -s" <<EOF
set -euo pipefail
export NVM_DIR="\$HOME/.nvm"; . "\$NVM_DIR/nvm.sh" >/dev/null; nvm use default >/dev/null
cd ~/$REMOTE_APP_DIR
$(cat)
EOF
}

health_check() {
  local i code
  for i in $(seq 1 30); do
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$BASE_URL/de" || true)
    [ "$code" = "200" ] && return 0
    sleep 2
  done
  echo "last HTTP status: $code" >&2
  return 1
}

# Points ~/ganeshyoga/current at a release and restarts the app.
activate_release() {
  remote <<EOF
ln -sfn "releases/$1" current
pm2 startOrRestart ecosystem.config.js --only "$PM2_APP_NAME" --update-env >/dev/null
pm2 save >/dev/null
echo "active release: \$(readlink current)"
EOF
}

list_releases() {
  remote <<'EOF'
current=$(basename "$(readlink current)")
for r in $(ls -1t releases); do
  [ "$r" = "$current" ] && mark="* (active)" || mark=""
  printf '%s  %s %s\n' "$(date -r "releases/$r" '+%F %H:%M')" "$r" "$mark"
done
EOF
}

case "${1:-}" in
  --list)
    list_releases
    exit 0
    ;;
  --rollback)
    log "Rolling back to the previous release"
    previous=$(remote <<'EOF'
current=$(basename "$(readlink current)")
ls -1t releases | grep -vx "$current" | head -1
EOF
)
    [ -n "$previous" ] || die "no previous release found on $SSH_HOST"
    activate_release "$previous"
    health_check || die "$BASE_URL does not answer after the rollback"
    log "Rollback to $previous done, $BASE_URL is up"
    exit 0
    ;;
  -h|--help)
    sed -n '3,9p' "$0"
    exit 0
    ;;
esac

REF="${1:-HEAD}"
cd "$REPO_DIR"
COMMIT=$(git rev-parse --short "$REF^{commit}") || die "unknown commit: $REF"
[ -f .env ] || die "$REPO_DIR/.env is missing, it is needed for the build"
if [ "$REF" = "HEAD" ] && [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "Note: uncommitted changes are NOT deployed, only commit $COMMIT."
fi
RELEASE="$COMMIT-$(date +%Y%m%d%H%M%S)"

# Build in a temporary worktree, so the working copy and a local dev/PM2 server stay untouched.
BUILD_DIR=$(mktemp -d)
cleanup() { git -C "$REPO_DIR" worktree remove --force "$BUILD_DIR/src" 2>/dev/null || true; rm -rf "$BUILD_DIR"; }
trap cleanup EXIT

log "Building release $RELEASE ($(git log -1 --format=%s "$COMMIT"))"
git worktree add -q --detach "$BUILD_DIR/src" "$COMMIT"
cd "$BUILD_DIR/src"
cp "$REPO_DIR/.env" .env
npm ci --no-audit --no-fund >"$BUILD_DIR/npm-ci.log" 2>&1 || { tail -20 "$BUILD_DIR/npm-ci.log"; die "npm ci failed"; }
NEXT_PUBLIC_BASE_URL="$BASE_URL" npm run build >"$BUILD_DIR/build.log" 2>&1 || { tail -30 "$BUILD_DIR/build.log"; die "build failed"; }

# A standalone build needs the static files and public/ next to server.js.
STANDALONE=.next/standalone
cp -r public "$STANDALONE/"
mkdir -p "$STANDALONE/.next"
cp -r .next/static "$STANDALONE/.next/"
rm -f "$STANDALONE/.env"                    # the VPS uses its own ~/ganeshyoga/.env
echo "$RELEASE" >"$STANDALONE/RELEASE"

log "Uploading to $SSH_HOST:~/$REMOTE_APP_DIR/releases/$RELEASE"
remote <<EOF
mkdir -p releases
# first run: take the .env of the active release as the shared one
if [ ! -f .env ] && [ -f current/.env ]; then cp current/.env .env; chmod 600 .env; fi
[ -f .env ] || { echo "~/$REMOTE_APP_DIR/.env is missing on the VPS" >&2; exit 1; }
grep -q '^NEXT_PUBLIC_BASE_URL=' .env || printf '\nNEXT_PUBLIC_BASE_URL="$BASE_URL"\n' >>.env
EOF
rsync -az "$STANDALONE/" "$SSH_HOST:$REMOTE_APP_DIR/releases/$RELEASE/"
remote <<EOF
cp .env "releases/$RELEASE/.env"
chmod 600 "releases/$RELEASE/.env"
EOF

PREVIOUS=$(remote <<'EOF'
basename "$(readlink current 2>/dev/null || echo none)"
EOF
)

log "Activating $RELEASE (previous: $PREVIOUS)"
activate_release "$RELEASE"

log "Checking $BASE_URL"
if ! health_check; then
  if [ "$PREVIOUS" != "none" ]; then
    echo "New release does not answer, switching back to $PREVIOUS" >&2
    activate_release "$PREVIOUS"
  fi
  die "deployment of $RELEASE failed, see: ssh $SSH_HOST 'pm2 logs $PM2_APP_NAME'"
fi

log "Removing old releases (keeping $KEEP_RELEASES)"
remote <<EOF
current=\$(basename "\$(readlink current)")
ls -1t releases | grep -vx "\$current" | tail -n +$KEEP_RELEASES | while read -r old; do
  echo "removing \$old"; rm -rf "releases/\$old"
done
EOF

log "Deployed $RELEASE, $BASE_URL is up"
