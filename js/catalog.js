/* KENT — каталог: товари завантажуються з data.json (fetch + async/await) і рендеряться в DOM.
   Фільтри: пошук, категорія, «в наявності»; сортування. Стан фільтрів не зберігається між візитами. */
(function () {
  'use strict';

  var list = document.getElementById('catalog-list');
  if (!list) return;

  var form = document.getElementById('catalog-filters');
  var countEl = document.getElementById('catalog-count');
  var emptyEl = document.getElementById('catalog-empty');
  var errorEl = document.getElementById('catalog-error');
  var searchEl = document.getElementById('f-search');
  var categoryEl = document.getElementById('f-category');
  var sortEl = document.getElementById('f-sort');
  var stockEl = document.getElementById('f-stock');

  var RATE = 41.5; // демонстраційний курс, ₴ за 1 $ (той самий, що в калькуляторі)
  var fmt = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });
  var CATEGORY = { shoes: 'Взуття', clothes: 'Одяг' };
  var products = [];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function icon(id) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }

  // Картка збирається через createElement/textContent: дані з JSON не інтерпретуються як HTML
  function card(p) {
    var inStock = p.stock > 0;
    var li = el('li');
    var art = el('article', 'group flex h-full flex-col overflow-hidden rounded-xl border border-kent-border bg-kent-card transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/30 motion-reduce:transition-none');

    var media = el('div', 'relative overflow-hidden');
    var img = el('img', 'aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none ' + (p.position || 'object-center') + (inStock ? '' : ' opacity-60'));
    img.src = p.image480 || p.image;
    if (p.image480) img.srcset = p.image480 + ' 480w, ' + p.image + ' 640w';
    img.sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw';
    img.alt = p.alt; img.width = 640; img.height = 480; img.loading = 'lazy'; img.decoding = 'async';
    media.appendChild(img);

    var badge = el('span', 'absolute left-3 top-3 rounded-md bg-brand-600 px-2 py-1 text-xs font-bold text-white');
    badge.appendChild(el('span', 'sr-only', 'Знижка '));
    badge.appendChild(document.createTextNode('−' + p.discount + '%'));
    media.appendChild(badge);

    var fav = el('button', 'fav-btn absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-colors duration-200 hover:bg-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500');
    fav.type = 'button';
    fav.setAttribute('aria-pressed', 'false');
    fav.setAttribute('aria-label', 'Додати до вибраного: ' + p.name);
    fav.appendChild(icon('i-heart-r'));
    media.appendChild(fav);
    art.appendChild(media);

    var body = el('div', 'flex flex-1 flex-col gap-1 p-4 md:p-5');
    body.appendChild(el('p', 'text-xs font-semibold uppercase tracking-wider text-fg-mute', p.brand + ' · ' + CATEGORY[p.category]));
    body.appendChild(el('h3', 'text-base font-bold md:text-lg', p.name));

    var price = el('p', 'mt-1 flex items-baseline gap-2');
    price.appendChild(el('strong', 'text-xl font-extrabold', fmt.format(p.price) + ' ₴'));
    var del = el('del', 'text-sm text-fg-mute');
    del.appendChild(el('span', 'sr-only', 'Стара ціна: '));
    del.appendChild(document.createTextNode(fmt.format(p.oldPrice) + ' ₴'));
    price.appendChild(del);
    body.appendChild(price);

    body.appendChild(el('p', 'text-xs text-fg-mute', 'Розміри: ' + p.sizes.join(', ')));
    body.appendChild(el('p', 'text-xs font-medium ' + (inStock ? 'text-fg-soft' : 'text-err'), inStock ? 'В наявності: ' + p.stock + ' шт.' : 'Немає в наявності'));

    // Перехід у калькулятор з уже підставленою ціною (через параметри URL)
    var buy = el('a', 'mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ' +
      (inStock ? 'bg-brand-600 text-white hover:bg-brand-700' : 'border border-kent-line text-fg-soft hover:bg-kent-hover'));
    buy.href = 'calculator.html?price=' + encodeURIComponent((p.price / RATE).toFixed(2)) +
      '&category=' + encodeURIComponent(p.category) + '&item=' + encodeURIComponent(p.name);
    buy.appendChild(icon('i-hryvnia-sign'));
    buy.appendChild(document.createTextNode(inStock ? ' Порахувати під замовлення' : ' Порахувати для передзамовлення'));
    body.appendChild(buy);
    art.appendChild(body);
    li.appendChild(art);
    return li;
  }

  function visible() {
    var q = searchEl.value.trim().toLowerCase();
    var cat = categoryEl.value;
    var res = products.filter(function (p) {
      if (cat !== 'all' && p.category !== cat) return false;
      if (stockEl.checked && p.stock <= 0) return false;
      return !q || (p.name + ' ' + p.brand).toLowerCase().indexOf(q) !== -1;
    });
    var by = {
      discount: function (a, b) { return b.discount - a.discount; },
      'price-asc': function (a, b) { return a.price - b.price; },
      'price-desc': function (a, b) { return b.price - a.price; },
      'new': function (a, b) { return b.added.localeCompare(a.added); },
    }[sortEl.value];
    return by ? res.sort(by) : res;
  }

  function plural(n) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return 'товар';
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'товари';
    return 'товарів';
  }

  function render() {
    var res = visible();
    list.replaceChildren.apply(list, res.map(card));
    list.setAttribute('aria-busy', 'false');
    emptyEl.classList.toggle('hidden', res.length > 0);
    countEl.textContent = res.length > 0 ? 'Знайдено ' + res.length + ' ' + plural(res.length) + ' з ' + products.length : '';
  }

  async function load() {
    errorEl.classList.add('hidden');
    list.setAttribute('aria-busy', 'true');
    try {
      var res = await fetch('data.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      if (!data || !Array.isArray(data.products)) throw new Error('Невірний формат data.json');
      products = data.products;
      render();
    } catch (err) {
      console.warn('[catalog] не вдалося завантажити data.json:', err.message);
      list.replaceChildren();
      list.setAttribute('aria-busy', 'false');
      countEl.textContent = '';
      emptyEl.classList.add('hidden');
      errorEl.classList.remove('hidden');
    }
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  searchEl.addEventListener('input', render);
  [categoryEl, sortEl, stockEl].forEach(function (c) { c.addEventListener('change', render); });
  document.getElementById('catalog-reset').addEventListener('click', function () {
    form.reset(); render(); searchEl.focus();
  });
  document.getElementById('catalog-retry').addEventListener('click', load);

  // «Вибране»: делегування подій, бо картки створюються динамічно
  list.addEventListener('click', function (e) {
    var btn = e.target.closest('.fav-btn');
    if (!btn) return;
    var on = btn.getAttribute('aria-pressed') !== 'true';
    var name = btn.getAttribute('aria-label').split(': ')[1];
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('use').setAttribute('href', on ? '#i-heart' : '#i-heart-r');
    btn.setAttribute('aria-label', (on ? 'Прибрати з вибраного: ' : 'Додати до вибраного: ') + name);
  });

  load();
})();
