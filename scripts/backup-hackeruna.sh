#!/bin/bash
# Respaldo diario del WordPress de hackeruna. Corre EN EL SERVIDOR por cron (lo instala
# bootstrap-droplet.sh). Guarda base, wp-content y .env, y prueba la copia restaurándola.
#
# wp-content se copia con enlaces duros: cada día solo ocupa lo que cambió.
# Conserva 14 días y la primera copia de cada uno de los últimos 12 meses.
# Vive en el mismo servidor: la copia externa son los backups de DigitalOcean.
set -euo pipefail
umask 077

WP="${WP_DIR:-/srv/hackeruna/wp}"
BASE="${BACKUP_DIR:-/root/hackeruna-backups}"
TEST_DB=prueba_restauracion
DAY="$(date +%Y%m%d)"
DEST="$BASE/$DAY"

fail() { echo "$(date '+%F %T') ERROR respaldo $DAY: $1"; exit 1; }
trap 'fail "línea $LINENO"' ERR

[ -f "$WP/.env" ] || { echo "$(date '+%F %T') WordPress aún no está instalado"; exit 0; }
mkdir -p "$BASE"
exec 9>"$BASE/.lock"
flock -n 9 || { echo "$(date '+%F %T') ya hay un respaldo en curso"; exit 0; }
cd "$WP"

# La contraseña se usa dentro del contenedor; nunca aparece en la lista de procesos del host.
# shellcheck disable=SC2016
mysql_root() { docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot "$@"' _ "$@"; }

PREFIX="$(sed -n "s/^WP_TABLE_PREFIX=['\"]\{0,1\}\([A-Za-z0-9_]*\)['\"]\{0,1\}$/\1/p" .env)"
[ -n "$PREFIX" ] || fail 'no se pudo leer WP_TABLE_PREFIX'

PREV="$(find "$BASE" -mindepth 1 -maxdepth 1 -type d -regextype posix-extended -regex '.*/[0-9]{8}' ! -name "$DAY" | sort | tail -1)"
mkdir -p "$DEST"
# shellcheck disable=SC2016
docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -uroot --single-transaction --routines --no-tablespaces wordpress' < /dev/null | gzip > "$DEST/db.sql.gz"
LINK=()
[ -z "$PREV" ] || [ ! -d "$PREV/wp-content" ] || LINK=(--link-dest="$PREV/wp-content")
rsync -a --delete --exclude /cache/ --exclude /upgrade/ "${LINK[@]}" wp-content/ "$DEST/wp-content/"
cp .env compose.yaml "$DEST/"

# Verificación: volcado completo y restauración real en una base temporal.
[[ "$(gunzip -c "$DEST/db.sql.gz" | tail -1)" == *'Dump completed'* ]] || fail 'el volcado quedó incompleto'
mysql_root -e "DROP DATABASE IF EXISTS $TEST_DB; CREATE DATABASE $TEST_DB" < /dev/null
gunzip -c "$DEST/db.sql.gz" | mysql_root "$TEST_DB"
COUNTS=""
for TABLE in posts options users terms; do
  RESTORED="$(mysql_root -N -e "SELECT COUNT(*) FROM $TEST_DB.${PREFIX}$TABLE" < /dev/null)"
  [ "$RESTORED" -gt 0 ] || fail "$TABLE se restauró vacía"
  COUNTS="$COUNTS $TABLE=$RESTORED"
done
mysql_root -e "DROP DATABASE $TEST_DB" < /dev/null

# Retención: solo carpetas AAAAMMDD creadas por este script.
mapfile -t DAYS < <(find "$BASE" -mindepth 1 -maxdepth 1 -type d -regextype posix-extended -regex '.*/[0-9]{8}' -printf '%f\n' | sort -r)
declare -A FIRST=()
for D in $(printf '%s\n' "${DAYS[@]}" | sort); do
  [ -n "${FIRST[${D:0:6}]:-}" ] || FIRST[${D:0:6}]="$D"
done
KEEP_MONTHS="$(printf '%s\n' "${!FIRST[@]}" | sort -r | sed -n 1,12p)"
for D in "${DAYS[@]:14}"; do
  if grep -qx "${D:0:6}" <<< "$KEEP_MONTHS" && [ "${FIRST[${D:0:6}]}" = "$D" ]; then
    continue
  fi
  rm -rf -- "${BASE:?}/${D:?}"
done

echo "$(date '+%F %T') OK respaldo $DAY ($(du -sh "$DEST" | cut -f1)), restaurado:$COUNTS"
