const { detectTruecolor, broadcastBanner } = require('../ui');
const state = require('../store/state');

/**
 * Content negotiation middleware that distinguishes terminal/CLI clients
 * (such as curl, wget, HTTPie, scripts) from standard web browsers.
 *
 * Detection rules:
 *  1. Optional explicit query override (?format=terminal | ?format=html).
 *  2. Known CLI/non-browser User-Agent strings -> terminal.
 *  3. Missing or non-HTML Accept header (curl sends wildcard accept without "text/html") -> terminal.
 *  4. Otherwise (browser sending text/html) -> HTML web app.
 */

const TERMINAL_UA_PATTERNS = [
  'curl',
  'wget',
  'httpie',
  'python-requests',
  'python-urllib',
  'aiohttp',
  'httpx',
  'go-http-client',
  'node-fetch',
  'undici',
  'axios',
  'got/',
  'libwww-perl',
  'powershell',
  'invoke-webrequest',
  'lynx',
  'w3m',
  'elinks',
  'fetch/',
];

function isTerminalClient(req) {
  const format = (req.query.format || '').toString().toLowerCase();
  if (format === 'terminal' || format === 'text') return true;
  if (format === 'html' || format === 'web') return false;

  const ua = (req.get('user-agent') || '').toLowerCase();
  const accept = (req.get('accept') || '').toLowerCase();

  // Empty User-Agent or explicit CLI tool -> terminal
  if (!ua || TERMINAL_UA_PATTERNS.some((pattern) => ua.includes(pattern))) {
    return true;
  }

  // Browser navigation requests always include text/html in Accept.
  // curl defaults to "*/*" and never sends text/html.
  if (!accept.includes('text/html')) {
    return true;
  }

  return false;
}

function clientDetector(req, res, next) {
  req.isTerminal = isTerminalClient(req);
  req.useTruecolor = detectTruecolor(req);
  res.setHeader('Vary', 'Accept, User-Agent');

  /**
   * Helper to send a terminal response with the mandatory Content-Type
   * and an active broadcast banner at the top when present.
   */
  res.sendTerminal = (body, statusCode = 200) => {
    res.status(statusCode);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    const activeBroadcast = state.getActiveBroadcast();
    let payload = body;
    if (activeBroadcast) {
      const banner = broadcastBanner(activeBroadcast, {
        themeName: state.getThemeName(),
        useTruecolor: req.useTruecolor,
      });
      if (banner) {
        payload = `${banner}\n\n${body}`;
      }
    }
    res.send(payload);
  };

  next();
}

module.exports = {
  clientDetector,
  isTerminalClient,
};
