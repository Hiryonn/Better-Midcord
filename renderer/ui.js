'use strict';
/* Petits outils d'interface partagés */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  const add = c => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c instanceof Node ? c : document.createTextNode(String(c))); };
  kids.forEach(add);
  return el;
}
const $ = s => document.querySelector(s);
const LS = {
  get(k, d) { try { const v = localStorage.getItem('bms:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('bms:' + k, JSON.stringify(v)); } catch { /* plein (grosses images) */ } },
};
function toast(text, kind = 'info', ms = 3800) {
  const el = h('div', { class: 'toast ' + kind }, text);
  $('#toasts').append(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
}
let closeModal = null;
function openModal({ title, body, actions = [], wide = false }) {
  if (closeModal) closeModal();
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); if (closeModal === close) closeModal = null; };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const wrap = h('div', { class: 'modal-back', onmousedown: e => { if (e.target === wrap) close(); } },
    h('div', { class: 'modal' + (wide ? ' wide' : '') },
      h('div', { class: 'modal-head' }, h('h2', null, title), h('button', { class: 'x', onclick: close }, '✕')),
      h('div', { class: 'modal-body' }, body),
      actions.length ? h('div', { class: 'modal-actions' }, actions.map(a => h('button', { class: 'btn ' + (a.kind || ''), onclick: async () => { if ((await a.onClick?.()) !== false) close(); } }, a.label))) : null));
  $('#modal-root').append(wrap);
  document.addEventListener('keydown', onKey);
  closeModal = close;
  return close;
}
function confirmBox(title, text, ok = 'Continuer') {
  return new Promise(res => {
    let done = false;
    openModal({ title, body: h('p', null, text), actions: [{ label: 'Annuler', kind: 'ghost', onClick: () => { done = true; res(false); } }, { label: ok, onClick: () => { done = true; res(true); } }] });
    const obs = new MutationObserver(() => { if (!$('#modal-root').children.length && !done) { obs.disconnect(); res(false); } });
    obs.observe($('#modal-root'), { childList: true });
  });
}
/* Lit un fichier image choisi par l'utilisateur en data URI */
function pickImage(maxBytes = 2 * 1024 * 1024) {
  return new Promise(res => {
    const input = h('input', { type: 'file', accept: 'image/png,image/gif,image/webp,image/jpeg,image/svg+xml' });
    input.addEventListener('change', () => {
      const f = input.files[0];
      if (!f) return res(null);
      if (f.size > maxBytes) { toast(`Image trop lourde (${Math.round(f.size / 1024)} Ko) : ${Math.round(maxBytes / 1024)} Ko maximum.`, 'error'); return res(null); }
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => res({ href: r.result, w: img.naturalWidth || 100, h: img.naturalHeight || 100, type: f.type, name: f.name });
        img.onerror = () => { toast('Image illisible.', 'error'); res(null); };
        img.src = r.result;
      };
      r.readAsDataURL(f);
    });
    input.click();
  });
}
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
