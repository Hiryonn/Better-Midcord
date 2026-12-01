'use strict';
/* =====================================================================
 *  Better Midcord Studio — moteur de dessin
 *  Un projet = une liste de calques. Le moteur en fait un SVG animé
 *  (animations SMIL : elles tournent aussi quand Midcord l'affiche en image).
 *
 *  Repères :
 *   - cadre     : 100 × 100. L'avatar est le cercle de rayon 38 au centre (50, 50) ;
 *                 tout autour, c'est la place du cadre (Midcord l'affiche 32 % plus grand que l'avatar).
 *   - nameplate : 240 × 48, calé à droite (la gauche est fondue derrière le pseudo).
 * ===================================================================== */

const CANVAS = { frame: { w: 100, h: 100 }, plate: { w: 240, h: 48 } };
const AVATAR_R = 38;

/* ------------------------------ Outils -------------------------------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const f1 = v => Math.round(num(v) * 100) / 100;
function seeded(seed) {
  let s = seed | 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const isColor = c => /^#[0-9a-fA-F]{6}$/.test(c || '');
const col = (c, d = '#ffffff') => (isColor(c) ? c : d);
let uidN = 0;
const newId = () => 'l' + Date.now().toString(36) + (uidN++).toString(36);

/* ------------------------------ Formes -------------------------------- */
/* Chaque forme est dessinée centrée sur (0, 0), pour une taille 1 ≈ 10 unités */
const SHAPES = {
  circle: { label: 'Cercle', d: () => `<circle r='5'/>` },
  ellipse: { label: 'Ellipse', d: () => `<ellipse rx='7' ry='3.5'/>` },
  rect: { label: 'Rectangle', d: () => `<rect x='-5' y='-5' width='10' height='10' rx='1.5'/>` },
  triangle: { label: 'Triangle', d: () => `<path d='M0 -5.5 L5.5 4.5 L-5.5 4.5Z'/>` },
  diamond: { label: 'Losange', d: () => `<path d='M0 -6 L4.5 0 L0 6 L-4.5 0Z'/>` },
  star: { label: 'Étoile', d: () => `<path d='${starPath(5, 5.5, 2.4)}'/>` },
  sparkle: { label: 'Éclat', d: () => `<path d='M0 -6 Q0.8 -0.8 6 0 Q0.8 0.8 0 6 Q-0.8 0.8 -6 0 Q-0.8 -0.8 0 -6Z'/>` },
  heart: { label: 'Cœur', d: () => `<path d='M0 4.8 C-6 0.5 -5.6 -4.6 -2.6 -4.8 C-1.2 -4.9 -0.3 -4 0 -3 C0.3 -4 1.2 -4.9 2.6 -4.8 C5.6 -4.6 6 0.5 0 4.8Z'/>` },
  flower: { label: 'Fleur', d: (L) => `${[0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2 - Math.PI / 2; return `<circle cx='${f1(Math.cos(a) * 3)}' cy='${f1(Math.sin(a) * 3)}' r='2.6'/>`; }).join('')}<circle r='1.6' fill='${col(L.color2, '#ff7fb0')}' stroke='none'/>` },
  leaf: { label: 'Feuille', d: () => `<path d='M-6 0 Q0 -5 6 0 Q0 5 -6 0Z'/>` },
  moon: { label: 'Lune', d: () => `<path d='M2 -6 A6 6 0 1 0 6 3 A4.6 4.6 0 1 1 2 -6Z'/>` },
  ear: { label: 'Oreille', d: (L) => `<path d='M-5 5 L-1 -7 L5 3Z' stroke-linejoin='round'/><path d='M-2.6 2.8 L-0.9 -3.4 L2.4 2Z' fill='${col(L.color2, '#ff9ad5')}' stroke='none'/>` },
  halo: { label: 'Auréole', d: () => `<ellipse rx='8' ry='2' fill='none' stroke-width='1.4'/>` },
  crown: { label: 'Couronne', d: (L) => `<path d='M-6 3 L-6 -3 L-3 0 L0 -5 L3 0 L6 -3 L6 3Z'/><circle cy='-5' r='0.9' fill='${col(L.color2, '#ff5a7a')}' stroke='none'/>` },
  wave: { label: 'Vague (bande)', d: () => `<path d='M-30 0 Q-22.5 -3 -15 0 T0 0 T15 0 T30 0 V8 H-30Z'/>` },
  mountain: { label: 'Montagnes', d: () => `<path d='M-30 6 L-18 -4 L-10 1 L0 -7 L10 2 L18 -3 L30 6Z'/>` },
  tree: { label: 'Sapin', d: () => `<path d='M0 -8 L4 -1 L2 -1 L5 4 L1 4 L1 7 L-1 7 L-1 4 L-5 4 L-2 -1 L-4 -1Z'/>` },
  sun: { label: 'Soleil rayé', d: (L) => `<circle r='6'/>${[1.5, 3, 4.3].map(y => `<rect x='-7' y='${y}' width='14' height='0.7' fill='${col(L.color2, '#2b0a3a')}' stroke='none'/>`).join('')}` },
  city: { label: 'Ville (immeubles)', d: (L) => { const b = [[-30, 9], [-23, 14], [-16, 7], [-10, 12], [-3, 5], [3, 11], [10, 8], [17, 13], [24, 6]]; return b.map(([x, hh]) => `<rect x='${x}' y='${8 - hh}' width='6' height='${hh}'/>` + (isColor(L.color2) ? [0, 1, 2].map(k => `<rect x='${x + 1.2 + (k % 2) * 2.2}' y='${10 - hh + k * 3}' width='1.2' height='1' fill='${k % 2 ? L.color2 : col(L.color3, L.color2)}' stroke='none'/>`).join('') : '')).join(''); } },
  grid: { label: 'Grille rétro', d: (L) => `<rect x='-30' y='0' width='60' height='8'/>${[-25, -15, -5, 5, 15, 25].map(x => `<line x1='${x * .55}' y1='0' x2='${x}' y2='8' stroke='${col(L.color2, '#ff2e88')}' stroke-width='.3'/>`).join('')}${[0.4, 2, 4.4].map(y => `<line x1='-30' y1='${y}' x2='30' y2='${y}' stroke='${col(L.color2, '#ff2e88')}' stroke-width='.3'/>`).join('')}` },
  bolt: { label: 'Éclair', d: () => `<path d='M1 -7 L-4 1 L0 1 L-1 7 L4 -1 L0 -1Z'/>` },
  drop: { label: 'Goutte', d: () => `<path d='M0 -6 Q5 1 0 5.5 Q-5 1 0 -6Z'/>` },
  music: { label: 'Note', d: () => `<path d='M-2 4 a2 1.6 0 1 1 -0.1 0 M-0.1 4 V-5 L4 -6 V-3.6 L-0.1 -2.6'/>` },
  paw: { label: 'Patte', d: () => `<ellipse cy='2' rx='3' ry='2.4'/><circle cx='-3.2' cy='-2' r='1.2'/><circle cx='-1.1' cy='-3.6' r='1.2'/><circle cx='1.1' cy='-3.6' r='1.2'/><circle cx='3.2' cy='-2' r='1.2'/>` },
};
function starPath(n, R, r) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + f1(Math.cos(a) * rr) + ' ' + f1(Math.sin(a) * rr) + ' ';
  }
  return d + 'Z';
}

