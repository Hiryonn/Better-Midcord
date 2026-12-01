'use strict';
/* =====================================================================
 *  Éditeur de thèmes Better Midcord (.theme.css)
 * ===================================================================== */
const THEME_VARS = [
  ['bg0', '--bg-0', 'Barre des serveurs, fenêtres'],
  ['bg1', '--bg-1', 'Barre latérale, membres'],
  ['bg2', '--bg-2', 'Zone des messages'],
  ['bg3', '--bg-3', 'Champs, zone de saisie'],
  ['bg4', '--bg-4', 'Boutons secondaires'],
  ['text', '--text', 'Texte principal'],
  ['text2', '--text-2', 'Texte secondaire'],
  ['muted', '--muted', 'Texte discret'],
  ['msg', '--msg-text', 'Texte des messages'],
  ['accent', '--accent', 'Couleur d’accent'],
  ['accent2', '--accent-2', 'Accent clair (liens, mentions)'],
  ['green', '--green', 'En ligne, succès'],
  ['red', '--red', 'Ne pas déranger, danger'],
  ['yellow', '--yellow', 'Absent, avertissement'],
];
const FONTS = [['', 'Police de Midcord'], ['"Segoe UI", sans-serif', 'Segoe UI'], ['"Trebuchet MS", sans-serif', 'Trebuchet'], ['Verdana, sans-serif', 'Verdana'], ['Georgia, serif', 'Georgia'],
  ['"Comic Sans MS", cursive', 'Comic Sans'], ['Consolas, monospace', 'Consolas'], ['"Franklin Gothic Medium", sans-serif', 'Franklin Gothic'], ['"Palatino Linotype", serif', 'Palatino'], ['Impact, sans-serif', 'Impact']];

const base = { bg0: '#111216', bg1: '#17181d', bg2: '#1e1f25', bg3: '#26272e', bg4: '#2f3038', text: '#e6e6eb', text2: '#b5b6c0', muted: '#858694', msg: '#dfe0e6', accent: '#7c5cff', accent2: '#9a80ff', green: '#23a55a', red: '#f0464a', yellow: '#f0b232' };
const THEME_PRESETS = [
  { name: 'Midcord', light: false, colors: { ...base } },
  { name: 'Clair', light: true, colors: { ...base, bg0: '#e3e5e8', bg1: '#f2f3f5', bg2: '#ffffff', bg3: '#ebedef', bg4: '#d4d7dc', text: '#1e1f24', text2: '#3d3f48', muted: '#6b6d78', msg: '#2b2d35', accent: '#5865f2', accent2: '#4752c4' } },
  { name: 'OLED', light: false, colors: { ...base, bg0: '#000000', bg1: '#050505', bg2: '#0a0a0a', bg3: '#141414', bg4: '#1f1f1f', accent: '#ffffff', accent2: '#cfcfcf' } },
  { name: 'Sakura', light: false, colors: { ...base, bg0: '#1c1020', bg1: '#251528', bg2: '#2e1a31', bg3: '#3b2340', bg4: '#4a2c50', text: '#fbe7f2', text2: '#e9c6d8', muted: '#b48aa3', msg: '#f6dcea', accent: '#ff7fb0', accent2: '#ffb3d1' } },
  { name: 'Océan', light: false, colors: { ...base, bg0: '#06141f', bg1: '#0a1d2b', bg2: '#0e2636', bg3: '#153347', bg4: '#1d4259', text: '#e3f4ff', text2: '#b4d6ea', muted: '#7aa2b8', msg: '#d8eefb', accent: '#2fb5e8', accent2: '#79d4f5' } },
  { name: 'Forêt', light: false, colors: { ...base, bg0: '#0d1610', bg1: '#121e16', bg2: '#17271c', bg3: '#203427', bg4: '#2a4332', text: '#e7f3e9', text2: '#bcd6c1', muted: '#86a48d', msg: '#dcecdf', accent: '#4cc970', accent2: '#8ee3a6' } },
  { name: 'Synthwave', light: false, colors: { ...base, bg0: '#120024', bg1: '#1a0533', bg2: '#230a42', bg3: '#2f1155', bg4: '#3d1a6b', text: '#fde7ff', text2: '#e0b8f2', muted: '#a37cc2', msg: '#f8dcff', accent: '#ff2e88', accent2: '#ffe45e' } },
  { name: 'Café', light: false, colors: { ...base, bg0: '#17110d', bg1: '#1f1712', bg2: '#271d17', bg3: '#33271f', bg4: '#41332a', text: '#f3e9e0', text2: '#d6c3b3', muted: '#a38d7b', msg: '#eee0d3', accent: '#d38b4c', accent2: '#e9b17e' } },
];

