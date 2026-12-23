#!/bin/bash
# Respaldo diario de prislash y veridata. Corre EN EL SERVIDOR por cron.
# Guarda la base, storage/app y .env de cada sitio, y prueba el volcado restaurándolo.
# Conserva 14 días. La copia externa son los backups de DigitalOcean.
set -euo pipefail
umask 077

BASE="${BACKUP_DIR:-/root/laravel-backups}"
WP="${WP_DIR:-/srv/hackeruna/wp}"
TEST_DB=prueba_restauracion_laravel
DAY="$(date +%Y%m%d)"

fail() { echo "$(date '+%F %T') ERROR respaldo $DAY: $1"; exit 1; }
trap 'fail "línea $LINENO"' ERR

mkdir -p "$BASE"
exec 9>"$BASE/.lock"
flock -n 9 || { echo "$(date '+%F %T') ya hay un respaldo en curso"; exit 0; }
cd "$WP"

# shellcheck disable=SC2016
db() { docker compose exec -T db sh -c 'P="$1"; shift; MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec "$P" -uroot "$@"' _ "$@"; }
tables() { db mysql -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$1'" < /dev/null; }

for SITE in prislash veridata; do
  # Un sitio que aún no se ha instalado en este servidor no es un error.
  [ -f "/srv/$SITE/api/shared/.env" ] || { echo "$(date '+%F %T') $SITE no está instalado, se omite"; continue; }
  DEST="$BASE/$DAY/$SITE"
  mkdir -p "$DEST"
  db mysqldump --single-transaction --no-tablespaces "$SITE" < /dev/null | gzip > "$DEST/db.sql.gz"
  tar czf "$DEST/archivos.tgz" -C "/srv/$SITE/api/shared" .env storage/app
  [[ "$(gunzip -c "$DEST/db.sql.gz" | tail -1)" == *'Dump completed'* ]] || fail "$SITE: volcado incompleto"
  db mysql -e "DROP DATABASE IF EXISTS $TEST_DB; CREATE DATABASE $TEST_DB" < /dev/null
  gunzip -c "$DEST/db.sql.gz" | db mysql "$TEST_DB"
  WANT="$(tables "$SITE")"
  GOT="$(tables "$TEST_DB")"
  db mysql -e "DROP DATABASE $TEST_DB" < /dev/null
  if [ "$WANT" -eq 0 ] || [ "$WANT" != "$GOT" ]; then fail "$SITE: se restauraron $GOT de $WANT tablas"; fi
  echo "$(date '+%F %T') OK $SITE $DAY ($(du -sh "$DEST" | cut -f1)), tablas restauradas: $GOT"
done

# Retención: solo carpetas AAAAMMDD creadas por este script.
mapfile -t DAYS < <(find "$BASE" -mindepth 1 -maxdepth 1 -type d -regextype posix-extended -regex '.*/[0-9]{8}' -printf '%f\n' | sort -r)
for D in "${DAYS[@]:14}"; do rm -rf -- "${BASE:?}/${D:?}"; done
