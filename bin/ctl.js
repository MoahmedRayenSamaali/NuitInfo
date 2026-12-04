#!/usr/bin/env node
/**
 * Control Terminal (./bin/ctl) for Niort Terminal 2026.
 * Controls the running server remotely via /api/ctl/* and watches live SSE events.
 */

const http = require('http');
const https = require('https');
const readline = require('readline');

const BASE_URL = (process.env.CTL_URL || 'http://localhost:3000').replace(/\/+$/, '');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'niort2026';

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  brightCyan: '\x1b[96m',
  green: '\x1b[92m',
  yellow: '\x1b[93m',
  magenta: '\x1b[95m',
  red: '\x1b[91m',
  white: '\x1b[97m',
};

const COMMANDS = ['status', 'list', 'set', 'reset', 'broadcast', 'theme', 'watch', 'help', 'exit'];
const THEMES = ['cyber', 'emerald', 'amber', 'rose'];
const SET_KEYS = ['theme', 'motd', 'quizBonus'];

function printHelp() {
  console.log(`
${C.bold}${C.brightCyan}NIORT CONTROL TERMINAL (./bin/ctl)${C.reset}
Contrôle à distance du serveur Web + Terminal via ${C.white}${BASE_URL}${C.reset}

${C.bold}${C.yellow}USAGE :${C.reset}
  ./bin/ctl                  Ouvre le terminal interactif (REPL + historique + Tab)
  ./bin/ctl <commande>       Exécute une commande unique et quitte
  ./bin/ctl --help           Affiche cette aide

${C.bold}${C.yellow}COMMANDES :${C.reset}
  ${C.green}status${C.reset}                     Affiche l'état du serveur, thème, votes et uptime
  ${C.green}list${C.reset}                       Liste réglages, questions, sondage et classement
  ${C.green}set <key> <value>${C.reset}          Modifie un réglage (theme, motd, quizBonus)
  ${C.green}theme <name>${C.reset}               Bascule la palette Web + Terminal (cyber|emerald|amber|rose)
  ${C.green}broadcast "<message>"${C.reset}      Diffuse une bannière live (30s) sur Web + curl
  ${C.green}watch${C.reset}                      Flux temps réel des événements (SSE /api/events)
  ${C.green}reset${C.reset}                      Réinitialise l'état partagé aux valeurs par défaut

${C.bold}${C.yellow}VARIABLES D'ENVIRONNEMENT :${C.reset}
  ADMIN_TOKEN                Jeton admin (défaut: niort2026)
  CTL_URL                    URL cible (défaut: http://localhost:3000)

${C.bold}${C.yellow}EXEMPLES :${C.reset}
  node bin/ctl.js status
  node bin/ctl.js theme amber
  node bin/ctl.js broadcast "Finale dans 10 minutes !"
  node bin/ctl.js set quizBonus 150
  node bin/ctl.js watch
`);
}

