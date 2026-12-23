#!/bin/bash
# Activa o revierte una versión de una API Laravel. Se instala en /usr/local/sbin/deploy-laravel y
# lo ejecuta GitHub Actions con sudo desde el usuario deploy-SITIO:
#   sudo deploy-laravel prislash activate SHA     (antes: subir a /srv/prislash/incoming/SHA)
#   sudo deploy-laravel prislash rollback
# Corre como root, así que nada de lo subido se ejecuta aquí: solo dentro del contenedor, como www-data.
set -euo pipefail
umask 022
export PATH=/usr/sbin:/usr/bin:/sbin:/bin

KEEP=3
die() { echo "ERROR: $*" >&2; exit 1; }

SITE="${1:-}"
case "$SITE" in
  prislash) URL=https://api.prislash.com/up ;;
  veridata) URL=https://backveridata.hackeruna.com/api/health ;;
  *) die "sitio desconocido" ;;
esac
BASE="/srv/$SITE/api"
PHP="laravel-$SITE-1"
[ -d "$BASE/releases" ] && [ -f "$BASE/shared/.env" ] || die "$BASE no está preparado: faltan releases/ o shared/.env"

exec 9>"/run/lock/deploy-laravel-$SITE"
flock -w 120 9 || die "hay otro despliegue en curso"
cd "$BASE"
CURRENT="$(readlink current || true)"   # vacío en el primer despliegue

artisan() { docker exec -u www-data -w "$1" "$PHP" php artisan "${@:2}" < /dev/null; }
point_to() {
  ln -sfn "$1" current.new
  mv -T current.new current
  # Recarga ordenada de PHP-FPM: termina las peticiones en curso y vacía opcache.
  docker kill -s USR2 "$PHP" > /dev/null
}
healthy() {
  local host="${URL#https://}"
  curl -fsS -o /dev/null --max-time 20 --retry 5 --retry-delay 2 --retry-all-errors \
    --resolve "${host%%/*}:443:127.0.0.1" "$URL"
}

case "${2:-}" in
  activate)
    SHA="${3:-}"
    [[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || die "SHA inválido"
    IN="/srv/$SITE/incoming/$SHA"
    NEW="$BASE/releases/$SHA"
    [ "$CURRENT" != "releases/$SHA" ] || { echo "Ya activa: $SHA"; exit 0; }
    [ -d "$IN" ] && [ ! -L "$IN" ] || die "no se ha subido $SHA"
    # La versión anterior es la red de seguridad: no se reconstruye, se vuelve a ella con rollback.
    [ "$(cat .previous 2>/dev/null || true)" != "releases/$SHA" ] || die "$SHA es la versión anterior; usar rollback"
    rm -rf -- "$NEW"
    # Cerrada hasta quitar enlaces y permisos setuid/setgid: al extraer como root serían de root.
    mkdir -m 700 "$NEW"
    # Se lee como el usuario que subió y se descartan los enlaces: así no puede apuntar a archivos ajenos.
    runuser -u "deploy-$SITE" -- tar -C "$IN" -cf - . | tar -C "$NEW" --no-same-owner --no-same-permissions -xf -
    find "$NEW" -type l -delete
    find "$NEW" -perm /6000 -exec chmod a-s {} +
    chmod 755 "$NEW"
    for F in artisan vendor/autoload.php public/index.php; do [ -f "$NEW/$F" ] || die "falta $F"; done

    # Archivos de storage que vienen en el repo: se copian los nuevos y nunca se pisan los del servidor.
    if [ -d "$NEW/storage" ]; then
      (cd "$NEW/storage" && find . -type f ! -name .gitignore -print0) | while IFS= read -r -d '' F; do
        if [ -f "shared/storage/$F" ] && ! cmp -s "$NEW/storage/$F" "shared/storage/$F"; then
          echo "AVISO: storage/$F es distinto en el servidor; no se reemplaza"
        fi
      done
      setpriv --reuid=33 --regid=33 --clear-groups cp -r --update=none "$NEW/storage/." "$BASE/shared/storage/"
    fi
    rm -rf -- "${NEW:?}/storage" "${NEW:?}/.env" "${NEW:?}/public/storage" "${NEW:?}/bootstrap/cache"
    ln -s "$BASE/shared/storage" "$NEW/storage"
    ln -s "$BASE/shared/.env" "$NEW/.env"
    ln -s ../storage/app/public "$NEW/public/storage"
    install -d -o 33 -g 33 "$NEW/bootstrap/cache"
    artisan "$NEW" package:discover > /dev/null

    MIGRATIONS="$(artisan "$NEW" migrate:status)"
    if grep -qE ' Pending *$' <<< "$MIGRATIONS"; then
      install -d -m 700 /root/laravel-backups/antes-de-migrar
      DUMP="/root/laravel-backups/antes-de-migrar/$SITE-$(date +%Y%m%d%H%M%S).sql.gz"
      (umask 077; docker compose -f /srv/hackeruna/wp/compose.yaml exec -T db sh -c \
        "MYSQL_PWD=\$MYSQL_ROOT_PASSWORD exec mysqldump -uroot --single-transaction --no-tablespaces $SITE" \
        < /dev/null | gzip > "$DUMP")
      [[ "$(gunzip -c "$DUMP" | tail -n 1)" == *'Dump completed'* ]] || die "copia previa incompleta; no se migra"
      echo "Migraciones pendientes; copia previa en $DUMP"
      artisan "$NEW" migrate --force
    fi

    point_to "releases/$SHA"
    if ! healthy; then
      [ -n "$CURRENT" ] || die "$URL no responde bien y no hay versión anterior"
      point_to "$CURRENT"
      die "$URL no responde bien; se volvió a $CURRENT (las migraciones no se deshacen)"
    fi
    [ -z "$CURRENT" ] || echo "$CURRENT" > .previous
    rm -rf -- "$IN"
    # Conserva las últimas KEEP; nunca borra la activa ni la anterior.
    while read -r OLD; do
      [[ "$OLD" =~ ^[0-9a-f]{40}$ ]] || continue
      [ "releases/$OLD" != "releases/$SHA" ] && [ "releases/$OLD" != "$CURRENT" ] || continue
      rm -rf -- "${BASE:?}/releases/${OLD:?}"
    done < <(find releases -mindepth 1 -maxdepth 1 -type d -printf '%T@ %f\n' | sort -rn | cut -d' ' -f2 | tail -n +$((KEEP + 1)))
    echo "Activa: $SITE $SHA"
    ;;
  rollback)
    PREVIOUS="$(cat .previous 2>/dev/null || true)"
    [[ "$PREVIOUS" =~ ^releases/[0-9a-f]{40}$ ]] && [ -f "$PREVIOUS/artisan" ] || die "no hay versión anterior"
    point_to "$PREVIOUS"
    echo "$CURRENT" > .previous
    healthy || die "$URL no responde bien"
    echo "Revertido a: $PREVIOUS (las migraciones no se deshacen)"
    ;;
  *) die "uso: deploy-laravel SITIO activate SHA | rollback" ;;
esac