/* ------------------------------ Particules ---------------------------- */
const PARTICLES = {
  star: { label: 'Étoiles', glyph: (s, c) => `<path d='${starPath(4, 1.6 * s, 0.45 * s)}' fill='${c}'/>` },
  dot: { label: 'Points', glyph: (s, c) => `<circle r='${f1(0.8 * s)}' fill='${c}'/>` },
  petal: { label: 'Pétales', glyph: (s, c) => `<ellipse rx='${f1(1.6 * s)}' ry='${f1(0.9 * s)}' fill='${c}'/>` },
  snow: { label: 'Neige', glyph: (s, c) => `<circle r='${f1(0.9 * s)}' fill='${c}'/>` },
  bubble: { label: 'Bulles', glyph: (s, c) => `<circle r='${f1(1.6 * s)}' fill='${c}' fill-opacity='.15' stroke='${c}' stroke-width='.5'/>` },
  heart: { label: 'Cœurs', glyph: (s, c) => `<path d='M0 1.6 C-2 .2 -1.9 -1.5 -.9 -1.6 C-.4 -1.6 -.1 -1.3 0 -1 C.1 -1.3 .4 -1.6 .9 -1.6 C1.9 -1.5 2 .2 0 1.6Z' transform='scale(${f1(s)})' fill='${c}'/>` },
  rain: { label: 'Pluie', glyph: (s, c) => `<line x1='0' y1='${f1(-3 * s)}' x2='${f1(-0.8 * s)}' y2='0' stroke='${c}' stroke-width='.6' stroke-linecap='round'/>` },
  glow: { label: 'Lucioles', glyph: (s, c, id) => `<circle r='${f1(2.2 * s)}' fill='url(#${id}g)'/>`, defs: (id, c) => `<radialGradient id='${id}g'><stop offset='0' stop-color='${c}'/><stop offset='1' stop-color='${c}' stop-opacity='0'/></radialGradient>` },
  glyph: { label: 'Lettres (Matrix)', glyph: (s, c, id, r) => { const g = 'ｱｲｳｴｵｶｷ01ﾊﾐﾋｰ'; return `<text font-family='monospace' font-size='${f1(4 * s)}' fill='${c}' text-anchor='middle'>${g[Math.floor(r() * g.length)]}</text>`; } },
  note: { label: 'Notes', glyph: (s, c) => `<g transform='scale(${f1(s * .35)})' fill='${c}' stroke='${c}'><path d='M-2 4 a2 1.6 0 1 1 -0.1 0 M-0.1 4 V-5 L4 -6 V-3.6 L-0.1 -2.6' stroke-width='.8' fill='none'/><ellipse cx='-2' cy='4' rx='2' ry='1.6'/></g>` },
};
const MOTIONS = { none: 'Immobiles', twinkle: 'Scintillent', fall: 'Tombent', rise: 'Montent', drift: 'Flottent', wind: 'Emportées par le vent' };

