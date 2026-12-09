#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
UPDATE_SCRIPT="$ROOT/update.sh"

echo ""
echo "================================"
echo "       TAVIK - SINCRONIZAR"
echo "================================"

if [[ ! -f "$UPDATE_SCRIPT" ]]; then
    echo "ERROR: no se encontró update.sh." >&2
    echo "No es posible sincronizar esta instalación de forma segura." >&2
    exit 1
fi

if ! command -v bash >/dev/null 2>&1; then
    echo "ERROR: Bash no está disponible." >&2
    exit 1
fi

# La lógica de sincronización y actualización vive en un único lugar.
# Así se evita que sync.sh y update.sh tengan reglas distintas.
exec bash "$UPDATE_SCRIPT"
