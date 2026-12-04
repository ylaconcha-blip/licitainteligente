#!/usr/bin/env bash
# Arma paquete/licitainteligente-produccion.zip: app web y servidor compilados + archivos de deploy/.
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build
(cd server && npm run build)

P=paquete/licitainteligente-produccion
rm -rf paquete
mkdir -p "$P/app/server" "$P/app/web"
cp -r server/dist "$P/app/server/dist"
find "$P/app/server/dist" -name '*.spec.*' -delete
rm -f "$P"/app/server/dist/*.tsbuildinfo
cp server/package.json server/package-lock.json server/.npmrc "$P/app/server/"
cp -r dist/licita-beta/browser/. "$P/app/web/"
cp deploy/Dockerfile deploy/docker-compose.yml deploy/Caddyfile deploy/.env.example deploy/LEEME.md "$P/"
(cd paquete && zip -qr licitainteligente-produccion.zip licitainteligente-produccion)
echo "Listo: paquete/licitainteligente-produccion.zip"