const TH = { doc: null };
function defaultTheme() {
  const p = THEME_PRESETS[0];
  return { name: 'Mon thème', author: LS.get('author', ''), description: 'Créé avec Better Midcord Studio', version: '1.0.0', light: p.light, colors: { ...p.colors },
    radius: 10, font: '', fontSize: 0, image: null, imageBlur: 0, imageDim: .35, panels: .82, css: '' };
}
function loadTheme() {
  const saved = LS.get('theme', null);
  TH.doc = saved && saved.colors ? { ...defaultTheme(), ...saved, colors: { ...base, ...saved.colors } } : defaultTheme();
}
const saveTheme = debounce(() => LS.set('theme', TH.doc), 400);

/* ------------------------------ Génération du CSS --------------------- */
const rgba = (hex, a) => {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  return m ? `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${a})` : hex;
};
const b64 = s => btoa(unescape(encodeURIComponent(s)));
const unb64 = s => decodeURIComponent(escape(atob(s)));
function themeCSS(d) {
  const clean = s => String(s || '').replace(/\*\//g, '').replace(/[\r\n]+/g, ' ').slice(0, 120);
  const project = { ...d, image: d.image ? 'IN_CSS' : null };
  const img = d.image;
  const a = img ? Math.max(.3, Math.min(1, d.panels)) : 1;
  const vars = THEME_VARS.map(([k, v]) => {
    let c = d.colors[k];
    if (img && ['bg0', 'bg1', 'bg2', 'bg3'].includes(k)) c = rgba(c, k === 'bg3' ? Math.min(1, a + .08) : a);
    return `  ${v}: ${c};`;
  });
  vars.push(`  --bg-hover: ${d.light ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.05)'};`, `  --bg-active: ${d.light ? 'rgba(0, 0, 0, 0.09)' : 'rgba(255, 255, 255, 0.09)'};`,
    `  --line: ${d.light ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.07)'};`, `  --radius: ${d.radius}px;`, `  color-scheme: ${d.light ? 'light' : 'dark'};`);
  if (d.font) vars.push(`  --app-font: ${d.font};`);
  if (d.fontSize) vars.push(`  --app-size: ${d.fontSize}px;`);
  if (img) vars.push(`  --bms-bg: url("${img}");`);
  let css = `/**
 * @name ${clean(d.name) || 'Mon thème'}
 * @description ${clean(d.description)}
 * @author ${clean(d.author)}
 * @version ${clean(d.version) || '1.0.0'}
 */
/* @studio ${b64(JSON.stringify(project))} */

:root {
${vars.join('\n')}
}
`;
  if (d.radius !== 10) css += `
/* Arrondis */
.btn, .input, .composer-box, .menu, .popover > *, .msg-actions, .side-item, .chan, .member { border-radius: ${Math.round(d.radius * .8)}px; }
.modal, .profile-card, .embed, .poll, .event-card { border-radius: ${Math.round(d.radius * 1.2)}px; }
`;
  if (img) css += `
/* Image de fond */
html { background: #000 !important; }
body { background: transparent !important; }
body::before { content: ''; position: fixed; inset: -${Math.ceil(d.imageBlur * 2) + 2}px; z-index: -1; pointer-events: none;
  background: var(--bms-bg) center / cover no-repeat; filter: blur(${d.imageBlur}px) brightness(${Math.round((1 - d.imageDim) * 100) / 100}); }
.modal, .menu, .popover > *, .profile-card, #members, #sidebar, #rail { backdrop-filter: blur(14px); }
`;
  if (d.css && d.css.trim()) css += `\n/* CSS perso */\n${d.css.trim()}\n`;
  return css;
}
function parseThemeCSS(text) {
  const m = /@studio\s+([A-Za-z0-9+/=]+)/.exec(text);
  if (!m) return null;
  try {
    const d = JSON.parse(unb64(m[1]));
    if (d.image === 'IN_CSS') { const im = /--bms-bg:\s*url\("([^"]+)"\)/.exec(text); d.image = im ? im[1] : null; }
    return { ...defaultTheme(), ...d, colors: { ...base, ...(d.colors || {}) } };
  } catch { return null; }
}

/* ------------------------------ Interface ----------------------------- */
let thPreview, thForm;
function buildThemeEditor(root) {
  thForm = h('div', { class: 'th-form' });
  thPreview = h('iframe', { class: 'th-frame', sandbox: '' });
  root.replaceChildren(
    h('aside', { class: 'left wide' }, thForm),
    h('section', { class: 'center' },
      h('div', { class: 'panel-title' }, 'Aperçu en direct', h('div', { class: 'spacer' }), h('span', { class: 'muted small' }, 'Les vrais écrans de Midcord prennent les mêmes couleurs')),
      h('div', { class: 'th-preview' }, thPreview)));
  renderThemeForm();
  renderThemePreview();
}
function setTheme(mut, redrawForm = false) {
  mut(TH.doc);
  saveTheme();
  App.dirty.theme = true;
  App.updateTitle();
  renderThemePreviewSoon();
  if (redrawForm) renderThemeForm();
}
const renderThemePreviewSoon = debounce(() => renderThemePreview(), 120);

function renderThemeForm() {
  const d = TH.doc;
  const section = (title, ...kids) => h('div', { class: 'th-sec' }, h('div', { class: 'panel-title' }, title), ...kids);
  const range = (label, key, min, max, step, fmtFn) => {
    const out = h('em', null, fmtFn(d[key]));
    const input = h('input', { type: 'range', min, max, step, value: d[key] });
    input.addEventListener('input', () => { out.textContent = fmtFn(Number(input.value)); setTheme(x => { x[key] = Number(input.value); }); });
    return h('label', { class: 'field' }, h('span', null, label, out), input);
  };
  thForm.replaceChildren(
    section('Thème',
      field('Nom', h('input', { class: 'input', value: d.name, maxlength: 60, oninput: e => setTheme(x => { x.name = e.target.value; }) })),
      field('Auteur', h('input', { class: 'input', value: d.author, maxlength: 40, oninput: e => { LS.set('author', e.target.value); setTheme(x => { x.author = e.target.value; }); } })),
      field('Description', h('input', { class: 'input', value: d.description, maxlength: 120, oninput: e => setTheme(x => { x.description = e.target.value; }) }))),
    section('Partir d’un modèle',
      h('div', { class: 'preset-grid' }, THEME_PRESETS.map(p => h('button', { class: 'preset', title: p.name, onclick: () => setTheme(x => { x.colors = { ...p.colors }; x.light = p.light; if (/^Mon thème/.test(x.name) || THEME_PRESETS.some(q => q.name === x.name)) x.name = p.name; }, true) },
        h('div', { class: 'preset-sw' }, ['bg0', 'bg2', 'accent', 'text'].map(k => h('i', { style: { background: p.colors[k] } }))), p.name)))),
    section('Couleurs',
      h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: d.light, onchange: e => setTheme(x => { x.light = e.target.checked; }) }), h('span', null, 'Thème clair (barres de défilement et champs clairs)')),
      h('div', { class: 'color-list' }, THEME_VARS.map(([k, , label]) => h('label', { class: 'color-row' },
        h('input', { type: 'color', value: d.colors[k], oninput: e => setTheme(x => { x.colors[k] = e.target.value; }) }), h('span', null, label))))),
    section('Texte et formes',
      field('Police', h('select', { class: 'input', onchange: e => setTheme(x => { x.font = e.target.value; }) }, FONTS.map(([v, l]) => h('option', { value: v, selected: d.font === v, style: { fontFamily: v || 'inherit' } }, l)))),
      range('Taille du texte', 'fontSize', 0, 19, 1, v => (v ? v + ' px' : 'par défaut')),
      range('Arrondi des coins', 'radius', 0, 20, 1, v => v + ' px')),
    section('Image de fond',
      h('div', { class: 'row' },
        d.image ? h('img', { class: 'img-thumb wide', src: d.image }) : h('span', { class: 'muted small' }, 'Aucune image'),
        h('button', { class: 'btn ghost small', onclick: async () => { const img = await pickImage(1.5 * 1024 * 1024); if (img) setTheme(x => { x.image = img.href; }, true); } }, d.image ? 'Changer' : 'Choisir une image'),
        d.image ? h('button', { class: 'btn ghost small', onclick: () => setTheme(x => { x.image = null; }, true) }, 'Retirer') : null),
      d.image ? [range('Transparence des panneaux', 'panels', .3, 1, .01, v => Math.round((1 - v) * 100) + ' %'), range('Flou', 'imageBlur', 0, 20, 1, v => v + ' px'), range('Assombrir', 'imageDim', 0, .9, .05, v => Math.round(v * 100) + ' %')] : null,
      h('p', { class: 'muted small' }, 'L’image est rangée dans le thème : 1,5 Mo maximum.')),
    section('CSS perso (avancé)',
      h('textarea', { class: 'input code', rows: 6, spellcheck: 'false', placeholder: '.msg-content { font-size: 16px; }', oninput: e => setTheme(x => { x.css = e.target.value; }) }, d.css)));
}

