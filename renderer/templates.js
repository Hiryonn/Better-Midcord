'use strict';
/* =====================================================================
 *  Modèles à remixer : les cadres et nameplates de Midcord, en calques
 * ===================================================================== */
const T = (type, name, layers) => ({ type, name, layers: layers.map((l, i) => ({ id: 't' + i, opacity: 1, anim: 'none', speed: 3, ...l })) });
const ring = o => ({ kind: 'ring', name: 'Anneau', x: 50, y: 50, r: 41, width: 2.5, color: '#ffffff', dash: 'solid', ...o });
const shape = o => ({ kind: 'shape', name: SHAPES[o.shape]?.label || 'Forme', size: 1, rot: 0, ...o });
const emoji = o => ({ kind: 'text', name: 'Émoji ' + o.text, size: 1.4, rot: 0, color: '#ffffff', ...o });
const parts = o => ({ kind: 'particles', name: (PARTICLES[o.particle]?.label || 'Particules'), count: 12, size: 1, color: '#ffffff', motion: 'twinkle', speed: 3, seed: 3, ax: 0, ay: 0, ...o });
const bg = o => ({ kind: 'background', name: 'Fond', angle: 0, ...o });

const FRAME_TEMPLATES = [
  T('frame', 'Néon', [ring({ color: '#3df5ff', width: 2.2, glow: 1.6, glowColor: '#b03dff', anim: 'twinkle', speed: 2 })]),
  T('frame', 'Arc-en-ciel', [ring({ color: '#ff4d4d', color2: '#4dff88', color3: '#8a4dff', gradient: true, width: 3, anim: 'spin', speed: 6 })]),
  T('frame', 'Flammes', [ring({ color: '#ff3d00', color2: '#ffb300', gradient: true, width: 3, glow: 1.2 }), emoji({ text: '🔥', x: 86, y: 12, size: 1.5, anim: 'pulse', speed: 1.4 })]),
  T('frame', 'Givre', [ring({ color: '#bfe9ff', width: 3, glow: 1.4, glowColor: '#8fd3ff' }), emoji({ text: '❄️', x: 12, y: 12, size: 1.4 })]),
  T('frame', 'Couronne d’or', [ring({ color: '#f5c542', width: 3, glow: 1 }), shape({ shape: 'crown', x: 50, y: 9, size: 1.4, color: '#f5c542', color2: '#ff5a7a' })]),
  T('frame', 'Cœurs', [ring({ color: '#ff6fa8', width: 2, dash: 'dashed', anim: 'spin', speed: 10 }), emoji({ text: '💖', x: 87, y: 13, size: 1.4, anim: 'pulse', speed: 1.4 })]),
  T('frame', 'Étoiles', [ring({ color: '#ffe066', width: 2, dash: 'dotted', glow: .8, anim: 'spinback', speed: 8 }), emoji({ text: '✨', x: 13, y: 13, size: 1.4 })]),
  T('frame', 'Sakura', [ring({ color: '#ffc2dc', width: 3 }), emoji({ text: '🌸', x: 13, y: 87, size: 1.4 })]),
  T('frame', 'Oreilles de chat', [ring({ color: '#ff9ad5', width: 2.5 }),
    shape({ shape: 'ear', x: 24, y: 18, size: 2.1, rot: -18, color: '#2b2135', color2: '#ff9ad5', strokeW: .5, stroke: '#ff9ad5' }),
    shape({ shape: 'ear', x: 76, y: 18, size: 2.1, rot: 18, flip: true, color: '#2b2135', color2: '#ff9ad5', strokeW: .5, stroke: '#ff9ad5' }),
    shape({ shape: 'sparkle', x: 90, y: 70, size: .5, color: '#ffffff', anim: 'twinkle', speed: 2 })]),
  T('frame', 'Auréole', [ring({ color: '#ffe27a', width: 1.5, dash: 'dotted' }), shape({ shape: 'halo', x: 50, y: 8, size: 2.5, color: '#ffe27a', glow: 1.2, anim: 'float', speed: 3 })]),
  T('frame', 'Lianes', [ring({ color: '#2f7d3c', width: 3, dash: 'segments' }),
    ...[[-150, 1.1], [-125, .8], [-70, 1], [-40, .8], [17, 1.1], [126, .8], [155, 1], [178, .8]].map(([a, s], i) => shape({ shape: 'leaf', x: 50 + Math.cos(a * Math.PI / 180) * 41, y: 50 + Math.sin(a * Math.PI / 180) * 41, size: s * .9, rot: a + 60, color: '#58c46a', name: 'Feuille ' + (i + 1) })),
    shape({ shape: 'flower', x: 18, y: 20, size: 1.1, color: '#ffe9f3', color2: '#ffcf3d' }), shape({ shape: 'flower', x: 84, y: 76, size: .9, color: '#ffe9f3', color2: '#ffcf3d' })]),
  T('frame', 'Cyber', [ring({ color: '#3df5ff', width: 2.5, dash: 'segments', anim: 'spin', speed: 8, r: 42 }), ring({ color: '#ff3df0', width: 1.2, dash: 'dashed', r: 46, anim: 'spinback', speed: 12 })]),
  T('frame', 'Clair de lune', [ring({ color: '#c9d6ff', width: 1.6 }), shape({ shape: 'moon', x: 88, y: 14, size: 1.6, color: '#fff1b8', glow: .8 }),
    parts({ particle: 'star', count: 5, size: 1.1, ax: 2, ay: 2, aw: 96, ah: 96, seed: 9, motion: 'twinkle' })]),
  T('frame', 'Bulles', [ring({ color: '#8fe8ff', width: 1.6, opacity: .8 }), parts({ particle: 'bubble', count: 7, size: 1.6, color: '#bff6ff', motion: 'rise', speed: 4, ax: 2, ay: 40, aw: 96, ah: 60, seed: 4 })]),
  T('frame', 'Branche de sakura', [ring({ color: '#ffc2dc', width: 2.5 }),
    shape({ shape: 'flower', x: 40, y: 6, size: 1.6, color: '#ffc2dc', color2: '#ff7fb0' }), shape({ shape: 'flower', x: 20, y: 7, size: 1.4, color: '#ffc2dc', color2: '#ff7fb0' }),
    shape({ shape: 'flower', x: 8, y: 26, size: 1.6, color: '#ffc2dc', color2: '#ff7fb0' }), shape({ shape: 'flower', x: 28, y: 14, size: 1.1, color: '#ffc2dc', color2: '#ff7fb0' }),
    parts({ particle: 'petal', count: 4, size: 1.2, color: '#ffd0e4', motion: 'fall', speed: 5, ax: 50, ay: 0, aw: 48, ah: 100, seed: 2 })]),
  T('frame', 'Orbite', [ring({ color: '#ffd9a8', width: 1.2, opacity: .6 }), shape({ shape: 'circle', x: 50, y: 3, size: 1, color: '#ffb35c', anim: 'orbit', speed: 4, glow: 1 })]),
];

