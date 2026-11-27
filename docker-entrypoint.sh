#!/bin/sh
set -e

envsubst '$PORT $VITE_API_BASE_URL' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf

nginx -t

exec nginx -g 'daemon off;'
