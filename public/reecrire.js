// Carte « Réécrire selon mes consignes » : envoie le texte et les consignes à /api/rewrite.
(function () {
  const $ = (id) => document.getElementById(id);
  const FLAG_THRESHOLD = 0.4; // même seuil que le surlignage dans app.js

  function setStatus(message) {
    $('rewriteStatus').textContent = message;
  }

  function flaggedPassages(text) {
    const segments = (window.DetecteurIA && window.DetecteurIA.segments) || [];
    return segments
      .filter((s) => s.score >= FLAG_THRESHOLD)
      .map((s) => s.text.trim())
      .filter((p) => p !== '' && text.includes(p));
  }

  async function run() {
    const text = $('input').value;
    const scope = document.querySelector('input[name="scope"]:checked').value;
    const passages = scope === 'flagged' ? flaggedPassages(text) : [];
    $('rewriteResult').hidden = true;

    if (scope === 'flagged' && passages.length === 0) {
      setStatus('Aucun passage surligné : cliquez d\'abord sur « Analyser », ou choisissez « Tout le texte ».');
      return;
    }

    const button = $('rewriteRun');
    button.disabled = true;
    setStatus('Réécriture en cours…');
    try {
      const res = await fetch('api/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          instructions: $('styleNotes').value,
          lang: Languages.byCode($('lang').value).label,
          passages,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || 'La réécriture a échoué.');
        return;
      }
      $('rewriteOut').value = data.text;
      $('rewriteResult').hidden = false;
      const what = passages.length > 0 ? `${passages.length} passage(s) réécrit(s)` : 'texte réécrit';
      setStatus(`Terminé : ${what}.`);
    } catch {
      setStatus('Serveur indisponible. Lancez start.bat puis réessayez.');
    } finally {
      button.disabled = false;
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText($('rewriteOut').value);
      setStatus('Texte copié.');
    } catch {
      $('rewriteOut').select();
      setStatus('Sélectionné : faites Ctrl+C pour copier.');
    }
  }

  function useResult() {
    const input = $('input');
    input.value = $('rewriteOut').value;
    input.dispatchEvent(new Event('input'));
    window.DetecteurIA = undefined;
    $('result').hidden = true;
    $('rewriteResult').hidden = true;
    setStatus('Texte remplacé. Cliquez sur « Analyser » pour le contrôler à nouveau.');
  }

  $('rewriteRun').addEventListener('click', run);
  $('rewriteCopy').addEventListener('click', copy);
  $('rewriteUse').addEventListener('click', useResult);
})();
