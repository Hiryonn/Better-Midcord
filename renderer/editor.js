'use strict';
/* =====================================================================
 *  Éditeur de calques : cadres d'avatar et nameplates
 * ===================================================================== */
const ED = {
  docs: { frame: null, plate: null },
  sel: { frame: null, plate: null },
  undo: { frame: [], plate: [] },
  redo: { frame: [], plate: [] },
  avatar: LS.get('avatar', null), // image d'avatar pour l'aperçu
  pseudo: LS.get('pseudo', 'Toi'),
};
const blankDoc = type => ({ type, name: type === 'frame' ? 'Mon cadre' : 'Ma nameplate', author: LS.get('author', ''), layers: [] });
const clone = o => JSON.parse(JSON.stringify(o));
function loadDocs() {
  for (const t of ['frame', 'plate']) {
    const saved = LS.get('doc:' + t, null);
    ED.docs[t] = saved && Array.isArray(saved.layers) ? saved : clone(t === 'frame' ? FRAME_TEMPLATES[7] : PLATE_TEMPLATES[0]);
    ED.docs[t].type = t;
    if (!ED.docs[t].author) ED.docs[t].author = LS.get('author', '');
  }
}
const saveLocal = debounce(t => LS.set('doc:' + t, ED.docs[t]), 400);

/* Historique (Ctrl+Z / Ctrl+Y) */
function commit(t, mutate, { soft = false } = {}) {
  const before = JSON.stringify(ED.docs[t]);
  mutate(ED.docs[t]);
  if (JSON.stringify(ED.docs[t]) === before) return;
  if (!soft || !ED._softOpen) {
    ED.undo[t].push(before);
    if (ED.undo[t].length > 80) ED.undo[t].shift();
    ED.redo[t] = [];
  }
  ED._softOpen = soft;
  saveLocal(t);
  App.dirty[t] = true;
  renderEditor(false);
}
function endSoft() { ED._softOpen = false; }
function undo(t) { if (!ED.undo[t].length) return; ED.redo[t].push(JSON.stringify(ED.docs[t])); ED.docs[t] = JSON.parse(ED.undo[t].pop()); saveLocal(t); renderEditor(); }
function redo(t) { if (!ED.redo[t].length) return; ED.undo[t].push(JSON.stringify(ED.docs[t])); ED.docs[t] = JSON.parse(ED.redo[t].pop()); saveLocal(t); renderEditor(); }

const curType = () => App.mode;
const curDoc = () => ED.docs[curType()];
const selLayer = () => curDoc().layers.find(l => l.id === ED.sel[curType()]) || null;
function setLayer(key, value, soft = true) {
  const id = ED.sel[curType()];
  commit(curType(), d => { const L = d.layers.find(l => l.id === id); if (L) L[key] = value; }, { soft });
}

/* ------------------------------ Mise en page -------------------------- */
let stageEl, layersEl, propsEl, previewEl;
function buildEditor(root) {
  stageEl = h('div', { class: 'stage' });
  layersEl = h('div', { class: 'layers' });
  propsEl = h('div', { class: 'props' });
  previewEl = h('div', { class: 'previews' });
  root.replaceChildren(
    h('aside', { class: 'left' },
      h('div', { class: 'panel-title' }, 'Calques', h('div', { class: 'spacer' }), addLayerButton()),
      layersEl,
      h('div', { class: 'left-foot' },
        h('button', { class: 'btn ghost small', onclick: () => openTemplates() }, '✦ Modèles à remixer'),
        h('button', { class: 'btn ghost small', onclick: () => importImageAsDoc() }, '🖼 Importer une image'))),
    h('section', { class: 'center' },
      h('div', { class: 'stage-wrap' }, stageEl, h('div', { class: 'stage-hint' }, 'Glisse un élément pour le déplacer · Suppr pour l’effacer · flèches pour l’ajuster · Ctrl+Z pour annuler')),
      h('div', { class: 'panel-title' }, 'Aperçu dans Midcord'),
      previewEl),
    h('aside', { class: 'right' }, propsEl));
  stageEl.addEventListener('pointerdown', onStageDown);
}

