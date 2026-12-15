/* =========================================================
   Chromelle — Etapa 4.5
   Utilidades + generadores (con cantidad configurable)
   + render + Aleatorio + copiado.
   La exportación de paletas completas llega en Etapa 5.
   ========================================================= */

'use strict';

/* ---------- Utilidades de color ---------- */

function normalizeHsl(h, s, l) {
  let hue = Number.isFinite(h) ? h % 360 : 0;
  if (hue < 0) hue += 360;

  const sat = clamp(Number.isFinite(s) ? s : 0, 0, 100);
  const light = clamp(Number.isFinite(l) ? l : 0, 0, 100);

  return { h: hue, s: sat, l: light };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex) {
  if (typeof hex !== 'string') {
    throw new Error('hexToRgb: se esperaba string');
  }

  let clean = hex.trim().replace(/^#/, '');

  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }

  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`hexToRgb: HEX inválido "${hex}"`);
  }

  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 0xff,
    g: (num >> 8) & 0xff,
    b: num & 0xff,
  };
}

function rgbToHex(r, g, b) {
  const toHex = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsl(r, g, b) {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));

    switch (max) {
      case rn:
        h = ((gn - bn) / delta) % 6;
        break;
      case gn:
        h = (bn - rn) / delta + 2;
        break;
      default:
        h = (rn - gn) / delta + 4;
    }

    h *= 60;
    if (h < 0) h += 360;
  }

  return normalizeHsl(h, s * 100, l * 100);
}

function hslToRgb(h, s, l) {
  const { h: hue, s: sat, l: light } = normalizeHsl(h, s, l);

  const sn = sat / 100;
  const ln = light / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1, g1, b1;

  if (hue < 60)       [r1, g1, b1] = [c, x, 0];
  else if (hue < 120) [r1, g1, b1] = [x, c, 0];
  else if (hue < 180) [r1, g1, b1] = [0, c, x];
  else if (hue < 240) [r1, g1, b1] = [0, x, c];
  else if (hue < 300) [r1, g1, b1] = [x, 0, c];
  else                [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

function hslToHex(h, s, l) {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

function formatHsl(h, s, l) {
  const n = normalizeHsl(h, s, l);
  return `hsl(${Math.round(n.h)}, ${Math.round(n.s)}%, ${Math.round(n.l)}%)`;
}

/* ---------- Helpers de paletas ---------- */

function makeColor(h, s, l) {
  const hsl = normalizeHsl(h, s, l);
  return {
    hsl,
    hex: hslToHex(hsl.h, hsl.s, hsl.l),
    hslCss: formatHsl(hsl.h, hsl.s, hsl.l),
  };
}

function spreadLightness(baseL, count) {
  const steps = count - 1;
  const minL = 10;
  const maxL = 92;
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = steps === 0 ? 0.5 : i / steps;
    out.push(minL + (maxL - minL) * t);
  }
  out.sort((a, b) => Math.abs(a - baseL) - Math.abs(b - baseL));
  return out.sort((a, b) => a - b);
}

/**
 * Reparte `total` elementos entre `buckets` de forma equilibrada
 * (los primeros reciben uno extra si no es divisible).
 * Ej: distribute(5, 3) → [2, 2, 1]; distribute(4, 3) → [2, 1, 1].
 */
function distribute(total, buckets) {
  const base = Math.floor(total / buckets);
  const extra = total % buckets;
  return Array.from({ length: buckets }, (_, i) => base + (i < extra ? 1 : 0));
}

/**
 * Devuelve `n` luminosidades alrededor de la base (oscuras → claras)
 * según cuántas variantes necesitemos en un mismo tono.
 */
function variationsForTone(baseL, n) {
  if (n <= 1) return [baseL];
  if (n === 2) return [clamp(baseL - 18, 12, 88), clamp(baseL + 18, 12, 92)];
  // n >= 3: oscuro, medio, claro (y si hiciera falta más, se interpolan)
  const dark = clamp(baseL - 20, 10, 85);
  const mid  = clamp(baseL, 12, 88);
  const light = clamp(baseL + 20, 15, 92);
  const base = [dark, mid, light];
  if (n === 3) return base;
  // fallback: repartir uniformemente entre dark y light
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    out.push(dark + (light - dark) * t);
  }
  return out;
}

/* ---------- Generadores (paramétricos por count) ---------- */

function generateMonochromatic(baseHsl, count = 5) {
  const { h, s, l } = normalizeHsl(baseHsl.h, baseHsl.s, baseHsl.l);
  const lights = spreadLightness(l, count);

  // Factor de saturación simétrico: extremos pierden un poco de S.
  const satFactors = lights.map((_, i) => {
    if (count === 1) return 1;
    const t = i / (count - 1);          // 0..1
    const dist = Math.abs(t - 0.5) * 2; // 0 en el centro, 1 en los extremos
    return 1 - dist * 0.25;             // 1 → 0.75
  });

  const baseS = s === 0 ? 0 : clamp(s, 25, 95);

  return lights.map((light, i) => {
    const sat = clamp(baseS * satFactors[i], 0, 100);
    return makeColor(h, sat, light);
  });
}

function generateTriadic(baseHsl, count = 5) {
  const { h, s, l } = normalizeHsl(baseHsl.h, baseHsl.s, baseHsl.l);
  const hues = [h, (h + 120) % 360, (h + 240) % 360];
  const perTone = distribute(count, 3);

  const result = [];
  hues.forEach((hue, i) => {
    const variants = variationsForTone(l, perTone[i]);
    variants.forEach((light) => {
      result.push(makeColor(hue, s, light));
    });
  });
  return result;
}

function generateComplementary(baseHsl, count = 5) {
  const { h, s, l } = normalizeHsl(baseHsl.h, baseHsl.s, baseHsl.l);
  const hues = [h, (h + 180) % 360];
  const perTone = distribute(count, 2);

  const result = [];
  hues.forEach((hue, i) => {
    const variants = variationsForTone(l, perTone[i]);
    variants.forEach((light) => {
      result.push(makeColor(hue, s, light));
    });
  });
  return result;
}

function buildPalettes(baseHsl, count = 5) {
  return {
    mono: generateMonochromatic(baseHsl, count),
    triadic: generateTriadic(baseHsl, count),
    complementary: generateComplementary(baseHsl, count),
  };
}

/* ---------- Contraste de texto ---------- */

function getContrastTextColor(hsl) {
  const { r, g, b } = hslToRgb(hsl.h, hsl.s, hsl.l);

  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const L = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return L > 0.4 ? '#111111' : '#FFFFFF';
}

/* ---------- Toast ---------- */

let toastTimer = null;

function showToast(message, isError = false) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.toggle('toast--error', isError);
  toast.classList.add('is-visible');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 1800);
}

