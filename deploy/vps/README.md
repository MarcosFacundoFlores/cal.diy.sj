# Deploying to a VPS (Oracle Cloud Always Free)

Runbook for putting saturno on a free Oracle Cloud ARM instance with Docker, Caddy (automatic HTTPS) and the domain `sanjuanweb.us.kg`.

## 1. Create the instance

1. Sign up at [cloud.oracle.com](https://cloud.oracle.com) (card required for verification, not charged on the Always Free tier).
2. Compute → Instances → Create instance:
   - **Shape**: `VM.Standard.A1.Flex` (Ampere ARM, Always Free) — 2-4 OCPU / up to 24GB RAM, all free.
   - **Image**: Ubuntu 22.04 (aarch64).
   - **SSH key**: generate one locally (`ssh-keygen -t ed25519`) and paste the public key in, or let Oracle generate one for you and download it.
3. If you get "Out of host capacity": retry (a different time of day, or a different Availability Domain in the same region) — this is a well-known Always Free ARM limitation, not something wrong with your setup. If it keeps failing, `VM.Standard.E2.1.Micro` (AMD, 1GB RAM, also Always Free) exists, but it can't build the image (the Next.js build needs several GB of RAM), so keep retrying for the ARM shape.
4. Once running, note the **public IP**.

## 2. Open the firewall (two layers — both are required)

Oracle blocks inbound traffic twice: the cloud-level Security List/NSG, **and** `iptables` on the instance itself. Missing the second one is the most common reason a freshly-created instance "doesn't work" even though the console says ports are open.

- **Console**: your instance's subnet → Security List → Ingress Rules → add rules for TCP 80 and TCP 443 from `0.0.0.0/0` (22 is open by default).
- **On the instance**:

  ```bash
  sudo iptables -I INPUT -p tcp --dport 80 -j ACCEPT
  sudo iptables -I INPUT -p tcp --dport 443 -j ACCEPT
  sudo netfilter-persistent save
  ```

## 3. Install Docker

```bash
ssh ubuntu@<VPS_PUBLIC_IP>
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
exit   # log back in so the group membership takes effect
```

## 4. Point the domain at the box

At your `sanjuanweb.us.kg` DNS provider, add an **A record** for the root (or a subdomain, e.g. `app.sanjuanweb.us.kg`) pointing to the VPS public IP. Caddy needs this to already resolve before it can issue a TLS certificate — give DNS a few minutes to propagate before starting the stack.

## 5. Get the repo and configure `.env`

```bash
git clone <your-repo-url> saturno
cd saturno
cp .env.example .env
```

Edit `.env`:

- `NEXT_PUBLIC_WEBAPP_URL` / `NEXTAUTH_URL` → `https://sanjuanweb.us.kg` (whatever host you pointed above)
- Regenerate secrets (don't reuse the ones from your local `.env`):

  ```bash
  sed -i "s|NEXTAUTH_SECRET=.*|NEXTAUTH_SECRET=$(openssl rand -base64 32)|" .env
  sed -i "s|CALENDSO_ENCRYPTION_KEY=.*|CALENDSO_ENCRYPTION_KEY=$(openssl rand -base64 24)|" .env
  sed -i "s|CRON_API_KEY=.*|CRON_API_KEY=$(openssl rand -hex 24)|" .env
  sed -i "s|CRON_SECRET=.*|CRON_SECRET=$(openssl rand -hex 24)|" .env
  ```

- `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` → change from the docker-compose defaults.
- `DATABASE_HOST` → `database:5432` (the in-compose Postgres service).
- Google OAuth: in Google Cloud Console, set the redirect URIs to `https://sanjuanweb.us.kg/api/auth/callback/google` and `https://sanjuanweb.us.kg/api/integrations/googlecalendar/callback`, then paste the matching `GOOGLE_API_CREDENTIALS` JSON into `.env`.
- MercadoPago: in the MercadoPago developer panel, set the webhook to `https://sanjuanweb.us.kg/api/integrations/mercadopago/webhook` (event: "Pagos") and the redirect URL to `https://sanjuanweb.us.kg/api/integrations/mercadopago/callback`. `NODE_ENV=production` is already baked into the Docker image (`Dockerfile:58,88`), so MercadoPago will use live credentials automatically — no extra flag needed.
- Real SMTP creds (`EMAIL_SERVER_HOST` etc.) so booking confirmation emails actually go out.

## 6. Build and start the stack

```bash
docker compose -f docker-compose.yml -f deploy/vps/docker-compose.override.yml up -d --build
```

The override builds the web app from this checkout, natively for the box's CPU. Never pull the upstream `calcom/cal.diy` image: it has none of saturno's changes. The first build takes a while.

This brings up Postgres, Redis, the web app and Caddy in front on 80/443. The API v2 and Prisma Studio stay off; add `--profile api` or `--profile studio` if you ever need them. Caddy fetches a Let's Encrypt cert for `sanjuanweb.us.kg` automatically on first request — no manual TLS setup. Check logs if it doesn't come up clean:

```bash
docker compose logs -f caddy
```

## 7. Cron

Docker Compose doesn't schedule anything by itself — wire up the host crontab to call the app's cron endpoints (this mirrors the schedule in `apps/web/vercel.json`, minus two entries that don't correspond to real routes in this fork):

```bash
crontab -e
```

```cron
*/5 * * * * /home/ubuntu/saturno/deploy/vps/cron-tasks.sh /api/cron/calendar-subscriptions
0 3 * * *   /home/ubuntu/saturno/deploy/vps/cron-tasks.sh /api/cron/calendar-subscriptions-cleanup
*/5 * * * * /home/ubuntu/saturno/deploy/vps/cron-tasks.sh /api/cron/selected-calendars
* * * * *   /home/ubuntu/saturno/deploy/vps/cron-tasks.sh /api/tasks/cron bearer
0 0 * * *   /home/ubuntu/saturno/deploy/vps/cron-tasks.sh /api/tasks/cleanup bearer
```

(Adjust the path if you cloned the repo somewhere other than `/home/ubuntu/saturno`.)

## 8. Verify

- `https://sanjuanweb.us.kg` loads over HTTPS with a valid cert.
- Sign in with Google works end to end.
- A test MercadoPago payment goes through with live (not test) credentials.
- `docker compose ps` shows all 4 services healthy.

## What's intentionally skipped

- No automated backups for the `database-data` volume — for 1-2 test users, a periodic `pg_dump` cron entry is enough; add a managed/off-box backup before this has real users' data you can't lose.
- No monitoring/alerting — fine to skip until this is more than a personal test instance.
- No zero-downtime deploys — updating is `git pull` and the same `up -d --build` as above, which briefly drops connections, acceptable at this scale.
