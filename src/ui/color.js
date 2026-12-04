/**
 * Truecolor (24-bit RGB) + automatic 256-color fallback ANSI color helpers.
 */

const { getTheme } = require('./themes');

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  italic: '\x1b[3m',
  underline: '\x1b[4m',

  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',

  brightBlack: '\x1b[90m',
  brightRed: '\x1b[91m',
  brightGreen: '\x1b[92m',
  brightYellow: '\x1b[93m',
  brightBlue: '\x1b[94m',
  brightMagenta: '\x1b[95m',
  brightCyan: '\x1b[96m',
  brightWhite: '\x1b[97m',

  bgBlue: '\x1b[44m',
  bgCyan: '\x1b[46m',
  bgMagenta: '\x1b[45m',
  bgRed: '\x1b[41m',
};

function rgbTo256(r, g, b) {
  if (r === g && g === b) {
    if (r < 8) return 16;
    if (r > 248) return 231;
    return Math.round(((r - 8) / 247) * 24) + 232;
  }
  const ri = Math.round((r / 255) * 5);
  const gi = Math.round((g / 255) * 5);
  const bi = Math.round((b / 255) * 5);
  return 16 + 36 * ri + 6 * gi + bi;
}

function fgRgb(r, g, b, useTruecolor = true) {
  if (!useTruecolor) {
    return `\x1b[38;5;${rgbTo256(r, g, b)}m`;
  }
  return `\x1b[38;2;${r};${g};${b}m`;
}

function bgRgb(r, g, b, useTruecolor = true) {
  if (!useTruecolor) {
    return `\x1b[48;5;${rgbTo256(r, g, b)}m`;
  }
  return `\x1b[48;2;${r};${g};${b}m`;
}

function fg256(code) {
  return `\x1b[38;5;${code}m`;
}

function colorize(text, ...codes) {
  if (!codes.length) return String(text);
  return `${codes.join('')}${text}${ANSI.reset}`;
}

/**
 * Apply a horizontal 24-bit gradient (or 256-color fallback) across visible chars.
 */
function gradient(text, fromRgb, toRgb, { bold = false, useTruecolor = true } = {}) {
  const chars = [...String(text)];
  const len = chars.length;
  if (len === 0) return '';
  if (len === 1) {
    return `${bold ? ANSI.bold : ''}${fgRgb(fromRgb[0], fromRgb[1], fromRgb[2], useTruecolor)}${chars[0]}${ANSI.reset}`;
  }

  let out = bold ? ANSI.bold : '';
  for (let i = 0; i < len; i += 1) {
    const ch = chars[i];
    if (ch === ' ' || ch === '\t') {
      out += ch;
      continue;
    }
    const t = i / (len - 1);
    const r = Math.round(fromRgb[0] + (toRgb[0] - fromRgb[0]) * t);
    const g = Math.round(fromRgb[1] + (toRgb[1] - fromRgb[1]) * t);
    const b = Math.round(fromRgb[2] + (toRgb[2] - fromRgb[2]) * t);
    out += `${fgRgb(r, g, b, useTruecolor)}${ch}`;
  }
  return `${out}${ANSI.reset}`;
}

function roleColor(themeName, role, useTruecolor = true) {
  const theme = getTheme(themeName);
  if (useTruecolor && theme.rgb[role]) {
    const [r, g, b] = theme.rgb[role];
    return fgRgb(r, g, b, true);
  }
  if (theme.c256[role] !== undefined) {
    return fg256(theme.c256[role]);
  }
  return ANSI.white;
}

/**
 * Detect whether the request/environment prefers Truecolor or 256-color fallback.
 */
function detectTruecolor(req) {
  if (req && req.query && req.query.color) {
    const c = String(req.query.color).toLowerCase();
    if (c === '256' || c === '8bit') return false;
    if (c === 'truecolor' || c === '24bit') return true;
  }
  if (req && req.get) {
    const colorTerm = (req.get('x-colorterm') || '').toLowerCase();
    const term = (req.get('x-term') || '').toLowerCase();
    if (term === 'xterm' || term === 'vt100' || term === 'xterm-256color') return false;
    if (colorTerm.includes('truecolor') || colorTerm.includes('24bit')) return true;
  }
  // Most modern terminals (Windows Terminal, iTerm2, GNOME Terminal, xterm, Kitty, WezTerm)
  // render 24-bit ANSI sequences cleanly; server defaults to truecolor unless downgraded.
  const envColorTerm = (process.env.COLORTERM || '').toLowerCase();
  const envTerm = (process.env.TERM || '').toLowerCase();
  if (envTerm === 'vt100' || envTerm === 'linux') return false;
  if (envColorTerm && !envColorTerm.includes('truecolor') && !envColorTerm.includes('24bit')) {
    return false;
  }
  return true;
}

module.exports = {
  ANSI,
  rgbTo256,
  fgRgb,
  bgRgb,
  fg256,
  colorize,
  gradient,
  roleColor,
  detectTruecolor,
};
