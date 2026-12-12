#!/bin/bash
# Env Vars
POSTGRES_USER="gbsadmin"
POSTGRES_PASSWORD=TxxxxxxxxxxxxT # $(openssl rand -base64 12)  # Generate a random 12-character password
POSTGRES_DB="gbsdatabase"

DOMAIN_NAME="familynet24.com" # replace with your own
EMAIL="h.empl@me.com" # replace with your own

# Script Vars
APP_DIR=~/gbs-self-hosting

DATABASE_URL="postgres://$POSTGRES_USER:$POSTGRES_PASSWORD@localhost:5432/$POSTGRES_DB"
DIRECT_URL="postgres://$POSTGRES_USER:$POSTGRES_PASSWORD@localhost:5432/$POSTGRES_DB"
# For external tools (like Drizzle Studio)
# HEM Shouldn't be provided for security reasons.
#HEM DATABASE_URL_EXTERNAL="postgres://$POSTGRES_USER:$POSTGRES_PASSWORD@localhost:5432/$POSTGRES_DB"

# Create the .env file inside the app directory (~/gbs/.env)
# echo "POSTGRES_USER=$POSTGRES_USER" > "$APP_DIR/.env"
# echo "POSTGRES_PASSWORD=$POSTGRES_PASSWORD" >> "$APP_DIR/.env"
# echo "POSTGRES_DB=$POSTGRES_DB" >> "$APP_DIR/.env"
# echo "DATABASE_URL=$DATABASE_URL" >> "$APP_DIR/.env"
# echo "DATABASE_URL_EXTERNAL=$DATABASE_URL_EXTERNAL" >> "$APP_DIR/.env"

# Build and run the Docker containers from the app directory (~/$APP_DIR)
cd $APP_DIR
sudo docker-compose up --build -d

# Check if Docker Compose started correctly
if ! sudo docker-compose ps | grep "Up"; then
  echo "Docker containers failed to start. Check logs with 'docker-compose logs'."
  exit 1
fi