/* ------------------------------ Animations ---------------------------- */
const ANIMS = { none: 'Aucune', spin: 'Tourne', spinback: 'Tourne (sens inverse)', pulse: 'Pulse', float: 'Flotte', swing: 'Balance', twinkle: 'Scintille', orbit: 'Orbite autour de l’avatar', shift: 'Défile (dégradé)' };
function animTag(L, cx = 0, cy = 0) {
  const d = Math.max(0.3, num(L.speed, 3)) + 's';
  switch (L.anim) {
    case 'spin': return `<animateTransform attributeName='transform' type='rotate' from='0 ${cx} ${cy}' to='360 ${cx} ${cy}' dur='${d}' repeatCount='indefinite'/>`;
    case 'spinback': return `<animateTransform attributeName='transform' type='rotate' from='360 ${cx} ${cy}' to='0 ${cx} ${cy}' dur='${d}' repeatCount='indefinite'/>`;
    case 'pulse': return `<animateTransform attributeName='transform' type='scale' values='1;1.15;1' dur='${d}' repeatCount='indefinite'/>`;
    case 'float': return `<animateTransform attributeName='transform' type='translate' values='0 0;0 -3;0 0' dur='${d}' repeatCount='indefinite'/>`;
    case 'swing': return `<animateTransform attributeName='transform' type='rotate' values='-12;12;-12' dur='${d}' repeatCount='indefinite'/>`;
    case 'twinkle': return `<animate attributeName='opacity' values='1;.15;1' dur='${d}' repeatCount='indefinite'/>`;
    default: return '';
  }
}
function filterFor(L, id) {
  const parts = [];
  if (num(L.blur) > 0) parts.push(`<feGaussianBlur stdDeviation='${f1(L.blur)}'/>`);
  if (num(L.glow) > 0) parts.push(`<feDropShadow dx='0' dy='0' stdDeviation='${f1(L.glow)}' flood-color='${col(L.glowColor || L.color)}'/>`, `<feDropShadow dx='0' dy='0' stdDeviation='${f1(L.glow / 2)}' flood-color='${col(L.glowColor || L.color)}'/>`);
  if (!parts.length) return { defs: '', attr: '' };
  return { defs: `<filter id='${id}f' x='-50%' y='-50%' width='200%' height='200%'>${parts.join('')}</filter>`, attr: ` filter='url(#${id}f)'` };
}
function paint(L, id, defsOut) {
  // Remplissage : couleur unie, ou dégradé couleur → couleur 2
  if (L.gradient && isColor(L.color2)) {
    defsOut.push(`<linearGradient id='${id}p' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${col(L.color)}'/><stop offset='1' stop-color='${col(L.color2)}'/></linearGradient>`);
    return `url(#${id}p)`;
  }
  return col(L.color);
}

