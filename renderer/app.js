'use strict';
/* =====================================================================
 *  Better Midcord Studio — démarrage, onglets, barre du haut
 * ===================================================================== */
const App = {
  mode: LS.get('mode', 'frame'),
  dirty: { frame: false, plate: false, theme: false },
  setMode(m) {
    App.mode = m;
    LS.set('mode', m);
    renderTabs();
    renderActions();
    if (m === 'theme') buildThemeEditor($('#work'));
    else { buildEditor($('#work')); renderEditor(); }
    $('#work').className = 'work ' + m;
    App.updateTitle();
    const label = { frame: 'Crée un cadre d’avatar', plate: 'Crée une nameplate', theme: 'Crée un thème' }[m];
    const name = m === 'theme' ? TH.doc.name : ED.docs[m].name;
    window.studio?.presence(label, name ? `« ${name} »` : 'Better Midcord Studio').catch(() => {});
  },
  updateTitle() {
    const m = App.mode;
    const name = m === 'theme' ? TH.doc?.name : ED.docs[m]?.name;
    document.title = `${App.dirty[m] ? '• ' : ''}${name || 'Sans titre'} — Better Midcord Studio`;
  },
};

const TABS = [['frame', '◯', 'Cadres'], ['plate', '▭', 'Nameplates'], ['theme', '🎨', 'Thèmes']];
function renderTabs() {
  $('#tabs').replaceChildren(...TABS.map(([m, ic, label]) => h('button', { class: 'tab' + (App.mode === m ? ' active' : ''), onclick: () => App.setMode(m) }, h('span', null, ic), label)));
}
function renderActions() {
  const m = App.mode;
  const btn = (label, onClick, kind = 'ghost', title) => h('button', { class: 'btn small ' + kind, onclick: onClick, title }, label);
  if (m === 'theme') {
    $('#top-actions').replaceChildren(
      btn('Nouveau', async () => { if (App.dirty.theme && !(await confirmBox('Nouveau thème', 'Repartir d’un thème vierge ? Ce qui n’est pas enregistré sera perdu.', 'Nouveau'))) return; TH.doc = defaultTheme(); saveTheme(); App.dirty.theme = false; App.setMode('theme'); }),
      btn('Ouvrir…', () => openFile('theme')),
      btn('Enregistrer…', saveThemeFile),
      btn('Dossier des thèmes', () => window.studio.themesFolder(), 'ghost', 'Ouvre le dossier des thèmes de Midcord'),
      btn('Installer dans Midcord', installTheme, ''));
    return;
  }
  $('#top-actions').replaceChildren(
    btn('Nouveau', async () => {
      if (App.dirty[m] && ED.docs[m].layers.length && !(await confirmBox('Nouveau projet', 'Repartir d’un projet vide ? Ce qui n’est pas enregistré sera perdu.', 'Nouveau'))) return;
      ED.docs[m] = blankDoc(m); ED.sel[m] = null; ED.undo[m] = []; ED.redo[m] = []; saveLocal(m); App.dirty[m] = false; renderEditor();
    }),
    btn('Modèles', () => openTemplates()),
    btn('Ouvrir…', () => openFile(m)),
    btn(m === 'frame' ? 'Enregistrer le cadre…' : 'Enregistrer la nameplate…', saveDoc, ''));
}
async function openFile(kind) {
  try {
    const f = await window.studio.open(kind);
    if (f) routeFile(f);
  } catch (ex) { toast(ex.message || String(ex), 'error'); }
}
function routeFile(f) {
  if (/\.css$/i.test(f.name)) return loadThemeFile(f.content, f.name);
  loadMcFile(f.content, f.name);
}

/* Glisser-déposer un fichier sur la fenêtre */
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => {
  e.preventDefault();
  const file = e.dataTransfer.files[0];
  if (!file) return;
  if (/\.(mcframe|mcplate|css)$/i.test(file.name)) {
    const r = new FileReader();
    r.onload = () => routeFile({ name: file.name, content: r.result });
    r.readAsText(file);
  } else if (/^image\//.test(file.type) && App.mode !== 'theme') {
    toast('Pour une image : « Importer une image » à gauche, ou « + Ajouter → Image ».', 'info');
  }
});
window.studio?.onOpenFile(routeFile);

/* Démarrage */
loadDocs();
loadTheme();
renderTabs();
App.setMode(['frame', 'plate', 'theme'].includes(App.mode) ? App.mode : 'frame');