/* ---------- Portapapeles ---------- */

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    return true;
  } catch (err) {
    console.error('[Chromelle] Error al copiar:', err);
    return false;
  }
}

/* ---------- Render ---------- */

function createSwatchElement(color) {
  const el = document.createElement('div');
  el.className = 'swatch';

  const block = document.createElement('div');
  block.className = 'swatch__color';
  block.style.backgroundColor = color.hex;

  const info = document.createElement('div');
  info.className = 'swatch__info';

  const hex = document.createElement('span');
  hex.className = 'swatch__hex';
  hex.textContent = color.hex;
  hex.title = 'Copiar HEX';

  const hsl = document.createElement('span');
  hsl.className = 'swatch__hsl';
  hsl.textContent = color.hslCss;
  hsl.title = 'Copiar HSL';

  hex.addEventListener('click', async () => {
    const ok = await copyToClipboard(color.hex);
    if (ok) {
      flashCopied(hex, '¡HEX copiado!');
    } else {
      showToast('No se pudo copiar', true);
    }
  });

  hsl.addEventListener('click', async () => {
    const ok = await copyToClipboard(color.hslCss);
    if (ok) {
      flashCopied(hsl, '¡HSL copiado!');
    } else {
      showToast('No se pudo copiar', true);
    }
  });

  info.appendChild(hex);
  info.appendChild(hsl);

  el.appendChild(block);
  el.appendChild(info);
  return el;
}

function flashCopied(el, message) {
  el.classList.add('is-copied');
  setTimeout(() => el.classList.remove('is-copied'), 600);
  showToast(message);
}

function renderPalette(containerId, colors) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = '';
  colors.forEach((color) => {
    container.appendChild(createSwatchElement(color));
  });
}

/* ---------- Estado ---------- */

const state = {
  baseHex: null,
  baseHsl: null,
  palettes: null,
  count: 5,
};

function applyAccent(baseHsl) {
  const accentHex = hslToHex(baseHsl.h, baseHsl.s, baseHsl.l);
  const textColor = getContrastTextColor(baseHsl);

  document.documentElement.style.setProperty('--accent', accentHex);

  const btn = document.getElementById('btn-random');
  if (btn) {
    btn.style.backgroundColor = accentHex;
    btn.style.color = textColor;
  }
}

function renderAllPalettes() {
  if (!state.palettes) return;
  renderPalette('palette-mono', state.palettes.mono);
  renderPalette('palette-triadic', state.palettes.triadic);
  renderPalette('palette-complementary', state.palettes.complementary);
}

function setBaseColor(hex) {
  try {
    const baseHsl = hexToHsl(hex);
    const normalizedHex = hslToHex(baseHsl.h, baseHsl.s, baseHsl.l);

    state.baseHex = normalizedHex;
    state.baseHsl = baseHsl;
    state.palettes = buildPalettes(baseHsl, state.count);

    document.getElementById('base-hex').textContent = normalizedHex;
    document.getElementById('base-hsl').textContent = formatHsl(baseHsl.h, baseHsl.s, baseHsl.l);

    applyAccent(baseHsl);
    renderAllPalettes();
  } catch (err) {
    console.error('[Chromelle] Color base inválido:', err);
  }
}

