/**
 * Strict 80-column UTF-8 layout helpers:
 * stripAnsi, visibleLength, padRight, padLeft, center, spread,
 * truncateVisible, wrap, box, table, bar, sparkline, navBar, broadcastBanner.
 */

const { ANSI, colorize, roleColor } = require('./color');

const MAX_COLS = 80;

// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\x1b\[[0-9;?]*[A-Za-z]/g;

function stripAnsi(str) {
  return String(str).replace(ANSI_REGEX, '');
}

function visibleLength(str) {
  return [...stripAnsi(str)].length;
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

function spread(left, right, width = 76) {
  const gap = Math.max(1, width - visibleLength(left) - visibleLength(right));
  return `${left}${' '.repeat(gap)}${right}`;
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

function box(lines, { width = MAX_COLS, title = '', borderColor = ANSI.cyan, titleColor = ANSI.bold + ANSI.brightCyan } = {}) {
  const innerWidth = Math.min(width, MAX_COLS) - 4;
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

function bar(ratio, width = 20, fillColor = ANSI.brightGreen) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const exact = clamped * width;
  const full = Math.floor(exact);
  const rem = exact - full;
  let mid = '';
  if (full < width && rem >= 0.5) {
    mid = '▓';
  } else if (full < width && rem >= 0.2) {
    mid = '▒';
  }
  const empty = Math.max(0, width - full - (mid ? 1 : 0));
  return (
    colorize('█'.repeat(full) + mid, fillColor) +
    colorize('░'.repeat(empty), ANSI.brightBlack)
  );
}

function sparkline(values, color = ANSI.brightCyan) {
  const ticks = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
  if (!values || !values.length) return '';
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(1, max - min);
  const glyphs = values
    .map((v) => {
      const idx = Math.min(ticks.length - 1, Math.max(0, Math.round(((v - min) / span) * (ticks.length - 1))));
      return ticks[idx];
    })
    .join('');
  return colorize(glyphs, color);
}

function navBar(currentPath = '/', nextPath = '/quiz', hint = '') {
  const sep = colorize('  |  ', ANSI.brightBlack);
  const back = currentPath === '/' ? colorize('● /', ANSI.bold + ANSI.brightYellow) : colorize('← /', ANSI.brightCyan);
  const next = colorize(`next: ${nextPath}`, ANSI.brightGreen);
  const help = colorize('help: /help', ANSI.white);
  const leftNav = `${back}${sep}${next}${sep}${help}`;
  const rightTag = colorize(`[${currentPath}]`, ANSI.dim);

  const lines = [
    colorize('─'.repeat(MAX_COLS), ANSI.brightBlack),
    spread(leftNav, rightTag, MAX_COLS),
  ];
  if (hint) {
    lines.push(colorize('Astuce : ', ANSI.dim) + colorize(truncateVisible(hint, MAX_COLS - 9), ANSI.brightGreen));
  }
  return lines.join('\n');
}

function broadcastBanner(broadcast, { themeName = 'cyber', useTruecolor = true } = {}) {
  if (!broadcast || !broadcast.message) return '';
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const sec = roleColor(themeName, 'secondary', useTruecolor);
  const lines = wrapText(broadcast.message, 62);
  const formatted = lines.map((l, idx) =>
    idx === 0
      ? `${colorize('[ANNONCE]', ANSI.bold + accent)} ${colorize(l, ANSI.bold + ANSI.brightWhite)}`
      : `          ${colorize(l, ANSI.brightWhite)}`
  );
  return box(formatted, {
    title: 'DIFFUSION EN DIRECT',
    borderColor: sec,
    titleColor: ANSI.bold + accent,
  });
}

module.exports = {
  MAX_COLS,
  stripAnsi,
  visibleLength,
  padRight,
  padLeft,
  center,
  spread,
  truncateVisible,
  wrapText,
  wrap: wrapText,
  box,
  table,
  bar,
  progressBar: bar,
  sparkline,
  navBar,
  footerNav: navBar,
  broadcastBanner,
};