/* ------------------------------ Calques -------------------------------- */
const KINDS = {
  background: { label: 'Fond dégradé', icon: '▦', plateOnly: true },
  ring: { label: 'Anneau', icon: '◯', frameOnly: true },
  shape: { label: 'Forme', icon: '★' },
  text: { label: 'Émoji / texte', icon: '😀' },
  particles: { label: 'Particules', icon: '✦' },
  image: { label: 'Image', icon: '🖼' },
};

function renderLayer(L, doc, i) {
  if (L.hidden) return '';
  const id = 'k' + i;
  const defs = [];
  const fl = filterFor(L, id);
  if (fl.defs) defs.push(fl.defs);
  const op = num(L.opacity, 1);
  const C = CANVAS[doc.type];
  let body = '';
  switch (L.kind) {
    case 'background': {
      const a = num(L.angle, 90) * Math.PI / 180;
      const x2 = f1(0.5 + Math.cos(a) / 2), y2 = f1(0.5 + Math.sin(a) / 2), x1 = f1(1 - x2), y1 = f1(1 - y2);
      const stops = [col(L.color, '#2b1748'), col(L.color2, '#7a2f68')].concat(isColor(L.color3) ? [L.color3] : []);
      const shift = L.anim === 'shift' ? `<animateTransform attributeName='gradientTransform' type='translate' values='-1 0;1 0;-1 0' dur='${Math.max(1, num(L.speed, 6))}s' repeatCount='indefinite'/>` : '';
      const spread = L.anim === 'shift' ? ` spreadMethod='reflect'` : '';
      defs.push(`<linearGradient id='${id}b' x1='${x1}' y1='${y1}' x2='${x2}' y2='${y2}'${spread}>${stops.map((c, k) => `<stop offset='${f1(k / (stops.length - 1))}' stop-color='${c}'/>`).join('')}${shift}</linearGradient>`);
      body = `<rect width='${C.w}' height='${C.h}' fill='url(#${id}b)'/>`;
      break;
    }
    case 'ring': {
      const r = num(L.r, 41), w = num(L.width, 2.5);
      const dash = L.dash === 'dashed' ? ` stroke-dasharray='${f1(w * 3)} ${f1(w * 2)}'` : L.dash === 'dotted' ? ` stroke-dasharray='0.1 ${f1(w * 2)}' stroke-linecap='round'` : L.dash === 'segments' ? ` stroke-dasharray='${f1(r * 1.2)} ${f1(r * 0.37)}' stroke-linecap='round'` : '';
      let stroke = col(L.color);
      if (L.gradient && isColor(L.color2)) {
        defs.push(`<linearGradient id='${id}r' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${col(L.color)}'/><stop offset='.5' stop-color='${col(L.color2)}'/><stop offset='1' stop-color='${col(L.color3, L.color)}'/></linearGradient>`);
        stroke = `url(#${id}r)`;
      }
      const cx = num(L.x, 50), cy = num(L.y, 50);
      body = `<g${fl.attr}><circle cx='${cx}' cy='${cy}' r='${r}' fill='none' stroke='${stroke}' stroke-width='${w}'${dash}/>${animTag(L, cx, cy)}</g>`;
      return wrapDefs(defs) + `<g opacity='${op}' data-layer='${esc(L.id)}'>${body}</g>`;
    }
    case 'shape': {
      const S = SHAPES[L.shape] || SHAPES.circle;
      const fill = L.fill === false ? 'none' : paint(L, id, defs);
      const stroke = num(L.strokeW) > 0 ? ` stroke='${col(L.stroke, '#ffffff')}' stroke-width='${f1(L.strokeW)}'` : '';
      const fillAttr = L.shape === 'halo' ? ` stroke='${fill === 'none' ? col(L.color) : fill}' fill='none'` : ` fill='${fill}'`;
      body = `<g${fillAttr}${stroke}>${S.d(L)}</g>`;
      break;
    }
    case 'text': {
      body = `<text text-anchor='middle' dominant-baseline='central' font-size='10' font-family='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",${esc(L.font || '"Segoe UI"')},sans-serif' font-weight='${L.bold ? 700 : 400}' fill='${paint(L, id, defs)}'>${esc(String(L.text || '✨').slice(0, 40))}</text>`;
      break;
    }
    case 'image': {
      if (!/^data:image\/(png|gif|webp|jpeg|svg\+xml);base64,/.test(L.href || '')) return '';
      const w = num(L.w, 40), hh = num(L.h, 40);
      body = `<image href='${L.href}' x='${f1(-w / 2)}' y='${f1(-hh / 2)}' width='${w}' height='${hh}' preserveAspectRatio='xMidYMid meet'/>`;
      break;
    }
    case 'particles': return renderParticles(L, doc, id, defs, fl);
    default: return '';
  }
  // Position, rotation, taille ; l'animation agit dans un groupe intérieur
  const x = num(L.x, C.w / 2), y = num(L.y, C.h / 2), s = num(L.size, 1), rot = num(L.rot);
  const flip = L.flip ? ' scale(-1 1)' : '';
  const transform = L.kind === 'background' ? '' : ` transform='translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${f1(s)})${flip}'`;
  let inner = `<g${fl.attr}>${body}${L.anim === 'twinkle' ? animTag(L) : ''}</g>`;
  if (L.anim && !['twinkle', 'orbit', 'shift', 'none'].includes(L.anim)) inner = `<g>${inner}${animTag(L)}</g>`;
  let out = `<g opacity='${op}' data-layer='${esc(L.id)}'${transform}>${inner}</g>`;
  if (L.anim === 'orbit' && doc.type === 'frame') {
    const d = Math.max(0.5, num(L.speed, 4)) + 's';
    out = `<g data-layer='${esc(L.id)}'>${out}<animateTransform attributeName='transform' type='rotate' from='0 50 50' to='360 50 50' dur='${d}' repeatCount='indefinite'/></g>`;
  }
  return wrapDefs(defs) + out;
}
function wrapDefs(defs) { return defs.length ? `<defs>${defs.join('')}</defs>` : ''; }

