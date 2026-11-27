// Application installable : service worker, bouton « Installer » et raccourcis (?tab=...).
(function () {
  const $ = (id) => document.getElementById(id);

  // ----- Service worker (nécessite localhost ou HTTPS) -----
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => { /* hors contexte sécurisé : l'application reste utilisable */ });
    });
  }

  // ----- Mode sans serveur (ex. version hébergée sur GitHub Pages) -----
  // Sans serveur, seule l'estimation par règles (dans le navigateur) fonctionne : on désactive le reste.
  async function detectServer() {
    let state = 'off';
    try {
      const res = await fetch('api/health', { cache: 'no-store' });
      if (res.ok && (res.headers.get('content-type') || '').includes('json')) state = 'on';
    } catch { /* aucun serveur derrière cette adresse */ }
    document.body.dataset.server = state;
    window.dispatchEvent(new Event('detecteur:server')); // ui.js met à jour les libellés
    if (state === 'on') return;
    $('serverState').hidden = false;
    const pangram = document.querySelector('input[name="engine"][value="pangram"]');
    pangram.disabled = true;
    pangram.closest('.seg-opt').title = 'Pangram demande le serveur local (start.bat).';
    $('importBtn').disabled = true;
    $('importBtn').title = 'Importer un document demande le serveur local (start.bat).';
  }
  detectServer();

  // ----- Raccourcis de l'application installée : /?tab=text | document | rewrite -----
  const TAB_IDS = { text: 'tab-text', document: 'tab-book', rewrite: 'tab-rewrite' };
  const wanted = new URLSearchParams(window.location.search).get('tab');
  if (wanted && TAB_IDS[wanted]) $(TAB_IDS[wanted]).click();

  // ----- Bouton « Installer l'application » (apparaît seulement si le navigateur le permet) -----
  const button = $('installBtn');
  let installEvent = null;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installEvent = event;
    button.hidden = false;
  });

  button.addEventListener('click', async () => {
    if (!installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice;
    installEvent = null;
    button.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    installEvent = null;
    button.hidden = true;
  });
})();
