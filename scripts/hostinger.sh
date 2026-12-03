#!/usr/bin/env bash
# Crea las dos carpetas finales para subir a Hostinger (ver PUBLICAR.md):
#   hostinger/portal/  → la app      (dominio "app" de dominios.json)
#   hostinger/gastro/  → la web      (dominio "web" de dominios.json)
# y un ZIP de cada una. Uso: bash scripts/hostinger.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] || cp .env.example .env
[ -f web/.env ] || cp web/.env.example web/.env

npm ci --no-audit --no-fund
npm run build
(cd web && npm ci --no-audit --no-fund && npm run build)

rm -rf hostinger && mkdir -p hostinger
cp -a dist hostinger/portal
cp -a web/dist hostinger/gastro
for d in portal gastro; do
  [ -f "hostinger/$d/.htaccess" ] || { echo "Falta .htaccess en $d"; exit 1; }
  (cd "hostinger/$d" && zip -qr "../$d.zip" .)
done
echo "Listo: hostinger/portal.zip y hostinger/gastro.zip"
