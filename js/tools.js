/* KENT — інструменти покупця: конвертер розмірів і курси НБУ (open data API, оновлюються при відкритті сторінки).
   Усе обгорнуто в IIFE; елементи шукаються за id, тому на сторінках без віджета скрипт нічого не робить. */
(function () {
  'use strict';

  // ───── Конвертер розмірів ─────
  var sizeForm = document.getElementById('size-form');
  if (sizeForm) {
    var SIZES = { S: 'EU 36 / UK 4 / US 6', M: 'EU 38 / UK 6 / US 8', L: 'EU 40 / UK 8 / US 10', XL: 'EU 42 / UK 10 / US 12' };
    sizeForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('size-input').value.trim().toUpperCase();
      document.getElementById('size-result-text').textContent = Object.prototype.hasOwnProperty.call(SIZES, v) ? SIZES[v] : 'Введіть S, M, L або XL';
    });
  }

  // ───── Курси НБУ ─────
  var amountEl = document.getElementById('rates-amount');
  var curEl = document.getElementById('rates-currency');
  var resultEl = document.getElementById('rates-result');
  if (!amountEl || !curEl || !resultEl) return;

  var rates = {};
  var fmt = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function recalc() {
    var a = parseFloat(amountEl.value);
    if (!rates[curEl.value]) return;
    resultEl.textContent = a > 0
      ? a + ' ' + curEl.value + ' ≈ ' + fmt.format(a * rates[curEl.value]) + ' ₴'
      : 'Введіть ціну, щоб побачити суму в гривнях.';
  }

  amountEl.addEventListener('input', recalc);
  curEl.addEventListener('change', recalc);
  document.getElementById('rates-form').addEventListener('submit', function (e) { e.preventDefault(); });

  (async function () {
    try {
      var res = await fetch('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var list = await res.json();
      list.filter(function (i) { return ['USD', 'EUR', 'PLN'].indexOf(i.cc) !== -1; }).forEach(function (i) {
        rates[i.cc] = i.rate;
        var cell = document.querySelector('[data-rate="' + i.cc + '"]');
        if (cell) cell.textContent = fmt.format(i.rate);
      });
      var parts = list[0].exchangedate.split('.');
      var t = document.getElementById('rates-date');
      if (t) { t.textContent = list[0].exchangedate; t.dateTime = parts[2] + '-' + parts[1] + '-' + parts[0]; }
      recalc();
    } catch (err) {
      resultEl.textContent = 'Курс тимчасово недоступний. Спробуйте пізніше.';
    }
  })();
})();
