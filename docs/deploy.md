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

## Google sign-in

Optional. Without it people sign in by email link or password. In the [Google Cloud console](https://console.cloud.google.com/auth/overview), under Google Auth Platform:

1. Create a project. Fill in the app name, a support email, and audience "External".
2. Create a client of type "Web application". Under "Authorized redirect URIs" add `PUBLIC_URL` followed by `/api/auth/callback/google`, for example `https://runify.dioilham.com/api/auth/callback/google`. For a laptop add `http://localhost:3100/api/auth/callback/google`.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in Coolify (or in `.env` on a laptop) and restart `server`. Set both or none.
4. While the app is in "Testing", only the test users listed there can sign in. Publish it to let everyone in.

runify asks only for name, email address and picture, so Google needs no security review. Showing the app name and logo on Google's screen does need [brand verification](https://developers.google.com/identity/verification/authentication-verification): a verified domain, a public home page and a privacy policy on that domain.

Google joins an existing account only when the address was confirmed on both sides. Google's tokens are not stored.

## Files

Race photos, race papers and memories are stored on the `files` volume. Nothing to set up. Include this volume in the backups: the database only knows the names.

To store them in Cloudflare R2 instead (10 GB free, checked 2026-12-19):

1. Create a bucket and leave public access off. The server checks the owner and passes the file on.
2. Create an R2 API token with "Object Read & Write" for that bucket only.
3. Set `S3_ENDPOINT=https://ACCOUNT_ID.r2.cloudflarestorage.com`, `S3_BUCKET`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`. Set all four or none; the server refuses to start with a part of them.

Files already on the volume are not moved by the switch. Copy them to the bucket first, with the same names, for example with `rclone copy`.

## What happens on deploy

1. `migrate` and `migrate-notifications` apply migrations, then the bootstrap creates the first super-admin. Both are safe to repeat.
2. The apps start. Sign in at `/sign-in` with a magic link to the bootstrap address.

## Before real users

- Put the Cloudflare proxy in front and allow origin traffic from Cloudflare only: rate limits trust `cf-connecting-ip`.
- Schedule Postgres backups in Coolify and restore one once.
