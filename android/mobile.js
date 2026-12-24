'use strict';
// Better Midcord sur téléphone : panneaux Calques / Réglages / Aperçu, menu ⋮, touche Retour.
(() => {
  const top = document.getElementById('top');
  const actions = document.getElementById('top-actions');
  const tabs = document.getElementById('tabs');
  document.body.append(tabs);
  tabs.before(document.getElementById('work'));

  const more = document.createElement('button');
  more.className = 'm-rond';
  more.setAttribute('aria-label', 'Menu');
  more.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5h.01M12 12h.01M12 19h.01"/></svg>';
  more.onclick = () => {
    for (const b of actions.children) if (/^(Dossier des thèmes|Installer dans Midcord)$/.test(b.textContent)) b.classList.add('pc');
    actions.classList.toggle('ouvert');
  };
  top.append(more);
  document.addEventListener('click', (e) => {
    if (!more.contains(e.target)) actions.classList.remove('ouvert');
  });

  const bar = document.createElement('div');
  bar.className = 'm-panneaux';
  const show = (p) => {
    document.body.dataset.panneau = p;
    for (const b of bar.children) b.classList.toggle('on', b.dataset.p === p);
  };
  for (const [p, label] of [['calques', 'Calques'], ['reglages', 'Réglages'], ['apercu', 'Aperçu']]) {
    const b = document.createElement('button');
    b.dataset.p = p;
    b.textContent = label;
    b.onclick = () => show(p);
    bar.append(b);
  }
  // L'espace de travail est refait à chaque changement d'onglet
  const work = document.getElementById('work');
  const place = () => {
    if (!work.contains(bar)) work.append(bar);
    if (App.mode === 'theme' && document.body.dataset.panneau === 'calques') show('reglages');
  };
  new MutationObserver(place).observe(work, { childList: true, attributes: true });
  show('calques');
  place();
  // Toucher un élément de la scène montre ses réglages
  work.addEventListener('click', (e) => {
    if (e.target.closest('.st-svg [data-layer]') || (e.target.closest('.layer') && !e.target.closest('.ly-btn'))) show('reglages');
  });

  window.ednidRetour = () => {
    if (actions.classList.contains('ouvert')) { actions.classList.remove('ouvert'); return true; }
    const modal = document.querySelector('.modal-back .x');
    if (modal) { modal.click(); return true; }
    const menu = document.querySelector('body > .menu');
    if (menu) { menu.remove(); return true; }
    const first = App.mode === 'theme' ? 'reglages' : 'calques';
    if (document.body.dataset.panneau !== first) { show(first); return true; }
    return false;
  };
})();