function renderParticles(L, doc, id, defs, fl) {
  const P = PARTICLES[L.particle] || PARTICLES.star;
  const C = CANVAS[doc.type];
  const r = seeded(num(L.seed, 1) * 7919 + 13);
  const n = Math.max(1, Math.min(80, num(L.count, 12)));
  const ax = num(L.ax, 0), ay = num(L.ay, 0), aw = num(L.aw, C.w), ah = num(L.ah, C.h);
  const s0 = num(L.size, 1), dur = Math.max(0.4, num(L.speed, 4));
  const colors = [col(L.color)].concat(isColor(L.color2) ? [L.color2] : []).concat(isColor(L.color3) ? [L.color3] : []);
  if (P.defs) defs.push(...colors.map((c, k) => P.defs(id + k, c)));
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = ax + r() * aw, y = ay + r() * ah, s = s0 * (0.6 + r() * 0.8), k = i % colors.length, c = colors[k];
    const d = (dur * (0.7 + r() * 0.6)).toFixed(2), b = (-r() * dur).toFixed(2);
    const rot = Math.round(r() * 360);
    let anim = '';
    let px = x, py = y;
    const span = ah + 12;
    switch (L.motion) {
      case 'twinkle': anim = `<animate attributeName='opacity' values='1;.1;1' dur='${d}s' begin='${b}s' repeatCount='indefinite'/>`; break;
      case 'fall': py = ay - 6; anim = `<animateTransform attributeName='transform' type='translate' additive='sum' values='0 0;${f1(r() * 8 - 4)} ${f1(span / 2)};${f1(r() * 6 - 3)} ${f1(span)}' dur='${d}s' begin='${b}s' repeatCount='indefinite'/>`; break;
      case 'rise': py = ay + ah + 6; anim = `<animateTransform attributeName='transform' type='translate' additive='sum' values='0 0;${f1(r() * 8 - 4)} ${f1(-span / 2)};${f1(r() * 6 - 3)} ${f1(-span)}' dur='${d}s' begin='${b}s' repeatCount='indefinite'/><animate attributeName='opacity' values='1;1;0' dur='${d}s' begin='${b}s' repeatCount='indefinite'/>`; break;
      case 'drift': anim = `<animateTransform attributeName='transform' type='translate' additive='sum' values='0 0;${f1(r() * 8 - 4)} ${f1(r() * 6 - 3)};0 0' dur='${d}s' begin='${b}s' repeatCount='indefinite'/><animate attributeName='opacity' values='0;1;0' dur='${d}s' begin='${b}s' repeatCount='indefinite'/>`; break;
      case 'wind': px = ax + aw + 6; anim = `<animateTransform attributeName='transform' type='translate' additive='sum' values='0 0;${f1(-(aw + 12) / 2)} ${f1(r() * 10)};${f1(-(aw + 12))} ${f1(r() * 14 - 4)}' dur='${d}s' begin='${b}s' repeatCount='indefinite'/>`; break;
      default: break;
    }
    const glyph = P.glyph(s, c, id + k, r);
    const spin = L.particle === 'petal' || L.particle === 'star' ? ` rotate(${rot})` : '';
    out += `<g transform='translate(${f1(px)} ${f1(py)})'><g${spin ? ` transform='${spin.trim()}'` : ''}>${glyph}</g>${anim}</g>`;
  }
  return wrapDefs(defs) + `<g opacity='${num(L.opacity, 1)}' data-layer='${esc(L.id)}'${fl.attr}>${out}</g>`;
}

