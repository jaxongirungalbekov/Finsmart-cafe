/**
 * FinSmart Cafe i18n (i18next + JSON locales).
 * Locales: /static/locales/{ru,en,uz}.json
 */
(function () {
  var LS_KEY = 'fs-lang';

  function applyDom() {
    if (!window.i18next || !window.i18next.isInitialized) return;

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (!key) return;
      var val = window.i18next.t(key);
      if (el.getAttribute('data-i18n-html') === 'true') {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var pk = el.getAttribute('data-i18n-placeholder');
      if (pk) el.setAttribute('placeholder', window.i18next.t(pk));
    });

    var tk = document.body && document.body.getAttribute('data-i18n-title');
    if (tk) document.title = window.i18next.t(tk);
  }

  function updateLangActive(lng) {
    var root = document.getElementById('langSwitch');
    if (!root) return;
    root.querySelectorAll('[data-lang]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-lang') === lng);
    });
  }

  function bindLangSwitch() {
    var root = document.getElementById('langSwitch');
    if (!root || root.dataset.bound === '1') return;
    root.dataset.bound = '1';
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-lang]');
      if (!btn || !window.i18next) return;
      var lng = btn.getAttribute('data-lang');
      if (lng) window.i18next.changeLanguage(lng);
    });
  }

  function setHtmlLang(lng) {
    document.documentElement.lang = lng === 'uz' ? 'uz' : lng;
  }

  window.fsLocale = function () {
    var lng = (window.fsI18n && window.fsI18n.language) || 'ru';
    if (lng === 'uz') return 'uz-UZ';
    if (lng === 'en') return 'en-US';
    return 'ru-RU';
  };

  async function boot() {
    if (typeof i18next === 'undefined') {
      console.error('i18next not loaded');
      return;
    }

    var base = '/static/locales';
    var ru = await fetch(base + '/ru.json').then(function (r) { return r.json(); });
    var en = await fetch(base + '/en.json').then(function (r) { return r.json(); });
    var uz = await fetch(base + '/uz.json').then(function (r) { return r.json(); });

    await i18next.init({
      lng: localStorage.getItem(LS_KEY) || 'ru',
      fallbackLng: 'ru',
      resources: {
        ru: { translation: ru },
        en: { translation: en },
        uz: { translation: uz },
      },
      interpolation: { escapeValue: false },
    });

    window.fsI18n = i18next;
    window.fsT = function (key, opts) {
      return i18next.t(key, opts || {});
    };

    applyDom();
    bindLangSwitch();
    updateLangActive(i18next.language);
    setHtmlLang(i18next.language);

    i18next.on('languageChanged', function (lng) {
      localStorage.setItem(LS_KEY, lng);
      applyDom();
      var tk = document.body && document.body.getAttribute('data-i18n-title');
      if (tk) document.title = i18next.t(tk);
      setHtmlLang(lng);
      updateLangActive(lng);
      window.dispatchEvent(new CustomEvent('fs-locale-changed', { detail: { lng: lng } }));
    });

    window.dispatchEvent(new Event('fs-i18n-ready'));
  }

  window.fsI18nReady = boot().catch(function (e) {
    console.error(e);
  });
})();