function renderThemePreview() {
  const css = themeCSS(TH.doc);
  thPreview.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>${MOCK_CSS}</style><style>${css.replace(/<\/style/gi, '')}</style></head><body>${MOCK_HTML}</body></html>`;
}
async function saveThemeFile() {
  const css = themeCSS(TH.doc);
  try {
    const name = await window.studio.save('theme', TH.doc.name, css);
    if (!name) return;
    App.dirty.theme = false; App.updateTitle();
    toast(`Enregistré : ${name}. Pour l’utiliser : « Installer dans Midcord », ou glisse le fichier dans le dossier des thèmes.`, 'ok', 7000);
  } catch (ex) { toast(ex.message || String(ex), 'error'); }
}
async function installTheme() {
  try {
    const file = await window.studio.installTheme(TH.doc.name, themeCSS(TH.doc));
    toast(`Installé (${file}). Dans Midcord : Paramètres → Thèmes et plugins, active « ${TH.doc.name} ». Les modifications suivantes s’appliquent en direct si tu réinstalles.`, 'ok', 9000);
  } catch (ex) { toast(ex.message || String(ex), 'error', 7000); }
}
function loadThemeFile(text, fileName) {
  const d = parseThemeCSS(text);
  if (d) {
    TH.doc = d;
  } else {
    // Thème écrit à la main : on le garde comme CSS perso
    const name = (/@name\s+([^\n*]+)/.exec(text) || [])[1];
    TH.doc = { ...defaultTheme(), name: (name || fileName.replace(/\.theme\.css$|\.css$/i, '')).trim(), css: text.replace(/\/\*\*[\s\S]*?\*\//, '').trim() };
    toast('Ce thème n’a pas été fait avec le studio : son CSS est dans « CSS perso ».', 'info', 6000);
  }
  saveTheme();
  App.dirty.theme = false;
  App.setMode('theme');
}

/* ------------------------------ Faux Midcord pour l'aperçu ------------ */
const MOCK_CSS = `
:root { --bg-0:#111216; --bg-1:#17181d; --bg-2:#1e1f25; --bg-3:#26272e; --bg-4:#2f3038; --bg-hover:rgba(255,255,255,.05); --bg-active:rgba(255,255,255,.09); --line:rgba(255,255,255,.07);
  --text:#e6e6eb; --text-2:#b5b6c0; --muted:#858694; --accent:#7c5cff; --accent-2:#9a80ff; --green:#23a55a; --red:#f0464a; --yellow:#f0b232; --radius:10px;
  font-family: var(--app-font, "Segoe UI", "Inter", system-ui, sans-serif); color: var(--text); font-size: var(--app-size, 15px); }
* { box-sizing: border-box; }
html, body { margin:0; height:100%; background: var(--bg-1); overflow:hidden; }
#app { display:grid; grid-template-columns: 64px 220px 1fr 200px; height:100%; }
#rail { background: var(--bg-0); display:flex; flex-direction:column; align-items:center; gap:8px; padding:12px 0; }
.sv { width:44px; height:44px; border-radius:50%; background: var(--bg-3); display:flex; align-items:center; justify-content:center; font-weight:700; font-size:13px; color: var(--text-2); }
.sv.active { border-radius:14px; background: var(--accent); color:#fff; }
#sidebar { background: var(--bg-1); display:flex; flex-direction:column; min-width:0; }
#side-head { padding:14px 14px; font-weight:700; border-bottom:1px solid var(--line); }
.cat { margin:14px 10px 4px; font-size:11px; font-weight:700; text-transform:uppercase; color: var(--muted); }
.chan { margin:1px 8px; padding:6px 8px; border-radius:6px; color: var(--muted); font-size:14px; }
.chan.active { background: var(--bg-active); color: var(--text); }
.chan.unread { color: var(--text); font-weight:600; }
#user-panel { margin-top:auto; background: var(--bg-0); padding:8px; display:flex; align-items:center; gap:8px; }
.av { width:32px; height:32px; border-radius:50%; flex-shrink:0; position:relative; }
.av i { position:absolute; right:-2px; bottom:-2px; width:12px; height:12px; border-radius:50%; background: var(--green); border:3px solid var(--bg-0); }
.u small { display:block; color: var(--muted); font-size:12px; }
#main { background: var(--bg-2); display:flex; flex-direction:column; min-width:0; }
#head { padding:12px 16px; border-bottom:1px solid var(--line); font-weight:700; }
.msgs { flex:1; padding:10px 0; overflow:hidden; }
.msg { display:flex; gap:12px; padding:6px 16px; }
.msg:hover { background: var(--bg-hover); }
.msg .av { width:40px; height:40px; }
.who { font-weight:600; } .who span { color: var(--muted); font-size:12px; font-weight:400; margin-left:6px; }
.txt { color: var(--msg-text, #dfe0e6); line-height:1.45; }
.mention { background: color-mix(in srgb, var(--accent) 25%, transparent); color: var(--accent-2); border-radius:4px; padding:0 2px; }
a { color: var(--accent-2); }
.react { display:inline-flex; gap:4px; margin-top:4px; padding:2px 8px; border-radius:8px; background: var(--bg-3); border:1px solid var(--accent); font-size:13px; }
.composer { margin:0 16px 16px; }
.composer-box { background: var(--bg-3); border-radius:10px; padding:11px 14px; color: var(--muted); }
#members { background: var(--bg-1); padding:12px 8px; }
.member { display:flex; align-items:center; gap:10px; padding:6px 8px; border-radius:6px; }
.member.off { opacity:.4; }
.btn { display:inline-block; background: var(--accent); color:#fff; padding:7px 14px; border-radius:8px; font-size:13px; font-weight:600; margin:6px 16px 0 0; }
.btn.ghost { background: var(--bg-4); color: var(--text); }
.modal { position:absolute; right:230px; bottom:90px; width:250px; background: var(--bg-0); border:1px solid var(--line); border-radius:12px; padding:14px; box-shadow:0 12px 30px rgba(0,0,0,.45); }
.modal h4 { margin:0 0 8px; } .input { background: var(--bg-3); border-radius:8px; padding:8px 10px; color: var(--text-2); font-size:13px; margin-bottom:8px; }
.dots { display:flex; gap:6px; } .dots i { width:12px; height:12px; border-radius:50%; }
`;
const MOCK_HTML = `<div id="app">
<nav id="rail"><div class="sv active">EF</div><div class="sv">AM</div><div class="sv">🎮</div><div class="sv" style="color:var(--green)">+</div></nav>
<aside id="sidebar"><div id="side-head">Ednid Factory</div>
<div class="cat">Salons textuels</div><div class="chan active"># général</div><div class="chan unread"># annonces</div><div class="chan"># média</div>
<div class="cat">Salons vocaux</div><div class="chan">🔊 Général</div>
<div id="user-panel"><div class="av" style="background:linear-gradient(135deg,#5b3df5,#eb459e)"><i></i></div><div class="u"><b>Toi</b><small>En ligne</small></div></div></aside>
<main id="main"><div id="head"># général</div><div class="msgs">
<div class="msg"><div class="av" style="background:#f0b232"></div><div><div class="who">Léa<span>Aujourd’hui à 20:12</span></div><div class="txt">Le nouveau thème rend trop bien 😍 <a>regarde ça</a></div><div class="react">🔥 3</div></div></div>
<div class="msg"><div class="av" style="background:#23a55a"></div><div><div class="who">Hiryonn<span>Aujourd’hui à 20:13</span></div><div class="txt"><span class="mention">@Toi</span> tu me l’envoies ?</div></div></div>
<div class="msg"><div class="av" style="background:linear-gradient(135deg,#5b3df5,#eb459e)"></div><div><div class="who">Toi<span>Aujourd’hui à 20:14</span></div><div class="txt">Je le partage dans #thèmes 👌</div><span class="btn">Installer</span><span class="btn ghost">Plus tard</span></div></div>
</div><div class="composer"><div class="composer-box">Envoyer un message dans #général</div></div></main>
<aside id="members"><div class="cat">En ligne — 2</div><div class="member"><div class="av" style="background:#f0b232"><i></i></div>Léa</div><div class="member"><div class="av" style="background:#23a55a"><i style="background:var(--yellow)"></i></div>Hiryonn</div>
<div class="cat">Hors ligne — 1</div><div class="member off"><div class="av" style="background:#858694"></div>Bob</div></aside>
<div class="modal"><h4>Paramètres</h4><div class="input">Nom d’affichage</div><div class="dots"><i style="background:var(--green)"></i><i style="background:var(--yellow)"></i><i style="background:var(--red)"></i></div></div>
</div>`;
