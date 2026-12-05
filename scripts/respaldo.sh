#!/usr/bin/env bash
# Respaldo de la base de datos. Con RCLONE_DEST=remoto:carpeta también lo sube a la nube.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p respaldos
archivo="respaldos/dipag-$(date +%Y%m%d-%H%M%S).sql.gz"
docker exec dipag-mysql-dev sh -c \
  'MYSQL_PWD="$MYSQL_PASSWORD" exec mysqldump --no-tablespaces -u"$MYSQL_USER" "$MYSQL_DATABASE"' \
  | gzip > "$archivo"
gzip -t "$archivo"
echo "Respaldo creado: $archivo"
if [ -n "${RCLONE_DEST:-}" ]; then
  rclone copy "$archivo" "$RCLONE_DEST"
  echo "Subido a $RCLONE_DEST"
fi
