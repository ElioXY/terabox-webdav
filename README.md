# terabox-webdav

Tu cuenta de TeraBox como una unidad de red WebDAV, con panel de control, lista para tu VPS (`vps.elioxy.us.ci`).

Es un servidor Node.js **sin dependencias npm** que habla WebDAV (RFC 4918) y por debajo usa el CLI de **rclone** con el backend `terabox`. El servidor no guarda archivos: solo los hace pasar entre tu cliente y TeraBox.

```
Cliente WebDAV ──HTTPS + Basic auth──▶ terabox-webdav (tu VPS) ──rclone CLI──▶ TeraBox
 Windows · macOS · rclone · davfs2      panel + WebDAV + bloqueos        (cookie ndus)
```

## Qué incluye

- **WebDAV completo (RFC 4918, clases 1, 2 y 3):** `OPTIONS`, `PROPFIND` (Depth 0, 1 e infinity; `allprop`, `propname` y propiedades concretas), `PROPPATCH` (propiedades muertas persistentes), `MKCOL`, `GET`, `HEAD`, `PUT`, `DELETE`, `COPY`, `MOVE`, `LOCK` y `UNLOCK`.
- **Streaming con búsqueda:** `GET`/`HEAD` con `Range`, `206 Partial Content`, `416`, `ETag`, `If-None-Match` y `Accept-Ranges`. Los vídeos se pueden adelantar sin descargar el archivo entero.
- **Bloqueos exclusivos:** `LOCK`/`UNLOCK` con tokens `opaquelocktoken`, `Depth: 0` o `infinity`, renovación con `If` y respuestas `423 Locked` cuando otro cliente intenta escribir.
- **Cuota:** el `PROPFIND` de la raíz incluye `quota-used-bytes` y `quota-available-bytes` (`rclone about`).
- **Panel de control en español** (servido por el mismo proceso en `/`):
  - **Resumen:** medidor de cuota, punto de montaje con botón de copiar, estado de la conexión y actividad reciente.
  - **Archivos:** navegador de tu TeraBox con subida por arrastrar y soltar, barra de progreso, descarga, renombrado, nueva carpeta y borrado.
  - **Conexión:** inicio de sesión con **código QR** desde la app de TeraBox (guarda la cookie `ndus` sola), cookie `ndus` manual, dominio de TeraBox, carpeta raíz opcional, hilos de subida, borrado permanente, prueba de conexión y vaciado de papelera. Al iniciar sesión con QR, guardar una cookie a mano o pulsar **Probar conexión**, el panel prueba el dominio actual y, si no conecta, los demás dominios de TeraBox, y guarda el primero que funcione.
  - **Actividad:** registro en vivo de peticiones WebDAV y acciones del panel, con filtros.
  - **Ajustes:** cambio de usuario y contraseña, URL pública y límites de TeraBox.
- **Autenticación:** Basic auth en `/dav/` (contraseña nunca en claro: verificador HMAC derivado del hash scrypt) y sesión con cookie firmada (HttpOnly, SameSite=Lax) en el panel. Límite de intentos de acceso y protección CSRF.
- **Cero dependencias npm:** solo Node.js ≥ 20 y el binario de rclone. Los tipos de letra del panel van autoalojados.

## Requisitos

