#!/bin/bash
set -eu
cd "$(dirname "$0")"
for path in /opt/homebrew/opt/libpq/bin /usr/local/opt/libpq/bin /opt/homebrew/opt/postgresql@18/bin /usr/local/opt/postgresql@18/bin /Applications/Postgres.app/Contents/Versions/latest/bin; do
  if [ -d "$path" ]; then export PATH="$path:$PATH"; fi
done
if ! command -v python3 >/dev/null; then
  echo 'Python 3 fehlt. Bitte zuerst installieren.'; exit 1
fi
if ! command -v pg_dump >/dev/null || ! command -v psql >/dev/null; then
  echo 'PostgreSQL-Client fehlt. Falls Homebrew installiert ist: brew install libpq'; exit 1
fi
python3 import-local.py
