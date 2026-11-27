(function () {
  const $ = (id) => document.getElementById(id);
  const input = $('input');
  const VERDICTS = {
    human: 'Probablement écrit par un humain',
    mixed: 'Résultat incertain ou texte mixte',
    ai: 'Probablement généré par une IA',
  };

  const STORAGE_KEY = 'detecteur-ia:lang';
  const RTL = new Set(['ar', 'ur']);
  const langSelect = $('lang');

  function countWords(text) {
    return (text.match(/\p{Script=Han}|[\p{L}\p{M}\p{N}'’-]+/gu) || []).length;
  }

  function currentLang() {
    return Languages.byCode(langSelect.value);
  }

  function initLanguages() {
    for (const l of Languages.LIST) {
      const opt = document.createElement('option');
      opt.value = l.code;
      opt.textContent = l.label;
      langSelect.append(opt);
    }
    let saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* stockage indisponible */ }
    langSelect.value = Languages.byCode(saved || 'fr').code;
    applyLanguage();
  }

  function applyLanguage() {
    const lang = currentLang();
    try { localStorage.setItem(STORAGE_KEY, lang.code); } catch { /* ignoré */ }
    input.dir = RTL.has(lang.code) ? 'rtl' : 'ltr';
    const badge = $('tier');
    badge.className = `badge ${lang.tier}`;
    badge.textContent = lang.tier === 'trained' ? 'Modèle entraîné' : 'Expérimental';
    $('result').hidden = true;
    $('notice').hidden = true;
  }

  function updateCount() {
    const n = countWords(input.value);
    $('count').textContent = `${n} mot${n > 1 ? 's' : ''}`;
  }

  function renderAnnotated(segments) {
    const root = $('annotated');
    root.replaceChildren();
    for (const seg of segments) {
      if (seg.score >= 0.4) {
        const mark = document.createElement('mark');
        mark.textContent = seg.text;
        root.append(mark);
      } else {
        root.append(document.createTextNode(seg.text));
      }
    }
  }

  function renderSignals(signals) {
    const list = $('signals');
    list.replaceChildren();
    for (const s of signals) {
      const li = document.createElement('li');
      li.title = s.hint;
      const label = document.createElement('span');
      label.textContent = s.label;
      const track = document.createElement('div');
      track.className = 'track';
      const bar = document.createElement('i');
      bar.style.width = `${Math.round(s.value * 100)}%`;
      track.append(bar);
      li.append(label, track);
      list.append(li);
    }
  }

  // Interroge le modèle local ; renvoie null s'il est indisponible.
  async function fetchModelScore(text, lang) {
    if (!lang.model) return null;
    try {
      const res = await fetch('api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang: lang.model }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return typeof data.score === 'number' ? data.score : null;
    } catch {
      return null;
    }
  }

  function verdictFor(score) {
    return score < 0.33 ? 'human' : score < 0.6 ? 'mixed' : 'ai';
  }

  // Prévient l'historique (ui.js) : score, détecteur, langue, nombre de mots — jamais le texte.
  function notifyAnalysis(pct, engineName, lang, words) {
    window.dispatchEvent(new CustomEvent('detecteur:analysis', { detail: { pct, engine: engineName, lang: lang.code, words } }));
  }

  // Anneau de score : pct (0-100) pilote le tracé, le niveau pilote la couleur.
  function setGauge(pct) {
    const gauge = $('gauge');
    gauge.style.setProperty('--pct', pct);
    gauge.dataset.level = verdictFor(pct / 100);
  }

  const PANGRAM_VERDICTS = {
    AI: 'Détecté comme généré par une IA',
    Mixed: 'Texte mixte (IA et humain)',
    Human: 'Détecté comme écrit par un humain',
  };

  function engine() {
    return document.querySelector('input[name="engine"]:checked').value;
  }

  async function fetchPangram(text) {
    const res = await fetch('api/pangram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    let data = {};
    try { data = await res.json(); } catch { /* réponse qui n'est pas du JSON : pas de serveur derrière */ }
    if (!res.ok) {
      const offline = document.body.dataset.server === 'off';
      throw new Error(data.error || (offline
        ? 'Pangram demande le serveur local (start.bat) : cette version hébergée ne peut pas l\'appeler.'
        : 'Échec de l\'analyse Pangram.'));
    }
    return data;
  }

  function renderPangram(data) {
    const pct = Math.round(Math.min(1, data.ai + data.assisted) * 100);
    $('score').textContent = `${pct} % IA`;
    $('label').textContent = PANGRAM_VERDICTS[data.prediction] || data.headline || 'Résultat Pangram';
    setGauge(pct);
    renderSignals([
      { label: 'Généré par IA', value: data.ai, hint: 'Part du texte jugée générée par une IA' },
      { label: 'Assisté par IA', value: data.assisted, hint: 'Part du texte jugée assistée par une IA' },
      { label: 'Écrit par un humain', value: data.human, hint: 'Part du texte jugée humaine' },
    ]);
    const segments = data.windows.map((w) => ({
      text: w.text,
      score: w.label === 'Human Written' ? 0 : 1,
    }));
    renderAnnotated(segments);
    window.DetecteurIA = { segments }; // lu par reecrire.js
    return pct;
  }

  async function runPangram(text, lang) {
    const notice = $('notice');
    const button = $('run');
    button.disabled = true;
    button.textContent = 'Analyse Pangram…';
    notice.hidden = true;
    try {
      const pct = renderPangram(await fetchPangram(text));
      $('result').hidden = false;
      notifyAnalysis(pct, 'pangram', lang, countWords(text));
      if (lang.code === 'bn') {
        notice.hidden = false;
        notice.textContent = 'Pangram ne liste pas le bengali parmi ses langues : résultat peu fiable.';
      }
    } catch (error) {
      $('result').hidden = true;
      notice.hidden = false;
      notice.textContent = error.message;
    } finally {
      button.disabled = false;
      button.textContent = 'Analyser';
    }
  }

  async function run() {
    const text = input.value;
    const lang = currentLang();
    const result = Analyzer.analyze(text, lang.pack);
    const notice = $('notice');
    if (!result.ok) {
      $('result').hidden = true;
      notice.hidden = false;
      notice.textContent = `Texte trop court (${result.wordCount} mots). Il en faut au moins ${result.minWords} pour une analyse utile.`;
      return;
    }
    if (engine() === 'pangram') {
      await runPangram(text, lang);
      return;
    }
    const button = $('run');
    button.disabled = true;
    button.textContent = 'Analyse…';
    const modelScore = await fetchModelScore(text, lang);
    button.disabled = false;
    button.textContent = 'Analyser';

    const signals = result.signals.slice();
    let score = result.score;
    notice.hidden = true;
    if (!lang.model) {
      notice.hidden = false;
      notice.textContent = `Pas encore de modèle entraîné pour cette langue (${lang.label}) : estimation par règles seulement, à prendre avec beaucoup de prudence.`;
    } else if (modelScore === null) {
      notice.hidden = false;
      notice.textContent = 'Modèle local indisponible : estimation par règles seulement (moins fiable).';
    } else {
      score = modelScore;
      signals.unshift({
        label: `Modèle entraîné (${lang.label})`,
        value: modelScore,
        hint: 'Classifieur entraîné, score principal',
      });
    }

    const pct = Math.round(score * 100);
    $('score').textContent = `${pct} % IA`;
    $('label').textContent = VERDICTS[verdictFor(score)];
    setGauge(pct);
    renderSignals(signals);
    renderAnnotated(result.segments);
    window.DetecteurIA = { segments: result.segments }; // lu par reecrire.js
    $('result').hidden = false;
    notifyAnalysis(pct, 'local', lang, result.wordCount);
  }

  langSelect.addEventListener('change', applyLanguage);
  input.addEventListener('input', updateCount);
  $('run').addEventListener('click', run);
  $('clear').addEventListener('click', () => {
    input.value = '';
    updateCount();
    $('result').hidden = true;
    $('notice').hidden = true;
    input.focus();
  });
  initLanguages();
  updateCount();
})();
