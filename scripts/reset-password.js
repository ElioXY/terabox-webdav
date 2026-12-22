#!/usr/bin/env node
// Restablece el usuario y/o la contraseña del panel desde la terminal, sin
// depender de las variables de entorno del panel: escribe directamente en
// <DATA_DIR>/config.json. El cambio se aplica al reiniciar el servicio.
//
// Ejemplos:
//   node scripts/reset-password.js --data-dir /home/container/terabox-data admin 'NuevaClave1'
//   node scripts/reset-password.js --data-dir /home/container/terabox-data --password 'NuevaClave1'
//   node scripts/reset-password.js --data-dir /home/container/terabox-data --generate
//   npm run reset-password -- --data-dir /home/container/terabox-data admin 'NuevaClave1'

import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, randomInt } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DEFAULT_DOMAIN, hashPassword, makeDavVerifier, normalizePublicUrl } from '../lib/config.js';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const USER_RE = /^[A-Za-z0-9_.-]{3,32}$/;

function fail(message) {
  console.error(`\nError: ${message}\n`);
  process.exit(1);
}

function usage() {
  console.log(`Uso:
  node scripts/reset-password.js [--data-dir RUTA] [--user USUARIO] [--password CONTRASEÑA]
  node scripts/reset-password.js [--data-dir RUTA] USUARIO CONTRASEÑA
  node scripts/reset-password.js [--data-dir RUTA] [--user USUARIO] --generate
  npm run reset-password -- --data-dir RUTA USUARIO CONTRASEÑA

Restablece las credenciales del panel de terabox-webdav escribiendo directamente
en <DATA_DIR>/config.json. No usa AUTH_USER ni AUTH_PASS del entorno.

Opciones:
  --data-dir RUTA   Carpeta de datos del servidor (la línea "Datos:" de los logs).
                    Por defecto: DATA_DIR del entorno o del archivo .env, o ./data.
  --user USUARIO    Nuevo usuario (3-32 caracteres: letras, números, ".", "_" o "-").
                    Si se omite, conserva el usuario actual (o "admin" si la
                    configuración todavía no existe).
  --password CLAVE  Nueva contraseña (entre 8 y 200 caracteres). Si se omite,
                    el script la pide dos veces por teclado.
  -g, --generate    Genera una contraseña aleatoria de 16 caracteres (sin
                    caracteres ambiguos) y la muestra al terminar. No se
                    combina con --password.
  -h, --help        Muestra esta ayuda.

Después de ejecutarlo, reinicia el servicio para aplicar la nueva contraseña.`);
}

function parseArgs(argv) {
  const opts = { dataDir: null, user: null, password: null, generate: false, help: false };
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
      continue;
    }
    if (arg === '-g' || arg === '--generate') {
      opts.generate = true;
      continue;
    }
    const m = /^--(data-dir|user|password)(?:=(.*))?$/.exec(arg);
    if (m) {
      const key = m[1] === 'data-dir' ? 'dataDir' : m[1];
      let value = m[2];
      if (value === undefined) {
        i += 1;
        if (i >= argv.length) fail(`Falta el valor para --${m[1]}.`);
        value = argv[i];
      }
      opts[key] = value;
      continue;
    }
    if (arg.startsWith('--')) fail(`Opción no reconocida: ${arg}\n\nUsa --help para ver la ayuda.`);
    positional.push(arg);
  }
  if (opts.user === null && positional.length > 0) opts.user = positional.shift();
  if (opts.password === null && positional.length > 0) opts.password = positional.shift();
  if (positional.length > 0) fail(`Sobran argumentos: ${positional.join(' ')}\n\nUsa --help para ver la ayuda.`);
  return opts;
}

