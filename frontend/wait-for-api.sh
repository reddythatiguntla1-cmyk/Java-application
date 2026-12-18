#!/bin/sh
# Runs before nginx (nginx image runs /docker-entrypoint.d/*.sh at start).
# The API host is resolved lazily by nginx per request, so startup never blocks on it
# (blocking made the platform health check fail). Generate nginx's resolver config.
resolvers=$(awk '/^nameserver/ {print $2}' /etc/resolv.conf | tr '\n' ' ')
echo "resolver ${resolvers:-127.0.0.11} valid=10s ipv6=off;" > /etc/nginx/resolver.conf

# nginx's resolver ignores DNS search domains (Kubernetes short names), so find the
# fully qualified name here and hand it to nginx.
host="${API_HOST:-api-server}"
port="${API_PORT:-8080}"
search=$(awk '/^search/ {for (i=2; i<=NF; i++) print $i}' /etc/resolv.conf)
chosen="$host"
for candidate in "$host" $(for d in $search; do echo "$host.$d"; done); do
    if nslookup "$candidate" >/dev/null 2>&1; then
        chosen="$candidate"
        break
    fi
done
echo "API upstream: $chosen:$port"
echo "set \$api_upstream \"$chosen:$port\";" > /etc/nginx/api_upstream.conf
