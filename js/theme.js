/* KENT — перемикач світлої та темної теми (кнопка, збереження вибору, стеження за системною темою).
   Початковий data-theme встановлює вбудований у <head> скрипт src/theme-init.js, щоб тема була відома до першого показу (без «блимання»).
   Пріоритет: вибір користувача в localStorage → системне налаштування prefers-color-scheme → темна. */
(function () {
  'use strict';

  var KEY = 'kent-theme';
  var root = document.documentElement;

  // localStorage може бути недоступний (приватний режим, заблоковані дані сайту): тоді працюємо без збереження
  function read() {
    try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : null; } catch (e) { return null; }
  }
  function write(v) {
    try { localStorage.setItem(KEY, v); } catch (e) { /* без збереження */ }
  }

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#fafafa' : '#111111');
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(theme === 'light'));
      btn.setAttribute('aria-label', theme === 'light' ? 'Увімкнути темну тему' : 'Увімкнути світлу тему');
    }
  }

  apply(read() || systemTheme());

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('theme-toggle');
    apply(root.getAttribute('data-theme') || 'dark'); // синхронізуємо стан кнопки, коли вона вже в DOM
    if (btn) {
      btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        apply(next);
        write(next);
      });
    }
    // Якщо користувач сам не обирав тему — слідуємо за системою
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: light)');
      var onChange = function (e) { if (!read()) apply(e.matches ? 'light' : 'dark'); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
    }
  });
})();
