# Deploy runbook — hackeruna.com

> **Estado:** producción está en el droplet desde el 2026-12-23. No volver a ejecutar
> `scripts/sync-final.sh`: sobrescribe las bases en uso. La sección «Cloudways (anterior)»
> queda solo como referencia hasta cerrar esa cuenta.

# Droplet propio (DigitalOcean)

| Pieza | Dónde |
| --- | --- |
| Frontend | Caddy sirve `/srv/hackeruna/web/current` → `releases/<sha>` |
| WordPress | Docker Compose en `/srv/hackeruna/wp`, solo en `127.0.0.1:8090` |
| Caddy | `/etc/caddy/Caddyfile` + `/etc/caddy/sites/hackeruna.caddy` |
| Respaldo | `/usr/local/sbin/backup-hackeruna`, diario 08:00 UTC, en `/root/hackeruna-backups` |

## Desplegar

Fusionar a `main`. `.github/workflows/deploy.yml` prueba, compila, sube la versión, la activa y
comprueba que se sirve; si la comprobación falla, vuelve sola a la anterior.

Volver atrás a mano:

```bash
ssh root@IP 'runuser -u deploy -- bash -s -- rollback' < scripts/activate-release.sh
```

Los cambios de `deploy/` (Caddy, compose) no se despliegan solos: repetir el paso 1.

## Agente de noticias (Hermes)

Entra como `hermes`, sin terminal. Puede usar `wp` (WP-CLI dentro del contenedor), dejar imágenes en
`/srv/hackeruna/intercambio` y pedir un respaldo; no llega al resto del servidor.

```bash
scp imagen.png hermes@IP:/srv/hackeruna/intercambio/
ssh hermes@IP 'wp media import /srv/hackeruna/intercambio/imagen.png --post_id=ID --featured_image --porcelain'
ssh hermes@IP 'wp post create - --post_title="Título" --post_status=draft --porcelain' < cuerpo.html
ssh hermes@IP 'sudo -n /usr/local/sbin/backup-hackeruna'   # antes de actualizar plugins
```

La clave se genera en el equipo de Hermes; la pública va en `keys/hermes.pub`.

Los recordatorios de prislash se activan solo en el servidor que está en producción, para no enviarlos
dobles: `install -m 644 deploy/cron-prislash /etc/cron.d/prislash`.

## Migración

### 1. Preparar el servidor

Droplet Ubuntu 24.04 creado con clave SSH y backups activados.

Hace falta una clave pública por usuario en `keys/` (una por proyecto, y la del agente de noticias):

```bash
mkdir -p keys
for S in hackeruna shipframe prislash veridata; do ssh-keygen -t ed25519 -f ~/.ssh/${S}_ci -N '' -C ci-$S; done
cp ~/.ssh/hackeruna_ci.pub keys/deploy.pub
for S in shipframe prislash veridata; do cp ~/.ssh/${S}_ci.pub keys/deploy-$S.pub; done
rsync -a deploy scripts keys root@IP:/root/hackeruna-setup/
ssh root@IP "bash /root/hackeruna-setup/scripts/bootstrap-droplet.sh"
```

Antes de cerrar esa sesión, abrir otra para confirmar que se sigue entrando.

### 2. WordPress

En Cloudways, dentro de la aplicación de WordPress (datos de acceso en `wp-config.php`):

```bash
mysqldump --single-transaction --no-tablespaces -h HOST -u USUARIO -p BASE | gzip > ~/tmp/db.sql.gz
tar czf ~/tmp/wp-content.tgz -C public_html --exclude=wp-content/cache wp-content
```

Copiar los dos archivos a `/root/import/` en el droplet y crear `/srv/hackeruna/wp/.env` a partir
de `compose.env.example` (permisos 600). En `WP_IMAGE`, usar la misma versión de WordPress y de
PHP que en Cloudways, p. ej. `wordpress:6.8-php8.3-apache`.

