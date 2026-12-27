# HANDOFF.md — Contexto de continuidad entre agentes

Última actualización: 2026-12-26 · rama `chore/reglas-agentes` · autor: Hermes (serverjcus)

## Qué es este repo

Frontend Angular de **hackeruna.com** (SPA) + plugins WordPress propios en `wordpress-plugins/`.

- Sitio público: https://hackeruna.com
- API/headless WP: https://backend.hackeruna.com (servidor `167.172.154.225`, user `hermes`,
  llave `~/.ssh/hackeruna_hermes` en serverjcus; `wp` corre directo vía wp-cli).

## Entorno de trabajo (serverjcus)

- Clone canónico para agentes: `~/dev/hackeruna`
- **herdr** corre como servicio systemd de usuario (`herdr-server.service`, con linger)
  para mantener sesiones de Claude Code 24/7.
- Claude Code instalado en `~/.local/bin/claude`; el **login lo hace Juan** — no intentar
  autenticar por cuenta propia.

## Reglas de convivencia (resumen — detalle en AGENTS.md)

- Claude Code = agente por defecto para código; Hermes solo toca código con pedido
  explícito de Juan.
- Ramas por agente: `claude/…` y `hermes/…`, cada una en su worktree.
- Nunca push a `main`, nunca deploy sin orden explícita: todo termina en pull request.

## Convenciones del repo

- Deploys históricos se documentaban en `DEPLOY.md`; hoy el deploy a producción es
  decisión de Juan (ver AGENTS.md #4).
- Los plugins custom del blog viven en `wordpress-plugins/` y se despliegan en el app WP
  (backend.hackeruna.com); tras editarlos allí no hay que reactivarlos, pero sí limpiar
  sus transients si el cambio afecta lo cacheado.

## Backend (backend.hackeruna.com — WordPress)

- Servidor: `ssh -i ~/.ssh/hackeruna_hermes hermes@167.172.154.225` (huella verificada
  `SHA256:1Tq33boMgf1V5QMzIdiPeVyJ7naToimZSEJDTI4aVNs`). `wp` corre directo (wp-cli, PHP 8.4).
- Los plugins custom del backend **viven en este repo** (`wordpress-plugins/`): el código
  se cambia aquí por PR; el deploy al servidor es un paso separado que ejecuta Juan o un
  agente con su orden explícita y puntual.
- **Backup obligatorio antes de tocar el backend**: `sudo -n /usr/local/sbin/backup-hackeruna`.
- La BD WP es producción: nunca `migrate:fresh`/borrados masivos; cambios de datos solo
  con backup puntual de las filas afectadas (mysqldump --where, re-importable).
- users_can_register=0 y un solo admin: no abrir registros ni crear usuarios.

## Notas para el siguiente agente

- Al retomar, actualiza la fecha de este archivo y agrega una nota breve de lo que hiciste
  en tu PR, para que el handoff siga siendo útil.
- No subas secretos ni tokens a este repo (ni en archivos, ni en logs, ni en issues).
