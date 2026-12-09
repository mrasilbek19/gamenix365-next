#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

export GAMENIX_VPS_DEPLOYMENT=true
docker compose config --quiet
docker compose up -d --no-deps --force-recreate gamenix-next
