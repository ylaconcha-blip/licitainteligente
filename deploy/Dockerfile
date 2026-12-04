# LicitaInteligente beta: servidor + app web ya compilados.
# Solo instala las dependencias de producción (incluido el binario de DuckDB para este sistema).
FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    PORT=3000 \
    LI_HOST=0.0.0.0 \
    LI_WEB=/app/web \
    LI_DATOS=/datos

WORKDIR /app/server
COPY app/server/package.json app/server/package-lock.json app/server/.npmrc ./
RUN npm ci --omit=dev && npm cache clean --force

COPY app/server/dist ./dist
COPY app/web /app/web
RUN mkdir -p /datos && chown node:node /datos

USER node
VOLUME /datos
EXPOSE 3000
CMD ["node", "dist/main.js"]
