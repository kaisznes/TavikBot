
#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

UPDATE_STAGE="PREPARING"
BACKUP_READY=0
BACKUP_DIR=""

fail() {
    echo ""
    echo "ERROR: $*" >&2
    echo "No elimines las copias de seguridad."
    exit 1
}

ask() {
    local answer
    while true; do
        read -r -p "$1 [s/n]: " answer || answer="n"
        answer="${answer,,}"
        answer="${answer// /}"

        case "$answer" in
            s|si|sí|y|yes) return 0 ;;
            n|no) return 1 ;;
            *) echo "Responde s o n." ;;
        esac
    done
}

rollback_update() {
    UPDATE_STAGE="ROLLING_BACK"
    trap '' INT

    echo ""
    echo "================================"
    echo "   RECUPERANDO VERSION ANTERIOR"
    echo "================================"

    echo "Regresando al commit anterior..."

    if ! git reset --hard "$LOCAL"; then
        echo "ERROR: No se pudo recuperar el commit anterior."
        echo "Conserva el respaldo: $BACKUP_DIR"
        return 1
    fi

    if ((${#local_paths[@]})); then
        echo ""
        echo "Restaurando personalizaciones locales..."

        for path in "${local_paths[@]}"; do
            if ! rm -rf -- "$ROOT/$path"; then
                echo "ERROR: No se pudo preparar la recuperación de $path."
                return 1
            fi

            if [[ -e "$BACKUP_DIR/files/$path" || -L "$BACKUP_DIR/files/$path" ]]; then
                if ! mkdir -p "$ROOT/$(dirname "$path")"; then
                    echo "ERROR: No se pudo crear la carpeta para $path."
                    return 1
                fi

                if ! cp -a -- "$BACKUP_DIR/files/$path" "$ROOT/$path"; then
                    echo "ERROR: No se pudo recuperar $path."
                    return 1
                fi

            elif [[ -e "$BACKUP_DIR/deleted/$path" ]]; then
                if ! rm -rf -- "$ROOT/$path"; then
                    echo "ERROR: No se pudo conservar la eliminación local de $path."
                    return 1
                fi

                echo "Se conserva la eliminación local: $path"
            else
                echo "ERROR: No se encontró el respaldo de $path."
                return 1
            fi
        done
    fi

    echo ""
    echo "Restaurando dependencias de la versión anterior..."

    if ! npm install --no-audit --no-fund; then
        echo "ADVERTENCIA: No se pudieron restaurar todas las dependencias."
    fi

    echo ""
    echo "Versión recuperada: $(git rev-parse --short HEAD)"
    echo "Las copias de seguridad se conservaron."

    [[ -z "$BACKUP_DIR" ]] || echo "Respaldo: $BACKUP_DIR"

    return 0
}

handle_interrupt() {
    trap '' INT

    echo ""
    echo "Se recibió Ctrl + C."

    case "$UPDATE_STAGE" in
        PREPARING)
            echo "Actualización cancelada."
            echo "La instalación no fue modificada."
            ;;

        BACKUP_CREATING)
            echo "Se interrumpió la creación del respaldo."
            echo "La instalación original permanece intacta."
            [[ -z "$BACKUP_DIR" ]] || echo "Respaldo parcial: $BACKUP_DIR"
            ;;

        STASHING|UPDATING|VALIDATING)
            if [[ "$BACKUP_READY" -eq 1 ]]; then
                echo "Recuperando la versión anterior..."

                if ! rollback_update; then
                    echo "ERROR: La recuperación no pudo completarse."
                    echo "Conserva todas las copias de seguridad."
                    exit 1
                fi
            else
                echo "No se puede confirmar que el respaldo esté completo."
                echo "Conserva todas las copias de seguridad."
                exit 1
            fi
            ;;

        *)
            echo "Interrupción recibida durante: $UPDATE_STAGE"
            ;;
    esac

    exit 130
}

trap 'handle_interrupt' INT