// Lee una clave del archivo .env del proyecto (mismo formato que server.js).
function readDotEnvValue(name) {
  try {
    const text = fs.readFileSync(path.join(PROJECT_ROOT, '.env'), 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(trimmed);
      if (!m || m[1] !== name) continue;
      let value = m[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      return value;
    }
  } catch {
    /* sin .env */
  }
  return null;
}

function resolveDataDir(explicit) {
  const fromEnv = process.env.DATA_DIR || readDotEnvValue('DATA_DIR');
  return path.resolve(PROJECT_ROOT, explicit || fromEnv || 'data');
}

function readPositivePort(value) {
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n > 0 && n < 65536 ? n : 3000;
}

function buildFreshConfig(auth) {
  const env = process.env;
  const envPort = readPositivePort(env.PORT || readDotEnvValue('PORT') || '3000');
  const rawUrl = env.PUBLIC_URL || readDotEnvValue('PUBLIC_URL') || `http://localhost:${envPort}`;
  let publicUrl;
  try {
    publicUrl = normalizePublicUrl(rawUrl);
  } catch {
    publicUrl = normalizePublicUrl(`http://localhost:${envPort}`);
  }
  const rawName = String(env.RCLONE_REMOTE || readDotEnvValue('RCLONE_REMOTE') || '').trim();
  const name = /^[A-Za-z0-9_ -]{1,32}$/.test(rawName) ? rawName : 'terabox';
  return {
    sessionSecret: randomBytes(32).toString('hex'),
    auth,
    remote: {
      name,
      cookie: '',
      root: '',
      domain: DEFAULT_DOMAIN,
      deletePermanently: false,
      uploadThreads: 5,
    },
    site: { publicUrl },
  };
}

function writeConfig(configPath, cfg) {
  fs.mkdirSync(path.dirname(configPath), { recursive: true, mode: 0o700 });
  const tmp = `${configPath}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2) + '\n', { mode: 0o600 });
    try {
      fs.chmodSync(tmp, 0o600);
    } catch {
      /* ignore */
    }
    fs.renameSync(tmp, configPath);
  } catch (err) {
    try {
      fs.rmSync(tmp, { force: true });
    } catch {
      /* ignore */
    }
    fail(`No se pudo escribir ${configPath}: ${err.message}`);
  }
}

// Lector de líneas propio: readline.question puede perder líneas cuando la
// entrada llega de golpe (tubería o terminal web del panel).
function openPrompter() {
  let buffer = '';
  const queued = [];
  const waiters = [];
  let closed = false;
  const deliver = (line) => {
    if (waiters.length) waiters.shift()(line);
    else queued.push(line);
  };
  const onData = (chunk) => {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, idx).replace(/\r$/, '');
      buffer = buffer.slice(idx + 1);
      deliver(line);
    }
  };
  const onEnd = () => {
    closed = true;
    if (buffer.length) {
      deliver(buffer.replace(/\r$/, ''));
      buffer = '';
    }
    while (waiters.length) waiters.shift()('');
  };
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', onData);
  process.stdin.on('end', onEnd);
  process.stdin.resume();
  return {
    ask(question) {
      process.stdout.write(question);
      if (queued.length) return Promise.resolve(queued.shift());
      if (closed) return Promise.resolve('');
      return new Promise((resolve) => waiters.push(resolve));
    },
    close() {
      process.stdin.removeListener('data', onData);
      process.stdin.removeListener('end', onEnd);
      try {
        process.stdin.pause();
      } catch {
        /* ignore */
      }
    },
  };
}

// Alfabeto sin caracteres ambiguos (0/O, 1/l/I) para copiar la clave a mano.
const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

function generatePassword(length = 16) {
  let out = '';
  for (let i = 0; i < length; i += 1) out += PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)];
  return out;
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 200) {
    fail('La contraseña debe tener entre 8 y 200 caracteres.');
  }
  if (/[\u0000-\u001f\u007f]/.test(password)) {
    fail('La contraseña contiene caracteres no permitidos.');
  }
  return password;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    usage();
    return;
  }

  const dataDir = resolveDataDir(opts.dataDir);
  const configPath = path.join(dataDir, 'config.json');

  let cfg = null;
  if (fs.existsSync(configPath)) {
    try {
      cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    } catch (err) {
      fail(`No se pudo leer ${configPath}: ${err.message}`);
    }
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) fail(`${configPath} no tiene un formato válido.`);
  }

  const existingUser = cfg && cfg.auth && typeof cfg.auth.user === 'string' && cfg.auth.user ? cfg.auth.user : 'admin';
  const user = String(opts.user ?? existingUser).trim();
  if (!USER_RE.test(user)) {
    fail('El usuario debe tener entre 3 y 32 caracteres (letras, números, ".", "_" o "-").');
  }

  let password = opts.password;
  let generated = false;
  if (opts.generate) {
    if (password !== null) fail('No combines --generate con una contraseña escrita.');
    password = generatePassword();
    generated = true;
  } else if (password === null) {
    const prompter = openPrompter();
    try {
      const first = await prompter.ask(`Contraseña nueva para "${user}": `);
      const second = await prompter.ask('Repite la contraseña: ');
      process.stdout.write('\n');
      if (!first) fail('No se indicó ninguna contraseña. Pásala con --password o como argumento.');
      if (first !== second) fail('Las contraseñas no coinciden.');
      password = first;
    } finally {
      prompter.close();
    }
  }
  validatePassword(String(password));

  const { salt, hash } = hashPassword(password);
  const prevVersion = cfg && cfg.auth && Number.isInteger(cfg.auth.sessionVersion) ? cfg.auth.sessionVersion : 0;
  const auth = {
    user,
    salt,
    hash,
    davVerifier: makeDavVerifier(hash, user, password),
    sessionVersion: cfg && cfg.auth ? prevVersion + 1 : 1,
  };

  let created = false;
  if (cfg) {
    cfg.auth = auth;
    if (!cfg.sessionSecret) cfg.sessionSecret = randomBytes(32).toString('hex');
  } else {
    cfg = buildFreshConfig(auth);
    created = true;
  }

  writeConfig(configPath, cfg);

  console.log('');
  if (created) {
    console.log(`No existía ${configPath}; se creó una configuración nueva allí.`);
    console.log('Si tu servidor ya tenía otra configuración (mira la línea "Datos:" en los logs),');
    console.log('repítelo con --data-dir apuntando a esa carpeta.');
  }
  console.log(`Credenciales del panel actualizadas en ${configPath}`);
  console.log(`  Usuario: ${user}`);
  if (generated) {
    console.log(`  Contraseña generada: ${password}`);
    console.log('  Anótala: no se guarda en claro y no se volverá a mostrar.');
  } else {
    console.log('  Contraseña: la indicada (no se muestra).');
  }
  console.log('');
  console.log('Reinicia el servicio (Reiniciar) para aplicar el cambio.');
  console.log('Las sesiones abiertas del panel y las contraseñas antiguas dejarán de valer.');
  console.log('');
}

main().catch((err) => fail(err && err.message ? err.message : String(err)));
