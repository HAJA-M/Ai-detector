// Moteur d'analyse : heuristiques stylométriques, 100 % local, piloté par un « pack » de langue.
// Ce n'est PAS un modèle entraîné : le score est une estimation, pas une preuve.
// Un pack (voir languages.js) fournit : phrases, transitions, minWords, startChars.
(function (root) {
  const DEFAULT_MIN_WORDS = 40;
  // Un caractère chinois compte comme un mot ; les autres écritures sont découpées par mots.
  const TOKEN = /\p{Script=Han}|[\p{L}\p{M}\p{N}'’-]+/gu;
  const SENTENCE = /[^.!?…。！？।۔؟\n]+(?:[.!?…。！？।۔؟]+|\n|$)\s*/gu;
  const COMMA = /[,，،、]/g;

  const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  const std = (a) => {
    const m = mean(a);
    return Math.sqrt(mean(a.map((x) => (x - m) ** 2)));
  };
  const words = (s) => s.match(TOKEN) || [];
  const normalize = (s) => s.toLowerCase().replace(/[’‘]/g, "'").trim();

  function splitSentences(text) {
    const out = [];
    const re = new RegExp(SENTENCE.source, SENTENCE.flags);
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m[0].trim()) out.push(m[0]);
    }
    return out;
  }

  function scoreSentence(sentence, meanLen, pack) {
    const lower = normalize(sentence);
    const len = words(sentence).length;
    let s = 0;
    if (pack.phrases.some((p) => lower.includes(p))) s += 0.5;
    if (pack.transitions.some((t) => lower.startsWith(t))) s += 0.25;
    if (/[—–]/.test(sentence)) s += 0.15;
    if (len > 12 && meanLen > 0 && Math.abs(len - meanLen) / meanLen < 0.15) s += 0.15;
    if (len > 28 && (sentence.match(COMMA) || []).length >= 3) s += 0.1;
    return clamp(s);
  }

  function startKey(sentence, pack) {
    if (pack.startChars) return normalize(sentence).slice(0, pack.startChars);
    return normalize(words(sentence)[0] || '');
  }

  function analyze(text, pack) {
    const minWords = pack.minWords || DEFAULT_MIN_WORDS;
    const wordCount = words(text).length;
    if (wordCount < minWords) {
      return { ok: false, wordCount, minWords };
    }

    const sentences = splitSentences(text);
    const lengths = sentences.map((s) => words(s).length).filter((n) => n > 0);
    const meanLen = mean(lengths);
    const cv = meanLen ? std(lengths) / meanLen : 0;

    const segments = sentences.map((raw) => ({
      text: raw,
      score: scoreSentence(raw, meanLen, pack),
    }));

    const starts = sentences.map((s) => startKey(s, pack)).filter(Boolean);
    const repeatedStarts = starts.length ? 1 - new Set(starts).size / starts.length : 0;

    const uniformity = clamp((0.55 - cv) / 0.35);
    const phraseLoad = clamp(mean(segments.map((s) => s.score)) * 2.2);
    const repetition = clamp(repeatedStarts * 2);

    const score = clamp(0.45 * uniformity + 0.35 * phraseLoad + 0.2 * repetition);

    return {
      ok: true,
      score,
      verdict: score < 0.33 ? 'human' : score < 0.6 ? 'mixed' : 'ai',
      wordCount,
      sentenceCount: sentences.length,
      segments,
      signals: [
        { label: 'Régularité des phrases', value: uniformity,
          hint: 'Phrases de longueur très similaire' },
        { label: 'Formules typiques', value: phraseLoad,
          hint: 'Tournures et transitions fréquentes dans les textes IA' },
        { label: 'Répétition des débuts', value: repetition,
          hint: 'Phrases qui commencent de la même façon' },
      ],
    };
  }

  const api = { analyze, DEFAULT_MIN_WORDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Analyzer = api;
})(typeof self !== 'undefined' ? self : this);
