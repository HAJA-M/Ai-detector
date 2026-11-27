// Comportements de l'interface : navigation, pastilles de langue, confidentialité, historique, glisser-déposer.
(function () {
  const $ = (id) => document.getElementById(id);
  const tabs = [...document.querySelectorAll('.tab')];

  // ----- Navigation (motif ARIA des onglets : flèches, Début, Fin) -----
  function selectTab(tab, focus) {
    for (const t of tabs) {
      const active = t === tab;
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
      $(t.getAttribute('aria-controls')).hidden = !active;
    }
    if (focus) tab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab, false));
    tab.addEventListener('keydown', (event) => {
      const keys = {
        ArrowRight: index + 1, ArrowDown: index + 1,
        ArrowLeft: index - 1, ArrowUp: index - 1,
        Home: 0, End: tabs.length - 1,
      };
      if (!(event.key in keys)) return;
      event.preventDefault();
      selectTab(tabs[(keys[event.key] + tabs.length) % tabs.length], true);
    });
  });

  // ----- Pastilles de langue : la liste #lang reste la source de vérité pour app.js -----
  const langSelect = $('lang');
  const chipBox = $('langChips');

  function buildChips() {
    for (const l of Languages.LIST) {
      const label = document.createElement('label');
      label.className = 'chip-opt';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'langchip';
      input.value = l.code;
      const span = document.createElement('span');
      span.textContent = l.label;
      if (l.code === 'ar' || l.code === 'ur') span.dir = 'rtl';
      label.append(input, span);
      chipBox.append(label);
    }
  }

  function syncChips() {
    const chip = chipBox.querySelector(`input[value="${langSelect.value}"]`);
    if (chip) chip.checked = true;
  }

  chipBox.addEventListener('change', (event) => {
    langSelect.value = event.target.value;
    langSelect.dispatchEvent(new Event('change'));
  });
  buildChips();
  syncChips();

  // ----- Indication de confidentialité selon le détecteur choisi -----
  const PRIVACY = {
    local: { mode: 'local', text: 'Reste sur votre ordinateur' },
    pangram: { mode: 'remote', text: 'Envoyé à Pangram' },
  };

  function updatePrivacy() {
    const engine = document.querySelector('input[name="engine"]:checked').value;
    const { mode, text } = PRIVACY[engine];
    const rulesOnly = document.body.dataset.server === 'off' && engine === 'local';
    $('privacy').dataset.mode = mode;
    $('privacyText').textContent = rulesOnly ? 'Règles seules, dans votre navigateur' : text;
  }
  window.addEventListener('detecteur:server', updatePrivacy);
  document.querySelectorAll('input[name="engine"]').forEach((radio) => radio.addEventListener('change', updatePrivacy));
  updatePrivacy();

  // ----- Historique : score, langue, détecteur et nombre de mots. Jamais le texte. -----
  const HISTORY_KEY = 'detecteur-ia:history';
  const HISTORY_MAX = 5;
  const ENGINE_NAMES = { local: 'Local', pangram: 'Pangram' };

  function loadHistory() {
    try {
      const items = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(items) ? items.slice(0, HISTORY_MAX) : [];
    } catch {
      return [];
    }
  }

  function saveHistory(items) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(items)); } catch { /* stockage indisponible */ }
  }

  function levelFor(pct) {
    return pct < 33 ? 'human' : pct < 60 ? 'mixed' : 'ai';
  }

  function renderHistory(items) {
    const list = $('history');
    list.replaceChildren();
    for (const item of items) {
      const li = document.createElement('li');
      const score = document.createElement('span');
      score.className = 'h-score';
      score.dataset.level = levelFor(item.pct);
      score.textContent = `${item.pct} %`;
      const meta = document.createElement('span');
      meta.className = 'h-meta';
      const strong = document.createElement('b');
      strong.textContent = String(item.lang).toUpperCase();
      const time = new Date(item.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      meta.append(strong, ` · ${ENGINE_NAMES[item.engine] || item.engine} · ${item.words} mots · ${time}`);
      li.append(score, meta);
      list.append(li);
    }
    $('historyEmpty').hidden = items.length > 0;
    $('historyClear').hidden = items.length === 0;
  }

  window.addEventListener('detecteur:analysis', (event) => {
    const { pct, engine, lang, words } = event.detail;
    const items = [{ t: new Date().toISOString(), pct, engine, lang, words }, ...loadHistory()].slice(0, HISTORY_MAX);
    saveHistory(items);
    renderHistory(items);
  });
  $('historyClear').addEventListener('click', () => {
    saveHistory([]);
    renderHistory([]);
  });
  renderHistory(loadHistory());

  // ----- Mobile : panneau Réglages (boîte de dialogue modale) -----
  const mobile = window.matchMedia('(max-width: 899px)');
  const settings = $('settings');
  const opener = $('settingsOpen');
  const scrim = $('scrim');

  function updateSummary() {
    const engine = document.querySelector('input[name="engine"]:checked').value;
    const rulesOnly = document.body.dataset.server === 'off' && engine === 'local';
    $('settingsSummary').textContent = `${langSelect.value.toUpperCase()} · ${rulesOnly ? 'Règles' : ENGINE_NAMES[engine]}`;
  }
  window.addEventListener('detecteur:server', updateSummary);
  langSelect.addEventListener('change', updateSummary);
  document.querySelectorAll('input[name="engine"]').forEach((radio) => radio.addEventListener('change', updateSummary));
  updateSummary();

  function setSettings(open) {
    const isOpen = open && mobile.matches;
    settings.dataset.open = String(isOpen);
    scrim.hidden = !isOpen;
    opener.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      settings.setAttribute('role', 'dialog');
      settings.setAttribute('aria-modal', 'true');
      settings.setAttribute('aria-labelledby', 'settingsTitle');
      $('settingsClose').focus();
    } else {
      settings.removeAttribute('role');
      settings.removeAttribute('aria-modal');
      settings.removeAttribute('aria-labelledby');
    }
  }

  function closeSettings() {
    setSettings(false);
    opener.focus();
  }

  opener.addEventListener('click', () => setSettings(true));
  $('settingsClose').addEventListener('click', closeSettings);
  scrim.addEventListener('click', closeSettings);
  mobile.addEventListener('change', () => setSettings(false));

  document.addEventListener('keydown', (event) => {
    if (settings.dataset.open !== 'true') return;
    if (event.key === 'Escape') {
      closeSettings();
      return;
    }
    if (event.key !== 'Tab') return;
    // Garde le focus clavier à l'intérieur du panneau tant qu'il est ouvert.
    const items = [...settings.querySelectorAll('button, input, [href]')].filter((e) => !e.disabled && e.getClientRects().length);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  // ----- Mobile : panneau Résultat (ouvert après chaque analyse, réductible) -----
  const resultCard = document.querySelector('.c-result');
  const sheetToggle = $('sheetToggle');

  // Quand le panneau est réduit, sa barre recouvre le bas de l'écran : on réserve sa place sous l'éditeur.
  function syncPeek() {
    const visible = !$('result').hidden || !$('notice').hidden;
    document.body.dataset.peek = String(visible && resultCard.dataset.state === 'peek');
  }

  function setSheet(state) {
    resultCard.dataset.state = state;
    sheetToggle.setAttribute('aria-expanded', String(state === 'open'));
    syncPeek();
  }
  sheetToggle.addEventListener('click', () => setSheet(resultCard.dataset.state === 'open' ? 'peek' : 'open'));
  window.addEventListener('detecteur:analysis', (event) => {
    $('sheetSummary').textContent = `${event.detail.pct} % IA`;
    setSheet('open');
  });
  // Un message (texte trop court, clé absente…) doit aussi être visible : on rouvre le panneau.
  new MutationObserver(() => {
    if (!$('notice').hidden) {
      $('sheetSummary').textContent = '';
      setSheet('open');
    }
    syncPeek();
  }).observe($('notice'), { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(syncPeek).observe($('result'), { attributes: true, attributeFilter: ['hidden'] });

  // ----- Glisser-déposer d'un livre -----
  const drop = $('drop');
  const fileInput = $('bookFile');

  function showFileName() {
    const file = fileInput.files[0];
    $('bookFileName').textContent = file ? file.name : 'Aucun fichier choisi';
  }

  fileInput.addEventListener('change', showFileName);
  ['dragenter', 'dragover'].forEach((name) =>
    drop.addEventListener(name, (event) => {
      event.preventDefault();
      drop.classList.add('is-over');
    }),
  );
  ['dragleave', 'drop'].forEach((name) =>
    drop.addEventListener(name, (event) => {
      event.preventDefault();
      drop.classList.remove('is-over');
    }),
  );
  drop.addEventListener('drop', (event) => {
    const file = event.dataTransfer.files[0];
    if (!file) return;
    // Tout fichier est accepté : le service reconnaît le format et refuse proprement les formats illisibles.
    const transfer = new DataTransfer();
    transfer.items.add(file);
    fileInput.files = transfer.files;
    showFileName();
    $('bookStatus').textContent = '';
  });
})();