const PLATE_TEMPLATES = [
  T('plate', 'Sakura', [bg({ color: '#2b1748', color2: '#7a2f68' }),
    ...[[172, 16, .9], [186, 12, .8], [178, 33, .9], [196, 25, .7], [214, 40, .9], [226, 20, .8], [204, 9, .7]].map(([x, y, s], i) => shape({ shape: 'flower', x, y, size: s, color: '#ffc2dc', color2: '#ff7fb0', name: 'Fleur ' + (i + 1) })),
    parts({ particle: 'petal', count: 14, color: '#ffd0e4', motion: 'none', ax: 90, aw: 150, seed: 7 })]),
  T('plate', 'Océan', [bg({ color: '#04263f', color2: '#0a6f93', angle: 90 }),
    shape({ shape: 'wave', x: 210, y: 32, size: 1, color: '#0e86a8', opacity: .55 }), shape({ shape: 'wave', x: 150, y: 32, size: 1, color: '#0e86a8', opacity: .55 }),
    shape({ shape: 'wave', x: 200, y: 39, size: 1, color: '#5fd3e6', opacity: .55 }), shape({ shape: 'wave', x: 140, y: 39, size: 1, color: '#5fd3e6', opacity: .55 }),
    parts({ particle: 'dot', count: 9, ax: 130, aw: 110, ah: 24, size: .8, seed: 3 })]),
  T('plate', 'Aurore boréale', [bg({ color: '#061626', color2: '#0b2440' }),
    shape({ shape: 'ellipse', x: 175, y: 22, size: 7, rot: -18, color: '#3dffb0', color2: '#9b5cff', gradient: true, blur: 2.5, opacity: .9 }),
    shape({ shape: 'ellipse', x: 205, y: 30, size: 4.5, rot: -25, color: '#3dffb0', blur: 2.5, opacity: .6, anim: 'twinkle', speed: 5 }),
    parts({ particle: 'dot', count: 12, ax: 100, aw: 140, size: .6, seed: 5 })]),
  T('plate', 'Galaxie', [bg({ color: '#0a0620', color2: '#26104a' }),
    shape({ shape: 'ellipse', x: 190, y: 24, size: 6.5, rot: -15, color: '#ff4fd8', blur: 4, opacity: .4 }), shape({ shape: 'ellipse', x: 205, y: 20, size: 4, color: '#4fb4ff', blur: 4, opacity: .45 }),
    parts({ particle: 'dot', count: 40, ax: 60, aw: 180, size: .7, seed: 21, motion: 'none' }), shape({ shape: 'sparkle', x: 214, y: 14, size: .8, color: '#ffffff' })]),
  T('plate', 'Forêt de nuit', [bg({ color: '#0b1f2e', color2: '#1d4a3c', angle: 90 }), shape({ shape: 'moon', x: 212, y: 13, size: 1.1, color: '#f3f0d0' }),
    ...[130, 150, 168, 190, 208, 226, 240].map((x, i) => shape({ shape: 'tree', x, y: 40, size: 1.4 + (i % 3) * .3, color: '#16352f', name: 'Sapin ' + (i + 1) }))]),
  T('plate', 'Crépuscule', [bg({ color: '#3a1c71', color2: '#d76d77', color3: '#ffaf7b', angle: 90 }), shape({ shape: 'circle', x: 196, y: 34, size: 2.6, color: '#ffd36b' }),
    shape({ shape: 'mountain', x: 200, y: 42, size: 1.6, color: '#2c1640', opacity: .85 })]),
  T('plate', 'Synthwave', [bg({ color: '#14002b', color2: '#4a0a5c', color3: '#ff2e88', angle: 90 }), shape({ shape: 'sun', x: 196, y: 26, size: 2.3, color: '#ffe45e', color2: '#4a0a5c' }),
    shape({ shape: 'grid', x: 180, y: 40, size: 2.2, color: '#14002b', color2: '#ff2e88' })]),
  T('plate', 'Bonbons', [bg({ color: '#3b2346', color2: '#ffd6ea' }), parts({ particle: 'dot', count: 18, size: 3, color: '#ff8fc7', color2: '#8fd6ff', color3: '#ffe28f', ax: 110, aw: 130, motion: 'none', seed: 3 })]),
  T('plate', 'Pluie néon', [bg({ color: '#090a1f', color2: '#1b1240', angle: 90 }),
    shape({ shape: 'city', x: 176, y: 40, size: 2.2, color: '#120c2c', color2: '#ff4fd8', color3: '#4fe3ff' }),
    parts({ particle: 'rain', count: 26, color: '#8fe8ff', motion: 'fall', speed: .8, ax: 80, aw: 160, seed: 11 })]),
  T('plate', 'Lucioles', [bg({ color: '#04140f', color2: '#123a26', angle: 90 }), shape({ shape: 'wave', x: 200, y: 44, size: 1.5, color: '#0a2418' }),
    parts({ particle: 'glow', count: 16, color: '#fbff9a', motion: 'drift', speed: 4, ax: 90, aw: 150, ay: 6, ah: 36, seed: 5 })]),
  T('plate', 'Neige', [bg({ color: '#0d1b3a', color2: '#3a5a8c', angle: 90 }), shape({ shape: 'wave', x: 200, y: 44, size: 1.5, color: '#e8f2ff', opacity: .9 }),
    parts({ particle: 'snow', count: 30, motion: 'fall', speed: 5, ax: 80, aw: 160, seed: 17 })]),
  T('plate', 'Bulles', [bg({ color: '#032a3a', color2: '#0a7c8c', angle: 90 }), parts({ particle: 'bubble', count: 18, color: '#bff6ff', size: 1.6, motion: 'rise', speed: 5, ax: 90, aw: 150, seed: 29 })]),
  T('plate', 'Matrix', [bg({ color: '#020a04', color2: '#04140a' }), parts({ particle: 'glyph', count: 40, color: '#3dff7a', size: 1.6, motion: 'fall', speed: 2.5, ax: 100, aw: 140, seed: 13 })]),
  T('plate', 'Braises', [bg({ color: '#1a0504', color2: '#5c1406', angle: 90 }), shape({ shape: 'ellipse', x: 190, y: 52, size: 10, color: '#ff5a1f', opacity: .45, blur: 4 }),
    parts({ particle: 'glow', count: 22, color: '#ffb347', color2: '#ff3d00', motion: 'rise', speed: 3, ax: 100, aw: 140, seed: 19 })]),
  T('plate', 'Cosmos', [bg({ color: '#05031a', color2: '#1a0d3d' }), parts({ particle: 'dot', count: 30, ax: 70, aw: 170, size: .7, motion: 'twinkle', seed: 23 }),
    shape({ shape: 'circle', x: 200, y: 24, size: 2.2, color: '#ffb35c', color2: '#ff4f8b', gradient: true }), shape({ shape: 'halo', x: 200, y: 24, size: 2.4, rot: -18, color: '#ffd9a8' })]),
  T('plate', 'Holographique', [bg({ color: '#ff9ad5', color2: '#9ad5ff', color3: '#c49aff', angle: 20, anim: 'shift', speed: 6 }), parts({ particle: 'star', count: 8, ax: 140, aw: 100, motion: 'twinkle', seed: 8 })]),
];
