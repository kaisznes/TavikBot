#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

LOCK_DIR="$ROOT/.tavik_start.lock"
LOCK_PID="$LOCK_DIR/pid"


cleanup() {
    if [[ -f "$LOCK_PID" ]] && [[ "$(cat "$LOCK_PID" 2>/dev/null || true)" == "$$" ]]; then
        rm -rf -- "$LOCK_DIR"
    fi
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

is_tavik_process() {
    local pid="$1"
    local cmdline=""
    local process_cwd=""

    [[ "$pid" =~ ^[0-9]+$ ]] || return 1
    kill -0 "$pid" 2>/dev/null || return 1
    [[ -r "/proc/$pid/cmdline" ]] || return 1

    cmdline="$(tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null || true)"
    process_cwd="$(readlink "/proc/$pid/cwd" 2>/dev/null || true)"

    [[ "$cmdline" == *"start.sh"* ]] && [[ "$process_cwd" == "$ROOT" ]]
}

echo ""
echo "================================"
echo "     Iniciando el bot..."
echo "================================"

# Bloqueo para impedir dos arranques simultáneos.
if ! mkdir "$LOCK_DIR" 2>/dev/null; then
    existing_pid=""
    [[ -f "$LOCK_PID" ]] && existing_pid="$(cat "$LOCK_PID" 2>/dev/null || true)"

    if is_tavik_process "$existing_pid"; then
        echo "El bot ya está ejecutándose (PID $existing_pid)."
        exit 1
    fi

    echo "Se encontró un bloqueo antiguo."
    echo "Comprobando y limpiando el bloqueo..."

    rm -rf -- "$LOCK_DIR"

    if ! mkdir "$LOCK_DIR" 2>/dev/null; then
        echo "ERROR: no se pudo recuperar el bloqueo."
        echo "Puede que otra instancia esté iniciándose."
        exit 1
    fi
fi

printf '%s\n' "$$" > "$LOCK_PID"


install_missing_requirements() {
    local missing=()
    local unique=()
    local item

    command -v node >/dev/null 2>&1 || missing+=(nodejs-lts)
    command -v npm >/dev/null 2>&1 || missing+=(nodejs-lts)
    command -v python >/dev/null 2>&1 || missing+=(python)
    command -v ffmpeg >/dev/null 2>&1 || missing+=(ffmpeg)
    command -v git >/dev/null 2>&1 || missing+=(git)

    if ((${#missing[@]})); then
        command -v pkg >/dev/null 2>&1 || {
            echo "ERROR: faltan requisitos y no se encontró pkg de Termux." >&2
            return 1
        }

        for item in "${missing[@]}"; do
            [[ " ${unique[*]} " == *" $item "* ]] || unique+=("$item")
        done

        echo "Instalando requisitos faltantes: ${unique[*]}"
        pkg update -y
        pkg install -y "${unique[@]}"
    fi

    for item in node npm python ffmpeg git; do
        command -v "$item" >/dev/null 2>&1 || {
            echo "ERROR: sigue faltando el comando requerido: $item" >&2
            return 1
        }
    done
}

install_missing_requirements

[[ -f "$ROOT/package.json" ]] || {
    echo "ERROR: no se encontró package.json." >&2
    exit 1
}

VERSION="$(node -p "require('./package.json').version" 2>/dev/null || echo desconocida)"
echo "Bot v${VERSION}"

# Mantener el proceso activo en Termux (segundo plano / batería)
if command -v termux-wake-lock >/dev/null 2>&1; then
    termux-wake-lock >/dev/null 2>&1 || true
    echo "Wake-lock de Termux activado (procesos en segundo plano)."
else
    echo "Aviso: instala termux-api para wake-lock (pkg install termux-api)."
    echo "En Ajustes de Android → Apps → Termux → Batería → Sin restricciones."
fi

echo ""
echo "[1/4] Comprobando actualizaciones..."
if [[ -f "$ROOT/update.sh" ]]; then
    if ! bash "$ROOT/update.sh"; then
        echo "AVISO: el actualizador informó un error o no pudo completar la actualización."
        if [[ ! -t 0 ]]; then
            echo "No hay terminal para decidir si continuar. Inicio cancelado."
            exit 1
        fi
        read -r -p "¿Deseas iniciar la versión que está instalada actualmente? [s/n]: " answer || answer="n"
        case "$answer" in
            s|S|si|SI|sí|Sí|y|Y) ;;
            *)
                echo "Inicio cancelado."
                exit 1
                ;;
        esac
    fi
else
    echo "AVISO: no se encontró update.sh; se continuará sin actualizar."
fi

echo ""
echo "[2/4] Comprobando dependencias..."
if [[ ! -d "$ROOT/node_modules" ]] || [[ ! -f "$ROOT/node_modules/.package-lock.json" ]] || \
   [[ "$ROOT/package.json" -nt "$ROOT/node_modules/.package-lock.json" ]] || \
   { [[ -f "$ROOT/package-lock.json" ]] && [[ "$ROOT/package-lock.json" -nt "$ROOT/node_modules/.package-lock.json" ]]; }; then
    npm install --no-audit --no-fund
fi

echo ""
echo "[3/4] Comprobando archivos JavaScript y Python..."
mapfile -d '' js_files < <(
    find . \
        -type d \( -name node_modules -o -name .git \) -prune -o \
        -type f -name "*.js" -print0 | sort -z
)
js_ok=0
for file in "${js_files[@]}"; do
    if node --check "$file" 2>/dev/null; then
        js_ok=$((js_ok + 1))
    else
        echo "  ERROR de sintaxis: $file" >&2
        exit 1
    fi
done
echo "  JavaScript: ${js_ok} archivo(s) correctos."

shopt -s nullglob
py_files=(python/main.py python/commands/*.py)
shopt -u nullglob
if ((${#py_files[@]})); then
    python -m py_compile "${py_files[@]}"
    echo "  Python: ${#py_files[@]} archivo(s) correctos."
else
    echo "  Aviso: no se encontraron archivos Python."
fi

echo ""
echo "[4/4] Iniciando bot v${VERSION}..."
npm start