```bash
cd /srv/hackeruna/wp
tar xzf /root/import/wp-content.tgz
# Cachés de Cloudways (Breeze, Varnish, Redis) que aquí no existen y romperían la carga.
rm -f wp-content/advanced-cache.php wp-content/object-cache.php
chown -R 33:33 wp-content
docker compose up -d db --wait
# MariaDB escribe una primera línea que MySQL no entiende; el sed la quita si está.
gunzip -c /root/import/db.sql.gz | sed '1{/sandbox mode/d;}' \
  | docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot wordpress'
docker compose up -d
```

En `wp-admin`: desactivar Breeze y enviar un correo de prueba con WP Mail SMTP. DigitalOcean
bloquea los puertos SMTP habituales en cuentas nuevas; si el envío falla, usar un proveedor con API.

### 3. Frontend

En GitHub, secretos: `DEPLOY_HOST` (IP), `DEPLOY_USER` (`deploy`), `DEPLOY_SSH_KEY`
(`~/.ssh/hackeruna_ci`) y `DEPLOY_KNOWN_HOSTS` (`ssh-keyscan -t ed25519 IP`). Variables:
`DEPLOY_ENABLED=true` y `DEPLOY_PRECORTE=true`. Lanzar el workflow «Frontend» sobre `main`.

### 4. Probar antes del corte

```bash
curl -k --resolve hackeruna.com:443:IP -I https://hackeruna.com/portfolio
curl -k --resolve backend.hackeruna.com:443:IP -D - -o /dev/null \
  'https://backend.hackeruna.com/wp-json/wp/v2/posts?per_page=10&_embed=1'
```

`X-WP-Total` debe coincidir con el de producción. Referencia de Cloudways (2026-12-22): esa
consulta tarda 1,5–1,7 s; `/hackeruna/v1/onthisday`, 0,6 s.

### 5. Otros sitios del mismo droplet

| Sitio | Frontend | API (PHP en Docker) |
| --- | --- | --- |
| shipframe | `/srv/shipframe/web/current` (lo publica el repo `landing-shipframe`) | — |
| prislash | `/srv/prislash/web/current` | `/srv/prislash/api/current`, puerto 9101 |
| veridata | `/srv/veridata/app/current` y `/srv/veridata/admin/current` | `/srv/veridata/api/current`, puerto 9102 |

Cada repo publica solo al fusionar en `main`. Las API guardan `.env` y `storage` en `api/shared`, que
los despliegues no tocan. Volver atrás una API:
`ssh root@IP 'deploy-laravel prislash rollback'` (no deshace migraciones).

Las API usan `/srv/laravel` (`deploy/laravel/`) y el MySQL de WordPress, cada una con su base y su
usuario. Respaldo: `/usr/local/sbin/backup-laravel`, diario 08:20 UTC, en `/root/laravel-backups`.

### 6. Corte de DNS

Se puede cortar sitio por sitio. Registros A que cambian a la IP nueva:

| Sitio | Registros | Archivo de precorte |
| --- | --- | --- |
| shipframe | `shipframe` | `shipframe.caddy` |
| prislash | `@`, `www` y `api` de prislash.com | `prislash.caddy` |
| veridata | `veridata`, `adminveridata`, `backveridata` | `veridata.caddy` |
| hackeruna | `@`, `www`, `backend` | `hackeruna.caddy` |

1. Al menos 4 horas antes (el TTL actual), bajar a 300 s el TTL de esos registros.
2. Dejar de publicar y ejecutar `scripts/sync-final.sh` para el sitio.
3. Cambiar los registros A. **No tocar los MX** (correo).
4. Cuando `dig +short DOMINIO @1.1.1.1` devuelva la IP nueva:
   ```bash
   rm /etc/caddy/precorte/SITIO.caddy && systemctl reload caddy
   ```
5. Reactivar las tareas programadas, solo después del corte y tras quitarlas en Cloudways:
   - hackeruna: vaciar `WP_PRECORTE` en `/srv/hackeruna/wp/.env` y `docker compose up -d`.
   - prislash: `/etc/cron.d/prislash` con
     `* * * * * root docker exec -u www-data laravel-prislash-1 php artisan schedule:run >/dev/null 2>&1`