function addLayerButton() {
  return h('button', { class: 'btn small', onclick: e => {
    const t = curType();
    const items = Object.entries(KINDS).filter(([, k]) => !(k.plateOnly && t === 'frame') && !(k.frameOnly && t === 'plate'));
    openMenu(e.currentTarget, items.map(([kind, k]) => ({ label: k.label, icon: k.icon, onClick: async () => {
      const L = defaultLayer(kind, t);
      if (kind === 'image') {
        const img = await pickImage();
        if (!img) return;
        Object.assign(L, fitImage(img, t), { name: img.name.replace(/\.[^.]+$/, '').slice(0, 30) || 'Image' });
      }
      commit(t, d => { if (kind === 'background') d.layers.unshift(L); else d.layers.push(L); });
      ED.sel[t] = L.id;
      renderEditor();
    } })));
  } }, '+ Ajouter');
}
function fitImage(img, t) {
  const C = CANVAS[t];
  const ratio = img.w / img.h;
  let w = C.w, hh = C.w / ratio;
  if (hh > C.h) { hh = C.h; w = C.h * ratio; }
  return { href: img.href, w: Math.round(w * 100) / 100, h: Math.round(hh * 100) / 100, x: t === 'plate' ? C.w - w / 2 : C.w / 2, y: C.h / 2 };
}
async function importImageAsDoc() {
  const t = curType();
  const img = await pickImage();
  if (!img) return;
  if (curDoc().layers.length && !(await confirmBox('Importer une image', 'Remplacer le projet actuel par cette image ? (Tu pourras ensuite ajouter des calques par-dessus.)', 'Remplacer'))) return;
  const L = { ...defaultLayer('image', t), ...fitImage(img, t), name: img.name.replace(/\.[^.]+$/, '').slice(0, 30) || 'Image' };
  if (t === 'frame') Object.assign(L, { w: 100, h: 100, x: 50, y: 50 });
  commit(t, d => { d.layers = [L]; d.name = L.name; });
  ED.sel[t] = L.id;
  if (img.type === 'image/gif') toast('GIF importé : seul, il reste animé dans Midcord. Avec d’autres calques par-dessus, il devient fixe.', 'info', 6000);
  renderEditor();
}

/* ------------------------------ Menus --------------------------------- */
let menuClose = null;
function openMenu(anchor, items) {
  menuClose?.();
  const r = anchor.getBoundingClientRect();
  const el = h('div', { class: 'menu', style: { left: r.left + 'px', top: r.bottom + 6 + 'px' } },
    items.map(it => h('button', { class: 'menu-item', onclick: () => { close(); it.onClick(); } }, h('span', { class: 'mi-ico' }, it.icon || ''), it.label)));
  document.body.append(el);
  const close = () => { el.remove(); document.removeEventListener('mousedown', onDown, true); menuClose = null; };
  const onDown = e => { if (!el.contains(e.target)) close(); };
  setTimeout(() => document.addEventListener('mousedown', onDown, true), 0);
  menuClose = close;
}

/* ------------------------------ Rendu --------------------------------- */
function renderEditor(full = true) {
  if (App.mode === 'theme') return;
  renderStage();
  renderLayers();
  if (full || !propsEl.contains(document.activeElement)) renderProps();
  renderPreviews();
  App.updateTitle();
}

