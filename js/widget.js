/* KENT — ЛР11: калькулятор вартості викупу (версія 3: ізольований, захищений код).
   Замикання: жодних глобальних змінних. Елементи шукаються всередині кореня [data-cost-calculator],
   тому на сторінці можуть існувати кілька віджетів, а відсутність елемента не призводить до винятків. */
(function () {
  'use strict';

  var RATE = 41.5; // демонстраційний курс, ₴ за 1 $
  var LIMITS = { priceMin: 0.01, priceMax: 5000, qtyMin: 1, qtyMax: 20 };
  var WEIGHT = { shoes: 1.2, clothes: 0.6, accessories: 0.3 }; // кг на одиницю
  var DELIVERY = {
    nova: { name: 'Нова пошта', base: 80, perKg: 20, days: '1–3 дні' },
    ukr: { name: 'Укрпошта', base: 50, perKg: 12, days: '3–7 днів' },
    meest: { name: 'Meest', base: 70, perKg: 15, days: '2–4 дні' },
  };
  var CATEGORY_NAME = { shoes: 'Взуття', clothes: 'Одяг', accessories: 'Аксесуари' };
  var MARK = 'Розрахунок з калькулятора:';
  var DRAFT_KEY = 'kent-calc-draft';
  var kg = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });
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

    var sendBtn = q('send');
    var last = null; // останній валідний розрахунок

    function reset() {
      OUTPUTS.forEach(function (r) { show(r, DASH); });
      show('delivery-note', '');
      last = null;
      if (sendBtn) sendBtn.disabled = true;
    }

    // Передає розрахунок на сторінку контактів: форма там підставить текст у поле «Повідомлення»
    function sendToContacts() {
      if (!last) return;
      var text = MARK + '\n' +
        (itemName ? 'Товар: ' + itemName + '\n' : '') +
        last.qty + ' шт · ' + last.category + ', ' + last.price + ' $ за одиницю\n' +
        'Доставка: ' + last.service + ' (' + last.deliveryCost + ' ₴)' +
        (last.insurance ? ', зі страхуванням' : '') + (last.express ? ', прискорений викуп' : '') + '\n' +
        'Разом: ' + last.total + ' ₴';
      try { sessionStorage.setItem(DRAFT_KEY, text.slice(0, 500)); } catch (e) { /* без збереження перехід усе одно відбудеться */ }
      location.href = 'contacts.html#contact-form';
    }

    // Параметри з каталогу: calculator.html?price=69.6&category=shoes&item=Air+Jordan
    var itemName = '';
    (function applyQuery() {
      var p;
      try { p = new URLSearchParams(location.search); } catch (e) { return; }
      var price = Number(p.get('price'));
      if (p.has('price') && Number.isFinite(price) && price >= LIMITS.priceMin && price <= LIMITS.priceMax) priceEl.value = price.toFixed(2);
      var cat = p.get('category');
      if (cat && Object.prototype.hasOwnProperty.call(WEIGHT, cat)) categoryEl.value = cat;
      var item = (p.get('item') || '').trim().slice(0, 80);
      if (item) {
        itemName = item;
        show('item-name', 'Розрахунок для: ' + item);
      }
    })();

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

      // Пояснення: чому саме така сума доставки
      var totalKg = weight * qty;
      show('delivery-note', d.name + ': ' + d.base + ' ₴ за відправлення + ' + d.perKg + ' ₴/кг × ' +
        kg.format(totalKg) + ' кг (' + qty + ' × ' + kg.format(weight) + ' кг). Термін: ' + d.days + '.');

      last = {
        qty: qty, price: price, category: CATEGORY_NAME[categoryEl.value], service: d.name,
        deliveryCost: fmt.format(delivery), total: fmt.format(total),
        insurance: insurance > 0, express: express > 0,
      };
      if (sendBtn) sendBtn.disabled = false;
    }

    // input — для живого введення; change — для select і чекбоксів
    priceEl.addEventListener('input', calculate);
    qtyEl.addEventListener('input', calculate);
    categoryEl.addEventListener('change', calculate);
    deliveryEl.addEventListener('change', calculate);
    if (insuranceEl) insuranceEl.addEventListener('change', calculate);
    if (expressEl) expressEl.addEventListener('change', calculate);

    if (sendBtn) sendBtn.addEventListener('click', sendToContacts);

    calculate();
  }

  function start() {
    var roots = document.querySelectorAll('[data-cost-calculator]');
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