/* ------------------------------ Document → SVG ------------------------ */
function renderSVG(doc, { editor = false } = {}) {
  const C = CANVAS[doc.type];
  const layers = (doc.layers || []).map((L, i) => renderLayer(L, doc, i)).join('');
  const par = doc.type === 'plate' ? 'xMaxYMid slice' : 'xMidYMid meet';
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${C.w} ${C.h}' preserveAspectRatio='${editor ? 'xMidYMid meet' : par}' width='${C.w * (doc.type === 'frame' ? 4 : 2)}' height='${C.h * (doc.type === 'frame' ? 4 : 2)}'>${layers}</svg>`;
}
const svgDataUri = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

/* Calque par défaut de chaque sorte */
function defaultLayer(kind, type) {
  const C = CANVAS[type];
  const base = { id: newId(), kind, opacity: 1, anim: 'none', speed: 3 };
  switch (kind) {
    case 'background': return { ...base, name: 'Fond', color: '#2b1748', color2: '#7a2f68', angle: 0 };
    case 'ring': return { ...base, name: 'Anneau', x: 50, y: 50, r: 41, width: 2.5, color: '#ff9ad5', dash: 'solid' };
    case 'shape': return { ...base, name: 'Forme', shape: 'star', x: type === 'frame' ? 84 : 190, y: type === 'frame' ? 16 : 24, size: type === 'frame' ? 1.2 : 1.4, rot: 0, color: '#ffe066', color2: '#ff7fb0' };
    case 'text': return { ...base, name: 'Émoji', text: '🌸', x: type === 'frame' ? 16 : 200, y: type === 'frame' ? 84 : 24, size: type === 'frame' ? 1.4 : 2.2, rot: 0, color: '#ffffff' };
    case 'particles': return { ...base, name: 'Particules', particle: 'star', count: 14, size: 1, color: '#ffffff', motion: 'twinkle', speed: 3, seed: Math.floor(Math.random() * 999), ax: type === 'plate' ? 90 : 0, ay: 0, aw: type === 'plate' ? 150 : C.w, ah: C.h };
    case 'image': return { ...base, name: 'Image', href: '', x: C.w / 2, y: C.h / 2, w: type === 'frame' ? 100 : 240, h: type === 'frame' ? 100 : 48, size: 1, rot: 0 };
    default: return base;
  }
}

if (typeof module !== 'undefined') module.exports = { CANVAS, SHAPES, PARTICLES, MOTIONS, ANIMS, KINDS, renderSVG, defaultLayer, svgDataUri, seeded };
