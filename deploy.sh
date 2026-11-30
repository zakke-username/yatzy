#!/bin/sh
set -eu
cd "$(dirname "$0")"

docker compose build
rm -rf dist
docker build --target client --output type=local,dest=dist .

docker compose up -d
rsync -a --delete --chmod=D755,F644 dist/ /var/www/freeyatzy.com/

docker image prune -f