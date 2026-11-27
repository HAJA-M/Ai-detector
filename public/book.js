// Analyse d'un livre entier (.pdf ou .txt) : envoi au service local, puis affichage par extrait.
(function () {
  const $ = (id) => document.getElementById(id);
  const AI_THRESHOLD = 0.5;
  const TOP_COUNT = 5;

  function setStatus(message) {
    $('bookStatus').textContent = message;
  }

  function verdictFor(shareAi) {
    if (shareAi < 0.1) return 'Majoritairement humain';
    if (shareAi < 0.5) return 'Mixte ou incertain';
    return 'Majoritairement IA';
  }

  function renderStrip(series) {
    const strip = $('strip');
    strip.replaceChildren();
    series.forEach((item, index) => {
      const bar = document.createElement('i');
      bar.style.height = `${Math.max(6, Math.round(item.ai * 100))}%`;
      if (item.ai > AI_THRESHOLD) bar.style.background = '#d97706';
      const pos = Math.round((index / Math.max(1, series.length - 1)) * 100);
      bar.title = `${pos} % du livre : ${Math.round(item.ai * 100)} % IA`;
      strip.append(bar);
    });
  }

  function renderTop(series) {
    const list = $('bookTop');
    list.replaceChildren();
    const ranked = series
      .map((item, index) => ({ ...item, pos: index / Math.max(1, series.length - 1) }))
      .sort((a, b) => b.ai - a.ai)
      .slice(0, TOP_COUNT);
    for (const item of ranked) {
      const li = document.createElement('li');
      const score = document.createElement('b');
      score.textContent = `${Math.round(item.ai * 100)} % IA `;
      const where = document.createElement('span');
      where.className = 'muted';
      where.textContent = `(à ${Math.round(item.pos * 100)} % du livre) `;
      li.append(score, where, document.createTextNode(item.preview));
      list.append(li);
    }
  }

  function render(data) {
    $('bookSummary').textContent = `${Math.round(data.mean * 100)} % IA en moyenne`;
    $('bookDetail').textContent =
      `${verdictFor(data.share_ai)} · ${Math.round(data.share_ai * 100)} % des extraits classés IA ` +
      `· ${data.scored} extraits sur ${data.words.toLocaleString('fr-FR')} mots`;
    renderStrip(data.series);
    renderTop(data.series);
    $('bookResult').hidden = false;
  }

  async function run() {
    const file = $('bookFile').files[0];
    const lang = Languages.byCode($('lang').value);
    $('bookResult').hidden = true;
    if (!file) {
      setStatus('Choisissez d\'abord un document.');
      return;
    }
    if (!lang.model) {
      setStatus(`Pas de modèle entraîné pour ${lang.label} : choisissez Français ou English.`);
      return;
    }
    const button = $('bookRun');
    button.disabled = true;
    setStatus(`Analyse de « ${file.name} » en cours… patientez, cela peut prendre quelques minutes.`);
    try {
      const res = await fetch(`api/book?lang=${encodeURIComponent(lang.model)}&name=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        body: file,
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || 'Échec de l\'analyse.');
        return;
      }
      setStatus(`Terminé : ${file.name}`);
      render(data);
    } catch {
      setStatus('Service du modèle indisponible. Lancez start.bat puis réessayez.');
    } finally {
      button.disabled = false;
    }
  }

  $('bookRun').addEventListener('click', run);

  // ----- Importer un document dans l'éditeur (OCR compris pour les images et PDF scannés) -----
  async function importIntoEditor(file) {
    const button = $('importBtn');
    const notice = $('notice');
    button.disabled = true;
    notice.hidden = false;
    notice.textContent = `Lecture de « ${file.name} » en cours… (une image ou un PDF scanné peut prendre une minute)`;
    try {
      const res = await fetch(`api/extract?lang=${encodeURIComponent($('lang').value)}&name=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        body: file,
      });
      const data = await res.json();
      if (!res.ok) {
        notice.textContent = data.error || 'Lecture du document impossible.';
        return;
      }
      const editor = $('input');
      editor.value = data.text;
      editor.dispatchEvent(new Event('input'));
      $('result').hidden = true;
      notice.textContent = `Document importé : ${data.words.toLocaleString('fr-FR')} mots`
        + (data.truncated ? ' (texte tronqué à 100 000 caractères)' : '')
        + '. Cliquez sur « Analyser ».';
    } catch {
      notice.textContent = 'Service indisponible. Lancez start.bat puis réessayez.';
    } finally {
      button.disabled = false;
    }
  }

  $('importBtn').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', (event) => {
    const file = event.target.files[0];
    event.target.value = ''; // permet de réimporter le même fichier
    if (file) importIntoEditor(file);
  });
})();
