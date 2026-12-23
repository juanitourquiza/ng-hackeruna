#!/bin/bash
# Copia final de datos desde Cloudways al droplet, justo antes de cambiar el DNS. Corre en la Mac:
#   ORIGEN=usuario_maestro@IP_CLOUDWAYS DESTINO=root@IP_DROPLET bash scripts/sync-final.sh [wordpress|prislash|veridata]...
# Reemplaza las bases y añade los archivos nuevos en el droplet. En Cloudways solo lee.
# NO ejecutar después del corte: borraría lo que ya se haya escrito en el droplet.
set -euo pipefail

: "${ORIGEN:?falta ORIGEN}" "${DESTINO:?falta DESTINO}"
[ $# -gt 0 ] || set -- wordpress prislash veridata
src() { ssh -o BatchMode=yes "$ORIGEN" "$@"; }
dst() { ssh -o BatchMode=yes "$DESTINO" "$@"; }

app() {
  case "$1" in
    wordpress) echo ezuxknreeb ;;
    prislash) echo sfthbbgsuk ;;
    veridata) echo ugkutddnag ;;
    *) echo "sitio desconocido: $1" >&2; return 1 ;;
  esac
}

for SITE in "$@"; do
  APP="$(app "$SITE")"
  PRE=hackeruna
  [ "$SITE" = wordpress ] || PRE="$SITE"
  dst "test -f /etc/caddy/precorte/$PRE.caddy" < /dev/null || { echo "ERROR: $SITE ya pasó el corte; no se toca" >&2; exit 1; }

  echo "== $SITE: base"
  if [ "$SITE" = wordpress ]; then
    # shellcheck disable=SC2016
    READ='g(){ grep -E "define\( *.DB_$1." wp-config.php | sed -E "s/.*, *.(.*).[[:space:]]*\).*/\1/"; }; H=$(g HOST) U=$(g USER) P=$(g PASSWORD) N=$(g NAME)'
    DB=wordpress
  else
    # shellcheck disable=SC2016
    READ='g(){ grep -m1 "^DB_$1=" .env | cut -d= -f2- | tr -d "\"\r"; }; H=127.0.0.1 U=$(g USERNAME) P=$(g PASSWORD) N=$(g DATABASE)'
    DB="$SITE"
  fi
  src "cd ~/applications/$APP/public_html && $READ && MYSQL_PWD=\"\$P\" mysqldump --single-transaction --no-tablespaces -h \"\$H\" -u \"\$U\" \"\$N\" | gzip" < /dev/null \
    | dst "umask 077; cat > /root/import/$DB.sql.gz"
  # shellcheck disable=SC2016
  dst "gunzip -c /root/import/$DB.sql.gz | tail -1 | grep -q 'Dump completed' && gunzip -c /root/import/$DB.sql.gz | sed '1{/sandbox mode/d;}' | docker compose -f /srv/hackeruna/wp/compose.yaml exec -T db sh -c 'MYSQL_PWD=\"\$MYSQL_ROOT_PASSWORD\" exec mysql -uroot $DB'" < /dev/null

  echo "== $SITE: archivos"
  if [ "$SITE" = wordpress ]; then
    src "tar czf - -C ~/applications/$APP/public_html/wp-content uploads" < /dev/null \
      | dst 'tar xzf - -C /srv/hackeruna/wp/wp-content && chown -R 33:33 /srv/hackeruna/wp/wp-content/uploads'
    # Breeze es la caché de Cloudways; la base recién copiada la trae activa.
    dst 'docker compose -f /srv/hackeruna/wp/compose.yaml exec -T -u www-data wordpress php' <<'PHP'
<?php
$_SERVER['HTTP_HOST'] = 'backend.hackeruna.com';
$_SERVER['HTTPS'] = 'on';
require '/var/www/html/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';
deactivate_plugins('breeze/breeze.php', true);
echo 'posts=', wp_count_posts()->publish, ' breeze=', is_plugin_active('breeze/breeze.php') ? 'si' : 'no', "\n";
PHP
  else
    src "tar czf - -C ~/applications/$APP/public_html storage/app" < /dev/null \
      | dst "tar xzf - -C /srv/$SITE/api --no-same-owner && chown -R 33:33 /srv/$SITE/api/storage"
  fi
  echo "== $SITE: listo"
done