- **Node.js 20 o superior** (el instalador pone Node 22).
- **rclone con el backend `terabox`.** El rclone oficial no lo incluye todavía; usa una compilación con el backend:
  - Recomendado: [gulp79/rclone-extra](https://github.com/gulp79/rclone-extra/releases) (`rclone-linux-amd64.zip`, `rclone-linux-arm64.zip` o `rclone-linux-arm-v7.zip`, versión `v1.76.1-extra`). El instalador lo descarga y lo deja en `/usr/local/bin/rclone-terabox`.
- **Inicio de sesión con código QR:** el panel integra el mismo flujo que [`bin/terabox-login` de mill-master/rclone-terabox](https://github.com/mill-master/rclone-terabox) (licencia MIT) directamente en Node. No hace falta instalar Go, Python ni otro binario.
- Una cuenta de TeraBox. Puedes conectarla escaneando un código QR con la app de TeraBox (**Conexión → Iniciar sesión con QR**) o pegando la cookie **`ndus`** de una sesión iniciada en el navegador.

## Instalación en un VPS (systemd + Caddy)

> Para un VPS Debian/Ubuntu limpio, con root y systemd. Si ya tienes otro servicio Node ocupando `vps.elioxy.us.ci` (por ejemplo, en un contenedor), no ejecutes `deploy/install.sh` sobre ese dominio: usa [Despliegue en un contenedor](#despliegue-en-un-contenedor-con-otro-servicio-node-ya-funcionando) o pásale otro dominio con `TB_DOMAIN`.

En un VPS Debian o Ubuntu con systemd y acceso root:

1. **DNS primero.** Crea un registro `A` (y `AAAA` si hay IPv6) para el dominio elegido (por defecto `vps.elioxy.us.ci`) apuntando a la IP del VPS. Caddy necesita que el dominio resuelva para emitir el certificado HTTPS.
2. **Sube el proyecto** al VPS (clona el repositorio o cópialo por `scp`/`rsync`).
3. **Ejecuta el instalador** desde la carpeta del proyecto:

   ```bash
   sudo TB_DOMAIN=vps.elioxy.us.ci TB_USER=admin TB_PASS='TU_CONTRASEÑA' bash deploy/install.sh
   ```

   Si omites `TB_PASS`, el script genera una contraseña aleatoria y la muestra una sola vez. La contraseña solo se usa al crear la configuración por primera vez; después se cambia desde el panel.

El instalador (`deploy/install.sh`) hace todo esto de forma idempotente:

| Paso | Qué hace |
| --- | --- |
| 1 | Instala `curl`, `ca-certificates`, `unzip`, `tar`, `xz-utils` y `gnupg`. |
| 2 | Instala Node.js 22 si no hay Node ≥ 20. |
| 3 | Descarga `rclone-linux-<arch>.zip` de `gulp79/rclone-extra` (tag `v1.76.1-extra`) en `/usr/local/bin/rclone-terabox` y comprueba que anuncia el backend `terabox`. |
| 4 | Crea el usuario de sistema `terabox`, copia la app a `/opt/terabox-webdav`, crea `data/` (permisos 700) y `.env` (640) con `HOST=127.0.0.1`, `PORT=3000` y `PUBLIC_URL=https://vps.elioxy.us.ci`. |
| 5 | Instala y arranca `terabox-webdav.service` (systemd, con `ProtectSystem=strict` y solo `data/` escribible). |
| 6 | Instala Caddy si falta, añade el bloque `vps.elioxy.us.ci { reverse_proxy 127.0.0.1:3000 }` a `/etc/caddy/Caddyfile` (con copia de seguridad si ya existía) y lo recarga. Abre 80/443 en UFW si está activo. |

Después de instalar:

1. Entra en `https://vps.elioxy.us.ci/` con el usuario y la contraseña.
2. Ve a **Conexión** y pulsa **Iniciar sesión con QR**: escanea el código con la app de TeraBox y confirma. La cookie se guarda sola, el panel prueba la conexión y, si el dominio actual falla, prueba los demás dominios de TeraBox y guarda el que conecte. También puedes pegar una cookie `ndus` a mano y pulsar **Guardar cambios**.
3. Conecta tu cliente WebDAV a `https://vps.elioxy.us.ci/dav/` con las mismas credenciales.

Operación diaria:

```bash
systemctl status terabox-webdav        # estado del servicio
journalctl -u terabox-webdav -f        # registros en vivo
sudo git pull && sudo bash deploy/install.sh   # actualizar (no toca .env ni data/)
```

Archivos que gestiona el instalador: `/opt/terabox-webdav/` (app + `data/` + `.env`), `/etc/systemd/system/terabox-webdav.service`, `/etc/caddy/Caddyfile`, `/usr/local/bin/rclone-terabox`. `deploy/Caddyfile` y `deploy/terabox-webdav.service` están también como archivos sueltos por si prefieres la configuración manual. Si `/etc/caddy/Caddyfile` ya tiene un sitio para el dominio elegido, el instalador no lo toca y te avisa.

## Despliegue en un contenedor (con otro servicio Node ya funcionando)

`deploy/install.sh` supone un VPS limpio con systemd y Caddy, y publica el panel en la raíz del dominio. Si ya corre otro servicio Node en el servidor (por ejemplo, dentro de un contenedor) que ocupa `vps.elioxy.us.ci`, no uses el instalador: arranca terabox-webdav como un segundo proceso en otro puerto y publícalo con tu proxy actual en un subdominio.

1. **rclone con terabox dentro del contenedor.** Si el contenedor se recrea, añade esta descarga a tu Dockerfile o guarda el binario en un volumen:

   ```bash
   arch=$(uname -m)
   case "$arch" in x86_64) a=amd64 ;; aarch64|arm64) a=arm64 ;; armv7l) a=arm-v7 ;; esac
   curl -L -o /tmp/rclone.zip "https://github.com/gulp79/rclone-extra/releases/download/v1.76.1-extra/rclone-linux-${a}.zip"
   unzip -o /tmp/rclone.zip -d /tmp/rclone-tb
   install -m 755 /tmp/rclone-tb/rclone /usr/local/bin/rclone-terabox
   rclone-terabox version
   ```

2. **Copia la app** en una carpeta persistente (por ejemplo `/opt/terabox-webdav`) con `git clone` del repositorio o copiando el proyecto.

3. **Crea `/opt/terabox-webdav/.env`** con un puerto libre (el 3000 suele ser del otro servicio Node). No pongas comentarios al final de una línea: el cargador de `.env` no los quita.

   ```ini
   HOST=0.0.0.0
   PORT=3001
   DATA_DIR=/opt/terabox-webdav/data
   RCLONE_BIN=/usr/local/bin/rclone-terabox
   PUBLIC_URL=https://terabox.elioxy.us.ci
   AUTH_USER=admin
   AUTH_PASS='TU_CONTRASEÑA'
   ```

   Usa `HOST=127.0.0.1` si el proxy corre dentro del mismo contenedor, o `HOST=0.0.0.0` si corre en otro contenedor o en el host (sin publicar el puerto 3001 hacia fuera). `PUBLIC_URL` debe ser la URL pública final del panel.

   `AUTH_USER` y `AUTH_PASS` solo se aplican al crear `config.json` por primera vez, y en algunos paneles (Pterodactyl y similares) las variables no llegan al proceso. Si no puedes entrar, usa [Restablecer la contraseña del panel desde la terminal](#restablecer-la-contraseña-del-panel-desde-la-terminal) con la carpeta que muestra la línea `Datos:` de los logs.

4. **Arranca el proceso** con lo que ya uses para el otro servicio:
   - **PM2:** `pm2 start server.js --name terabox-webdav && pm2 save`.
   - **Docker Compose:** añade un segundo servicio con la misma imagen o `build`, `command: node server.js`, `env_file: .env`, un volumen para `data/` y el puerto 3001 solo en la red interna.
   - **systemd dentro del contenedor:** adapta `deploy/terabox-webdav.service` (quita `User=terabox` si ese usuario no existe).
   - Comprobación: `curl -I http://127.0.0.1:3001/` debe responder `200`.

5. **Publícalo en un subdominio.** El panel usa `/`, `/api/*`, `/dav/*` y `/app.js` en la raíz, así que no puede compartir dominio con tu otro servicio Node. Crea `terabox.elioxy.us.ci` en Cloudflare apuntando al mismo destino que `vps.elioxy.us.ci` (registro A/CNAME proxied o ruta del túnel `cloudflared`) y en tu proxy:
   - **Caddy:** `terabox.elioxy.us.ci { reverse_proxy 127.0.0.1:3001 }` (o `http://terabox-webdav:3001` si está en otra red de Docker).
   - **Nginx:** `server_name terabox.elioxy.us.ci;`, `proxy_pass http://127.0.0.1:3001;`, `client_max_body_size 0;` y `proxy_request_buffering off;` para que las subidas grandes no se corten.
   - **Cloudflare Tunnel (`config.yml`):** `hostname: terabox.elioxy.us.ci` → `service: http://localhost:3001`.

6. **Cloudflare: tres cosas que afectan a WebDAV.**
   - **Retos de bots:** `vps.elioxy.us.ci` está detrás de Cloudflare. Los clientes WebDAV no resuelven captchas; añade una regla WAF que omita los retos (Managed Challenge / Bot Fight) para `/dav/*`, o WebDAV recibirá el HTML del reto en vez de `207`/`200`.
   - **Límite de subida:** los planes Free y Pro de Cloudflare limitan cada petición a 100 MB. Las subidas mayores (panel o WebDAV) fallarán con `413`. Para archivos grandes usa un subdominio solo DNS ("nube gris") que apunte directo al VPS, o un plan superior.
   - **SSL/TLS:** usa el modo **Full (strict)** si tu origen tiene certificado propio.

## Ejecución local o manual

```bash
# 1. Un rclone con backend terabox (ejemplo linux-amd64)
curl -L -o /tmp/rclone.zip https://github.com/gulp79/rclone-extra/releases/download/v1.76.1-extra/rclone-linux-amd64.zip
unzip -o /tmp/rclone.zip -d /tmp/rclone-terabox && sudo install -m 755 /tmp/rclone-terabox/rclone /usr/local/bin/rclone-terabox

# 2. Configuración
cp .env.example .env        # edita AUTH_PASS, PUBLIC_URL, RCLONE_BIN=/usr/local/bin/rclone-terabox…

# 3. Arrancar (no hay npm install: cero dependencias)
node server.js              # o: npm start
```

El servidor lee `.env` de la carpeta del proyecto, crea `data/config.json` y `data/rclone.conf` (permisos 600) y escucha en `HOST:PORT`. Si no defines `AUTH_PASS` en la primera ejecución, imprime una contraseña generada en la consola.

## Obtener la cookie `ndus`

### Con código QR (recomendado)

1. Entra en el panel y ve a **Conexión**.
2. Pulsa **Iniciar sesión con QR**. Aparecerá un código QR y una cuenta atrás de 3 minutos.
3. En la app de TeraBox de tu teléfono, elige escanear un código QR y confirma el inicio de sesión.
4. El panel detecta la confirmación y guarda la cookie `ndus` en `config.json` y `rclone.conf`. Después prueba el dominio actual; si no conecta, prueba los demás dominios de la lista (con 15 s por intento) y guarda el primero que funcione. El aviso indica el dominio guardado.

El servidor necesita salida HTTPS a `1024terabox.com` para generar el código y consultar su estado. La cookie se guarda solo en el servidor; no se muestra en el panel. Si ningún dominio conecta, se mantiene el dominio original y el panel muestra el error; puedes repetir el inicio con QR o probar otro **Dominio** a mano.

### A mano

1. Abre `https://www.terabox.com` en el navegador e inicia sesión.
2. Pulsa `F12` → **Aplicación → Cookies → `https://www.terabox.com`** (en Firefox: **Almacenamiento → Cookies**).
3. Copia el valor de la cookie **`ndus`**, o usa una extensión de cookies y copia la cadena completa.
4. Pégalo en **Conexión → Cookie de TeraBox** y guarda. Se acepta el valor suelto (se normaliza a `ndus=…; lang=en`) o la cadena completa. Al guardar, el panel prueba el dominio actual y, si no conecta, los demás (hasta 12 s por intento) y guarda el primero que funcione; el aviso indica el dominio guardado.

La cookie se guarda solo en el servidor (`data/rclone.conf`, permisos 600). Caduca al cerrar la sesión en TeraBox o al cambiar de red; con el inicio por QR el autor del backend calcula una duración de aproximadamente un año. Si la conexión falla con un error de sesión, repite el inicio con QR o pega una cookie nueva. Si `terabox.com` no carga en tu red, pulsa **Probar conexión** para que el panel busque otro dominio automáticamente, o cámbialo a mano en el desplegable.

## Conectar clientes WebDAV

URL: `https://vps.elioxy.us.ci/dav/` · Usuario y contraseña: los mismos del panel.

- **rclone (cliente WebDAV):**

  ```bash
  rclone config create terabox-remote webdav url https://vps.elioxy.us.ci/dav/ vendor other user admin pass 'TU_CONTRASEÑA'
  rclone lsd terabox-remote:
  ```

- **Windows:** Explorador de archivos → *Conectar a unidad de red* → escribe `https://vps.elioxy.us.ci/dav/`. Usa las credenciales del panel.
- **macOS:** Finder → `⌘K` → *Conectarse al servidor…* → `https://vps.elioxy.us.ci/dav/`.
- **Linux:** `davfs2` (`mount -t davfs https://vps.elioxy.us.ci/dav/ /mnt/terabox`), GNOME Archivos (*Otros lugares → Conectarse al servidor*) o `rclone mount`.
- **curl:**

  ```bash
  curl -u admin 'TU_CONTRASEÑA' -X PROPFIND -H 'Depth: 1' https://vps.elioxy.us.ci/dav/
  curl -u admin 'TU_CONTRASEÑA' -T archivo.zip https://vps.elioxy.us.ci/dav/Docs/archivo.zip
  curl -u admin 'TU_CONTRASEÑA' -H 'Range: bytes=0-1023' -o parte.bin https://vps.elioxy.us.ci/dav/Docs/pelicula.mp4
  ```

## Variables de entorno

| Variable | Por defecto | Descripción |
| --- | --- | --- |
| `PORT` | `3000` | Puerto HTTP local. |
| `HOST` | `0.0.0.0` | Interfaz de escucha. En el VPS se usa `127.0.0.1` (solo Caddy expone). |
| `DATA_DIR` | `./data` | Carpeta de datos: `config.json`, `rclone.conf`, `props.json`, `tmp/`. |
| `RCLONE_BIN` | `rclone` | Binario de rclone con backend terabox. |
| `RCLONE_REMOTE` | `terabox` | Nombre del remoto en `data/rclone.conf`. |
| `PUBLIC_URL` | `http://localhost:3000` | URL pública usada al crear la configuración y para mostrar/copiar la URL WebDAV. |
| `AUTH_USER` / `AUTH_PASS` | `admin` / aleatoria | Credenciales iniciales; solo se aplican al crear `data/config.json`. |
| `MAX_LOCK_SECONDS` | `86400` | Duración máxima de un bloqueo WebDAV. |
| `MAX_RCLONE_PROCS` | `8` | Procesos rclone simultáneos como máximo. |

## Seguridad

- **HTTPS obligatorio en producción:** Caddy termina TLS y redirige HTTP → HTTPS; el servicio Node solo escucha en `127.0.0.1`.
- **Contraseñas:** se guardan como hash scrypt con sal; para Basic auth se usa un verificador HMAC-SHA256 derivado del hash, así que la contraseña en claro no se almacena.
- **Panel:** cookie de sesión firmada con HMAC (7 días, `HttpOnly`, `SameSite=Lax`, `Secure` bajo HTTPS), versión de sesión que se invalida al cambiar la contraseña, límite de 10 intentos de login por IP cada 5 minutos, cabecera CSRF obligatoria en toda mutación y CSP estricta.
- **Archivos:** todas las rutas se normalizan y se rechazan `..`, `%2F` y caracteres de control; las rutas del panel nunca salen de `/dav`.
- **Datos sensibles:** `data/config.json`, `data/rclone.conf` y `.env` tienen permisos restringidos y están en `.gitignore`. No los subas al repositorio.
- **Cortesía:** la cookie de TeraBox es una credencial completa de tu cuenta. Si el VPS es compartido, limita el acceso al panel y rota la cookie cerranso sesión en TeraBox cuando deje de usarse.

## Restablecer la contraseña del panel desde la terminal

Si olvidaste la contraseña, o no puedes entrar porque el panel no pasa bien `AUTH_PASS` al proceso, puedes fijar usuario y contraseña directamente en `config.json` sin depender de variables de entorno:

```bash
node scripts/reset-password.js --data-dir /home/container/terabox-data admin 'NuevaContraseña1'
```

Para que genere una contraseña aleatoria en vez de elegirla tú:

```bash
node scripts/reset-password.js --data-dir /home/container/terabox-data --generate
```

`--generate` (o `-g`) crea una contraseña de 16 caracteres sin caracteres ambiguos (sin `0`/`O` ni `1`/`l`/`I`), la guarda cifrada y la muestra una sola vez al terminar, lista para copiar.

- `--data-dir` es la carpeta de datos del servidor: la que muestra la línea `Datos:` de los logs al arrancar. Si lo omites, usa `DATA_DIR` del entorno, el `.env` del proyecto o `./data`.
- Si omites el usuario, conserva el actual (o usa `admin` si la configuración aún no existe). Si omites la contraseña (y no usas `--generate`), el script la pide dos veces por teclado.
- La contraseña debe tener entre 8 y 200 caracteres; el usuario, entre 3 y 32 (letras, números, `.`, `_` o `-`).
- También funciona con `npm run reset-password -- --data-dir RUTA admin 'NuevaContraseña1'`.
- **Reinicia el servicio después** para que el cambio surta efecto: las sesiones abiertas se cierran y la contraseña antigua deja de valer tanto en el panel como en WebDAV.
- No borra la cookie de TeraBox ni el resto de la configuración. Si `config.json` no existe en esa carpeta, crea una configuración nueva allí y lo avisa (útil si nunca llegó a arrancar).
- Hace lo mismo que **Ajustes → Credenciales de acceso**, pero no necesita haber iniciado sesión.

## Límites conocidos de TeraBox

- Tamaño máximo por archivo: **4 GB** en cuentas gratuitas (128 GB en premium).
- **No se pueden subir archivos vacíos (0 bytes):** el servidor responde `422` con un mensaje claro (el panel lo avisa antes de subir).
- **Borrado:** por defecto los archivos van a la papelera de TeraBox (`delete_permanently = false`). Activa *Borrar permanentemente* en Conexión si quieres que `DELETE` borre al instante. *Vaciar papelera* ejecuta `rclone cleanup`.
- **Copias asíncronas:** TeraBox copia en segundo plano; si lanza varias copias a la vez puede responder «unfinished tasks». El servidor lo devuelve como `409` para que el cliente reintente.
- **Velocidad:** las descargas dependen de TeraBox (≈2 MB/s en cuentas gratuitas) y las subidas de tu conexión.
- **`LOCK` sobre recursos inexistentes:** devuelve `404` (TeraBox no permite crear archivos vacíos para el patrón *lock-null* de RFC 4918). Los bloqueos sobre archivos o carpetas existentes funcionan con normalidad.
- Las subidas se almacenan temporalmente en `data/tmp/` mientras se envían a TeraBox (el espacio lo ocupa el archivo durante la subida y se borra al terminar).

## API del panel (resumen)

Todas las rutas `/api/*` usan la cookie de sesión; las mutaciones requieren la cabecera `X-Requested-With: tbx-panel`.

| Método y ruta | Uso |
| --- | --- |
| `POST /api/login`, `POST /api/logout` | Iniciar y cerrar sesión. |
| `GET /api/me`, `GET /api/status` | Usuario actual y estado (rclone, conexión, cuota, estadísticas). |
| `GET /api/config`, `PUT /api/config` | Leer y guardar cookie, dominio, carpeta raíz, hilos, borrado permanente y URL pública. Si la cookie cambia, prueba los dominios y guarda el primero que conecta (devuelve `probe`). |
| `POST /api/config/test`, `POST /api/config/cleanup` | Probar la conexión con TeraBox (prueba el dominio actual y los demás si falla) y vaciar la papelera. |
| `POST /api/config/qr`, `GET /api/config/qr/:id`, `POST /api/config/qr/:id/cancel` | Iniciar sesión en TeraBox con código QR: generar el código, consultar su estado y cancelarlo. |
| `GET /api/files?path=/`, `POST /api/files/mkdir`, `POST /api/files/rename`, `POST /api/files/delete` | Navegar y gestionar archivos. |
| `POST /api/files/upload?dir=/&name=…`, `GET /api/files/download?path=…` | Subir (cuerpo binario) y descargar (con `Range`). |
| `POST /api/settings/password` | Cambiar usuario y/o contraseña. |
| `GET /api/logs` | Últimas 250 entradas de actividad y estadísticas. |

El punto WebDAV está en `/dav/` (también funciona `/dav`; `/panel` redirige a `/`).

## Estructura del proyecto

```
server.js                 HTTP, estáticos, arranque y apagado ordenado
lib/config.js             config.json, hash scrypt, sesiones, generación de rclone.conf
lib/rclone.js             envoltorio del CLI de rclone (lsjson, cat, copyto, moveto, purge, about…)
lib/files.js              operaciones de archivos, streaming con Range, subida con spool temporal, cuota
lib/dav.js                verbos WebDAV, XML multistatus, propiedades, bloqueos, COPY/MOVE
lib/api.js                API JSON del panel
lib/terabox-qr.js         inicio de sesión en TeraBox con código QR (cookie ndus)
lib/locks.js              gestor de bloqueos en memoria
lib/props.js              propiedades muertas persistentes (props.json)
lib/paths.js, xml.js, http.js, errors.js, logbus.js
public/                   panel: index.html, styles.css, app.js, favicon.svg, fonts/
deploy/install.sh         instalador para Debian/Ubuntu (systemd + Caddy + rclone terabox)
deploy/terabox-webdav.service, deploy/Caddyfile
scripts/reset-password.js restablece usuario y contraseña del panel desde la terminal
.env.example              variables de entorno documentadas
```

## Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| El panel dice «rclone no disponible» o «no incluye el backend terabox» | El `rclone` del sistema es el oficial, sin backend terabox. | Usa el binario de rclone-extra: reinstala con `deploy/install.sh` o apunta `RCLONE_BIN` a `/usr/local/bin/rclone-terabox`. |
| «La sesión de TeraBox no es válida o expiró» | Cookie `ndus` caducada o dominio bloqueado. | Usa **Iniciar sesión con QR** o copia una cookie nueva en Conexión y prueba otro dominio (`nephobox.com`). |
| No aparece el código QR o falla al generarlo | El servidor no puede salir a `1024terabox.com` o TeraBox bloqueó la petición. | Comprueba la conexión del servidor (`curl -I https://www.1024terabox.com/ai/index`), inténtalo de nuevo y, si persiste, inicia sesión a mano con la cookie `ndus`. |
| Tras el QR, al guardar la cookie o al pulsar **Probar conexión**, el panel dice que ningún dominio conecta | La cookie se guardó, pero rclone no pudo consultar la cuota en ningún dominio de TeraBox (red del servidor o bloqueo temporal). | Revisa la salida del servidor y vuelve a probar **Probar conexión** o repite **Iniciar sesión con QR**; si solo falla un dominio, cámbialo a mano en el desplegable. |
| `PUT` devuelve `422` | Archivo de 0 bytes. | TeraBox no admite archivos vacíos. |
| `COPY`/`MOVE` devuelve `409` | TeraBox está ocupado con otra tarea asíncrona. | Espera unos segundos y reintenta. |
| Caddy no obtiene el certificado | `vps.elioxy.us.ci` no resuelve a la IP del VPS o los puertos 80/443 están cerrados. | Crea el registro DNS A/AAAA, abre 80/443 y ejecuta `systemctl reload caddy`; revisa `journalctl -u caddy -f`. |
| `401` en el cliente WebDAV | Contraseña incorrecta o cliente sin Basic auth. | Usa el usuario y la contraseña del panel; tras cambiarla, actualízala en el cliente. |
| No puedo entrar con la contraseña del panel | `config.json` se creó con otra contraseña (`AUTH_PASS` solo se usa al principio) o el panel no pasa la variable. | Ejecuta `node scripts/reset-password.js --data-dir RUTA --generate` (o con `admin 'NuevaContraseña1'`) y reinicia el servicio (ver [Restablecer la contraseña](#restablecer-la-contraseña-del-panel-desde-la-terminal)). |
| `423` al escribir | Otro cliente tiene un bloqueo activo. | Espera a que expire o usa el mismo cliente que bloqueó. |

## Créditos y licencia

MIT. Construido sobre [rclone](https://rclone.org/) y su backend `terabox` (PR [#8508](https://github.com/rclone/rclone/pull/8508) de x1arch), empaquetado en [gulp79/rclone-extra](https://github.com/gulp79/rclone-extra). El inicio de sesión con código QR está basado en [`terabox-login` de mill-master/rclone-terabox](https://github.com/mill-master/rclone-terabox) (MIT). Tipografías del panel: Barlow y JetBrains Mono (SIL Open Font License), autoalojadas en `public/fonts/`.
