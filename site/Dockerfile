# Site do Fitmeleon em um contêiner. A pasta de contexto é a raiz do repositório, porque o site usa textos e desenhos de src/.
FROM node:22-alpine AS paginas
WORKDIR /app
COPY site site
COPY src src
RUN node site/montar.mjs

FROM caddy:2-alpine
COPY site/servidor/Caddyfile /etc/caddy/Caddyfile
COPY --from=paginas /app/site/pronto /srv
