# Deploy to Coolify

`docker-compose.yml` is the production shape. Create a Docker Compose resource from this repo and give **only `web`** a domain (port 3100). `server`, `notifications` and `postgres` must stay private: `/internal/events` is protected by a secret, not by the proxy alone.

## Secrets

| Variable | Value |
| --- | --- |
| `PUBLIC_URL` | The address people open, for example `https://runify.dioilham.com` |
| `POSTGRES_PASSWORD` | URL-safe random value |
| `BETTER_AUTH_SECRET`, `INTERNAL_EVENTS_SECRET` | `openssl rand -base64 32`, one each |
| `SMTP_URL` | `smtps://user:password@host:465` from any provider |
| `MAIL_FROM` | Address on a domain with SPF and DKIM set |
| `BOOTSTRAP_SUPER_ADMIN_EMAIL` | Your address |

The services refuse to start in production without `SMTP_URL` or with the development secrets.

## Email

Any SMTP provider works. With [Resend](https://resend.com/docs/send-with-smtp), whose free plan allows 100 emails a day and 3,000 a month (checked 2026-12-19):

1. Add a sending domain, for example `email.dioilham.com`. A subdomain keeps the main domain's own mail records untouched.
2. Copy the DNS records it shows into the `dioilham.com` DNS and wait for "verified".
3. Create an API key that may only send.
4. Set `SMTP_URL=smtps://resend:API_KEY@smtp.resend.com:465` and `MAIL_FROM=runify.icu <no-reply@email.dioilham.com>` in Coolify.

To try real delivery from a laptop, put the same two values in `.env`. Without `SMTP_URL`, development writes mail to `.data/mail`.

## What happens on deploy

1. `migrate` and `migrate-notifications` apply migrations, then the bootstrap creates the first super-admin. Both are safe to repeat.
2. The apps start. Sign in at `/sign-in` with a magic link to the bootstrap address.

## Before real users

- Put the Cloudflare proxy in front and allow origin traffic from Cloudflare only: rate limits trust `cf-connecting-ip`.
- Schedule Postgres backups in Coolify and restore one once.
