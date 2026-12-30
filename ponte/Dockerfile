# A ponte entre a VPS e o painel dos donos.
FROM node:24-bookworm-slim
WORKDIR /ponte
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && mkdir /ajustes /estado && chown node:node /ajustes /estado
COPY cli.ts ponte.ts ./
USER node
CMD ["node", "ponte.ts"]
