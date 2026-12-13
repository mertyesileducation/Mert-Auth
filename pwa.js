// Auth Easy: offline support and "install on this computer"
(() => {
  'use strict';
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

  let deferred = null;
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const buttons = () => document.querySelectorAll('[data-install]');
  const hints = () => document.querySelectorAll('[data-install-hint]');

  function refresh() {
    const isInstalled = installed();
    buttons().forEach(b => b.classList.toggle('hidden', !deferred || isInstalled));
    // When the browser cannot show its own prompt (Safari, Firefox, or already dismissed), show manual steps
    hints().forEach(h => h.classList.toggle('hidden', !!deferred || isInstalled));
    document.querySelectorAll('[data-installed]').forEach(el => el.classList.toggle('hidden', !isInstalled));
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    refresh();
  });
  window.addEventListener('appinstalled', () => { deferred = null; refresh(); });

  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-install]');
    if (!btn || !deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    refresh();
  });

  document.addEventListener('DOMContentLoaded', refresh);
})();
