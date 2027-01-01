# Site do Fitmeleon em um contêiner. A pasta de contexto é a raiz do repositório, porque o site usa os textos legais de src/.
FROM node:22-alpine AS paginas
WORKDIR /app
COPY site site
COPY src src
RUN node site/montar.mjs

# As páginas de perfil e de post, feitas na hora em que alguém abre o link (site/links).
FROM node:22-alpine AS links
WORKDIR /app
ENV NODE_ENV=production
COPY .firebaserc ./
COPY src src
COPY site/links site/links
COPY --from=paginas /app/site/pronto-links site/pronto-links
USER node
EXPOSE 8096
CMD ["node", "--no-warnings", "site/links/servidor.ts"]

FROM caddy:2-alpine AS site
COPY site/servidor/Caddyfile /etc/caddy/Caddyfile
COPY --from=paginas /app/site/pronto /srv
