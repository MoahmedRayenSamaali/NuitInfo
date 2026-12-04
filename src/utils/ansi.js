/**
 * ANSI color codes and strict 80-column UTF-8 terminal layout helpers.
 */

const MAX_COLS = 80;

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
};

// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\x1b\[[0-9;]*m/g;

function stripAnsi(str) {
  return String(str).replace(ANSI_REGEX, '');
}

function visibleLength(str) {
  return [...stripAnsi(str)].length;
}

function colorize(text, ...codes) {
  if (!codes.length) return String(text);
  return `${codes.join('')}${text}${ANSI.reset}`;
}

function padRight(str, width) {
  const len = visibleLength(str);
  if (len >= width) return str;
  return str + ' '.repeat(width - len);
}

function padLeft(str, width) {
  const len = visibleLength(str);
  if (len >= width) return str;
  return ' '.repeat(width - len) + str;
}

function center(str, width = MAX_COLS) {
  const len = visibleLength(str);
  if (len >= width) return str;
  const left = Math.floor((width - len) / 2);
  const right = width - len - left;
  return ' '.repeat(left) + str + ' '.repeat(right);
}

function truncateVisible(str, maxLen) {
  const plain = stripAnsi(str);
  const chars = [...plain];
  if (chars.length <= maxLen) return str;
  if (maxLen <= 1) return chars.slice(0, maxLen).join('');
  return `${chars.slice(0, maxLen - 1).join('')}…`;
}

function wrapText(text, width = 76) {
  const paragraphs = String(text).split('\n');
  const lines = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }

    let current = '';
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (visibleLength(current) + 1 + visibleLength(word) <= width) {
        current += ` ${word}`;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

/**
 * Draw a UTF-8 box guaranteed to fit within `width` (<= 80) columns.
 */
function box(lines, { width = MAX_COLS, title = '', borderColor = ANSI.cyan, titleColor = ANSI.bold + ANSI.brightCyan } = {}) {
  const innerWidth = Math.min(width, MAX_COLS) - 4; // "| " + content + " |"
  const totalWidth = innerWidth + 4;

  let topBorder;
  if (title) {
    const cleanTitle = ` ${title} `;
    const titleLen = visibleLength(cleanTitle);
    const dashCount = Math.max(2, totalWidth - 2 - titleLen - 2);
    topBorder =
      colorize('╭──', borderColor) +
      colorize(cleanTitle, titleColor) +
      colorize('─'.repeat(dashCount) + '╮', borderColor);
  } else {
    topBorder = colorize(`╭${'─'.repeat(totalWidth - 2)}╮`, borderColor);
  }

  const bottomBorder = colorize(`╰${'─'.repeat(totalWidth - 2)}╯`, borderColor);

  const body = lines.map((line) => {
    const safeLine = visibleLength(line) > innerWidth ? truncateVisible(line, innerWidth) : line;
    return `${colorize('│', borderColor)} ${padRight(safeLine, innerWidth)} ${colorize('│', borderColor)}`;
  });

  return [topBorder, ...body, bottomBorder].join('\n');
}

/**
 * Render an aligned UTF-8 table within 80 columns.
 * columns: [{ header, width, align?: 'left'|'right', color?: string }]
 */
function table(columns, rows, { borderColor = ANSI.brightBlack, headerColor = ANSI.bold + ANSI.brightYellow } = {}) {
  const buildRule = (left, mid, right) => {
    const segs = columns.map((col) => '─'.repeat(col.width + 2));
    return colorize(left + segs.join(mid) + right, borderColor);
  };

  const formatRow = (cells, isHeader = false) => {
    const formatted = columns.map((col, idx) => {
      const raw = cells[idx] ?? '';
      const safe = visibleLength(raw) > col.width ? truncateVisible(raw, col.width) : raw;
      const styled = isHeader
        ? colorize(safe, headerColor)
        : col.color
          ? colorize(safe, col.color)
          : safe;
      const aligned = col.align === 'right' ? padLeft(styled, col.width) : padRight(styled, col.width);
      return ` ${aligned} `;
    });
    return colorize('│', borderColor) + formatted.join(colorize('│', borderColor)) + colorize('│', borderColor);
  };

  const out = [
    buildRule('┌', '┬', '┐'),
    formatRow(columns.map((c) => c.header), true),
    buildRule('├', '┼', '┤'),
    ...rows.map((r) => formatRow(r, false)),
    buildRule('└', '┴', '┘'),
  ];

  return out.join('\n');
}

/**
 * Render an ANSI progress bar.
 */
function progressBar(ratio, width = 20, fillColor = ANSI.brightGreen) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * width);
  const empty = width - filled;
  return (
    colorize('█'.repeat(filled), fillColor) +
    colorize('░'.repeat(empty), ANSI.brightBlack)
  );
}

function footerNav(currentPath = '/') {
  const nav = [
    colorize('─'.repeat(MAX_COLS), ANSI.brightBlack),
    colorize('Routes: ', ANSI.bold + ANSI.cyan) +
      ['/ ', '/quiz', '/stats', '/classement', '/info', '/intro']
        .map((p) => (p.trim() === currentPath ? colorize(`[${p.trim()}]`, ANSI.bold + ANSI.brightYellow) : colorize(p.trim(), ANSI.white)))
        .join(colorize(' │ ', ANSI.brightBlack)),
    colorize('Astuce: ', ANSI.dim) + colorize('curl -sL --max-time 10 <URL>/quiz/1', ANSI.brightGreen),
  ];
  return nav.join('\n');
}

module.exports = {
  MAX_COLS,
  ANSI,
  stripAnsi,
  visibleLength,
  colorize,
  padRight,
  padLeft,
  center,
  truncateVisible,
  wrapText,
  box,
  table,
  progressBar,
  footerNav,
};
