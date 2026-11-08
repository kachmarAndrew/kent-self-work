/* KENT — ЛР11: калькулятор вартості викупу (версія 3: ізольований, захищений код).
   Замикання: жодних глобальних змінних. Елементи шукаються всередині кореня [data-cost-calculator],
   тому на сторінці можуть існувати кілька віджетів, а відсутність елемента не призводить до винятків. */
(function () {
  'use strict';

  var RATE = 41.5; // демонстраційний курс, ₴ за 1 $
  var LIMITS = { priceMin: 0.01, priceMax: 5000, qtyMin: 1, qtyMax: 20 };
  var WEIGHT = { shoes: 1.2, clothes: 0.6, accessories: 0.3 }; // кг на одиницю
  var DELIVERY = { nova: { base: 80, perKg: 20 }, ukr: { base: 50, perKg: 12 }, meest: { base: 70, perKg: 15 } };
  var FEE_RATE = 0.1, FEE_MIN = 150, INSURANCE_RATE = 0.02, EXPRESS_PRICE = 250;
  var fmt = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });
  var DASH = '—';
  var OUTPUTS = ['total', 'goods', 'fee', 'delivery-cost', 'insurance-cost', 'express-cost'];

  function init(root) {
    function q(role) { return root.querySelector('[data-role="' + role + '"]'); }

    var priceEl = q('price'), qtyEl = q('quantity'), categoryEl = q('category'), deliveryEl = q('delivery');
    var insuranceEl = q('insurance'), expressEl = q('express');

    // Без обов'язкових полів віджет не запускається, але не кидає винятків
    if (!priceEl || !qtyEl || !categoryEl || !deliveryEl) {
      console.warn('[cost-calculator] Відсутні обов’язкові поля, віджет не ініціалізовано.');
      return;
    }

    // Безпечний вивід: textContent, і лише якщо елемент існує
    function show(role, text) {
      var el = q(role);
      if (el) el.textContent = text;
    }

    function setField(input, errorRole, message) {
      input.classList.toggle('border-red-500', !!message);
      input.classList.toggle('border-kent-border', !message);
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      show(errorRole, message);
    }

    // Повертає число або null; повідомлення показується під полем
    function readNumber(input, errorRole, rules) {
      var raw = String(input.value).trim();
      var v = Number(raw);
      var msg = '';
      if (raw === '') msg = rules.empty;
      else if (!Number.isFinite(v)) msg = 'Введіть коректне число.';
      else if (rules.integer && !Number.isInteger(v)) msg = 'Кількість має бути цілим числом.';
      else if (v < rules.min) msg = rules.tooSmall;
      else if (v > rules.max) msg = rules.tooBig;
      setField(input, errorRole, msg);
      return msg ? null : v;
    }

    function reset() { OUTPUTS.forEach(function (r) { show(r, DASH); }); }

    function calculate() {
      var price = readNumber(priceEl, 'error-price', {
        empty: 'Вкажіть ціну товару.', min: LIMITS.priceMin, max: LIMITS.priceMax,
        tooSmall: 'Ціна має бути не менше 0,01 $.', tooBig: 'Ціна не може перевищувати 5 000 $.',
      });
      var qty = readNumber(qtyEl, 'error-quantity', {
        empty: 'Вкажіть кількість.', integer: true, min: LIMITS.qtyMin, max: LIMITS.qtyMax,
        tooSmall: 'Мінімальна кількість — 1 шт.', tooBig: 'Максимальна кількість — 20 шт.',
      });
      var weight = WEIGHT[categoryEl.value];
      var d = DELIVERY[deliveryEl.value];

      // Невалідний select (підміна value у DevTools) — безпечно скидаємо результат
      if (price === null || qty === null || weight === undefined || !d) { reset(); return; }

      var goods = price * qty * RATE;
      var fee = Math.max(goods * FEE_RATE, FEE_MIN);
      var delivery = d.base + d.perKg * weight * qty;
      var insurance = insuranceEl && insuranceEl.checked ? goods * INSURANCE_RATE : 0;
      var express = expressEl && expressEl.checked ? EXPRESS_PRICE : 0;
      var total = goods + fee + delivery + insurance + express;

      if (!Number.isFinite(total) || total < 0) { reset(); return; } // останній запобіжник

      show('total', fmt.format(total) + ' ₴');
      show('goods', fmt.format(goods) + ' ₴');
      show('fee', fmt.format(fee) + ' ₴');
      show('delivery-cost', fmt.format(delivery) + ' ₴');
      show('insurance-cost', fmt.format(insurance) + ' ₴');
      show('express-cost', fmt.format(express) + ' ₴');
    }

    // input — для живого введення; change — для select і чекбоксів
    priceEl.addEventListener('input', calculate);
    qtyEl.addEventListener('input', calculate);
    categoryEl.addEventListener('change', calculate);
    deliveryEl.addEventListener('change', calculate);
    if (insuranceEl) insuranceEl.addEventListener('change', calculate);
    if (expressEl) expressEl.addEventListener('change', calculate);

    calculate();
  }

  function start() {
    var roots = document.querySelectorAll('[data-cost-calculator]');
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