function avatarFill() {
  return ED.avatar ? { backgroundImage: `url("${ED.avatar}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: 'linear-gradient(135deg, #5b3df5, #eb459e)' };
}
function renderStage() {
  const t = curType(), doc = curDoc();
  stageEl.className = 'stage ' + t;
  const svg = renderSVG(doc, { editor: true });
  if (t === 'frame') {
    stageEl.replaceChildren(
      h('div', { class: 'st-avatar', style: avatarFill() }, ED.avatar ? null : h('span', null, (ED.pseudo || '?').slice(0, 2).toUpperCase())),
      h('div', { class: 'st-svg', html: svg }),
      h('div', { class: 'st-guide', html: `<svg viewBox='0 0 100 100'><circle cx='50' cy='50' r='${AVATAR_R}' fill='none' stroke='#fff' stroke-opacity='.25' stroke-dasharray='1 1.5' stroke-width='.3'/><rect x='.2' y='.2' width='99.6' height='99.6' fill='none' stroke='#fff' stroke-opacity='.12' stroke-width='.3'/></svg>` }),
      selOutline());
  } else {
    stageEl.replaceChildren(
      h('div', { class: 'st-svg', html: svg }),
      h('div', { class: 'st-fade' }),
      h('div', { class: 'st-row' }, h('div', { class: 'st-mini-av', style: avatarFill() }), h('div', null, h('strong', null, ED.pseudo || 'Toi'), h('small', null, 'En ligne'))),
      selOutline());
  }
  requestAnimationFrame(placeOutline);
}
function selOutline() { return h('div', { class: 'sel-box' }); }
function placeOutline() {
  const box = stageEl.querySelector('.sel-box');
  const id = ED.sel[curType()];
  const L = selLayer();
  if (!box || !id || !L || L.kind === 'background' || L.hidden) { if (box) box.style.display = 'none'; return; }
  const g = stageEl.querySelector(`.st-svg [data-layer="${CSS.escape(id)}"]`);
  if (!g) { box.style.display = 'none'; return; }
  const r = g.getBoundingClientRect(), s = stageEl.getBoundingClientRect();
  Object.assign(box.style, { display: 'block', left: r.left - s.left - 3 + 'px', top: r.top - s.top - 3 + 'px', width: r.width + 6 + 'px', height: r.height + 6 + 'px' });
}

/* Glisser pour déplacer */
function onStageDown(e) {
  const t = curType(), doc = curDoc();
  const g = e.target.closest('[data-layer]');
  let id = g ? g.dataset.layer : null;
  // Clic dans le vide : garde la sélection actuelle si on clique dans son cadre
  const box = stageEl.querySelector('.sel-box');
  if (!id && box && box.style.display === 'block') {
    const b = box.getBoundingClientRect();
    if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) id = ED.sel[t];
  }
  if (!id) { ED.sel[t] = null; renderEditor(); return; }
  const L = doc.layers.find(l => l.id === id);
  if (!L) return;
  if (ED.sel[t] !== id) { ED.sel[t] = id; renderEditor(); }
  if (L.kind === 'background' || L.locked) return;
  const svgEl = stageEl.querySelector('.st-svg svg');
  const rect = svgEl.getBoundingClientRect();
  const C = CANVAS[t];
  const scale = Math.max(C.w / rect.width, C.h / rect.height);
  const start = { x: e.clientX, y: e.clientY };
  const kx = L.kind === 'particles' ? 'ax' : 'x', ky = L.kind === 'particles' ? 'ay' : 'y';
  const ox = Number(L[kx]) || 0, oy = Number(L[ky]) || 0;
  let moved = false;
  const move = ev => {
    const dx = (ev.clientX - start.x) * scale, dy = (ev.clientY - start.y) * scale;
    if (!moved && Math.hypot(dx, dy) < 0.5) return;
    moved = true;
    commit(t, d => { const LL = d.layers.find(l => l.id === id); LL[kx] = Math.round((ox + dx) * 10) / 10; LL[ky] = Math.round((oy + dy) * 10) / 10; }, { soft: true });
  };
  const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); endSoft(); renderProps(); };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

/* ------------------------------ Liste des calques --------------------- */
function renderLayers() {
  const t = curType(), doc = curDoc();
  const rows = doc.layers.map((L, i) => ({ L, i })).reverse();
  layersEl.replaceChildren(...(rows.length ? rows.map(({ L, i }) => h('div', {
    class: 'layer' + (ED.sel[t] === L.id ? ' active' : '') + (L.hidden ? ' hidden' : ''),
    onclick: () => { ED.sel[t] = L.id; renderEditor(); },
  },
  h('span', { class: 'ly-ico' }, KINDS[L.kind]?.icon || '•'),
  h('span', { class: 'ly-name' }, L.name || KINDS[L.kind]?.label),
  h('button', { class: 'ly-btn', title: 'Monter', onclick: e => { e.stopPropagation(); moveLayer(i, 1); } }, '▲'),
  h('button', { class: 'ly-btn', title: 'Descendre', onclick: e => { e.stopPropagation(); moveLayer(i, -1); } }, '▼'),
  h('button', { class: 'ly-btn', title: L.hidden ? 'Afficher' : 'Masquer', onclick: e => { e.stopPropagation(); commit(t, d => { d.layers[i].hidden = !d.layers[i].hidden; }); } }, L.hidden ? '◌' : '●')))
    : [h('p', { class: 'empty' }, 'Aucun calque. Ajoute-en un, ou pars d’un modèle.')]));
}
function moveLayer(i, dir) {
  const t = curType();
  commit(t, d => { const j = i + dir; if (j < 0 || j >= d.layers.length) return; [d.layers[i], d.layers[j]] = [d.layers[j], d.layers[i]]; });
}
function deleteSelected() {
  const t = curType(), id = ED.sel[t];
  if (!id) return;
  commit(t, d => { d.layers = d.layers.filter(l => l.id !== id); });
  ED.sel[t] = null;
  renderEditor();
}
function duplicateSelected() {
  const t = curType(), L = selLayer();
  if (!L) return;
  const c = { ...clone(L), id: newId(), name: (L.name || '') + ' (copie)' };
  if ('x' in c && L.kind !== 'ring') { c.x = (Number(c.x) || 0) + 4; c.y = (Number(c.y) || 0) + 4; }
  if (c.kind === 'particles') c.seed = Math.floor(Math.random() * 999);
  commit(t, d => { const i = d.layers.findIndex(l => l.id === L.id); d.layers.splice(i + 1, 0, c); });
  ED.sel[t] = c.id;
  renderEditor();
}

/* ------------------------------ Propriétés ---------------------------- */
const F = {
  range: (key, label, min, max, step = 1, suffix = '') => ({ key, label, type: 'range', min, max, step, suffix }),
  color: (key, label, optional) => ({ key, label, type: 'color', optional }),
  select: (key, label, options) => ({ key, label, type: 'select', options }),
  check: (key, label) => ({ key, label, type: 'check' }),
  text: (key, label, placeholder) => ({ key, label, type: 'text', placeholder }),
};
function fieldsFor(L, t) {
  const C = CANVAS[t];
  const pos = [F.range('x', 'Position X', -20, C.w + 20, .5), F.range('y', 'Position Y', -20, C.h + 20, .5)];
  const fx = [F.select('anim', 'Animation', Object.entries(ANIMS).filter(([k]) => (k !== 'orbit' || t === 'frame') && k !== 'shift')), F.range('speed', 'Durée d’un cycle', .3, 12, .1, ' s'),
    F.range('opacity', 'Opacité', 0, 1, .05), F.range('glow', 'Lueur', 0, 4, .1), F.color('glowColor', 'Couleur de la lueur', true), F.range('blur', 'Flou', 0, 6, .1)];
  switch (L.kind) {
    case 'background': return [F.color('color', 'Couleur 1'), F.color('color2', 'Couleur 2'), F.color('color3', 'Couleur 3', true), F.range('angle', 'Angle', 0, 360, 5, '°'),
      F.select('anim', 'Animation', [['none', 'Aucune'], ['shift', 'Défile (holographique)']]), F.range('speed', 'Durée d’un cycle', 1, 20, .5, ' s'), F.range('opacity', 'Opacité', 0, 1, .05)];
    case 'ring': return [F.range('r', 'Rayon', 30, 50, .5), F.range('width', 'Épaisseur', .3, 8, .1),
      F.select('dash', 'Trait', [['solid', 'Plein'], ['dashed', 'Tirets'], ['dotted', 'Pointillés'], ['segments', 'Segments']]),
      F.color('color', 'Couleur'), F.check('gradient', 'Dégradé'), ...(L.gradient ? [F.color('color2', 'Couleur 2'), F.color('color3', 'Couleur 3', true)] : []),
      ...pos.map(f => ({ ...f, min: 30, max: 70 })), ...fx];
    case 'shape': return [{ key: 'shape', label: 'Forme', type: 'shape' }, ...pos, F.range('size', 'Taille', .1, 12, .05), F.range('rot', 'Rotation', -180, 180, 1, '°'), F.check('flip', 'Miroir'),
      F.color('color', 'Couleur'), F.check('gradient', 'Dégradé'), ...(L.gradient || ['flower', 'ear', 'crown', 'sun', 'grid', 'city'].includes(L.shape) ? [F.color('color2', ['flower', 'ear', 'crown', 'sun', 'grid', 'city'].includes(L.shape) && !L.gradient ? 'Couleur des détails' : 'Couleur 2')] : []),
      ...(L.shape === 'city' ? [F.color('color3', 'Couleur des fenêtres 2', true)] : []),
      F.range('strokeW', 'Contour', 0, 2, .05), ...(Number(L.strokeW) > 0 ? [F.color('stroke', 'Couleur du contour')] : []), ...fx];
    case 'text': return [{ key: 'text', label: 'Émoji ou texte', type: 'emoji' }, ...pos, F.range('size', 'Taille', .2, 8, .05), F.range('rot', 'Rotation', -180, 180, 1, '°'),
      F.color('color', 'Couleur (texte)'), F.check('bold', 'Gras'), ...fx];
    case 'particles': return [F.select('particle', 'Type', Object.entries(PARTICLES).map(([k, p]) => [k, p.label])), F.range('count', 'Nombre', 1, 80, 1), F.range('size', 'Taille', .2, 5, .05),
      F.color('color', 'Couleur'), F.color('color2', 'Couleur 2', true), F.color('color3', 'Couleur 3', true),
      F.select('motion', 'Mouvement', Object.entries(MOTIONS)), F.range('speed', 'Durée d’un cycle', .3, 15, .1, ' s'),
      F.range('ax', 'Zone : X', -20, C.w, .5), F.range('ay', 'Zone : Y', -20, C.h, .5), F.range('aw', 'Zone : largeur', 1, C.w + 20, .5), F.range('ah', 'Zone : hauteur', 1, C.h + 20, .5),
      { key: 'seed', label: 'Disposition', type: 'seed' }, F.range('opacity', 'Opacité', 0, 1, .05), F.range('glow', 'Lueur', 0, 4, .1), F.range('blur', 'Flou', 0, 6, .1)];
    case 'image': return [{ key: 'href', label: 'Image', type: 'image' }, ...pos, F.range('w', 'Largeur', 2, C.w * 1.5, .5), F.range('h', 'Hauteur', 2, C.h * 1.5, .5), F.range('size', 'Échelle', .1, 4, .05), F.range('rot', 'Rotation', -180, 180, 1, '°'), F.check('flip', 'Miroir'), ...fx];
    default: return fx;
  }
}
const QUICK_EMOJIS = ['🌸', '✨', '⭐', '💖', '🔥', '❄️', '👑', '🌙', '⚡', '🍀', '🎀', '🦋', '🐾', '🎮', '🎧', '💎', '🌈', '☁️', '🍓', '🍒', '🐱', '🌊', '🍁', '🎵'];

function renderProps() {
  const t = curType(), doc = curDoc(), L = selLayer();
  if (!L) {
    propsEl.replaceChildren(
      h('div', { class: 'panel-title' }, t === 'frame' ? 'Cadre' : 'Nameplate'),
      field('Nom', h('input', { class: 'input', value: doc.name || '', maxlength: 40, oninput: e => commit(t, d => { d.name = e.target.value; }, { soft: true }), onchange: endSoft })),
      field('Auteur', h('input', { class: 'input', value: doc.author || '', maxlength: 40, placeholder: 'Ton pseudo', oninput: e => { LS.set('author', e.target.value); commit(t, d => { d.author = e.target.value; }, { soft: true }); }, onchange: endSoft })),
      h('div', { class: 'panel-title' }, 'Aperçu'),
      field('Pseudo affiché', h('input', { class: 'input', value: ED.pseudo, maxlength: 32, oninput: e => { ED.pseudo = e.target.value; LS.set('pseudo', ED.pseudo); renderStage(); renderPreviews(); } })),
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost small', onclick: async () => { const img = await pickImage(1024 * 1024); if (!img) return; ED.avatar = img.href; LS.set('avatar', ED.avatar); renderEditor(); } }, 'Mon avatar pour l’aperçu'),
        ED.avatar ? h('button', { class: 'btn ghost small', onclick: () => { ED.avatar = null; LS.set('avatar', null); renderEditor(); } }, 'Retirer') : null),
      h('p', { class: 'muted small' }, 'Sélectionne un calque (dans la liste ou en cliquant dessus) pour le régler.'),
      h('div', { class: 'tips' },
        h('strong', null, 'Bon à savoir'),
        t === 'frame'
          ? h('ul', null, h('li', null, 'Le cercle en pointillés est le bord de l’avatar : garde le cœur du dessin autour.'), h('li', null, 'La pastille de statut s’affiche en bas à droite : laisse ce coin assez dégagé.'), h('li', null, 'Les animations tournent dans Midcord, même en petit dans la liste des membres.'))
          : h('ul', null, h('li', null, 'La partie gauche est fondue derrière l’avatar et le pseudo : mets le décor à droite.'), h('li', null, 'La nameplate s’adapte à la largeur : la droite reste toujours visible.'))));
    return;
  }
  const fields = fieldsFor(L, t);
  propsEl.replaceChildren(
    h('div', { class: 'panel-title' }, KINDS[L.kind]?.label || 'Calque', h('div', { class: 'spacer' }),
      h('button', { class: 'ly-btn', title: 'Dupliquer (Ctrl+D)', onclick: duplicateSelected }, '⧉'),
      h('button', { class: 'ly-btn danger', title: 'Supprimer (Suppr)', onclick: deleteSelected }, '🗑')),
    field('Nom du calque', h('input', { class: 'input', value: L.name || '', maxlength: 40, oninput: e => setLayer('name', e.target.value), onchange: endSoft })),
    ...fields.map(f => fieldControl(f, L, t)));
}
function field(label, control, extra) { return h('label', { class: 'field' }, h('span', null, label, extra || null), control); }
function fieldControl(f, L, t) {
  const v = L[f.key];
  switch (f.type) {
    case 'range': {
      const out = h('em', null, fmt(v ?? f.min, f));
      const input = h('input', { type: 'range', min: f.min, max: f.max, step: f.step, value: v ?? f.min });
      input.addEventListener('input', () => { out.textContent = fmt(input.value, f); setLayer(f.key, Number(input.value)); });
      input.addEventListener('change', endSoft);
      return field(f.label, input, out);
    }
    case 'color': {
      const on = /^#[0-9a-f]{6}$/i.test(v || '');
      const input = h('input', { type: 'color', value: on ? v : '#ffffff' });
      input.addEventListener('input', () => setLayer(f.key, input.value));
      input.addEventListener('change', endSoft);
      if (!f.optional) return field(f.label, input);
      return field(f.label, h('div', { class: 'row' },
        h('input', { type: 'checkbox', checked: on, onchange: e => { setLayer(f.key, e.target.checked ? input.value : null, false); renderProps(); } }), on ? input : h('span', { class: 'muted small' }, 'aucune')));
    }
    case 'select': return field(f.label, h('select', { class: 'input', onchange: e => { setLayer(f.key, e.target.value, false); renderProps(); } },
      f.options.map(([k, label]) => h('option', { value: k, selected: (v || f.options[0][0]) === k }, label))));
    case 'check': return h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: !!v, onchange: e => { setLayer(f.key, e.target.checked, false); renderProps(); } }), h('span', null, f.label));
    case 'text': return field(f.label, h('input', { class: 'input', value: v || '', placeholder: f.placeholder || '', oninput: e => setLayer(f.key, e.target.value), onchange: endSoft }));
    case 'shape': return field(f.label, h('div', { class: 'shape-grid' }, Object.entries(SHAPES).map(([k, S]) => h('button', {
      class: 'shape-opt' + ((v || 'circle') === k ? ' active' : ''), title: S.label,
      onclick: () => { setLayer('shape', k, false); renderProps(); },
      html: `<svg viewBox='-8 -8 16 16'><g fill='currentColor' stroke='currentColor' stroke-width='${k === 'halo' ? 1.4 : 0}'>${S.d({ color2: '#7c5cff' }).replace(/fill='none' stroke-width='1.4'/, "fill='none'")}</g></svg>`,
    }))));
    case 'emoji': {
      const input = h('input', { class: 'input', value: v || '', maxlength: 40, oninput: e => setLayer('text', e.target.value), onchange: endSoft });
      return field(f.label, h('div', { class: 'stack' }, input, h('div', { class: 'emoji-grid' }, QUICK_EMOJIS.map(em => h('button', { onclick: () => { setLayer('text', em, false); renderProps(); } }, em)))));
    }
    case 'seed': return field(f.label, h('button', { class: 'btn ghost small', onclick: () => setLayer('seed', Math.floor(Math.random() * 9999), false) }, '🎲 Mélanger'));
    case 'image': return field(f.label, h('div', { class: 'row' },
      v ? h('img', { src: v, class: 'img-thumb' }) : h('span', { class: 'muted small' }, 'aucune'),
      h('button', { class: 'btn ghost small', onclick: async () => { const img = await pickImage(); if (!img) return; commit(t, d => { const LL = d.layers.find(l => l.id === L.id); Object.assign(LL, { href: img.href }); if (!LL.w) Object.assign(LL, fitImage(img, t)); }); renderProps(); } }, 'Changer')));
    default: return null;
  }
}
const fmt = (v, f) => (Math.round(Number(v) * 100) / 100) + (f.suffix || '');

/* ------------------------------ Aperçus façon Midcord ----------------- */
function renderPreviews() {
  const t = curType(), doc = curDoc();
  const uri = svgDataUri(renderSVG(doc));
  const av = size => {
    const el = h('div', { class: 'pv-av', style: { width: size + 'px', height: size + 'px', ...avatarFill() } },
      ED.avatar ? null : h('span', { style: { fontSize: Math.round(size * .38) + 'px' } }, (ED.pseudo || '?').slice(0, 2).toUpperCase()),
      h('i', { class: 'pv-dot' }));
    if (t === 'frame') el.append(h('img', { class: 'pv-frame', src: uri }));
    return el;
  };
  const plateRow = (cls, size, sub) => {
    const row = h('div', { class: 'pv-row ' + cls }, av(size), h('div', { class: 'pv-text' }, h('strong', null, ED.pseudo || 'Toi'), h('small', null, sub)));
    if (t === 'plate') row.prepend(h('i', { class: 'pv-np', style: { backgroundImage: `url("${uri}")` } }));
    return row;
  };
  if (t === 'frame') {
    previewEl.replaceChildren(
      h('div', { class: 'pv-card' }, h('div', { class: 'pv-banner' }), h('div', { class: 'pv-big' }, av(80)), h('strong', null, ED.pseudo || 'Toi'), h('small', null, 'Profil')),
      h('div', { class: 'pv-col' },
        h('div', { class: 'pv-label' }, 'Message'),
        h('div', { class: 'pv-msg' }, av(40), h('div', null, h('strong', null, ED.pseudo || 'Toi', h('span', null, ' Aujourd’hui à 20:15')), h('p', null, 'Regardez mon nouveau cadre ! ✨'))),
        h('div', { class: 'pv-label' }, 'Liste des membres et barre du bas'),
        h('div', { class: 'pv-side' }, plateRow('member', 32, 'En ligne'), plateRow('panel', 34, 'En ligne'))));
  } else {
    previewEl.replaceChildren(
      h('div', { class: 'pv-col' },
        h('div', { class: 'pv-label' }, 'Messages privés (vu par tes amis)'),
        h('div', { class: 'pv-side' }, h('div', { class: 'pv-row' }, h('div', { class: 'pv-av', style: { width: '32px', height: '32px', background: '#3ba55c' } }, h('span', { style: { fontSize: '12px' } }, 'LÉ')), h('div', { class: 'pv-text' }, h('strong', null, 'Léa'), h('small', null, 'Joue à Valorant'))), plateRow('dm', 32, 'Crée des nameplates 🎨'))),
      h('div', { class: 'pv-col' },
        h('div', { class: 'pv-label' }, 'Liste des membres'),
        h('div', { class: 'pv-side' }, plateRow('member', 32, 'En ligne'))),
      h('div', { class: 'pv-col' },
        h('div', { class: 'pv-label' }, 'Ta barre du bas'),
        h('div', { class: 'pv-side panel-bar' }, plateRow('panel', 34, 'En ligne'))));
  }
}

/* ------------------------------ Modèles ------------------------------- */
function openTemplates() {
  const t = curType();
  const list = t === 'frame' ? FRAME_TEMPLATES : PLATE_TEMPLATES;
  openModal({
    title: t === 'frame' ? 'Cadres à remixer' : 'Nameplates à remixer', wide: true,
    body: h('div', null,
      h('p', { class: 'muted' }, 'Choisis un modèle : il s’ouvre comme un projet que tu peux modifier (couleurs, éléments, animations).'),
      h('div', { class: 'tpl-grid ' + t }, list.map(tp => h('button', { class: 'tpl', onclick: async () => {
        if (App.dirty[t] && curDoc().layers.length && !(await confirmBox('Remplacer le projet', 'Ton projet actuel sera remplacé (pense à l’enregistrer avant si tu veux le garder).', 'Remplacer'))) return;
        const d = clone(tp);
        d.layers.forEach(l => { l.id = newId(); });
        d.author = LS.get('author', '');
        d.name = tp.name + ' (remix)';
        commit(t, doc => { doc.layers = d.layers; doc.name = d.name; doc.author = d.author; });
        App.dirty[t] = false;
        ED.sel[t] = null;
        closeModal?.();
        renderEditor();
      } },
      t === 'frame'
        ? h('div', { class: 'tpl-av' }, h('div', { class: 'tpl-disc', style: avatarFill() }), h('img', { src: svgDataUri(renderSVG(tp)) }))
        : h('div', { class: 'tpl-np', style: { backgroundImage: `url("${svgDataUri(renderSVG(tp))}")` } }),
      h('span', null, tp.name))))),
  });
}

/* ------------------------------ Fichiers ------------------------------ */
const FORMAT = { frame: 'midcord-frame', plate: 'midcord-nameplate' };
function exportDoc(t) {
  const doc = curDoc();
  const visible = doc.layers.filter(l => !l.hidden);
  const onlyImage = visible.length === 1 && visible[0].kind === 'image' && !visible[0].anim || false;
  const out = {
    format: FORMAT[t], version: 1,
    name: (doc.name || '').slice(0, 40) || (t === 'frame' ? 'Cadre' : 'Nameplate'),
    author: (doc.author || '').slice(0, 40),
    created: new Date().toISOString(),
    app: 'Better Midcord Studio',
    svg: renderSVG(doc),
    project: { type: t, name: doc.name, author: doc.author, layers: doc.layers },
  };
  // Une image seule (GIF animé par ex.) est gardée telle quelle : elle reste animée
  if (onlyImage && /^data:image\/(png|gif|webp|jpeg);base64,/.test(visible[0].href)) out.image = visible[0].href;
  return JSON.stringify(out);
}
async function saveDoc() {
  const t = curType();
  const doc = curDoc();
  if (!doc.layers.some(l => !l.hidden)) return toast('Ton projet est vide.', 'error');
  const content = exportDoc(t);
  if (content.length > 1.9 * 1024 * 1024) return toast(`Fichier trop lourd pour Midcord (${(content.length / 1048576).toFixed(1)} Mo, 1,9 Mo max) : utilise une image plus légère.`, 'error', 7000);
  try {
    const name = await window.studio.save(t, doc.name || (t === 'frame' ? 'cadre' : 'nameplate'), content);
    if (!name) return;
    App.dirty[t] = false;
    App.updateTitle();
    toast(`Enregistré : ${name}. Dans Midcord : Paramètres → Mon profil → Personnalisation → « Importer ${t === 'frame' ? 'un cadre' : 'une nameplate'} ».`, 'ok', 8000);
  } catch (ex) { toast(ex.message || String(ex), 'error'); }
}
function loadMcFile(text, fileName) {
  let j;
  try { j = JSON.parse(text); } catch { return toast('Ce fichier n’est pas un cadre ou une nameplate Midcord.', 'error'); }
  const t = j.format === FORMAT.frame ? 'frame' : j.format === FORMAT.plate ? 'plate' : null;
  if (!t) return toast('Ce fichier n’est pas un cadre ou une nameplate Midcord.', 'error');
  let doc;
  if (j.project && Array.isArray(j.project.layers)) doc = { type: t, name: j.project.name || j.name, author: j.project.author || j.author, layers: j.project.layers };
  else {
    // Fichier sans projet : on l'ouvre comme une image à retravailler
    const href = j.image || (j.svg ? 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(j.svg))) : null);
    if (!href) return toast('Fichier vide.', 'error');
    const C = CANVAS[t];
    doc = { type: t, name: j.name, author: j.author, layers: [{ ...defaultLayer('image', t), href, w: C.w, h: C.h, x: C.w / 2, y: C.h / 2, name: 'Image' }] };
  }
  doc.layers = doc.layers.filter(l => KINDS[l.kind]).map(l => ({ ...l, id: l.id || newId() }));
  App.setMode(t);
  commit(t, d => { Object.assign(d, doc); });
  App.dirty[t] = false;
  ED.sel[t] = null;
  renderEditor();
  toast(`Ouvert : ${j.name || fileName}${j.author ? ' de ' + j.author : ''}.`, 'ok');
}

/* ------------------------------ Clavier ------------------------------- */
window.addEventListener('keydown', e => {
  if (App.mode === 'theme') return;
  const typing = e.target.closest('input, textarea, select');
  const t = curType();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? redo(t) : undo(t); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); redo(t); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && !typing) { e.preventDefault(); duplicateSelected(); return; }
  if (typing) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { deleteSelected(); return; }
  const L = selLayer();
  if (!L || !e.key.startsWith('Arrow') || L.kind === 'background') return;
  e.preventDefault();
  const step = e.shiftKey ? 5 : .5;
  const kx = L.kind === 'particles' ? 'ax' : 'x', ky = L.kind === 'particles' ? 'ay' : 'y';
  const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0, dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
  commit(t, d => { const LL = d.layers.find(l => l.id === L.id); LL[kx] = Math.round(((Number(LL[kx]) || 0) + dx) * 10) / 10; LL[ky] = Math.round(((Number(LL[ky]) || 0) + dy) * 10) / 10; });
});
window.addEventListener('resize', () => requestAnimationFrame(placeOutline));
