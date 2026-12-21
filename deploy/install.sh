#!/usr/bin/env bash
# Instalador de terabox-webdav para un VPS Debian/Ubuntu con systemd y Caddy.
#
# Uso (desde la carpeta del proyecto, como root):
#   sudo TB_DOMAIN=vps.elioxy.us.ci TB_USER=admin TB_PASS='tu-contraseña' bash deploy/install.sh
#
# Variables opcionales:
#   TB_DOMAIN  dominio público (por defecto: vps.elioxy.us.ci)
#   TB_PORT    puerto local del servicio (por defecto: 3000)
#   TB_USER    usuario inicial del panel (por defecto: admin)
#   TB_PASS    contraseña inicial del panel (si falta, se genera una aleatoria)
#   RCLONE_EXTRA_TAG  versión de rclone-extra con backend terabox (por defecto: v1.76.1-extra)
#
# El script es idempotente: si ya existe /opt/terabox-webdav/.env no lo sobrescribe.

set -euo pipefail

APP_DIR="/opt/terabox-webdav"
APP_USER="terabox"
DOMAIN="${TB_DOMAIN:-vps.elioxy.us.ci}"
PORT="${TB_PORT:-3000}"
RCLONE_EXTRA_TAG="${RCLONE_EXTRA_TAG:-v1.76.1-extra}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [ "$(id -u)" -ne 0 ]; then
  echo "ERROR: ejecuta este script como root (sudo)." >&2
  exit 1
fi
if [ ! -f "$SCRIPT_DIR/server.js" ] || [ ! -d "$SCRIPT_DIR/public" ]; then
  echo "ERROR: ejecuta el script desde la carpeta del proyecto (deploy/install.sh)." >&2
  exit 1
fi

echo "==> 1/6 Dependencias base"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates unzip tar xz-utils gnupg

echo "==> 2/6 Node.js 22"
need_node=1
if command -v node >/dev/null 2>&1; then
  major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
  if [ "$major" -ge 20 ]; then
    need_node=0
    echo "    Node.js $(node --version) ya instalado."
  fi
fi
if [ "$need_node" -eq 1 ]; then
  arch="$(uname -m)"
  case "$arch" in
    x86_64) node_arch="x64" ;;
    aarch64 | arm64) node_arch="arm64" ;;
    *) echo "ERROR: arquitectura no soportada para Node.js: $arch" >&2; exit 1 ;;
  esac
  listing="$(curl -fsSL https://nodejs.org/dist/latest-v22.x/)"
  tarball="$(printf '%s' "$listing" | grep -oE "node-v22\.[0-9.]+-linux-${node_arch}\.tar\.xz" | head -1)"
  if [ -z "$tarball" ]; then
    echo "ERROR: no se encontró el paquete de Node.js 22 para linux-${node_arch}." >&2
    exit 1
  fi
  tmp="$(mktemp -d)"
  curl -fsSL -o "$tmp/$tarball" "https://nodejs.org/dist/latest-v22.x/$tarball"
  mkdir -p /usr/local/lib/nodejs
  tar -xJf "$tmp/$tarball" -C /usr/local/lib/nodejs
  node_dir="/usr/local/lib/nodejs/${tarball%.tar.xz}"
  ln -sf "$node_dir/bin/node" /usr/local/bin/node
  ln -sf "$node_dir/bin/npm" /usr/local/bin/npm
  ln -sf "$node_dir/bin/npx" /usr/local/bin/npx
  rm -rf "$tmp"
  echo "    Instalado $(node --version)"
fi

echo "==> 3/6 rclone con backend terabox"
arch="$(uname -m)"
case "$arch" in
  x86_64) rclone_arch="amd64" ;;
  aarch64 | arm64) rclone_arch="arm64" ;;
  armv7l) rclone_arch="arm-v7" ;;
  *) echo "ERROR: arquitectura no soportada para rclone: $arch" >&2; exit 1 ;;
esac
tmp="$(mktemp -d)"
rclone_url="https://github.com/gulp79/rclone-extra/releases/download/${RCLONE_EXTRA_TAG}/rclone-linux-${rclone_arch}.zip"
echo "    Descargando $rclone_url"
if ! curl -fsSL -o "$tmp/rclone.zip" "$rclone_url"; then
  echo "ERROR: no se pudo descargar rclone con terabox. Revisa la conexión o RCLONE_EXTRA_TAG." >&2
  rm -rf "$tmp"
  exit 1
fi
unzip -o -q "$tmp/rclone.zip" -d "$tmp"
if [ ! -f "$tmp/rclone" ]; then
  echo "ERROR: el paquete de rclone no contiene el binario esperado." >&2
  rm -rf "$tmp"
  exit 1
fi
install -m 0755 "$tmp/rclone" /usr/local/bin/rclone-terabox
rm -rf "$tmp"
echo "    $(/usr/local/bin/rclone-terabox version | head -1)"
if ! /usr/local/bin/rclone-terabox config providers 2>/dev/null | grep -q '"Name": *"terabox"'; then
  echo "AVISO: este rclone no anuncia el backend terabox. Revisa la versión instalada." >&2
fi

echo "==> 4/6 Usuario, archivos y configuración"
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"
fi
mkdir -p "$APP_DIR/data"
for item in server.js package.json lib public scripts README.md .env.example; do
  if [ -e "$SCRIPT_DIR/$item" ]; then
    rm -rf "${APP_DIR:?}/$item"
    cp -a "$SCRIPT_DIR/$item" "$APP_DIR/$item"
  fi
