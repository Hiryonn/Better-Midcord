'use strict';
/* =====================================================================
 *  Better Midcord — processus principal
 *  Crée des cadres d'avatar (.mcframe), des nameplates (.mcplate)
 *  et des thèmes (.theme.css) pour Midcord.
 * ===================================================================== */
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const presence = require('./ednid-presence');

// L'appli s'appelait « Better Midcord Studio » : on garde le même dossier de données (projets en cours)
app.setPath('userData', path.join(app.getPath('appData'), 'Better Midcord Studio'));

let win = null;
const MAX_FILE = 8 * 1024 * 1024;

// Dossier des thèmes de Better Midcord (dans Midcord) : %APPDATA%\Ednid Chat\themes
const midcordThemes = () => path.join(app.getPath('appData'), 'Ednid Chat', 'themes');
const safeName = s => String(s || 'mon-theme').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-zA-Z0-9 _-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'mon-theme';

function createWindow() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 1080, minHeight: 680,
    backgroundColor: '#14151a', title: 'Better Midcord', autoHideMenuBar: true,
    ...(process.platform === 'darwin' ? {} : { icon: path.join(__dirname, 'build', 'icon.ico') }),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  if (process.platform !== 'darwin') win.removeMenu();
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  // Ouverture d'un fichier passé en argument (double-clic sur un .mcframe, etc.)
  win.webContents.once('did-finish-load', () => {
    const f = process.argv.slice(1).find(a => /\.(mcframe|mcplate|css)$/i.test(a));
    if (f) sendOpenFile(f);
  });
}
function sendOpenFile(file) {
  try {
    if (fs.statSync(file).size > MAX_FILE) return;
    win.webContents.send('open-file', { name: path.basename(file), content: fs.readFileSync(file, 'utf8') });
  } catch { /* fichier illisible */ }
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_e, argv) => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
    const f = argv.find(a => /\.(mcframe|mcplate|css)$/i.test(a));
    if (f) sendOpenFile(f);
  });
  app.whenReady().then(() => {
    // Mac : sans menu, ⌘C, ⌘V et ⌘Q ne marchent pas
    if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: app.name, submenu: [{ role: 'hide', label: 'Masquer' }, { role: 'quit', label: 'Quitter' }] },
      { label: 'Édition', submenu: [{ role: 'cut', label: 'Couper' }, { role: 'copy', label: 'Copier' }, { role: 'paste', label: 'Coller' }, { role: 'selectAll', label: 'Tout sélectionner' }] },
    ]));
    else Menu.setApplicationMenu(null);
    createWindow();
  });
}
app.on('window-all-closed', () => { presence.clearActivity(); app.quit(); });

/* ------------------------------ Fichiers ------------------------------ */
const FILTERS = {
  frame: [{ name: 'Cadre Midcord', extensions: ['mcframe'] }],
  plate: [{ name: 'Nameplate Midcord', extensions: ['mcplate'] }],
  theme: [{ name: 'Thème Better Midcord', extensions: ['css'] }],
  any: [{ name: 'Créations Midcord', extensions: ['mcframe', 'mcplate', 'css'] }],
};
ipcMain.handle('file-open', async (_e, kind) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: FILTERS[kind] || FILTERS.any });
  if (r.canceled || !r.filePaths[0]) return null;
  const file = r.filePaths[0];
  if (fs.statSync(file).size > MAX_FILE) throw new Error('Fichier trop gros (8 Mo maximum).');
  return { name: path.basename(file), content: fs.readFileSync(file, 'utf8') };
});
ipcMain.handle('file-save', async (_e, kind, suggested, content) => {
  if (String(content).length > MAX_FILE) throw new Error('Fichier trop gros (8 Mo maximum).');
  const ext = { frame: '.mcframe', plate: '.mcplate', theme: '.theme.css' }[kind] || '.txt';
  const r = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('documents'), safeName(suggested) + ext),
    filters: FILTERS[kind] || FILTERS.any,
  });
  if (r.canceled || !r.filePath) return null;
  let file = r.filePath;
  if (kind === 'theme' && !/\.theme\.css$/i.test(file)) file = file.replace(/(\.css)?$/i, '.theme.css');
  fs.writeFileSync(file, String(content), 'utf8');
  return path.basename(file);
});
ipcMain.handle('show-in-folder', (_e, name) => shell.showItemInFolder(path.join(app.getPath('documents'), name)));

/* ------------------------------ Midcord ------------------------------- */
ipcMain.handle('theme-install', (_e, name, css) => {
  if (String(css).length > 2 * 1024 * 1024) throw new Error('Thème trop gros pour Midcord (2 Mo maximum) : allège l’image de fond.');
  const dir = midcordThemes();
  fs.mkdirSync(dir, { recursive: true });
  const file = safeName(name) + '.theme.css';
  fs.writeFileSync(path.join(dir, file), String(css), 'utf8');
  return file;
});
ipcMain.handle('themes-folder', () => {
  fs.mkdirSync(midcordThemes(), { recursive: true });
  return shell.openPath(midcordThemes());
});

/* ------------------------------ Launcher Ednid Factory ---------------- */
ipcMain.handle('presence', (_e, details, state) => {
  if (details) presence.setActivity({ details: String(details).slice(0, 80), state: state ? String(state).slice(0, 80) : undefined, startedAt: Date.now() });
  else presence.clearActivity();
  return true;
});
ipcMain.handle('version', () => app.getVersion());
