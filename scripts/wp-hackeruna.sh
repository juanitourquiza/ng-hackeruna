#!/bin/bash
# WP-CLI del WordPress de hackeruna. Se instala dos veces:
#   /usr/local/sbin/wp-hackeruna  lo que se ejecuta con sudo
#   /usr/local/bin/wp             atajo para el agente que publica noticias (usuario hermes)
# WP-CLI corre dentro del contenedor como www-data: no da acceso al servidor ni a otros sitios.
set -euo pipefail
if [ "$(id -u)" != 0 ]; then exec sudo -n /usr/local/sbin/wp-hackeruna "$@"; fi
exec /usr/bin/docker exec -i -u www-data -w /var/www/html hackeruna-wp-wordpress-1 php /usr/local/bin/wp "$@"