done
chown -R "$APP_USER:$APP_USER" "$APP_DIR"
chmod 700 "$APP_DIR/data"

ENV_FILE="$APP_DIR/.env"
if [ ! -f "$ENV_FILE" ]; then
  pass="${TB_PASS:-}"
  generated=0
  if [ -z "$pass" ]; then
    pass="$(head -c 24 /dev/urandom | base64 | tr -d '/+=' | cut -c1-16)"
    generated=1
  fi
  user="${TB_USER:-admin}"
  {
    printf '# terabox-webdav — configuración del servicio (generado por deploy/install.sh)\n'
    printf 'PORT=%s\n' "$PORT"
    printf 'HOST=127.0.0.1\n'
    printf 'DATA_DIR=%s/data\n' "$APP_DIR"
    printf 'RCLONE_BIN=/usr/local/bin/rclone-terabox\n'
    printf 'RCLONE_REMOTE=terabox\n'
    printf 'PUBLIC_URL=https://%s\n' "$DOMAIN"
    printf '# AUTH_USER y AUTH_PASS solo se usan al crear data/config.json por primera vez.\n'
    printf 'AUTH_USER=%s\n' "$user"
    printf 'AUTH_PASS=%s\n' "$pass"
  } > "$ENV_FILE"
  chown "root:$APP_USER" "$ENV_FILE"
  chmod 640 "$ENV_FILE"
  echo "    Creado $ENV_FILE (usuario del panel: $user)"
  if [ "$generated" -eq 1 ]; then
    echo "    Contraseña inicial generada: $pass"
    echo "    Anótala: solo se muestra una vez. Podrás cambiarla en Ajustes."
  fi
else
  echo "    Ya existe $ENV_FILE; no se modifica."
fi

echo "==> 5/6 Servicio systemd"
install -m 0644 "$SCRIPT_DIR/deploy/terabox-webdav.service" /etc/systemd/system/terabox-webdav.service
systemctl daemon-reload
systemctl enable terabox-webdav.service >/dev/null 2>&1 || true
systemctl restart terabox-webdav.service
sleep 2
if systemctl is-active --quiet terabox-webdav.service; then
  echo "    terabox-webdav.service activo."
else
  echo "ERROR: el servicio no arrancó. Últimas líneas del registro:" >&2
  journalctl -u terabox-webdav.service -n 25 --no-pager >&2 || true
  exit 1
fi

echo "==> 6/6 Caddy (HTTPS automático)"
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi
CADDYFILE="/etc/caddy/Caddyfile"
touch "$CADDYFILE"
CADDY_READY=1
DOMAIN_RE="${DOMAIN//./\\.}"
if grep -q "# terabox-webdav" "$CADDYFILE"; then
  echo "    $CADDYFILE ya contiene el bloque de terabox-webdav."
elif grep -Eq "^[[:space:]]*${DOMAIN_RE}([[:space:]]|\\{|,)" "$CADDYFILE"; then
  CADDY_READY=0
  echo "AVISO: $CADDYFILE ya tiene un sitio para ${DOMAIN}. No se modifica para no romperlo." >&2
  echo "       Si ese dominio es para otro servicio, publica terabox-webdav en un subdominio:" >&2
  echo "       sudo TB_DOMAIN=terabox.tudominio.com bash deploy/install.sh" >&2
else
  if [ -s "$CADDYFILE" ]; then
    cp "$CADDYFILE" "$CADDYFILE.bak.$(date +%s)"
    echo "    Copia de seguridad del Caddyfile anterior creada."
  fi
  {
    printf '\n# terabox-webdav\n'
    printf '%s {\n' "$DOMAIN"
    printf '\tencode zstd gzip\n'
    printf '\treverse_proxy 127.0.0.1:%s\n' "$PORT"
    printf '}\n'
  } >> "$CADDYFILE"
fi
if [ "$CADDY_READY" -eq 1 ]; then
  if caddy validate --config "$CADDYFILE" --adapter caddyfile >/dev/null 2>&1; then
    systemctl enable caddy >/dev/null 2>&1 || true
    if systemctl is-active --quiet caddy; then
      systemctl reload caddy
    else
      systemctl restart caddy
    fi
    echo "    Caddy recargado."
  else
    echo "AVISO: 'caddy validate' falló. Revisa $CADDYFILE manualmente." >&2
  fi
fi
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q "Status: active"; then
  ufw allow 80/tcp >/dev/null 2>&1 || true
  ufw allow 443/tcp >/dev/null 2>&1 || true
  echo "    UFW: puertos 80 y 443 permitidos."
fi

IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
cat <<EOF

============================================================
 terabox-webdav instalado
============================================================
 Panel:   https://${DOMAIN}/
 WebDAV:  https://${DOMAIN}/dav/
 Servicio: systemctl status terabox-webdav
 Registros: journalctl -u terabox-webdav -f

 Pasos siguientes:
 1. El dominio ${DOMAIN} debe tener un registro DNS A (o AAAA) apuntando
    a la IP de este VPS${IP:+ ($IP)}. Sin eso, Caddy no puede emitir el certificado HTTPS.
 2. Entra al panel con el usuario y la contraseña configurados.
 3. Ve a "Conexión", pega tu cookie ndus de TeraBox, guarda y prueba la conexión.

 Para actualizar más adelante: git pull && sudo bash deploy/install.sh
============================================================
EOF
