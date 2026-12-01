'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studio', {
  open: kind => ipcRenderer.invoke('file-open', kind),
  save: (kind, name, content) => ipcRenderer.invoke('file-save', kind, name, content),
  installTheme: (name, css) => ipcRenderer.invoke('theme-install', name, css),
  themesFolder: () => ipcRenderer.invoke('themes-folder'),
  presence: (details, state) => ipcRenderer.invoke('presence', details, state),
  version: () => ipcRenderer.invoke('version'),
  onOpenFile: cb => ipcRenderer.on('open-file', (_e, f) => cb(f)),
});
