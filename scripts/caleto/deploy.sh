#!/bin/bash
# Deploy Caleto Track to caleto-apps (AWS Lightsail, 3.130.29.32).
#
# The server's CPU is throttled after short bursts, so the app is built
# here (on the Mac) and only the result is copied over. The server keeps
# its own Linux node_modules (installed by ~/caleto-track/build.sh there);
# re-run that script on the server when dependencies, packages/ui or
# packages/utils, or the database schema change.
#
# Usage, from the repo root:  scripts/caleto/deploy.sh
set -euo pipefail

HOST=ubuntu@3.130.29.32
SSH_OPTS=(-i "$HOME/.ssh/lightsail-us-east-2.pem" -o UserKnownHostsFile="$HOME/.ssh/known_hosts_caleto")
ROOT=$(git rev-parse --show-toplevel)
COMMIT=$(git -C "$ROOT" rev-parse --short HEAD)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

if [ -n "$(git -C "$ROOT" status --porcelain)" ]; then
  echo "Commit your changes first: only committed code is deployed." >&2
  exit 1
fi

export PATH="$HOME/.nvm/versions/node/v22.22.0/bin:$PATH"
export NEXT_TELEMETRY_DISABLED=1
# Baked into the build (browser code); must match the server's .env.
export NEXT_PUBLIC_APP_URL=https://track.caleto.ai
export NEXT_PUBLIC_API_URL=https://api.track.caleto.ai
export NEXT_PUBLIC_CALETO_SHORT_DOMAIN=go.caleto.com
export NEXT_PUBLIC_VERCEL_ENV=production

echo "Building $COMMIT ..."
(cd "$ROOT/apps/web" && npx --no-install next build > "$TMP/build.log" 2>&1) ||
  { tail -30 "$TMP/build.log"; exit 1; }

git -C "$ROOT" archive --format=tar.gz -o "$TMP/src.tgz" HEAD
(cd "$ROOT/apps/web" && COPYFILE_DISABLE=1 tar czf "$TMP/next.tgz" --exclude=.next/cache .next)

echo "Copying to the server ..."
scp -q "${SSH_OPTS[@]}" "$TMP/src.tgz" "$TMP/next.tgz" "$HOST:/tmp/"
ssh "${SSH_OPTS[@]}" "$HOST" "set -e
  cd ~/caleto-track/src
  tar xzf /tmp/src.tgz
  cd apps/web && sudo rm -rf .next && tar xzf /tmp/next.tgz 2>/dev/null
  rm /tmp/src.tgz /tmp/next.tgz
  echo $COMMIT > ~/caleto-track/DEPLOYED_COMMIT
  cd ~/caleto-track && sudo docker compose restart web >/dev/null"

sleep 12
code=$(curl -s -o /dev/null -w "%{http_code}" https://track.caleto.ai/login)
echo "Deployed $COMMIT. Login page: HTTP $code"
[ "$code" = 200 ]