function setCount(count) {
  const n = clamp(parseInt(count, 10) || 5, 3, 5);
  state.count = n;
  if (state.baseHsl) {
    state.palettes = buildPalettes(state.baseHsl, n);
    renderAllPalettes();
  }
}

/* ---------- Random ---------- */

function randomBaseHex() {
  const h = Math.random() * 360;
  const s = 45 + Math.random() * 40; // 45–85
  const l = 35 + Math.random() * 30; // 35–65
  return hslToHex(h, s, l);
}

/* ---------- Init ---------- */

document.addEventListener('DOMContentLoaded', () => {
  const picker = document.getElementById('base-color');
  const btnRandom = document.getElementById('btn-random');
  const btnExportAll = document.getElementById('btn-export-all');
  const countSelect = document.getElementById('shade-count');

  picker.addEventListener('input', (e) => setBaseColor(e.target.value));

  btnRandom.addEventListener('click', () => {
    const hex = randomBaseHex();
    picker.value = hex;
    setBaseColor(hex);
  });

  if (btnExportAll) {
    btnExportAll.addEventListener('click', handleExportAll);
  }

  // Botones por paleta: Copiar paleta + Exportar JSON
  document.querySelectorAll('[data-copy-palette]').forEach((btn) => {
    btn.addEventListener('click', () => handleCopyPalette(btn.dataset.copyPalette));
  });

  document.querySelectorAll('[data-export]').forEach((btn) => {
    btn.addEventListener('click', () => handleExportPalette(btn.dataset.export));
  });

  // Selector de cantidad
  if (countSelect) {
    countSelect.addEventListener('change', (e) => setCount(e.target.value));

    try {
      const saved = localStorage.getItem('chromelle.count');
      if (saved && ['3', '4', '5'].includes(saved)) {
        countSelect.value = saved;
        state.count = parseInt(saved, 10);
      }
    } catch (_) {}

    countSelect.addEventListener('change', (e) => {
      try { localStorage.setItem('chromelle.count', e.target.value); } catch (_) {}
    });
  }

  setBaseColor(picker.value);
});
/* ---------- Exportación (Etapa 5) ---------- */

/**
 * Devuelve las tres paletas como texto plano "HEX, HEX, HEX".
 */
function paletteToText(colors) {
  return colors.map((c) => c.hex).join(', ');
}

/**
 * Construye el objeto JSON exportable de UNA paleta.
 */
function paletteToExportObject(name, colors, baseHex, baseHsl) {
  return {
    palette: name,
    base: {
      hex: baseHex,
      hsl: formatHsl(baseHsl.h, baseHsl.s, baseHsl.l),
    },
    count: colors.length,
    colors: colors.map((c) => ({
      hex: c.hex,
      hsl: c.hslCss,
    })),
  };
}

/**
 * Construye el objeto JSON exportable de TODAS las paletas.
 */
function allPalettesToExportObject() {
  return {
    base: {
      hex: state.baseHex,
      hsl: formatHsl(state.baseHsl.h, state.baseHsl.s, state.baseHsl.l),
    },
    count: state.count,
    palettes: {
      mono: state.palettes.mono.map((c) => ({ hex: c.hex, hsl: c.hslCss })),
      triadic: state.palettes.triadic.map((c) => ({ hex: c.hex, hsl: c.hslCss })),
      complementary: state.palettes.complementary.map((c) => ({ hex: c.hex, hsl: c.hslCss })),
    },
  };
}

/**
 * Descarga un objeto como archivo JSON.
 */
function downloadJson(filename, data) {
  try {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Libera el objeto URL tras un pequeño margen
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    console.error('[Chromelle] Error al exportar JSON:', err);
    showToast('No se pudo exportar el JSON', true);
  }
}

/**
 * Copia como texto la paleta indicada y avisa con toast.
 */
async function handleCopyPalette(paletteKey) {
  if (!state.palettes || !state.palettes[paletteKey]) return;

  const text = paletteToText(state.palettes[paletteKey]);
  const ok = await copyToClipboard(text);
  if (ok) {
    showToast(`Paleta copiada (${state.palettes[paletteKey].length} colores)`);
  } else {
    showToast('No se pudo copiar la paleta', true);
  }
}

/**
 * Exporta como JSON la paleta indicada.
 */
function handleExportPalette(paletteKey) {
  if (!state.palettes || !state.palettes[paletteKey]) return;

  const data = paletteToExportObject(
    paletteKey,
    state.palettes[paletteKey],
    state.baseHex,
    state.baseHsl
  );
  const filename = `chromelle-${paletteKey}-${state.baseHex.replace('#', '')}.json`;
  downloadJson(filename, data);
}

/**
 * Exporta todas las paletas en un solo JSON.
 */
function handleExportAll() {
  if (!state.palettes) return;
  const data = allPalettesToExportObject();
  const filename = `chromelle-palettes-${state.baseHex.replace('#', '')}.json`;
  downloadJson(filename, data);
}