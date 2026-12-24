#!/bin/sh
# Hits a cron endpoint on the locally-running calcom container.
# Usage: cron-tasks.sh <path> [bearer]
#   bearer -> auth via "Bearer $CRON_SECRET" (required by /api/tasks/*)
#   (default) -> auth via raw $CRON_API_KEY (required by /api/cron/*)
set -eu
cd "$(dirname "$0")/../.."
set -a
. ./.env
set +a

path="$1"
if [ "${2:-key}" = "bearer" ]; then
  auth="Bearer $CRON_SECRET"
else
  auth="$CRON_API_KEY"
fi

curl -fsS -H "authorization: $auth" "http://localhost:3000${path}" >/dev/null
