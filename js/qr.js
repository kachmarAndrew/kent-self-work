/* KENT — ЛР12: генератор QR-коду для швидкого відкриття сторінки на телефоні.
   Бібліотека qrcode.js (cdnjs) підвантажується лише коли секція наближається до екрана.
   Рівень корекції помилок H (до ~30% пошкодження), контраст: темний #111111 на білому. */
(function () {
  'use strict';

  var LIB_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  var MAX_LEN = 1000;

  var root = document.getElementById('qr');
  if (!root) return;

  var input = document.getElementById('qr-text');
  var button = document.getElementById('qr-generate');
  var box = document.getElementById('qrcode');
  var errorEl = document.getElementById('qr-error');
  var linkEl = document.getElementById('qr-link');
  if (!input || !button || !box || !errorEl || !linkEl) return;

  var instance = null;
  var libPromise = null;

  function loadLib() {
    if (window.QRCode) return Promise.resolve();
    if (!libPromise) {
      libPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = LIB_SRC; s.async = true; s.onload = resolve; s.onerror = reject;
        document.head.appendChild(s);
      });
    }
    return libPromise;
  }

  // Приймаємо лише http(s)-посилання: javascript:/data: не потрапляють у href
  function normalize(raw) {
    var text = raw.trim();
    if (!text) return { error: 'Вставте посилання, щоб створити QR-код.' };
    if (text.length > MAX_LEN) return { error: 'Посилання задовге (максимум ' + MAX_LEN + ' символів).' };
    try {
      var url = new URL(text);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return { error: 'Підтримуються лише посилання http:// та https://.' };
      return { value: url.href };
    } catch (e) {
      return { error: 'Це не схоже на посилання. Приклад: https://example.com' };
    }
  }

  function setError(message) {
    errorEl.textContent = message;
    input.classList.toggle('border-red-500', !!message);
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function generate() {
    var res = normalize(input.value);
    if (res.error) { setError(res.error); return; }
    setError('');
    loadLib().then(function () {
      if (!instance) {
        instance = new QRCode(box, {
          text: res.value, width: 192, height: 192,
          colorDark: '#111111', colorLight: '#ffffff',
          correctLevel: QRCode.CorrectLevel.H,
        });
      } else {
        instance.clear();
        instance.makeCode(res.value);
      }
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', 'QR-код для посилання ' + res.value);
      // Посилання показуємо і текстом: його можна скопіювати, якщо QR не зчитується
      // Заглушка «—» стає справжнім посиланням лише тепер, коли є що відкривати
      if (linkEl.tagName !== 'A') {
        var a = document.createElement('a');
        a.id = 'qr-link';
        a.className = linkEl.getAttribute('data-link-class') || '';
        linkEl.replaceWith(a);
        linkEl = a;
      }
      linkEl.textContent = res.value;
      linkEl.href = res.value;
    }).catch(function () {
      setError('Не вдалося завантажити генератор QR-коду. Перевірте з’єднання та спробуйте ще раз.');
    });
  }

  button.addEventListener('click', generate);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); generate(); } });
  input.addEventListener('input', function () { if (errorEl.textContent) setError(''); });

  // Початкове значення — адреса поточної сторінки; QR будуємо, коли секція поруч з екраном
  var here = location.href.split('#')[0];
  input.value = /^https?:/.test(here) ? here : 'https://example.com';
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); generate(); }
    }, { rootMargin: '600px 0px' });
    io.observe(root);
  } else {
    generate();
  }
})();
