#!/usr/bin/env bash
# Crea las carpetas finales para subir a Hostinger (ver PUBLICAR.md) y un ZIP de cada una:
#   hostinger/agentur/  → abwebsolutions.cloud (web de la agencia, con /gastro y /demo)
#   hostinger/portal/   → portal.abwebsolutions.cloud (la app: carta, personal, Chef-Portal, portal)
#   hostinger/gastro-301/ → gastro.abwebsolutions.cloud (solo redirige a abwebsolutions.cloud/gastro/)
# Uso: bash scripts/hostinger.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] || cp .env.example .env

bash scripts/diseno-sync.sh
npm ci --no-audit --no-fund
npm run build

rm -rf hostinger && mkdir -p hostinger
cp -a dist hostinger/portal
cp -a agentur hostinger/agentur
cp -a redirecciones/gastro-subdominio hostinger/gastro-301
for d in agentur portal gastro-301; do
  [ -f "hostinger/$d/.htaccess" ] || { echo "Falta .htaccess en $d"; exit 1; }
  (cd "hostinger/$d" && zip -qr "../$d.zip" .)
done
echo "Listo: hostinger/agentur.zip, hostinger/portal.zip y hostinger/gastro-301.zip"
