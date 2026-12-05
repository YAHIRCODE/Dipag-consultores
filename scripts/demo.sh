#!/usr/bin/env bash
# Levanta la demo completa: base de datos, datos de ejemplo, API y front.
# Uso: ./scripts/demo.sh        (PUERTO=5180 por defecto; EXPONER=1 para la intranet)
set -euo pipefail
cd "$(dirname "$0")/.."
PUERTO="${PUERTO:-5180}"
CONTENEDOR=dipag-mysql-dev

[ -f back-end/.env ] || { echo "Falta back-end/.env (copia .env.example y complétalo)"; exit 1; }
valor() { grep -E "^$1=" back-end/.env | head -1 | cut -d= -f2-; }

if ! docker start "$CONTENEDOR" >/dev/null 2>&1; then
  echo "Creando el contenedor de MySQL…"
  MYSQL_PASSWORD="$(valor DB_PASSWORD)" MYSQL_ROOT_PASSWORD="$(openssl rand -hex 18)" \
    docker run -d --name "$CONTENEDOR" -e MYSQL_ROOT_PASSWORD -e MYSQL_PASSWORD \
    -e MYSQL_USER="$(valor DB_USERNAME)" -e MYSQL_DATABASE="$(valor DB_NAME)" \
    -p "127.0.0.1:$(valor DB_PORT):3306" -v dipag-mysql-data:/var/lib/mysql \
    --restart unless-stopped mysql:8.4 >/dev/null
fi

[ -d back-end/node_modules ] || (cd back-end && npm install)
[ -d dipag-ui/node_modules ] || (cd dipag-ui && npm install)
(cd back-end && npm run build && node scripts/seed-demo.js)

# La API solo escucha en local y confía en el proxy de Vite para saber la IP de cada cliente
(cd back-end && HOST=127.0.0.1 TRUST_PROXY=1 ACCESO_POR_IP="${ACCESO_POR_IP:-1}" exec node dist/main) &
API=$!
trap 'kill $API 2>/dev/null || true' EXIT

echo "Demo en http://localhost:$PUERTO  (Ctrl+C para detener)"
cd dipag-ui
npx vite --port "$PUERTO" --strictPort ${EXPONER:+--host 0.0.0.0}