is_protected_path() {
    local path="$1"

    case "/$path/" in
        */settings.json/*|*/.env/*|*/.env.*/*|*/auth_info/*|*/baileys_auth_info/*|*/auth_info_baileys/*|*/sessions/*)
            return 0 ;;
    esac

    case "$path" in
        settings.json|*/settings.json|.env|*/.env|.env.*|*/.env.*|auth_info|*/auth_info|baileys_auth_info|*/baileys_auth_info|auth_info_baileys|*/auth_info_baileys|sessions|*/sessions|soundStickers.json|*/soundStickers.json)
            return 0 ;;
    esac

    return 1
}

describe_file() {
    case "$1" in
        index.js)
            echo "Punto de entrada: inicia el bot y conecta sus módulos." ;;
        src/commands/*)
            echo "Módulo de comandos: contiene funciones de una categoría del bot." ;;
        src/utils/*)
            echo "Utilidad compartida: funciones auxiliares utilizadas por los módulos." ;;
        config.js)
            echo "Configuración del funcionamiento del bot." ;;
        package.json)
            echo "Lista de dependencias y configuración de Node.js." ;;
        package-lock.json)
            echo "Registro de las versiones de las dependencias de Node.js." ;;
        start.sh)
            echo "Script utilizado para iniciar TAVIK." ;;
        sync.sh)
            echo "Script utilizado para sincronizar el proyecto." ;;
        update.sh)
            echo "Actualizador de TAVIK." ;;
        README.md)
            echo "Documentación e instrucciones del proyecto." ;;
        *)
            echo "Archivo del proyecto. Revisa su contenido para conocer sus cambios." ;;
    esac
}

contains_path() {
    local wanted="$1"
    shift

    local item
    for item in "$@"; do
        [[ "$item" == "$wanted" ]] && return 0
    done

    return 1
}

echo ""
echo "================================"
echo "       TAVIK - ACTUALIZADOR"
echo "================================"
echo ""

command -v git >/dev/null 2>&1 || fail "Git no está instalado."
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail "Esta carpeta no es un repositorio Git."
git remote get-url origin >/dev/null 2>&1 || fail "No existe el remoto origin."

BRANCH="$(git branch --show-current)"

[[ "$BRANCH" == "main" ]] || fail "Debes estar en la rama main."

echo "Consultando GitHub..."

git fetch --quiet origin main || fail "No se pudo consultar GitHub."

LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse origin/main)"

if [[ "$LOCAL" == "$REMOTE" ]]; then
    echo "TAVIK ya está actualizado."
    exit 0
fi

if ! git merge-base --is-ancestor "$LOCAL" "$REMOTE"; then
    fail "Las versiones local y remota tienen historiales divergentes. Se necesita revisión manual."
fi

COUNT="$(git rev-list --count "$LOCAL..$REMOTE")"

if [[ "$COUNT" -eq 0 ]]; then
    echo "TAVIK ya está actualizado."
    exit 0
fi

echo ""
echo "================================"
echo "       CAMBIOS DE GITHUB"
echo "================================"

echo ""
echo "Commits nuevos:"
GIT_PAGER=cat git --no-pager log --reverse --pretty=format:'  • %s%n' "$LOCAL..$REMOTE"

echo ""
echo "Archivos modificados, nuevos o eliminados (ordenados):"
echo ""
git --no-pager diff --name-status "$LOCAL" "$REMOTE" | sort | while IFS=$'\t' read -r status path; do
    case "$status" in
        A) tag="  [nuevo]     " ;;
        M) tag="  [modificado]" ;;
        D) tag="  [eliminado] " ;;
        R*) tag="  [renombrado]" ;;
        *) tag="  [$status]      " ;;
    esac
    printf '%s %s\n' "$tag" "$path"
done
echo ""

# Comprobar que GitHub no intenta modificar archivos protegidos.

while IFS= read -r -d '' path; do
    if is_protected_path "$path"; then
        fail "GitHub intenta modificar una ruta protegida: $path"
    fi
done < <(git diff --name-only -z "$LOCAL" "$REMOTE")

# Obtener archivos modificados localmente.

local_paths=()
remote_paths=()
conflicts=()
overwrite_paths=()
preserve_paths=()

while IFS= read -r -d '' path; do
    local_paths+=("$path")
done < <(git diff --name-only -z HEAD)

while IFS= read -r -d '' path; do
    local_paths+=("$path")
done < <(git ls-files --others --exclude-standard -z)

# Eliminar duplicados de la lista local.

unique_paths=()
for path in "${local_paths[@]}"; do
    contains_path "$path" "${unique_paths[@]}" || unique_paths+=("$path")
done
local_paths=("${unique_paths[@]}")

while IFS= read -r -d '' path; do
    remote_paths+=("$path")
done < <(git diff --name-only -z "$LOCAL" "$REMOTE")

# Detectar archivos que chocan con la actualización.

for path in "${local_paths[@]}"; do
    if contains_path "$path" "${remote_paths[@]}"; then
        conflicts+=("$path")
    fi
done

echo ""

if ((${#local_paths[@]})); then
    echo "Se encontraron personalizaciones locales."
    echo "Se conservarán las que no entren en conflicto."
else
    echo "No se encontraron personalizaciones locales."
fi

if ((${#conflicts[@]})); then
    echo ""
    echo "================================"
    echo "     CONFLICTOS DETECTADOS"
    echo "================================"
    echo ""
    echo "Hay archivos con cambios recientes en la actualización"
    echo "que sobrescribirán tus personalizaciones actuales."
    echo ""
    echo "¿Deseas sobrescribir todos los archivos en conflicto"
    echo "y restaurar sus versiones de GitHub?"

    if ask "¿Deseas sobrescribirlos todos?"; then
        overwrite_paths=("${conflicts[@]}")
    else
        preserve_paths=("${conflicts[@]}")
    fi
fi

echo ""
echo "================================"
echo "       RESUMEN"
echo "================================"

echo "Commits nuevos: $COUNT"
echo "Archivos locales: ${#local_paths[@]}"
echo "Archivos en conflicto: ${#conflicts[@]}"
echo "Archivos que se sobrescribirán: ${#overwrite_paths[@]}"
echo "Archivos locales que se conservarán: $((${#local_paths[@]} - ${#overwrite_paths[@]}))"

if ! ask "¿Estás seguro de los cambios?"; then
    echo ""
    echo "Actualización cancelada."
    echo "No se modificó la versión instalada."
    exit 0
fi

BACKUP_DIR=""

if ((${#local_paths[@]})); then

    UPDATE_STAGE="BACKUP_CREATING"

    BACKUP_DIR="$(mktemp -d "$ROOT/../TAVIK-backup-$(date +%Y%m%d_%H%M%S)-XXXXXX")" || fail "No se pudo crear el respaldo."

    mkdir -p "$BACKUP_DIR/files" "$BACKUP_DIR/deleted"

    echo ""
    echo "Guardando copias de seguridad..."

    for path in "${local_paths[@]}"; do
        if [[ -e "$ROOT/$path" || -L "$ROOT/$path" ]]; then
            mkdir -p "$BACKUP_DIR/files/$(dirname "$path")"
            cp -a -- "$ROOT/$path" "$BACKUP_DIR/files/$path" || fail "No se pudo respaldar $path"
        else
            mkdir -p "$BACKUP_DIR/deleted/$(dirname "$path")"
            touch "$BACKUP_DIR/deleted/$path"
        fi
    done

    echo "Respaldo creado en:"
    echo "$BACKUP_DIR"

    echo ""
    echo "Guardando también los cambios en Git..."

    BACKUP_READY=1
    UPDATE_STAGE="STASHING"

if ! git stash push --include-untracked -m "TAVIK backup before update $(date +%Y%m%d_%H%M%S)"; then
    echo "ERROR: No se pudieron guardar los cambios locales."
    rollback_update || fail "La recuperación no pudo completarse. Conserva el respaldo."
    exit 1
fi


if [[ -n "$(git status --porcelain --untracked-files=all)" ]]; then
    echo "ERROR: Todavía hay cambios locales después de guardarlos."
    rollback_update || fail "La recuperación no pudo completarse. Conserva el respaldo."
    exit 1
fi

fi

BACKUP_READY=1
UPDATE_STAGE="UPDATING"

echo ""
echo "Aplicando actualización..."

if ! git merge --ff-only "$REMOTE"; then
    echo "ERROR: No se pudo aplicar la actualización."
    rollback_update || fail "La recuperación no pudo completarse. Conserva el respaldo."
    exit 1
fi

UPDATE_STAGE="VALIDATING"

# Restaurar las personalizaciones que el usuario decidió conservar.

validation_failed=0

if ((${#local_paths[@]})); then
    echo ""
    echo "Restaurando archivos locales que deben conservarse..."

    for path in "${local_paths[@]}"; do

        if contains_path "$path" "${overwrite_paths[@]}"; then
            echo "Reemplazado: $path"
            continue
        fi

        if ! rm -rf -- "$ROOT/$path"; then
            echo "ERROR: No se pudo preparar la restauración de $path"
            validation_failed=1
            break
        fi

        if [[ -e "$BACKUP_DIR/files/$path" || -L "$BACKUP_DIR/files/$path" ]]; then
            if ! mkdir -p "$ROOT/$(dirname "$path")"; then
                echo "ERROR: No se pudo crear la carpeta para $path"
                validation_failed=1
                break
            fi

            if ! cp -a -- "$BACKUP_DIR/files/$path" "$ROOT/$path"; then
                echo "ERROR: No se pudo restaurar $path"
                validation_failed=1
                break
            fi

            echo "Conservado: $path"

        elif [[ -e "$BACKUP_DIR/deleted/$path" ]]; then
            echo "Se conserva la eliminación local: $path"

        else
            echo "ERROR: No se encontró el respaldo de $path"
            validation_failed=1
            break
        fi
    done
fi

# Comprobaciones posteriores.

if [[ "$validation_failed" -eq 0 ]]; then
    echo ""
    echo "Instalando dependencias..."

    if ! npm install --no-audit --no-fund; then
        echo "ERROR: npm install falló."
        validation_failed=1
    fi
fi

if [[ "$validation_failed" -eq 0 ]]; then
    echo ""
    echo "Comprobando JavaScript..."

    mapfile -d '' js_files < <(
        find . \
            -type d \( -name node_modules -o -name .git \) -prune -o \
            -type f -name "*.js" -print0
    )

    for file in "${js_files[@]}"; do
        if ! node --check "$file"; then
            echo "ERROR de sintaxis: $file"
            validation_failed=1
            break
        fi
    done
fi

if [[ "$validation_failed" -eq 0 ]]; then
    echo ""
    echo "Comprobando Python..."

    shopt -s nullglob
    py_files=(python/main.py python/commands/*.py)
    shopt -u nullglob

    if ((${#py_files[@]})); then
        if ! python -m py_compile "${py_files[@]}"; then
            echo "ERROR: falló la comprobación de Python."
            validation_failed=1
        fi
    fi
fi

echo ""

if [[ "$validation_failed" -ne 0 ]]; then
    rollback_update || fail "La recuperación no pudo completarse. Conserva el respaldo."
    exit 1
fi

echo "================================"
echo "       ACTUALIZACIÓN LISTA"
echo "================================"
echo ""
echo "TAVIK se actualizó correctamente."
echo "Versión instalada: $(node -p "require('./package.json').version" 2>/dev/null || echo desconocida)"

if [[ -n "$BACKUP_DIR" ]]; then
    echo ""
    echo "Tus copias de seguridad están en:"
    echo "$BACKUP_DIR"
fi
