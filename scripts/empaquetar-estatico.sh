#!/usr/bin/env bash
# Arma paquete/licitainteligente-estatico.zip: la app sin servidor, para hosting compartido.
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build:estatico

P=paquete/licitainteligente-estatico
rm -rf "$P" paquete/licitainteligente-estatico.zip
mkdir -p "$P/licitainteligente-web"
cp -r dist/licita-estatico/browser/. "$P/licitainteligente-web/"
cp deploy/LEEME-ESTATICO.md "$P/LEEME.md"
(cd paquete && zip -qr licitainteligente-estatico.zip licitainteligente-estatico)
echo "Listo: paquete/licitainteligente-estatico.zip"
