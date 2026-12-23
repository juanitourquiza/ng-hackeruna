#!/bin/bash
# Activa o revierte una versión del frontend. Corre EN EL SERVIDOR como usuario deploy:
#   ssh deploy@IP 'bash -s -- activate SHA' < scripts/activate-release.sh
#   ssh deploy@IP 'bash -s -- rollback'     < scripts/activate-release.sh
set -euo pipefail

BASE="${WEB_BASE:-/srv/hackeruna/web}"
KEEP=5

die() { echo "ERROR: $*" >&2; exit 1; }

# Cambio atómico: se crea el enlace aparte y se renombra encima del actual.
point_to() {
  ln -sfn "$1" "$BASE/current.new"
  mv -T "$BASE/current.new" "$BASE/current"
}

cd "$BASE"
exec 9>"$BASE/.lock"
flock -w 60 9 || die "hay otro despliegue en curso"
CURRENT="$(readlink current || true)"

case "${1:-}" in
  activate)
    SHA="${2:-}"
    [[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || die "SHA inválido: $SHA"
    [ -s "releases/$SHA/index.html" ] || die "releases/$SHA no tiene index.html"
    touch "releases/$SHA"
    if [ -n "$CURRENT" ] && [ "$CURRENT" != "releases/$SHA" ]; then
      echo "$CURRENT" > .previous
    fi
    point_to "releases/$SHA"
    PREVIOUS="$(cat .previous 2>/dev/null || true)"
    # Conserva las últimas KEEP; nunca borra la activa ni la anterior.
    while read -r OLD; do
      [[ "$OLD" =~ ^[0-9a-f]{40}$ ]] || continue
      [ "releases/$OLD" != "releases/$SHA" ] && [ "releases/$OLD" != "$PREVIOUS" ] || continue
      rm -rf -- "${BASE:?}/releases/${OLD:?}"
    done < <(find releases -mindepth 1 -maxdepth 1 -type d -printf '%T@ %f\n' | sort -rn | cut -d' ' -f2 | tail -n +$((KEEP + 1)))
    echo "Activa: releases/$SHA"
    ;;
  rollback)
    PREVIOUS="$(cat .previous 2>/dev/null || true)"
    [ -n "$PREVIOUS" ] || die "no hay versión anterior"
    [ -s "$PREVIOUS/index.html" ] || die "$PREVIOUS ya no existe"
    point_to "$PREVIOUS"
    echo "$CURRENT" > .previous
    echo "Revertido a: $PREVIOUS"
    ;;
  *) die "uso: activate SHA | rollback" ;;
esac
