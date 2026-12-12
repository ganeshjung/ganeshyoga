#!/bin/bash

# Run as root (or with sudo) on the VPS.

# Script Vars
APP_NAME=gbs-self-hosting # name of the nginx site config

# Install Nginx
sudo apt install nginx -y

# Remove old Nginx config (if it exists)
sudo rm -f /etc/nginx/sites-available/$APP_NAME
sudo rm -f /etc/nginx/sites-enabled/$APP_NAME
