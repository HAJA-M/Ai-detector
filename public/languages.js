// Langues prises en charge. Pour en ajouter une : ajouter une entrée à LIST.
//  - tier "trained"      : un modèle entraîné existe côté serveur (clé `model`, voir ml/detector.py)
//  - tier "experimental" : règles seulement, résultat à prendre avec prudence
// Les expressions doivent être écrites en minuscules, avec l'apostrophe droite (').
(function (root) {
  const LIST = [
    {
      code: 'en', label: 'English', tier: 'trained', model: 'en',
      pack: {
        phrases: [
          'it is important to note', 'it is worth noting', 'it is crucial to', 'it is essential to',
          "in today's", 'in the modern world', 'in the realm of', 'in conclusion', 'in summary',
          'delve', 'tapestry', 'landscape of', 'plays a crucial role', 'plays a pivotal role',
          'plays a vital role', 'ever-evolving', 'rapidly evolving', 'a testament to', 'furthermore',
          'moreover', 'navigate the complexities', 'foster', 'leverage', 'multifaceted',
        ],
        transitions: [
          'moreover', 'furthermore', 'additionally', 'however', 'therefore', 'overall',
          'in addition', 'consequently', 'nevertheless', 'ultimately', 'in conclusion',
        ],
      },
    },
    {
      code: 'fr', label: 'Français', tier: 'trained', model: 'fr',
      pack: {
        phrases: [
          'il est important de noter', 'il convient de souligner', 'il est essentiel de',
          'il est crucial de', "dans le monde d'aujourd'hui", 'dans un monde en constante',
          'en conclusion', 'en somme', 'en résumé', 'force est de constater',
          'un véritable', 'un témoignage de', 'un paysage', 'une tapisserie',
          'joue un rôle clé', 'joue un rôle crucial', 'joue un rôle essentiel',
          "à l'ère du numérique", "ne cesse d'évoluer", 'sans cesse en évolution',
          'plonger dans', 'se plonger', 'au cœur de', 'un levier', 'incontournable',
          'il convient de noter', 'il est à noter', 'cela permet de', 'en constante évolution',
        ],
        transitions: [
          'de plus', 'en outre', 'par ailleurs', 'ainsi', 'cependant', 'toutefois',
          'néanmoins', 'en effet', 'par conséquent', 'de surcroît', 'enfin', 'en conclusion',
          'en définitive', 'dès lors',
        ],
      },
    },
    {
      code: 'es', label: 'Español', tier: 'experimental', model: null,
      pack: {
        phrases: [
          'es importante destacar', 'es importante señalar', 'cabe destacar', 'cabe mencionar',
          'en el mundo actual', 'en conclusión', 'en resumen', 'juega un papel crucial',
          'desempeña un papel fundamental', 'un testimonio de', 'en constante evolución',
          'panorama', 'sin lugar a dudas', 'es fundamental',
        ],
        transitions: [
          'además', 'sin embargo', 'por lo tanto', 'por otro lado', 'en consecuencia',
          'no obstante', 'asimismo', 'en definitiva',
        ],
      },
    },
    {
      code: 'pt', label: 'Português', tier: 'experimental', model: null,
      pack: {
        phrases: [
          'é importante ressaltar', 'é importante destacar', 'vale ressaltar', 'vale destacar',
          'no mundo atual', 'em conclusão', 'em resumo', 'desempenha um papel crucial',
          'desempenha um papel fundamental', 'um testemunho de', 'em constante evolução',
          'cenário', 'é fundamental',
        ],
        transitions: [
          'além disso', 'no entanto', 'portanto', 'por outro lado', 'consequentemente',
          'todavia', 'ademais', 'em suma',
        ],
      },
    },
    {
      code: 'ru', label: 'Русский', tier: 'experimental', model: null,
      pack: {
        phrases: [
          'важно отметить', 'стоит отметить', 'необходимо отметить', 'в современном мире',
          'в заключение', 'в целом', 'играет ключевую роль', 'играет важную роль',
          'является свидетельством', 'постоянно развивающ', 'в наши дни',
        ],
        transitions: [
          'кроме того', 'тем не менее', 'таким образом', 'более того', 'однако',
          'следовательно', 'в итоге', 'с другой стороны',
        ],
      },
    },
    {
      code: 'zh', label: '中文', tier: 'experimental', model: null,
      pack: {
        minWords: 80,
        startChars: 2,
        phrases: [
          '值得注意的是', '值得一提的是', '综上所述', '总而言之', '在当今社会', '在当今世界',
          '起着至关重要的作用', '扮演着重要的角色', '不可或缺', '不断发展', '日新月异',
        ],
        transitions: ['此外', '然而', '因此', '同时', '另外', '总之', '首先', '其次', '最后'],
      },
    },
    {
      code: 'hi', label: 'हिन्दी', tier: 'experimental', model: null,
      pack: {
        phrases: [
          'यह ध्यान रखना महत्वपूर्ण है', 'यह ध्यान देने योग्य है', 'आज की दुनिया में',
          'निष्कर्ष में', 'संक्षेप में', 'महत्वपूर्ण भूमिका निभाता है',
          'महत्वपूर्ण भूमिका निभाती है', 'निरंतर विकसित',
        ],
        transitions: ['इसके अलावा', 'हालांकि', 'इसलिए', 'इसके अतिरिक्त', 'अंततः', 'परिणामस्वरूप'],
      },
    },
    {
      code: 'ar', label: 'العربية', tier: 'experimental', model: null,
      pack: {
        phrases: [
          'من المهم أن نلاحظ', 'تجدر الإشارة إلى', 'من الجدير بالذكر', 'في عالم اليوم',
          'في الختام', 'في الخلاصة', 'يلعب دورا حاسما', 'يلعب دورا مهما', 'في تطور مستمر',
        ],
        transitions: ['علاوة على ذلك', 'ومع ذلك', 'لذلك', 'بالإضافة إلى ذلك', 'وبالتالي', 'في النهاية'],
      },
    },
    {
      code: 'bn', label: 'বাংলা', tier: 'experimental', model: null,
      pack: {
        phrases: [
          'এটি লক্ষ্য করা গুরুত্বপূর্ণ', 'উল্লেখ্য যে', 'আজকের বিশ্বে', 'উপসংহারে',
          'সংক্ষেপে', 'গুরুত্বপূর্ণ ভূমিকা পালন করে', 'ক্রমাগত পরিবর্তনশীল',
        ],
        transitions: ['এছাড়াও', 'তবে', 'অতএব', 'অধিকন্তু', 'সুতরাং', 'পরিশেষে'],
      },
    },
    {
      code: 'ur', label: 'اردو', tier: 'experimental', model: null,
      pack: {
        phrases: [
          'یہ نوٹ کرنا ضروری ہے', 'یہ بات قابل ذکر ہے', 'آج کی دنیا میں', 'آخر میں',
          'خلاصہ یہ کہ', 'اہم کردار ادا کرتا ہے', 'اہم کردار ادا کرتی ہے', 'مسلسل ترقی',
        ],
        transitions: ['اس کے علاوہ', 'تاہم', 'لہذا', 'مزید برآں', 'نتیجتاً', 'آخر کار'],
      },
    },
  ];

  const byCode = (code) => LIST.find((l) => l.code === code) || LIST[0];
  const api = { LIST, byCode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Languages = api;
})(typeof self !== 'undefined' ? self : this);
