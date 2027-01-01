# A ponte entre a VPS e o painel dos donos, e o servidor da IA do aplicativo. São dois contêineres da mesma imagem.
FROM node:24-bookworm-slim
WORKDIR /ponte
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && mkdir /ajustes /estado && chown node:node /ajustes /estado
COPY cli.ts conta.ts ponte.ts ia.ts claude.ts guarda.ts prato.ts dieta.ts alimentos.json valores.json servidor.ts ./
USER node
CMD ["node", "ponte.ts"]
