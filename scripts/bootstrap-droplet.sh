#!/bin/bash
# Prepara un droplet Ubuntu 24.04 nuevo. Es idempotente: se puede repetir.
# Desde la Mac, en la raíz del repo:
#   rsync -a deploy scripts root@IP:/root/hackeruna-setup/
#   ssh root@IP "bash /root/hackeruna-setup/scripts/bootstrap-droplet.sh"
# Necesita antes, en /root/hackeruna-setup/keys/, una clave PÚBLICA por usuario:
#   deploy.pub deploy-shipframe.pub deploy-prislash.pub deploy-veridata.pub   (GitHub Actions)
#   hermes.pub   (agente de noticias; opcional)
# Cada una solo puede tocar su sitio.
set -euo pipefail

SRC="$(cd "$(dirname "$0")/.." && pwd)"
die() { echo "ERROR: $*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || die "ejecutar como root"
# shellcheck source=/dev/null
. /etc/os-release
[ "$ID" = ubuntu ] || die "solo Ubuntu"
for U in deploy deploy-shipframe deploy-prislash deploy-veridata; do
  grep -q '^ssh-ed25519 ' "$SRC/keys/$U.pub" || die "falta la clave pública ed25519 en keys/$U.pub"
done
# Protege otros servidores: si ya hay contenedores y esto no es el droplet de hackeruna, parar.
if [ ! -d /srv/hackeruna ] && command -v docker >/dev/null && [ -n "$(docker ps -q)" ]; then
  die "este servidor ya tiene otras aplicaciones en marcha"
fi
# Sin una clave de root cargada, quitar las contraseñas nos dejaría fuera.
grep -qE '^(ssh|ecdsa)-' /root/.ssh/authorized_keys || die "root no tiene clave SSH autorizada"

export DEBIAN_FRONTEND=noninteractive

echo "== Paquetes"
apt-get update -q
apt-get install -yq ca-certificates curl gnupg ufw fail2ban unattended-upgrades rsync
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $VERSION_CODENAME stable" > /etc/apt/sources.list.d/docker.list
curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /etc/apt/keyrings/caddy.gpg
echo "deb [signed-by=/etc/apt/keyrings/caddy.gpg] https://dl.cloudsmith.io/public/caddy/stable/deb/debian any-version main" > /etc/apt/sources.list.d/caddy.list
chmod a+r /etc/apt/keyrings/docker.asc /etc/apt/keyrings/caddy.gpg
apt-get update -q
apt-get install -yq docker-ce docker-ce-cli containerd.io docker-compose-plugin caddy

echo "== Actualizaciones automáticas de seguridad"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF

echo "== Swap de 2 GB"
if [ -z "$(swapon --show=NAME --noheadings)" ]; then
  [ -f /swapfile ] || fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
fi
grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
echo 'vm.swappiness=10' > /etc/sysctl.d/90-swappiness.conf
sysctl -q -p /etc/sysctl.d/90-swappiness.conf

echo "== Registros de Docker acotados"
if [ ! -f /etc/docker/daemon.json ]; then
  echo '{"log-driver":"json-file","log-opts":{"max-size":"10m","max-file":"3"}}' > /etc/docker/daemon.json
  systemctl restart docker
fi

echo "== Usuarios de despliegue y agente de noticias (sin Docker; sudo solo según deploy/sudoers)"
# «restrict» impide túneles y terminal; solo se pueden ejecutar comandos.
key_user() {
  id "$1" >/dev/null 2>&1 || adduser --disabled-password --gecos '' "$1"
  install -d -m 700 -o "$1" -g "$1" "/home/$1/.ssh"
  [ -f "$SRC/keys/$1.pub" ] || { echo "sin clave para $1: todavía no puede entrar"; return 0; }
  echo "restrict $(head -n 1 "$SRC/keys/$1.pub")" > "/home/$1/.ssh/authorized_keys"
  chown "$1:$1" "/home/$1/.ssh/authorized_keys"
  chmod 600 "/home/$1/.ssh/authorized_keys"
}
for U in deploy deploy-shipframe deploy-prislash deploy-veridata hermes; do key_user "$U"; done
install -m 755 "$SRC/scripts/deploy-laravel.sh" /usr/local/sbin/deploy-laravel
install -m 755 "$SRC/scripts/wp-hackeruna.sh" /usr/local/sbin/wp-hackeruna
install -m 755 "$SRC/scripts/wp-hackeruna.sh" /usr/local/bin/wp
visudo -cf "$SRC/deploy/sudoers"
install -m 440 "$SRC/deploy/sudoers" /etc/sudoers.d/sitios

echo "== Carpetas de hackeruna"
install -d -m 755 /srv/hackeruna
install -d -m 755 -o deploy -g deploy /srv/hackeruna/web /srv/hackeruna/web/releases
install -d -m 750 /srv/hackeruna/wp
install -d -m 755 /srv/shipframe
install -d -m 755 -o deploy-shipframe -g deploy-shipframe /srv/shipframe/web /srv/shipframe/web/releases
install -d -m 755 -o hermes -g hermes /srv/hackeruna/intercambio
install -d -m 755 /srv/laravel
for SITE in prislash veridata; do
  install -d -m 755 "/srv/$SITE" "/srv/$SITE/api" "/srv/$SITE/api/releases" "/srv/$SITE/api/shared"
  install -d -m 755 -o 33 -g 33 "/srv/$SITE/api/shared/storage"
  install -d -m 755 -o "deploy-$SITE" -g "deploy-$SITE" "/srv/$SITE/incoming"
done
for DIR in prislash/web veridata/app veridata/admin; do
  U="deploy-${DIR%%/*}"
  install -d -m 755 -o "$U" -g "$U" "/srv/$DIR" "/srv/$DIR/releases"
done
install -m 644 "$SRC"/deploy/laravel/{Dockerfile,compose.yaml,php.ini,pool.conf} /srv/laravel/
install -m 644 "$SRC"/deploy/wp/{compose.yaml,apache-limites.conf,php-hackeruna.ini} /srv/hackeruna/wp/
if [ ! -f /srv/hackeruna/wp/wp-cli.phar ]; then
  WPCLI=3.0.1
  TMP="$(mktemp -d)"
  curl -fsSL -o "$TMP/wp" "https://github.com/wp-cli/wp-cli/releases/download/v$WPCLI/wp-cli-$WPCLI.phar"
  curl -fsSL -o "$TMP/sha" "https://github.com/wp-cli/wp-cli/releases/download/v$WPCLI/wp-cli-$WPCLI.phar.sha512"
  echo "$(cut -d' ' -f1 "$TMP/sha")  $TMP/wp" | sha512sum -c -
  install -m 644 "$TMP/wp" /srv/hackeruna/wp/wp-cli.phar
  rm -rf -- "$TMP"
fi

echo "== Caddy"
install -d -m 755 /etc/caddy/sites /etc/caddy/precorte
install -d -m 755 -o caddy -g caddy /var/log/caddy
install -m 644 "$SRC/deploy/caddy/Caddyfile" /etc/caddy/Caddyfile
# La primera vez se instala en modo «antes del corte»; repetir el script no lo reactiva.
for SITE in hackeruna shipframe prislash veridata; do
  if [ ! -f "/etc/caddy/sites/$SITE.caddy" ]; then
    echo 'tls internal' > "/etc/caddy/precorte/$SITE.caddy"
  fi
  install -m 644 "$SRC/deploy/caddy/sites/$SITE.caddy" "/etc/caddy/sites/$SITE.caddy"
done
# Validar como caddy: como root crearía los registros con dueño root y Caddy no podría escribir.
runuser -u caddy -- caddy validate --config /etc/caddy/Caddyfile
systemctl reload-or-restart caddy

echo "== fail2ban"
install -m 644 "$SRC/deploy/fail2ban/filter-wp-login.conf" /etc/fail2ban/filter.d/caddy-wp-login.conf
[ -f /var/log/caddy/hackeruna-backend.log ] || install -m 600 -o caddy -g caddy /dev/null /var/log/caddy/hackeruna-backend.log
cat > /etc/fail2ban/jail.d/hackeruna.conf <<'EOF'
[sshd]
enabled = true

[caddy-wp-login]
enabled = true
backend = auto
port = http,https
logpath = /var/log/caddy/hackeruna-backend.log
maxretry = 8
findtime = 10m
bantime = 1h
EOF
systemctl enable fail2ban
systemctl restart fail2ban

echo "== Respaldo diario (08:00 UTC = 03:00 Ecuador)"
install -m 700 "$SRC/scripts/backup-hackeruna.sh" /usr/local/sbin/backup-hackeruna
echo '0 8 * * * root /usr/local/sbin/backup-hackeruna >> /var/log/hackeruna-backup.log 2>&1' > /etc/cron.d/hackeruna-backup
install -m 700 "$SRC/scripts/backup-laravel.sh" /usr/local/sbin/backup-laravel
echo '20 8 * * * root /usr/local/sbin/backup-laravel >> /var/log/laravel-backup.log 2>&1' > /etc/cron.d/laravel-backup
chmod 644 /etc/cron.d/hackeruna-backup /etc/cron.d/laravel-backup

echo "== Firewall"
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443
ufw --force enable

echo "== SSH solo con clave"
# 00- para que gane a 50-cloud-init.conf: en sshd manda el primer valor leído.
cat > /etc/ssh/sshd_config.d/00-hackeruna.conf <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
EOF
sshd -t
systemctl reload ssh

echo "Listo. Antes de cerrar esta sesión, abre otra para confirmar que sigues entrando."
