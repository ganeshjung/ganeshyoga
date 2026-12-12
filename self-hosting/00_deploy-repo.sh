#!/bin/bash

# Script Vars
REPO_URL="https://git-codecommit.eu-central-1.amazonaws.com/v1/repos/gbs-sh"
APP_DIR=~/gbs-self-hosting

# Clone the Git repository
if [ -d "$APP_DIR" ]; then
  echo "Directory $APP_DIR already exists. Pulling latest changes..."
  cd $APP_DIR && git pull
else
  echo "Cloning repository from $REPO_URL..."
  git clone $REPO_URL $APP_DIR
  cd $APP_DIR
fi