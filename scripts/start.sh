#!/bin/sh
set -x

# Replace the statically built BUILT_NEXT_PUBLIC_WEBAPP_URL with run-time NEXT_PUBLIC_WEBAPP_URL
# NOTE: if these values are the same, this will be skipped.
scripts/replace-placeholder.sh "$BUILT_NEXT_PUBLIC_WEBAPP_URL" "$NEXT_PUBLIC_WEBAPP_URL"

scripts/wait-for-it.sh ${DATABASE_HOST} -- echo "database is up"
npx prisma migrate deploy --schema /calcom/packages/prisma/schema.prisma
# Same override as the seed-app-store script in packages/prisma: ts-node rejects the tsconfig otherwise, and
# without this step Google Calendar and MercadoPago never get their keys.
TS_NODE_COMPILER_OPTIONS='{"module":"CommonJS","moduleResolution":"Node10"}' npx ts-node --transpile-only /calcom/scripts/seed-app-store.ts
yarn start
