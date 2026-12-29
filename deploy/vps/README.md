# Deploying to a VPS (DonWeb Cloud Server)

Runbook for putting saturno on a DonWeb Cloud Server with Docker, Caddy (automatic HTTPS) and the domain `saturno.calistolabs.site`.

The box never builds the app: the Next.js build needs ~6GB of RAM. Every push to `mercadopago` makes GitHub Actions build the image (`.github/workflows/saturno-image.yml`, ~30 min) and push it to `ghcr.io/marcosfacundoflores/saturno`; the VPS only pulls it.

## 1. Create the server

- **OS**: Ubuntu 24.04 (x86_64).
- **RAM**: 2GB minimum. Next.js plus Postgres doesn't fit in 1GB. 4GB if the price difference is small.
- **Disk**: 20GB minimum (the image alone is a few GB).

Note the public IP and the SSH user and password the DonWeb panel shows (usually `root`).

## 2. Swap

A 2GB box needs it for the startup migrations and memory spikes:

```bash
ssh root@<VPS_PUBLIC_IP>
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

## 3. Install Docker

```bash
curl -fsSL https://get.docker.com | sh
```

Nothing to open by hand: the compose override only publishes 80 and 443 (3000 stays on localhost, Redis and Postgres stay inside Docker). Docker-published ports skip `ufw`, so that override is the real firewall. If the DonWeb panel has its own firewall, allow TCP 22, 80 and 443 there.

## 4. Point the domain at the box

At the `calistolabs.site` DNS (DonWeb), add an **A record** for `saturno` pointing to the VPS public IP. Caddy needs this to already resolve before it can issue a TLS certificate. If you use a different host, change it in `deploy/vps/Caddyfile` too.

## 5. Get the repo and configure `.env`

The repo is still needed for the compose files, the Caddyfile and the cron script; the code itself comes in the image.

```bash
git clone -b mercadopago <your-repo-url> saturno
cd saturno
cp .env.example .env
echo "COMPOSE_FILE=docker-compose.yml:deploy/vps/docker-compose.override.yml" >> .env
```

`COMPOSE_FILE` makes a plain `docker compose` always include the override. Without it, compose would pull the upstream cal.diy image, which has none of saturno's changes.

If the box already runs another system behind a shared Caddy, two Caddys can't both hold 80/443. The production box does: its proxy lives in `/opt/nfc/proxy`, so there use this instead, and enable the `saturno.calistolabs.site` block in `/opt/nfc/proxy/Caddyfile`:

```bash
echo "COMPOSE_FILE=docker-compose.yml:deploy/vps/docker-compose.override.yml:/opt/nfc/proxy/saturno.yml" >> .env
```

Edit `.env`:

- `NEXT_PUBLIC_WEBAPP_URL` / `NEXTAUTH_URL` → `https://saturno.calistolabs.site` (whatever host you pointed above). The container swaps it in at startup.
- Regenerate secrets (don't reuse the ones from your local `.env`):

  ```bash
  sed -i "s|NEXTAUTH_SECRET=.*|NEXTAUTH_SECRET=$(openssl rand -base64 32)|" .env
  sed -i "s|CALENDSO_ENCRYPTION_KEY=.*|CALENDSO_ENCRYPTION_KEY=$(openssl rand -base64 24)|" .env
  sed -i "s|CRON_API_KEY=.*|CRON_API_KEY=$(openssl rand -hex 24)|" .env
  sed -i "s|CRON_SECRET=.*|CRON_SECRET=$(openssl rand -hex 24)|" .env
  ```

- `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` → change from the docker-compose defaults.
- `DATABASE_HOST` → `database:5432` (the in-compose Postgres service).
- Google OAuth: in Google Cloud Console, set the redirect URIs to `https://saturno.calistolabs.site/api/auth/callback/google` and `https://saturno.calistolabs.site/api/integrations/googlecalendar/callback`, then paste the matching `GOOGLE_API_CREDENTIALS` JSON into `.env`.
- MercadoPago: in the MercadoPago developer panel, set the webhook to `https://saturno.calistolabs.site/api/integrations/mercadopago/webhook` (event: "Pagos") and the redirect URL to `https://saturno.calistolabs.site/api/integrations/mercadopago/callback`. `NODE_ENV=production` is baked into the image, so MercadoPago uses live credentials automatically.
- Real SMTP creds (`EMAIL_SERVER_HOST` etc.) so booking confirmations, reminders and seña notices actually go out.

Other `NEXT_PUBLIC_*` values are baked in when CI builds the image, so changing them in this `.env` does nothing; change the build args in the workflow instead.

## 6. Log in to GHCR

The image may be private. Create a GitHub token (classic, scope `read:packages` only) and log in once:

```bash
docker login ghcr.io -u <github-user>
```

Alternatively, make the `saturno` package public in its GitHub settings (it holds no secrets, and the repo is already public) and skip this step.

## 7. Start the stack

```bash
docker compose up -d
```

This brings up Postgres, Redis, the web app and Caddy on 80/443. The API v2 and Prisma Studio stay off; add `--profile api` or `--profile studio` if you ever need them. Caddy fetches a Let's Encrypt cert automatically on the first request. Check logs if it doesn't come up clean:

```bash
docker compose logs -f calcom caddy
```

## 8. Cron

Docker Compose doesn't schedule anything by itself. Wire up the host crontab to call the app's cron endpoints (this mirrors `apps/web/vercel.json`, minus two entries that don't match real routes in this fork). `/api/tasks/cron` is what sends reminders and frees slots whose seña wasn't paid, so it must run every minute.

```bash
crontab -e
```

```cron
*/5 * * * * $HOME/saturno/deploy/vps/cron-tasks.sh /api/cron/calendar-subscriptions
0 3 * * *   $HOME/saturno/deploy/vps/cron-tasks.sh /api/cron/calendar-subscriptions-cleanup
*/5 * * * * $HOME/saturno/deploy/vps/cron-tasks.sh /api/cron/selected-calendars
* * * * *   $HOME/saturno/deploy/vps/cron-tasks.sh /api/tasks/cron bearer
0 0 * * *   $HOME/saturno/deploy/vps/cron-tasks.sh /api/tasks/cleanup bearer
```

## 9. Updating

Push to `mercadopago`, wait for the "saturno image" workflow to go green, then on the VPS:

```bash
cd ~/saturno && git pull && docker compose up -d
```

`pull_policy: always` makes `up` fetch the new image. Connections drop for a moment while the container restarts.

## 10. Verify

- `https://saturno.calistolabs.site` loads over HTTPS with a valid cert.
- Sign in with Google works end to end.
- A test MercadoPago payment goes through with live (not test) credentials.
- `docker compose ps` shows all 4 services running.
- `curl -I http://<VPS_PUBLIC_IP>:3000` from your own machine fails (the app is only reachable through Caddy).

## What's intentionally skipped

- No automated backups for the `database-data` volume. Add a nightly `pg_dump` copied off the box before there's client data you can't lose.
- No monitoring or alerting.
- No zero-downtime deploys.
