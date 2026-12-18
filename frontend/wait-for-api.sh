#!/bin/sh
# Runs before nginx (nginx image runs /docker-entrypoint.d/*.sh at start).
# nginx fails to start if the upstream name does not resolve yet, so wait for it.
host="${API_HOST:-api-server}"
attempts=0
until nslookup "$host" >/dev/null 2>&1 || [ "$attempts" -ge 60 ]; do
    attempts=$((attempts + 1))
    echo "Waiting for $host to resolve ($attempts/60)"
    sleep 2
done
