/**
 * Cohesive color palettes for both 24-bit Truecolor (and 256-color fallback)
 * in the terminal, plus matching CSS variables for the Web UI.
 */

const THEMES = {
  cyber: {
    name: 'cyber',
    label: 'Cyber Niort (Neon Cyan & Magenta)',
    logoFrom: [56, 189, 248],
    logoTo: [192, 132, 252],
    titleFrom: [34, 211, 238],
    titleTo: [52, 211, 153],
    rgb: {
      primary: [56, 189, 248],
      secondary: [192, 132, 252],
      accent: [250, 204, 21],
      success: [52, 211, 153],
      danger: [251, 113, 133],
      muted: [148, 163, 184],
      border: [56, 189, 248],
    },
    c256: {
      primary: 39,
      secondary: 177,
      accent: 220,
      success: 49,
      danger: 204,
      muted: 245,
      border: 39,
    },
    web: {
      cyan: '#38bdf8',
      emerald: '#34d399',
      amber: '#fbbf24',
      violet: '#c084fc',
      bgAccent1: 'rgba(56, 189, 248, 0.14)',
      bgAccent2: 'rgba(192, 132, 252, 0.12)',
    },
  },
  emerald: {
    name: 'emerald',
    label: 'Sobriété Émeraude (Green & Teal)',
    logoFrom: [52, 211, 153],
    logoTo: [45, 212, 191],
    titleFrom: [110, 231, 183],
    titleTo: [56, 189, 248],
    rgb: {
      primary: [52, 211, 153],
      secondary: [45, 212, 191],
      accent: [253, 224, 71],
      success: [74, 222, 128],
      danger: [251, 113, 133],
      muted: [148, 163, 184],
      border: [45, 212, 191],
    },
    c256: {
      primary: 49,
      secondary: 44,
      accent: 227,
      success: 84,
      danger: 204,
      muted: 245,
      border: 44,
    },
    web: {
      cyan: '#2dd4bf',
      emerald: '#34d399',
      amber: '#fde047',
      violet: '#6ee7b7',
      bgAccent1: 'rgba(52, 211, 153, 0.16)',
      bgAccent2: 'rgba(45, 212, 191, 0.12)',
    },
  },
  amber: {
    name: 'amber',
    label: 'Phosphore Ambre (Retro VT100)',
    logoFrom: [251, 191, 36],
    logoTo: [249, 115, 22],
    titleFrom: [253, 224, 71],
    titleTo: [251, 146, 60],
    rgb: {
      primary: [251, 191, 36],
      secondary: [251, 146, 60],
      accent: [254, 240, 138],
      success: [163, 230, 53],
      danger: [248, 113, 113],
      muted: [168, 162, 158],
      border: [245, 158, 11],
    },
    c256: {
      primary: 214,
      secondary: 208,
      accent: 228,
      success: 149,
      danger: 203,
      muted: 245,
      border: 214,
    },
    web: {
      cyan: '#fbbf24',
      emerald: '#a3e635',
      amber: '#fb923c',
      violet: '#fde047',
      bgAccent1: 'rgba(251, 191, 36, 0.14)',
      bgAccent2: 'rgba(249, 115, 22, 0.12)',
    },
  },
  rose: {
    name: 'rose',
    label: 'Demoscene Synthwave (Rose & Violet)',
    logoFrom: [244, 114, 182],
    logoTo: [139, 92, 246],
    titleFrom: [251, 113, 133],
    titleTo: [167, 139, 250],
    rgb: {
      primary: [244, 114, 182],
      secondary: [167, 139, 250],
      accent: [56, 189, 248],
      success: [52, 211, 153],
      danger: [244, 63, 94],
      muted: [148, 163, 184],
      border: [244, 114, 182],
    },
    c256: {
      primary: 205,
      secondary: 141,
      accent: 39,
      success: 49,
      danger: 197,
      muted: 245,
      border: 205,
    },
    web: {
      cyan: '#f472b6',
      emerald: '#34d399',
      amber: '#38bdf8',
      violet: '#a78bfa',
      bgAccent1: 'rgba(244, 114, 182, 0.15)',
      bgAccent2: 'rgba(139, 92, 246, 0.14)',
    },
  },
};

function getTheme(name) {
  const key = String(name || '').toLowerCase().trim();
  return THEMES[key] || THEMES.cyber;
}

function listThemeNames() {
  return Object.keys(THEMES);
}

module.exports = {
  THEMES,
  getTheme,
  listThemeNames,
};