function apiRequest(method, endpoint, body = null) {
  return new Promise((resolve, reject) => {
    const target = new URL(`${BASE_URL}${endpoint}`);
    const transport = target.protocol === 'https:' ? https : http;
    const payload = body ? JSON.stringify(body) : null;

    const req = transport.request(
      target,
      {
        method,
        headers: {
          'X-Admin-Token': ADMIN_TOKEN,
          Accept: 'application/json',
          ...(payload
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
              }
            : {}),
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          try {
            resolve({ status: res.statusCode, data: JSON.parse(text) });
          } catch {
            resolve({ status: res.statusCode, data: { ok: false, error: text } });
          }
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function parseLineArgs(line) {
  const tokens = [];
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match;
  while ((match = regex.exec(line)) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3]);
  }
  return tokens;
}

function watchEvents() {
  return new Promise((resolve) => {
    const target = new URL(`${BASE_URL}/api/events`);
    const transport = target.protocol === 'https:' ? https : http;
    console.log(`${C.brightCyan}● Écoute SSE sur ${BASE_URL}/api/events (Ctrl+C ou Entrée pour quitter)${C.reset}`);

    let closed = false;
    const req = transport.get(target, { headers: { Accept: 'text/event-stream' } }, (res) => {
      let buffer = '';
      res.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';
        for (const frame of parts) {
          const dataLine = frame
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          try {
            const ev = JSON.parse(dataLine.slice(6));
            console.log(
              `${C.dim}${ev.time || '--:--'}${C.reset} ${C.bold}${C.green}[${(ev.type || 'event').toUpperCase()}]${C.reset} ${JSON.stringify(ev.detail || {})}`
            );
          } catch {
            // Ignore malformed SSE event
          }
        }
      });
      res.on('end', () => {
        if (!closed) resolve();
      });
    });

    req.on('error', (err) => {
      console.error(`${C.red}Erreur SSE : ${err.message}${C.reset}`);
      resolve();
    });

    const onKey = () => {
      closed = true;
      req.destroy();
      process.stdin.off('data', onKey);
      resolve();
    };
    if (process.stdin.isTTY) {
      process.stdin.resume();
      process.stdin.once('data', onKey);
    }
  });
}

async function runCommand(args) {
  const [cmd, ...rest] = args;
  if (!cmd) return true;

  if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
    printHelp();
    return true;
  }

  if (cmd === 'exit' || cmd === 'quit') {
    return false;
  }

  if (cmd === 'watch') {
    await watchEvents();
    return true;
  }

  let res;
  if (cmd === 'status') {
    res = await apiRequest('GET', '/api/ctl/status');
    if (res.data.ok) {
      const s = res.data.stats;
      console.log(`${C.bold}${C.brightCyan}STATUS${C.reset} uptime=${res.data.uptimeSeconds}s theme=${C.yellow}${res.data.theme}${C.reset} votes=${s.totalVotes} accuracy=${s.accuracy}% cli=${s.metrics.terminalRequests} web=${s.metrics.webRequests}`);
      if (res.data.broadcast) {
        console.log(`${C.magenta}BROADCAST ACTIF:${C.reset} ${res.data.broadcast.message}`);
      }
      return true;
    }
  } else if (cmd === 'list') {
    res = await apiRequest('GET', '/api/ctl/list');
    if (res.data.ok) {
      console.log(`${C.bold}${C.yellow}SETTINGS:${C.reset}`, res.data.settings);
      console.log(`${C.bold}${C.yellow}POLL:${C.reset}`, res.data.poll);
      console.log(`${C.bold}${C.yellow}TOP 5:${C.reset}`, res.data.leaderboard.slice(0, 5));
      return true;
    }
  } else if (cmd === 'set') {
    const [key, ...valParts] = rest;
    res = await apiRequest('POST', '/api/ctl/set', { key, value: valParts.join(' ') });
  } else if (cmd === 'theme') {
    res = await apiRequest('POST', '/api/ctl/theme', { theme: rest[0] || '' });
  } else if (cmd === 'broadcast') {
    res = await apiRequest('POST', '/api/ctl/broadcast', { message: rest.join(' '), ttl: 30 });
  } else if (cmd === 'reset') {
    res = await apiRequest('POST', '/api/ctl/reset', {});
  } else {
    console.error(`${C.red}Commande inconnue : ${cmd}${C.reset} (tapez "help")`);
    return true;
  }

  if (res && res.data && res.data.ok) {
    console.log(`${C.green}✓ OK${C.reset}`, JSON.stringify(res.data));
  } else {
    const errMsg = res && res.data ? res.data.error : 'Erreur réseau';
    console.error(`${C.red}✗ (${res ? res.status : 'ERR'}) ${errMsg}${C.reset}`);
  }
  return true;
}

function completer(line) {
  const parts = line.split(/\s+/);
  if (parts.length <= 1) {
    const hits = COMMANDS.filter((c) => c.startsWith(parts[0]));
    return [hits.length ? hits : COMMANDS, parts[0]];
  }
  if (parts[0] === 'theme') {
    const hits = THEMES.filter((t) => t.startsWith(parts[1]));
    return [hits.length ? hits : THEMES, parts[1]];
  }
  if (parts[0] === 'set' && parts.length === 2) {
    const hits = SET_KEYS.filter((k) => k.startsWith(parts[1]));
    return [hits.length ? hits : SET_KEYS, parts[1]];
  }
  return [[], line];
}

async function startRepl() {
  console.log(`${C.bold}${C.brightCyan}Niort Control Terminal${C.reset} (${C.dim}${BASE_URL}${C.reset}) — tapez ${C.yellow}help${C.reset} ou ${C.yellow}exit${C.reset}`);
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `${C.bold}${C.brightCyan}niort-ctl${C.reset}${C.magenta}>${C.reset} `,
    completer,
    historySize: 100,
  });

  rl.prompt();
  for await (const line of rl) {
    const trimmed = line.trim();
    if (trimmed) {
      try {
        const keepGoing = await runCommand(parseLineArgs(trimmed));
        if (!keepGoing) break;
      } catch (err) {
        console.error(`${C.red}Erreur : ${err.message}${C.reset}`);
      }
    }
    rl.prompt();
  }
  rl.close();
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) {
    printHelp();
    return;
  }
  if (argv.length > 0) {
    try {
      await runCommand(argv);
    } catch (err) {
      console.error(`${C.red}Erreur : ${err.message}${C.reset}`);
      process.exitCode = 1;
    }
    return;
  }
  await startRepl();
}

main();
