# Deploy to Coolify

`docker-compose.yml` is the production shape. Create a Docker Compose resource from this repo and give **only `web`** a domain (port 3100). `server`, `notifications` and `postgres` must stay private: `/internal/events` is protected by a secret, not by the proxy alone.

## Secrets

| Variable | Value |
| --- | --- |
| `PUBLIC_URL` | `https://runify.icu` |
| `POSTGRES_PASSWORD` | URL-safe random value |
| `BETTER_AUTH_SECRET`, `INTERNAL_EVENTS_SECRET` | `openssl rand -base64 32`, one each |
| `SMTP_URL` | `smtps://user:password@host:465` from any provider |
| `MAIL_FROM` | Address on a domain with SPF and DKIM set |
| `BOOTSTRAP_SUPER_ADMIN_EMAIL` | Your address |

The services refuse to start in production without `SMTP_URL` or with the development secrets.

## What happens on deploy

1. `migrate` and `migrate-notifications` apply migrations, then the bootstrap creates the first super-admin. Both are safe to repeat.
2. The apps start. Sign in at `/sign-in` with a magic link to the bootstrap address.

## Before real users

- Put the Cloudflare proxy in front and allow origin traffic from Cloudflare only: rate limits trust `cf-connecting-ip`.
- Schedule Postgres backups in Coolify and restore one once.
