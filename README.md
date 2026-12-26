# Self Hosting GBS with Nginx

GBS (Ganeshyoga Booking System) is a Next.js app. This repo contains the app and the scripts to run it on an Ubuntu server behind Nginx.

- Production: https://book.ganeshyoga.de
- Repository: https://github.com/ganeshjung/ganeshyoga

## Contents

1. [Architecture](#architecture)
2. [Prerequisites](#prerequisites)
3. [External services](#external-services)
4. [Environment variables (.env)](#environment-variables-env)
5. [Development](#development)
6. [Production: one-time VPS setup](#production-one-time-vps-setup)
7. [Production: deploy a new release](#production-deploy-a-new-release)
8. [Operations](#operations)
9. [Embedding the course schedule (goa)](#embedding-the-course-schedule-goa)
10. [Email texts](#email-texts)
11. [Troubleshooting](#troubleshooting)
12. [Optional: local Postgres with Docker (work in progress)](#optional-local-postgres-with-docker-work-in-progress)
13. [Changelog](#changelog)

## Architecture

```
Browser ──https──> Nginx (VPS, ports 80/443, Let's Encrypt)
                     └──> 127.0.0.1:3000  Next.js standalone server, managed by PM2 (user gbsadmin)
                                            ├── Postgres database at Supabase
                                            └── Emails via Resend
```

- The app is **built on a development machine**, not on the VPS: the VPS (1 CPU, 1.8 GB RAM, no swap) runs out of memory during `npm run build`.
- `self-hosting/06_deploy-release.sh` builds a commit, uploads it as a new release and switches the VPS over to it.

## Prerequisites

1. A domain name with an `A` DNS record pointing to the server's IPv4 address.
2. An Ubuntu server with at least **2 GB** memory.
3. A Postgres database (e.g. [Supabase](https://supabase.com/)).
4. An account at an email provider with React-Email integration (e.g. [Resend](https://resend.com)).
5. A development machine (Linux or macOS) with git, [nvm](https://github.com/nvm-sh/nvm), rsync and ssh.

## External services

### Supabase (database)

Only the Postgres database of Supabase is used.

1. Create an account at https://supabase.com/ and a new project, e.g. `gbs`.
2. Generate a database password and store it in your password manager.
3. Choose a region in the EU, e.g. "Central EU (Frankfurt)".
4. Under **Connect**, copy the connection strings into `.env` (replace `[YOUR-PASSWORD]`):
   - `DATABASE_URL`: transaction pooler, port 6543, with `?pgbouncer=true`
   - `DIRECT_URL`: session pooler, port 5432 (used for schema changes)

The database schema is created with `prisma db push`, see [Development](#first-time-setup).

### Resend (emails)

1. Create an account at https://resend.com and an API key. Store it as `RESEND_API_KEY` in `.env`.
2. Under **Domains**, add the domain you send from. A subdomain is recommended, e.g. `app.ganeshyoga.de`.
3. Add the displayed DNS records (DKIM and SPF, DMARC optional) at your DNS provider (e.g. Cloudflare).
4. Click `I've added the records` in Resend and wait until the domain is verified.

## Environment variables (.env)

The app reads its configuration from `.env` in the project root. `.env` contains secrets: it is listed in `.gitignore` and must never be committed.

```
# Connect to Supabase via connection pooling
DATABASE_URL="postgresql://postgres.####:#####@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct connection to the database. Used for schema changes (prisma db push)
DIRECT_URL="postgresql://postgres.####:#####@aws-0-eu-central-1.pooler.supabase.com:5432/postgres"

RESEND_API_KEY="re_#################"
FROM_EMAIL_ADDRESS="no-reply@app.your-domain.de"

# "true" or unset: single organization mode (default), "false": multiple organizations
GBS_SINGLE_ORG="true"

# Production domain, used for links in emails and the web app manifest (no trailing slash)
NEXT_PUBLIC_BASE_URL="https://your-domain.de"

# Newsletter (MailerLite > Integrations > API). Without them the newsletter features are off.
MAILERLITE_API_TOKEN="eyJ#################"
MAILERLITE_GROUP_ID="1234567890"
```

Notes:

- `NEXT_PUBLIC_BASE_URL` is built into the app at build time. In development (`npm run dev`) the app always uses `http://localhost:3000`. If it is not set in production, links point to the placeholder `https://your-provided-domain.com`.
- **Development and production currently use the same Supabase database.** Everything you create or delete locally also changes the live data. Use a separate Supabase project for development if you want to test freely.
- On the VPS the runtime `.env` lives in `~/ganeshyoga/.env` (see [VPS layout](#vps-layout)).

## Development

### First-time setup

```
git clone https://github.com/ganeshjung/ganeshyoga.git
cd ganeshyoga

# Node version from .nvmrc (Node 24)
nvm install
nvm use

# install packages, this also generates the Prisma client (postinstall)
npm ci

# create .env (see above)
vi .env

# only for a new, empty database: create the schema and (optionally) seed data
npx prisma7 db push
npm run prisma-seed
```

### Run in dev mode

```
npm run dev
```

The app runs on http://localhost:3000.

Useful commands:

| Command | Description |
| ------- | ----------- |
| `npm run dev` | dev server with hot reload |
| `npm run type-check` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run format` | format code with Prettier |
| `npm test` | Jest tests |
| `npm run email` | preview the email templates |

### Test the production build locally (optional)

Stop `npm run dev` first, both use port 3000.

```
npm run build

# a standalone build needs the static files and public/ next to server.js
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/

cd .next/standalone
NODE_ENV=production PORT=3000 HOSTNAME=127.0.0.1 pm2 start server.js --name ganeshyoga
```

Open http://localhost:3000. Stop it with `pm2 stop ganeshyoga` before running `npm run dev` again. `NEXT_PUBLIC_BASE_URL` is not needed for a local test, links in emails then point to the placeholder domain.

## Production: one-time VPS setup

Only needed for a new server. The app runs as user `gbsadmin` **without** sudo rights; commands marked **root** are run as root.

### 1. Update the server and create the user `gbsadmin` (root)

```
apt update && apt upgrade -y
adduser gbsadmin

# allow SSH login with your key
mkdir -p /home/gbsadmin/.ssh
vi /home/gbsadmin/.ssh/authorized_keys          # paste your public SSH key
chmod 700 /home/gbsadmin/.ssh && chmod 600 /home/gbsadmin/.ssh/authorized_keys
chown -R gbsadmin:gbsadmin /home/gbsadmin/.ssh
```

### 2. Firewall (root)

Only SSH and HTTP/HTTPS are reachable from outside. The app listens on `127.0.0.1:3000` and is only reached through Nginx.

```
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
ufw status
```

Use the port numbers here: the profile `'Nginx Full'` only exists after Nginx is installed in step 3, before that `ufw allow 'Nginx Full'` fails and HTTP/HTTPS stay blocked. Port 80 is also needed by certbot for the certificate renewal. `ufw status` must list `OpenSSH`, `80/tcp` and `443/tcp` as ALLOW (also as `(v6)`). If your VPS provider has its own firewall in its web panel, open TCP 22, 80 and 443 there too.

### 3. Nginx and SSL certificate (root)

Copy `self-hosting/02_deploy-nginx.sh`, `self-hosting/03_configure-nginx.sh` and `self-hosting/options-ssl-nginx.conf` to the server, e.g. with `scp`. Fill in your domain and email address in `03_configure-nginx.sh`:

```
DOMAIN_NAME="book.ganeshyoga.de"
EMAIL="your.address@domain.com"
```

Then run:

```
bash 02_deploy-nginx.sh       # installs Nginx
bash 03_configure-nginx.sh    # certificate, renewal hooks, reverse proxy to localhost:3000, rate limiting
```

`03_configure-nginx.sh` gets the certificate with certbot in standalone mode and installs renewal hooks that stop Nginx before and start it after each automatic renewal (certbot needs port 80). If the script stops because `/etc/letsencrypt/options-ssl-nginx.conf` is missing, see [Troubleshooting](#nginx-options-ssl-nginxconf-is-missing).

### 4. Node and PM2 for `gbsadmin` (as gbsadmin)

```
# install nvm, see https://github.com/nvm-sh/nvm#installing-and-updating
nvm install 24
nvm alias default 24
npm install -g pm2
```

### 5. App folder, .env and PM2 config (as gbsadmin)

```
mkdir -p ~/ganeshyoga/releases
vi ~/ganeshyoga/.env              # production .env, see above, with NEXT_PUBLIC_BASE_URL
chmod 600 ~/ganeshyoga/.env
```

Copy the PM2 config from the development machine:

```
scp self-hosting/ecosystem.config.js gbsadmin@book.ganeshyoga.de:ganeshyoga/
```

### 6. SSH access from the development machine

`06_deploy-release.sh` connects with the alias `ganeshyoga-vps`. Add it to `~/.ssh/config` on the development machine:

```
Host ganeshyoga-vps
    HostName book.ganeshyoga.de
    User gbsadmin
    IdentityFile ~/.ssh/ganeshyoga_vps
    IdentitiesOnly yes
```

Create the key with `ssh-keygen -t ed25519 -f ~/.ssh/ganeshyoga_vps` and add `~/.ssh/ganeshyoga_vps.pub` to `/home/gbsadmin/.ssh/authorized_keys` on the VPS. Test with `ssh ganeshyoga-vps`.

### 7. First deployment

On the development machine:

```
self-hosting/06_deploy-release.sh
```

### 8. Start the app at boot (root)

As gbsadmin, `pm2 startup` prints the command to run as root. Run it as root **in one line**:

```
P=/home/gbsadmin/.nvm/versions/node/v24.12.0/bin
env PATH=$P:$PATH $P/pm2 startup systemd -u gbsadmin --hp /home/gbsadmin
```

This creates the systemd service `pm2-gbsadmin`. At boot it runs `pm2 resurrect`, which restores the process list saved with `pm2 save`. The deploy script runs `pm2 save` after every deployment.

## Production: deploy a new release

Commit your changes, then run on the development machine:

```
self-hosting/06_deploy-release.sh            # deploy the current commit (HEAD)
self-hosting/06_deploy-release.sh <commit>   # deploy a given commit, tag or branch
self-hosting/06_deploy-release.sh --list     # list the releases on the VPS
self-hosting/06_deploy-release.sh --rollback # switch back to the previous release
```

What the script does:

1. Builds the commit in a temporary git worktree (`npm ci`, `npm run build` with `NEXT_PUBLIC_BASE_URL=https://book.ganeshyoga.de`). Your working copy and a local dev or PM2 server stay untouched. Uncommitted changes are not deployed.
2. Uploads the standalone server with rsync to `~/ganeshyoga/releases/<commit>-<timestamp>/` and copies `~/ganeshyoga/.env` into it.
3. Points `~/ganeshyoga/current` at the new release, restarts the PM2 app `ganeshyoga` (a few seconds of downtime) and runs `pm2 save`.
4. Checks https://book.ganeshyoga.de/de. If it does not answer within 60 seconds, it switches back to the previous release.
5. Keeps the last 3 releases and deletes older ones.

`--rollback` switches to the most recent other release; running it twice switches back again. To go further back, deploy the old commit: `06_deploy-release.sh <commit>`.

The domain, SSH alias and number of kept releases are set at the top of the script.

Prerequisites on the development machine: Node 24, rsync, a `.env` in the repo root (used for the build only, it is not uploaded) and the SSH alias `ganeshyoga-vps`.

### VPS layout

| Path | Content |
| ---- | ------- |
| `~/ganeshyoga/releases/<release>/` | standalone Next.js server, one folder per release |
| `~/ganeshyoga/current` | symlink to the active release |
| `~/ganeshyoga/.env` | runtime environment, copied into every release |
| `~/ganeshyoga/ecosystem.config.js` | PM2 config (from `self-hosting/ecosystem.config.js`): app `ganeshyoga`, 1 instance, `127.0.0.1:3000` |
| `/etc/nginx/sites-enabled/ganeshyoga` | Nginx site: HTTPS for book.ganeshyoga.de, proxy to `localhost:3000` |
| `/etc/systemd/system/pm2-gbsadmin.service` | starts PM2 and the app at boot |

## Operations

On the VPS as gbsadmin (`ssh ganeshyoga-vps`):

| Command | Description |
| ------- | ----------- |
| `pm2 ls` | status of the app `ganeshyoga` |
| `pm2 logs ganeshyoga` | live logs (`--lines 100` for more history) |
| `pm2 restart ganeshyoga` | restart the app |
| `pm2 stop ganeshyoga` | stop the app (the site then answers with 502) |
| `pm2 monit` | CPU and memory dashboard |
| `pm2 save` | save the process list for the next boot, needed after adding or removing apps |
| `readlink ~/ganeshyoga/current` | active release |

The app runs as a single instance in fork mode: with 1 CPU, cluster mode brings no benefit. PM2 restarts it if it crashes or uses more than 800 MB.

PM2 logs grow without limit. Install log rotation once: `pm2 install pm2-logrotate`.

## Embedding the course schedule (goa)

`/goa` shows the upcoming active course dates as a compact list for embedding in another website, e.g. with an HTML snippet. Each date opens its booking page on book.ganeshyoga.de in a new tab. Below the list there is a pagination control.

### Building the URL

```
https://book.ganeshyoga.de/<language>/goa?<parameter>=<value>&<parameter>=<value>
```

- `<language>`: `de` or `en`, the language of the list.
- Parameters are appended after `?` and joined with `&`. All of them are optional: without parameters the list shows the next 25 active dates of all courses.
- Only dates in the future with status "active" are shown, always.

| Parameter | Values | Effect | Default |
| --------- | ------ | ------ | ------- |
| `courseFilterValue` | one ID, or several IDs separated by commas (no spaces) | only dates of these courses | empty = all courses |
| `courseFilterKey` | `courseId`, `instructorId`, `locationId` | which field `courseFilterValue` is compared with: course, instructor or location | `courseId` |
| `size` | whole number, e.g. `10` | number of dates per page | `25` |
| `page` | whole number starting with `0` | page to show first (`0` = first page) | `0` |
| `sortValue` | `asc`, `desc` | `asc` = next dates first, `desc` = latest dates first | `asc` |
| `sortKey` | `occurDate`, `createdAt` | sort by date of the course date, or by when it was created | `occurDate` |
| `events` | `true`, `false` | `true` = only long dates (events), longer than 12 hours | `false` |

Other parameters (`search`, `fromDate`, `toDate`, `organizationFilter...`) have no effect on `/goa`. An invalid value for `sortValue`, `sortKey` or `courseFilterKey` makes the list show an error message instead of the dates.

### Finding the IDs

- Course ID: open the course under "Kurse planen", the address bar shows `/plan-courses/<courseId>`.
- IDs are case sensitive and look like `cmxewggtt0002yc6i87wp32lf`.

### Examples

All dates of two courses:

```
https://book.ganeshyoga.de/de/goa?courseFilterValue=cmxewggtt0002yc6i87wp32lf,cmxk99rtn00005f6iwz636qgg
```

The next 10 dates of one course, in English:

```
https://book.ganeshyoga.de/en/goa?courseFilterValue=cmxewggtt0002yc6i87wp32lf&size=10
```

Only events of all courses, 5 per page:

```
https://book.ganeshyoga.de/de/goa?events=true&size=5
```

All dates of one instructor:

```
https://book.ganeshyoga.de/de/goa?courseFilterKey=instructorId&courseFilterValue=<instructorId>
```

### HTML snippet

Put the URL into the `src` of an iframe on the other website:

```html
<iframe
  src="https://book.ganeshyoga.de/de/goa?courseFilterValue=cmxewggtt0002yc6i87wp32lf,cmxk99rtn00005f6iwz636qgg&size=10"
  title="Kurstermine"
  style="width: 100%; max-width: 460px; height: 600px; border: 0;"
  loading="lazy"
></iframe>
```

The list is at most about 420 px wide. Adjust `height` to the number of dates (`size`), otherwise the iframe shows a scroll bar.

## Email texts

Admins edit the texts of the system emails under **Studio verwalten > E-Mails**, per email and language (de/en), with a formatting editor (Tiptap): headings, bold/italic/underline/strikethrough, lists, alignment, links, text colors, dividers.

| Email | Sent when |
| ----- | --------- |
| `email-verification` | after sign-up (contains the verification code) |
| `welcome` | after the email address is verified (button to the sign-in page, keeps the chosen slot) |
| `password-reset` | after "forgot password" and when changing the password |
| `invitation` | an admin invites someone to the studio |
| `slot-updated` / `slot-times-changed` / `slot-cancelled` | a booked slot changes, is rescheduled or cancelled by the studio |
| `waitlist-promoted` | a place became free and the participant moved up from the waitlist |

- **Placeholders** such as `{username}` or the verification code are inserted from the editor's list and filled in when sending. In the subject they are typed as `{username}`.
- **Buttons** point to links of the system (e.g. the password reset link); only their label is editable.
- Required items (the code in `email-verification`, the button in `password-reset` and `invitation`) cannot be removed.
- **Preview** and **Send test to me** use the unsaved text with sample values. **Reset to default** deletes the studio's version.
- Without a saved version an email uses the default text from `src/messages/<locale>.json`. Layout and colors of all emails are in `src/features/email-content/render.tsx`.

The texts are stored in the table `EmailContent` (Tiptap JSON, `kind` `SYSTEM`; `NEWSLETTER` is prepared for newsletters). Only the elements listed in `src/features/email-content/document.ts` are kept when saving or sending, so no HTML can be injected. Mail types, placeholders and links are defined in `src/features/email-content/definitions.ts`.

Preview of the default texts during development: `npm run email`.

## Troubleshooting

### Site is not reachable after `ufw enable`

HTTP/HTTPS are not allowed in the firewall, usually because `ufw allow 'Nginx Full'` ran before Nginx was installed and failed. Check with `ufw status` (root), then allow the ports:

```
ufw allow 80/tcp
ufw allow 443/tcp
```

If `ufw status` already lists both, check the firewall in your VPS provider's web panel.

### Site answers with "502 Bad Gateway"

Nginx runs, but the app does not answer on port 3000. Check with `pm2 ls` and `pm2 logs ganeshyoga` on the VPS. If `pm2 ls` is empty, run `pm2 resurrect`, or deploy again.

### `npm run build` is killed on the VPS

`Killed` or exit code 137: the server runs out of memory. Build on the development machine with `06_deploy-release.sh` instead.

### Nginx: options-ssl-nginx.conf is missing

`03_configure-nginx.sh` fails with `"/etc/letsencrypt/options-ssl-nginx.conf" failed (2: No such file or directory)` if the download from the certbot repository fails. Copy the file from this repo and run the script again:

```
cp options-ssl-nginx.conf /etc/letsencrypt/
bash 03_configure-nginx.sh
```

### Certificate renewal fails

certbot needs port 80 for the renewal. Check that the hooks exist and test the renewal (root):

```
ls /etc/letsencrypt/renewal-hooks/pre/ /etc/letsencrypt/renewal-hooks/post/
certbot renew --dry-run
```

If the hooks are missing, run `03_configure-nginx.sh` again or create them as in the script.

### Port 3000 is already in use

Only one server can use port 3000. Locally, stop either `npm run dev` or the PM2 app (`pm2 stop ganeshyoga`). On the VPS, check with `ss -ltnp | grep 3000`.

## Optional: local Postgres with Docker (work in progress)

`Dockerfile`, `docker-compose.yml`, `self-hosting/01_deploy-docker.sh` and `self-hosting/05_run-docker-containers.sh` are a first step towards running Postgres in a Docker container instead of Supabase. They are **not used** by the current production setup. `01_deploy-docker.sh` also adds 1 GB of swap.

## Changelog

| Version | Change |
| ------- | ------ |
| GBS-0028 | newsletter via MailerLite: box at sign-up (subscribed once the email is verified, the verification email says that the code also confirms the newsletter), on/off under Profil with the state from MailerLite. New column `User.newsletterRequestedAt` (prisma db push), new env `MAILERLITE_API_TOKEN`, `MAILERLITE_GROUP_ID` |
| GBS-0027 | utilization chip of a full slot says "Warteliste" instead of "voll" |
| GBS-0026 | planners cancel a booking or waitlist entry for a participant (Programm bearbeiten > slot), e.g. after cancelling in person; like a cancellation by the participant, a free place goes to the waitlist |
| GBS-0025 | reservations per slot (places booked outside the system, count as occupied); waitlist: a full slot can be booked on the waitlist, a free place (cancellation, more capacity, fewer reservations) goes to the first on the waitlist until the slot starts, with the new email `waitlist-promoted`; booking, cancelling and slot updates lock the slot row. New columns `Slot.reservations`, `Slot.totalWaitlisted`, `Booking.promotedAt`, status `WAITLISTED` (prisma db push) |
| GBS-0024 | sign-in checkbox "Auf diesem Gerät eingeloggt bleiben" (default off): with it 30 days without activity, else a browser-session cookie and 2 hours without activity; sign-up always gives a short session. New column `Session.persistent` (prisma db push) |
| GBS-0023 | slot boxes for booking: line "Auslastung" only once someone has booked and a capacity is set; planner view unchanged |
| GBS-0022 | German texts: "Trainer*in" -> "Kursleiter/in" everywhere; sign-in, sign-up and password forgot descriptions start with "Bitte" |
| GBS-0021 | checkbox "Yogalehrer-Schulungen" removed from Kurse buchen and Programm bearbeiten (course dropdown is enough); the `events` URL parameter still works |
| GBS-0020 | Meine Buchungen: cancelled bookings hidden by default; checkbox "Stornierte zeigen" below the date filter, shown only if the date range has cancelled bookings |
| GBS-0019 | welcome email links to the sign-in page (with the chosen slot, sign-in leads on to it) instead of straight to booking; welcome page after registration removed, new users land on Kurse buchen |
| GBS-0016 | welcome page after registration with one button (chosen slot, else Kurse buchen) instead of three links, like the welcome email |
| GBS-0015 | email texts editable per studio under Studio verwalten > E-Mails (Tiptap editor, table `EmailContent`, default texts from `src/messages`); one layout for all system emails; slot notifications split into updated/rescheduled/cancelled, show start and end time; welcome email with one button (chosen slot, else Kurse buchen) instead of three links |
| GBS-0014 | a slot opened from outside (e.g. the goa snippet) is kept through sign-in, sign-up, email verification (code and link) and password forgot/reset; password reset page fixed (its link returned 404) |
| GBS-0011 | renamed the installation from gbs-self-hosting/gbs-app/gbs to `ganeshyoga`: package name, project folder, VPS folder `~/ganeshyoga`, PM2 app `ganeshyoga`, Nginx site `ganeshyoga` |
| GBS-0010 | README rewritten; nginx scripts fixed (certificate renewal hooks, existing site link, repo URL); PM2 config of the VPS versioned in `self-hosting/ecosystem.config.js`; unfinished `04_run-nextjs-standalone-webapp.sh` removed |
| GBS-0009 | `self-hosting/06_deploy-release.sh`: build locally, deploy releases to the VPS, rollback |
| GBS-0008 | production domain from `NEXT_PUBLIC_BASE_URL` instead of editing `src/utils/url.ts` |
| GBS-0007 | goa: `courseFilterValue` accepts several course IDs separated by commas |
| GBS-0006 | Docker/Postgres setup from hempl/gbs-self-hosting integrated |
| GBS-0005 | weekly slots include the last day of the period; Enter confirms deleting a slot; course planning opens the weekly tab; missing translation `CourseList.no-courses-found` |
