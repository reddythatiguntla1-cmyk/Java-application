#!/bin/sh
# Runs before nginx (nginx image runs /docker-entrypoint.d/*.sh at start).
# The API host is resolved lazily by nginx per request, so startup never blocks on it
# (blocking made the platform health check fail). Generate nginx's resolver config.
resolvers=$(awk '/^nameserver/ {print $2}' /etc/resolv.conf | tr '\n' ' ')
echo "resolver ${resolvers:-127.0.0.11} valid=10s ipv6=off;" > /etc/nginx/resolver.conf