6. hackeruna: borrar la variable `DEPLOY_PRECORTE` en GitHub y comprobar portada, un post,
   traducción al inglés, contador de vistas y formulario de contacto.

**Volver atrás:** devolver los registros A a la IP de Cloudways. Se pierde lo que se haya escrito
en el servidor nuevo desde el corte.

### 7. Cierre (dos semanas después)

- El buzón de `hackeruna.com` se paga como complemento de Cloudways, y los sitios envían su correo
  por él: moverlo, o confirmar con Cloudways que puede quedarse sin servidor, **antes** de cancelar.
- Sacar `dist/` del repo y borrar `.htaccess`, `copy-htaccess.js`, `deploy.sh` y la sección de abajo.

---

# Cloudways (anterior)

## Contexto

- **Frontend:** Angular 22 (build estático). Salida servida: `dist/hackeruna-frontend/browser/`.
- **Node:** Angular 22 requiere Node `^20.19 || ^22.12 || ^24`. Usa **Node 22** (`nvm use 22`). Node 26 NO está soportado.
- **Hosting:** Cloudways, servidor `159.203.136.40`, usuario SSH `ng-hackeruna`.
  - Web root: `~/public_html/` — la SPA se sirve desde `~/public_html/dist/hackeruna-frontend/browser/` (requiere `.htaccess` para el routing SPA).
  - Home NO escribible (owned root); dirs escribibles: `public_html`, `private_html`, `tmp`.
- **Cloudways “Deployment via GIT”:** remoto `git@github.com:juanitourquiza/ng-hackeruna.git`, branch `main`, deployment path `public_html/`.

## Opción A — Flujo canónico (recomendado, desde tu Terminal)

Construyes local, commiteas el `dist`, push a `main`; Cloudways despliega `main` → `public_html/`.

```bash
cd ~/Documents/dev/ng-hackeruna
git checkout main
nvm use 22
npm ci
npm run build:prod                 # genera dist/hackeruna-frontend/browser + .htaccess
git add -A
git commit -m "release: vX.Y.Z ..."
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin main --tags
```

Luego en Cloudways → **Deployment via GIT → Start Deployment** (branch `main`).

## Opción B — Build en el servidor + swap (usado cuando el build local no está disponible)

Compila en el servidor con Node 22 y reemplaza el `browser/` de forma casi atómica (sin caer el sitio). Requiere `expect` local (sin `sshpass`).

1. **Node 22 en el server** (una vez): binario oficial en `~/private_html/node22/bin`.
2. **Transferir fuente**: `ssh 'cat > file'` con los archivos cambiados (evita `tar`/`rsync`).
3. **Build**: `cd ~/private_html/ngbuild && npm install && npm run build:prod`
   - `export npm_config_cache=~/private_html/.npmcache TMPDIR=~/private_html/.tmp` (home no escribible)
   - `NG_BUILD_MAX_WORKERS=1 NODE_OPTIONS=--max-old-space-size=1024` (RAM ~1 GB)
   - `rm -rf node_modules` si hay `ENOTEMPTY`.
4. **Copiar `.htaccess`** del `browser/` vivo al nuevo (copy-htaccess.js falla si no hay `.htaccess` en raíz).
5. **Swap**: `cp -r` a `browser.new` → `chgrp -R www-data` + `chmod -R a+rX` → `mv browser browser.prev-$(date) && mv browser.new browser`.
6. **Verificar** en vivo: `curl -I https://hackeruna.com/`, título, `main-*.js` (200), rutas SPA, robots/sitemap/llms.
7. **Notificar** en el canal ClickUp `deploys`.

Backups: `~/private_html/browser-backup-*` y `~/public_html/dist/hackeruna-frontend/browser.prev-*`.

> ⚠️ Si usas la Opción B, recuerda commitear el `dist` a `main` para que un futuro deploy vía GIT de Cloudways no revierta el build.

## Versionado

- La versión del footer viene de `package.json` (`version`). Súbela antes de release.
- Crea tag + GitHub Release: `git tag -a vX.Y.Z`, `gh release create vX.Y.Z`.
