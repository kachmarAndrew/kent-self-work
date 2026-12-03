/* KENT — спільна поведінка всіх сторінок: мобільне меню (винесено з inline-скрипта лендінгу). */
(function () {
  'use strict';

  var toggle = document.getElementById('menu-toggle');
  var menu = document.getElementById('mobile-menu');
  var icon = document.getElementById('menu-icon');
  if (!toggle || !menu || !icon) return;

  toggle.addEventListener('click', function () {
    var open = menu.classList.toggle('hidden') === false;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
    icon.querySelector('use').setAttribute('href', open ? '#i-xmark' : '#i-bars');
  });

  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) toggle.click();
  });

  // Esc закриває відкрите меню й повертає фокус на кнопку
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.classList.contains('hidden')) { toggle.click(); toggle.focus(); }
  });
})();
