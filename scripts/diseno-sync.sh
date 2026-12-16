#!/usr/bin/env bash
# Copia el estilo común (diseno/) a la web estática agentur/, que en Hostinger no puede leer fuera de su carpeta.
# Úsalo cada vez que cambies diseno/abweb-tokens.css.
set -euo pipefail
cd "$(dirname "$0")/.."
cp diseno/abweb-tokens.css agentur/css/abweb-tokens.css
echo "OK: agentur/css/abweb-tokens.css actualizado"
