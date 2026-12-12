# Self Hosting GBS with Nginx

This repo shows how to deploy GBS (Ganeshyoga Booking System, a Next.js app) on an Ubuntu Linux server using Nginx as reverse proxy.

## Prerequisites

1. Purchase a domain name
2. Purchase a Linux Ubuntu server (e.g. [hetzner]https://www.hetzner.com)
   **Important Hint!** You need at least **2GB** memory/heap!
3. Create an `A` DNS record pointing to your server IPv4 address
4. Setup a PostgresSQL DB server (local hosted or cloud service, e.g. [supabase]https://supabase.com/)
5. Setup an account at an email server providers with React-Email integration.

# Setup Supabase Account and DB

Use the Postgres DB Service of Supabase only! There are other services offered by Supabase we don't need.

1. Create account at https://supabase.com/
2. Create a new project, e.g. "gbs"
3. Generate password and store it to your "KeePass" or whatever secrets app/DB you use.
4. Choose Region "Central EU (Frankfurt)"
5. Create the project.
6. Go to connect to your project copy your "Connection String". Replace [YOUR-PASSWORD] with the password above.
7. Create an `.env` and add `DIRECT_URL="<connection string with password from above>"`.
8. Then go to "ORMs" tab, select "Prisma tool" and copy `DATABASE_URL="postgres://postgres..."`to the `.env`file as well.

```
# Connect to Postgres via the shared transaction-mode pooler (IPv4-only)
DATABASE_URL="postgresql://postgres.ugyxxxxxxxxxxjjuxkoi:[YOUR-PASSWORD]@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Connect to Postgres via the shared session-mode pooler (used for migrations)
DIRECT_URL="postgresql://postgres.ugyxxxxxxxxxxjjuxkoi:[YOUR-PASSWORD]@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"
```

9. Make sure that `.env`is listed in your `.gitignore`file. `.env`should never be on gitHub, because all the secrets in it are read by agents with seconds.
   10.Setup of database schema is done during **Web App Build** phase (see below).

# Setup React-Email Account and configure your DNS with your Email

You can use the Resend email service to send emails from your domain to your GBS users.

1. Go to https://resend.com and create an account for yourself.
2. Login and go to the API Keys section.
3. Create an API Key and store it in your secrets store.
4. Add it to the .env file `RESEND_API_KEY="re_Vn*************************Xj"`

Next you have to setup your custom email domain.

1. On your resend account go to **Domains** and add your domain you use for GBS addressing, e.g. `book.ganeshyoga.de`. It's recommended to use a subdomain here, e.g. with prefix `app`: `app.ganeshyoga.de`.
2. After adding the domain you get the **DNS Records** displayed.
3. Please add these **DNS Records** (DKIM and SPF, DMARC optional) on your account of your domain provider, in my case **Cloudflare**, to send emails on your behalf in a secure way.
4. After this go back to **Resend** and click the button `I've added the records`. Now Resend is polling the DNS records if they are set properly.

# Rebuild VPS server from scratch

```
sudo apt update
apt upgrade
```

## Make sure that you work not on **root** but **gbsadmin**

First you'll need a non-root user with sudo privileges. (Don't use your root user for security reasons!)

```
adduser gbsadmin
# Let us add the <new-user> to the sudo group to get the sudo privileges.
usermod -aG sudo gbsadmin
# Now let us add SSH key for the new user so that next time we can connect to droplet using <new-user>
# using SSH. Switch the user from root to using,
su - <newuser>
# Create a directory .ssh into home dir. Change permissions for that dir. Follow the commands,
sudo mkdir ~/.ssh
sudo chmod 700 ~/.ssh
# Create a file named authorized_keys and paste your SSH key in there. Also change the permission for it.
sudo vi ~/.ssh/authorized_keys
sudo chmod 600 ~/.ssh/authorized_keys
```

You can now login your droplet using,

```bash
ssh <new-user>@<your-domain-name>
```

## Get the repo gbs-self-hosting

### Clone repo from public GitHub repository

`git clone https://github.com/hempl/gbs-self-hosting.git`

### Former private AWS CodeCommit repository

```
# install aws-cli
apt install unzip
curl -fsSL https://awscli.amazonaws.com/v2/install.sh | bash
## Ensure /root/.local/bin is on your PATH
## in .bashrc: export PATH=$PATH:/root/.local/bin
. ./.bashrc

# setup .gitconfig and .aws/config and .aws/certificate
# IMPORTANT HINT: You get these files transfered in a secure way!

# and clone repository gbs-self-hosting
git clone "https://git-codecommit.eu-central-1.amazonaws.com/v1/repos/gbs-self-hosting"

cp -r gbs-self-hosting/self-hosting .

cd gbs-self-hosting/self-hosting
bash 01_deploy-repo.sh

cd gbs-self-hosting
```

You should see the following files:

```
## eslint.config.mjs  next.config.ts  package-lock.json   prisma   public   self-hosting  tsconfig.json
globals.d.ts   package.json    postcss.config.mjs  prisma.config.ts  README.md  src
```

Copy self-hosting folder one level up and continue.

`cp -r self-hosting ..`

## Deploy and configure reverse-proxy (nginx)

```
cd ~/self-hosting
bash 02_deploy-nginx.sh
```

Fill in your domain name and email address.

```
vi 03_configure-nginx.sh
###
# Env Vars
DOMAIN_NAME="yourdomainname.com" # replace with your own
EMAIL="your.address@domain.com" # replace with your own
###

bash 03_configure-nginx.sh
### file missing: "/etc/letsencrypt/options-ssl-nginx.conf" failed (2: No such file or directory) in /etc/nginx/sites-enabled/gbs-self-hosting:17

### copy it from ~/self-hosting
mv '<slash>etc<slash>letsencrypt<slash>options-ssl-nginx.conf' options-ssl-nginx.conf
mv options-ssl-nginx.conf /etc/letsencrypt/

### start script again
bash 03_configure-nginx.sh
# ln: failed to create symbolic link '/etc/nginx/sites-enabled/gbs-self-hosting': File exists

rm /etc/nginx/sites-enabled/gbs-self-hosting
bash 03_configure-nginx.sh
```

Now nginx should be up and running!

## Build web app

### Create your .env file

```
cd ~/gbs-self-hosting
vi .env
```

```
# Connect to Supabase via connection pooling
DATABASE_URL="postgresql://postgres.####:#####@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct connection to the database. Used for migrations
DIRECT_URL="postgresql://postgres.###:###@aws-0-eu-central-1.pooler.supabase.com:5432/postgres"

RESEND_API_KEY="re_#################"
FROM_EMAIL_ADDRESS="no-reply@app.your-provided-domain.de"

# GBS configuration
GBS_SINGLE_ORG="true"

# Your domain, used for links in emails and the web app manifest (no trailing slash)
NEXT_PUBLIC_BASE_URL="https://your-provided-domain.com"
```

### Install node_modules and prisma/generated

```
sudo apt install npm
### install nvm and follow instructions
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash

nvm install
nvm use
npm install

```

### Push prisma scheme and (optionally) run prisma seed script

```
npx prisma7 db push


# optional, if you have a seed script provided
npm run prisma-seed
```

### Set your domain for links in emails and the web app manifest

Add your domain to `.env` (no trailing slash). It is built into the app, so run `npm run build` again after changing it:

```
NEXT_PUBLIC_BASE_URL="https://your-provided-domain.com"
```

### Build the nextjs production server

```
npm run build
```

### Copy files for running standalone server on localhost:3000

```
rm -rf standalone
mv .next/standalone/ .
rm -f server.js
mv standalone/server.js .
```

### Run standalone server

```
node server.js
```

In any browser type in `your-provided-domain.com`. You should see:

![Screenshot 2026-11-18 at 20.16.12](assets/Screenshot%202026-11-18%20at%2020.16.12.png)

And the external interface (ganeshyoga-booking open area = your-provided-domain.com/goa):

![Screenshot 2026-11-18 at 20.17.35](assets/Screenshot%202026-11-18%20at%2020.17.35.png)

# Implement PM2 - Daemon Process Manager

see:
1. https://www.digitalocean.com/community/tutorials/how-to-set-up-a-node-js-application-for-production-on-ubuntu-20-04
1. https://www.digitalocean.com/community/tutorials/how-to-use-pm2-to-setup-a-node-js-production-environment-on-an-ubuntu-vps 

Running a Node.js application with node app.js is perfectly acceptable for development. However, this approach is not sustainable for a production environment. If the application crashes, it will not restart on its own. If the server reboots, the application will remain offline until it is manually started. This creates significant reliability problems.

To solve this, a process manager is necessary. PM2 is a production-grade process manager for Node.js applications that provides a simple and effective way to manage and daemonize applications. It keeps applications running indefinitely, reloads them during updates without downtime, and facilitates managing logs, clusters, and startup behavior.

This article will provide a complete guide to installing PM2 on an Ubuntu server, managing a Node.js application, and using its features to build a production-ready setup. We will cover installation, basic commands, security hardening, deployment automation, and advanced monitoring.

Key Takeaways:

- PM2 provides automatic crash recovery, startup script generation, and process monitoring to keep applications reliably online.
- PM2’s cluster mode (pm2 start app.js -i max) runs multiple instances across all available cores and load-balances traffic between them, dramatically improving throughput.
- Using pm2 reload instead of pm2 restart enables code updates without downtime. In cluster mode, PM2 restarts workers one at a time, ensuring at least one instance is always available to handle requests during deployments.
- To ensure applications restart after server reboots, you must run both pm2 startup (which generates and registers a systemd service) and pm2 save (which saves the current process list). Missing either step means apps won’t auto-restart.
- The ecosystem.config.js file replaces unwieldy command-line flags with a clean JavaScript configuration. It manages multiple apps, environment variables, cluster settings, and deployment environments in one maintainable location.
- Production security isn’t a single solution; it requires running as a non-root user, configuring a firewall (UFW), using a reverse proxy (Nginx/Apache for SSL termination and attack mitigation, and protecting secrets through environment variables rather than hardcoding them.
- PM2 automatically captures application logs, but they grow indefinitely by default. Installing pm2 install pm2-logrotate enables automatic log rotation and retention policies, preventing logs from consuming all available disk space over time.
- PM2 and Docker solve different problems: PM2 manages Node.js processes while Docker provides environment isolation. The best practice for containerized deployments is using pm2-runtime inside Docker containers to get both container portability and advanced Node.js process management features.

## Installing PM2 on your VPC globally

```
npm install pm2 -g

# verify installation
pm2 --version
```

## Start WebApplication with PM2

Instead of running `node server.js`, you can now start the application using PM2:

```
pm2 start app.js
```

PM2 will start the application in the background and output a table with process information:

```
[PM2] Starting /home/gbsadmin/gbs-self-hosting/server.js in fork_mode (1 instance)
[PM2] Done.
┌────┬───────────┬─────────────┬─────────┬─────────┬──────────┬────────┐
│ id │ name      │ namespace   │ version │ mode    │ pid      │ uptime │
├────┼───────────┼─────────────┼─────────┼─────────┼──────────┼────────┤
│ 0  │ server    │ default     │ 1.0.0   │ fork    │ 47372    │ 0s     │
└────┴───────────┴─────────────┴─────────┴─────────┴──────────┴────────┘
```

Your application is now running as a background process. You can test this using curl:

curl http://localhost:3000

## Basic PM2 Commands

PM2 provides a simple set of commands for managing your processes. Here are the most common ones:

| Command |	Description |
| ------- |:-----------:|
| pm2 start ***script*** 	| Starts the application. |
| pm2 list 	            | Lists all applications managed by PM2. |
| pm2 stop ***id or name*** 	| Stops a specific application. |
| pm2 restart ***id or name*** |	Restarts a specific application. |
| pm2 info ***id or name*** |	Displays detailed information about a process.    |
| pm2 logs ***id or name*** |	Shows real-time logs for a specific application.  |
| pm2 monit |	Opens a terminal-based dashboard for monitoring.           |
| pm2 delete ***id or name*** |	Stops and removes an application from the PM2 list. |


Note on id vs. name: When running in cluster mode, multiple processes will share the same name. Running a command like pm2 stop app will affect all processes in that cluster. To manage a single specific instance, you must use its unique id.

## Start in cluster mode

```
# Stop application
pm2 delete server

# Start the app using all available cores
pm2 start server.js -i max
```

## Zero-Downtime Reloads

```
pm2 reload app
```

**Important:** If you use pm2 reload on an application running in fork mode (a single instance), it will simply fall back to the behavior of pm2 restart, which will cause downtime.

## Saving the Process List for Server Reboots

```
# Run the startup command:
pm2 startup

# PM2 will output a command specific to your system (usually using systemd on modern Ubuntu). You must copy and run this command:
# [PM2] To setup the Startup Script, copy/paste the following command:
sudo env PATH=$PATH:/home/gbsadmin/.nvm/versions/node/v24.12.0/bin /home/gbsadmin/.nvm/versions/node/v24.12.0/lib/node_modules/pm2/bin/pm2 startup systemd -u gbsadmin --hp /home/gbsadmin

# Finally, save your current process list. PM2 will remember these applications and restart them when it launches:
pm2 save
```

To get rid of automatic startup execute the following command:

```
# [PM2] Remove init script via:
$ pm2 unstartup systemd
```

## Configuring a Basic Firewall (UFW)

The ufw (Uncomplicated Firewall) utility is a standard, easy-to-use firewall for Ubuntu. You should only allow traffic to the specific ports you need.

    # Allow SSH: This is essential so you do not lock yourself out of the server.

    sudo ufw allow OpenSSH

    # Allow HTTP/HTTPS: If you are using a reverse proxy like Nginx (recommended), you should allow traffic on ports 80 and 443.

    sudo ufw allow 'Nginx Full'

    # Deny Other Ports: Your Node.js application port (e.g., 3000) should not be publicly accessible. The firewall should block it by default, and only Nginx (running on the same server) should be able to access it.

    # Enable UFW:

    sudo ufw enable

This configuration ensures that the public can only access your web server, which then securely forwards requests to your PM2-managed application.

# Run PM2 Inside a Docker Container

The “Both” Strategy (Recommended for Docker Users): A very common and powerful pattern is to use PM2 inside a Docker container Instead of running node app.js as your container’s CMD, you use `pm2-runtime ecosystem.config.js`. This gives you the best of both worlds. Docker provides the environment isolation and portability. PM2 manages the Node.js process inside the container, giving you cluster mode (to use all CPU cores allocated to the container) and zero-downtime reloads. The pm2-runtime command is specifically designed to run PM2 in the foreground, which is what Docker’s container lifecycle requires.


# Deploy a new release to the VPS

The VPS (1 CPU, 1.8 GB RAM) has too little memory for `npm run build`. The app is therefore built on a development machine and uploaded as a ready-to-run release by `self-hosting/06_deploy-release.sh`.

Run it on the build machine, after committing your changes:

```
self-hosting/06_deploy-release.sh            # deploy the current commit (HEAD)
self-hosting/06_deploy-release.sh <commit>   # deploy a given commit, tag or branch
self-hosting/06_deploy-release.sh --list     # list the releases on the VPS
self-hosting/06_deploy-release.sh --rollback # switch back to the previous release
```

The script builds the commit in a temporary git worktree with `NEXT_PUBLIC_BASE_URL` set to the public domain, uploads it with rsync, points `~/gbs-app/current` at it and restarts the PM2 app `gbs`. If `https://book.ganeshyoga.de/de` does not answer afterwards, it switches back to the previous release automatically. The last 3 releases are kept.

Prerequisites on the build machine: git, node/npm, rsync, a `.env` in the repo root (used for the build only) and SSH access to the VPS as `gbsadmin` via the alias `ganeshyoga-vps` in `~/.ssh/config`.

Layout on the VPS (user `gbsadmin`, node and pm2 installed with nvm):

| Path | Content |
| ---- | ------- |
| `~/gbs-app/releases/<release>/` | standalone Next.js server, one folder per release |
| `~/gbs-app/current` | symlink to the active release |
| `~/gbs-app/.env` | runtime environment, copied into every release |
| `~/gbs-app/ecosystem.config.js` | PM2 config: app `gbs`, 1 instance, `127.0.0.1:3000` |

PM2 starts the app at boot through the systemd service `pm2-gbsadmin` (`pm2 startup` + `pm2 save`).

# CI/CD and Deployment Automation

PM2 is easily integrated into an automated deployment pipeline (CI/CD). Instead of manually running git pull and pm2 reload on your server, you can use tools like GitHub Actions or Jenkins.

A typical deployment script in your CI/CD pipeline might look like this:
```
#!/bin/bash
# deploy.sh

# 1. Navigate to the application directory
cd /var/www/my-app

# 2. Pull the latest code from the main branch
git pull origin main

# 3. Install or update dependencies
npm install --production

# 4. Reload the application with PM2
# This will perform a zero-downtime reload
pm2 reload ecosystem.config.js --env production
```

In your GitHub Actions workflow, you would have a “Deploy” step that uses SSH to run this deploy.sh script on your server after your tests have passed. The pm2 reload command is the key, as it updates the application without any downtime for your users.


# OLDSTUFF REWORK NEEDED Setup of GBS Infrastructure


3. **Modify the variables within the deployment scripts in folder `self-hosting`**:

   ```bash
   cd gbs-self-hosting/self-hosting
   vi 01_deploy-repo.sh
   # You shouldn't have to change anything.

   vi 02_deploy-nginx.sh
   # You shouldn't have to change anything.

   vi 03_configure-nginx.sh
   DOMAIN_NAME="yourdomainname.com" # replace with your own
   EMAIL="your.address@domain.com" # replace with your own
   ```

4. **Run deployment scripts 01\_... to 03\_... in folder `self-hosting`**:

   ```bash
   cd gbs-self-hosting/self-hosting
   chmod +x *.sh
   ./01_deploy-repo.sh
   ./02_deploy-nginx.sh
   ./03_configure-nginx.sh
   ```

   - Clones this repository
   - Installs Nginx
   - Generates an SSL certificate
   - Sets up Nginx and configures HTTPS and rate limting

   If everything worked fine, you should be able to start locally a web-server on http://localhost:3000 and access it by typing in your domain address in any web browser.

   If you've got into trouble while executing the scripts above, you can rever to the chapter _**Fixes**_ at the end of this _**Readme**_.


## Set Environment Variables

Create an **env** file called `.env` or `.env.local` or `.env.development` depending on your **NODE_ENV** value, for example, if your **NODE_ENV** value is development so you will create a `.env.development` file.

> NOTE: env files **SHOULD NOT** be versioned.

So in your env file put these variables over there (to be validated):

### Set multiple or single organizations mode

If environment variable GBS_SINGLE_ORG is set to "false" you are in multiple organizations mode. If GBS_SINGLE_ORG is not set or set to "true" you are in single organization mode (default).

- GBS_SINGLE_ORG="true"

### Connect to database via connection pooling

- DATABASE_URL=

### Direct connection to the database. Used for migrations

- DIRECT_URL=

### API Key for resend.com mailserver.

- RESEND*API_KEY="re*..."


## Run in dev mode (optional)

```
npm run dev
```

Page will be accessible under http://localhost:3000


# Fixes

### Missing njinx options file on /etc/letsencrypt/options-ssl-nginx.conf

```
# This file contains important security parameters. If you modify this file

# manually, Certbot will be unable to automatically provide future security

# updates. Instead, Certbot will print and log an error message with a path to

# the up-to-date file that you will need to refer to when manually updating

# this file.

ssl_session_cache shared:le_nginx_SSL:10m;
ssl_session_timeout 1440m;
ssl_session_tickets off;

ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers off;

ssl_ciphers "ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:DHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384";
```

# Change source code

```
export const getBaseUrl = () => {
  const environment = process.env.NODE_ENV

  const baseUrl = environment === "development" ? "http://localhost:3000" : `https://your-provided-domain.com`
  return baseUrl
}
```
