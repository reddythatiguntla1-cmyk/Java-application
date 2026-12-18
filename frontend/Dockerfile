FROM nginx:1.27-alpine

# Template is rendered to /etc/nginx/conf.d/default.conf at container start.
# API_HOST/API_PORT point at the private api-server (override per platform).
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY index.html styles.css app.js /usr/share/nginx/html/

ENV API_HOST=api-server \
    API_PORT=8080 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1

EXPOSE 80
