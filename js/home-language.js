(() => {
  const langs = ['en', 'ja', 'zh-TW', 'fr', 'es'];
  const nodes = [...document.querySelectorAll('[data-en]')];
  const buttons = [...document.querySelectorAll('[data-language]')];
  const picker = document.querySelector('#locale');
  let lang = 'en';
  try {
    const v = localStorage.getItem('ftm-site-language-v1');
    if (langs.includes(v)) lang = v;
  } catch (e) {}
  let savedLanguage;
  try {
    savedLanguage = localStorage.getItem('ftm-site-language-v1');
  } catch {}
  const queryLang = new URLSearchParams(location.search).get('lang');
  if (langs.includes(queryLang)) lang = queryLang;
  else if (!savedLanguage) {
    const short = navigator.language.slice(0, 2);
    lang = short === 'zh' ? 'zh-TW' : langs.includes(short) ? short : 'en';
  }
  picker.onchange = () => {
    lang = picker.value;
    apply();
  };
  function apply() {
    document
      .querySelectorAll('[data-go]')
      .forEach((a) => (a.href = a.dataset.go + '?lang=' + encodeURIComponent(lang)));
    picker.value = lang;
    document.documentElement.lang = lang;
    nodes.forEach((n) => (n.textContent = n.getAttribute('data-' + lang) || n.getAttribute('data-en')));
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.language === lang)));
    document
      .querySelectorAll('a[href^="app.html"]')
      .forEach((a) => (a.href = 'app.html?lang=' + encodeURIComponent(lang)));
    try {
      localStorage.setItem('ftm-site-language-v1', lang);
    } catch (e) {}
  }
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      lang = b.dataset.language;
      apply();
    }),
  );
  apply();
  const tabs = document.querySelectorAll('.switch button');
  tabs.forEach(
    (el, i) =>
      (el.onclick = () => {
        tabs.forEach((e, k) => e.setAttribute('aria-pressed', String(k === i)));
        document.querySelectorAll('.gallery figure').forEach((f, k) => (f.hidden = i !== k));
      }),
  );
})();
