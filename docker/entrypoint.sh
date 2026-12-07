#!/bin/sh
# Point d'entrée de l'image de production.
# Sans argument, lance le serveur web ; sinon exécute la commande demandée (worker Messenger,
# migrations…). exec remplace le shell : le processus reçoit directement les signaux d'arrêt.
set -eu

if [ "$#" -eq 0 ]; then
    set -- frankenphp run --config /etc/frankenphp/Caddyfile --adapter caddyfile
fi

exec "$@"
