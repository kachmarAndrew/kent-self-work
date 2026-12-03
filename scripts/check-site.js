// Автоперевірка зібраного сайту без браузера: посилання між сторінками, якорі, обов'язкові метатеги, data.json,
// ключові id, відсутність секретів у клієнтському коді. Запуск: npm test (також виконується в CI перед деплоєм).
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const PAGES = ['index', 'catalog', 'calculator', 'about', 'contacts'];
let failures = 0;
const fail = (msg) => { failures++; console.error('✗ ' + msg); };
const ok = (msg) => console.log('✓ ' + msg);
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const exists = (f) => fs.existsSync(path.join(root, f));

const html = Object.fromEntries(PAGES.map((p) => [p, exists(p + '.html') ? read(p + '.html') : null]));

// 1. Усі сторінки існують і мають обов'язкові метатеги
for (const p of PAGES) {
  const h = html[p];
  if (!h) { fail(`${p}.html не знайдено (запустіть npm run build)`); continue; }
  const need = [
    [/<html lang="uk"/, 'lang="uk"'], [/<title>[^<]{10,}<\/title>/, 'title'],
    [/<meta name="description" content="[^"]{40,}"/, 'description'], [/<link rel="canonical" href="https:/, 'canonical'],
    [/<meta property="og:title"/, 'og:title'], [/<meta property="og:description"/, 'og:description'],
    [/<meta property="og:image" content="https:/, 'og:image'], [/<meta property="og:url"/, 'og:url'],
    [/<meta name="viewport"/, 'viewport'], [/<main id="main-content"/, '<main>'], [/<h1[\s>]/, '<h1>'],
  ];
  const miss = need.filter(([re]) => !re.test(h)).map(([, n]) => n);
  miss.length ? fail(`${p}.html: бракує ${miss.join(', ')}`) : ok(`${p}.html: метатеги та семантика`);
  const h1 = (h.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) fail(`${p}.html: має бути рівно один <h1>, знайдено ${h1}`);
}

// 2. Унікальні title і description
for (const key of ['title', 'description']) {
  const re = key === 'title' ? /<title>([^<]*)<\/title>/ : /<meta name="description" content="([^"]*)"/;
  const vals = PAGES.filter((p) => html[p]).map((p) => (html[p].match(re) || [])[1]);
  new Set(vals).size === vals.length ? ok(`унікальні ${key}`) : fail(`повторюються ${key} між сторінками`);
}

// 3. Внутрішні посилання та якорі
for (const p of PAGES) {
  if (!html[p]) continue;
  const ids = (page) => new Set([...(html[page] || '').matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  let bad = 0;
  for (const m of html[p].matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const url = m[1];
    if (/^(https?:|mailto:|tel:|data:)/.test(url)) continue;
    const [file, hash] = url.split('#');
    const target = file === '' ? p + '.html' : file.split('?')[0];
    if (target && !target.startsWith('#') && !exists(target)) { fail(`${p}.html: немає файлу ${url}`); bad++; continue; }
    const tp = target.replace(/\.html$/, '');
    if (hash && PAGES.includes(tp) && !ids(tp).has(hash)) { fail(`${p}.html: немає якоря #${hash} на ${target}`); bad++; }
  }
  if (!bad) ok(`${p}.html: посилання й ресурси`);
}

// 4. data.json
try {
  const data = JSON.parse(read('data.json'));
  const bad = data.products.filter((x) => !(x.id && x.name && x.price > 0 && x.oldPrice > x.price && x.discount > 0 && ['shoes', 'clothes'].includes(x.category) && Array.isArray(x.sizes) && x.sizes.length && Number.isInteger(x.stock) && x.stock >= 0 && exists(x.image) && x.alt));
  const calc = data.products.filter((x) => Math.round((1 - x.price / x.oldPrice) * 100) !== x.discount);
  bad.length ? fail('data.json: некоректні товари: ' + bad.map((b) => b.name).join(', ')) : ok(`data.json: ${data.products.length} товарів, формат і зображення`);
  calc.length ? fail('data.json: знижка не збігається з цінами: ' + calc.map((b) => b.name).join(', ')) : ok('data.json: знижки збігаються з цінами');
} catch (e) { fail('data.json: ' + e.message); }

// 5. Ключові елементи сторінок
const must = {
  catalog: ['catalog-list', 'f-search', 'f-category', 'f-sort', 'f-stock', 'catalog-error'],
  calculator: ['item-price', 'quantity', 'category', 'delivery', 'size-form', 'rates-form'],
  contacts: ['contact-form', 'name', 'email', 'phone', 'message', 'agreement', 'successModal', 'qr-text'],
  index: ['hero-heading'],
};
for (const [p, ids] of Object.entries(must)) {
  const miss = ids.filter((i) => !new RegExp(`\\bid="${i}"`).test(html[p] || ''));
  miss.length ? fail(`${p}.html: немає id ${miss.join(', ')}`) : ok(`${p}.html: ключові елементи`);
}
PAGES.forEach((p) => { if (html[p] && !/id="theme-toggle"/.test(html[p])) fail(`${p}.html: немає перемикача теми`); });

// 6. Секрети у клієнтському коді
const files = ['js/catalog.js', 'js/widget.js', 'js/tools.js', 'js/theme.js', 'js/site.js', 'js/main.js', 'js/qr.js', 'js/contact-validation.js', 'data.json', ...PAGES.map((p) => p + '.html')];
const secret = /(api[_-]?key|secret|token|password)\s*[:=]\s*['"][A-Za-z0-9_\-]{12,}['"]|AIza[0-9A-Za-z_\-]{30,}|ghp_[0-9A-Za-z]{30,}|sk-[0-9A-Za-z]{30,}/i;
const leaked = files.filter((f) => exists(f) && secret.test(read(f)));
leaked.length ? fail('схоже на секрет у ' + leaked.join(', ')) : ok('секретів у клієнтському коді немає');

// 7. Метатеги з посиланнями на файли сайту (og:image, canonical) та sitemap
const SITE = 'https://kachmarandrew.github.io/kent-self-work/';
const before7 = failures;
for (const p of PAGES) {
  if (!html[p]) continue;
  const og = (html[p].match(/<meta property="og:image" content="([^"]+)"/) || [])[1];
  if (og && og.startsWith(SITE) && !exists(og.slice(SITE.length))) fail(`${p}.html: og:image вказує на неіснуючий файл ${og}`);
  const canon = (html[p].match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  const expect = SITE + (p === 'index' ? '' : p + '.html');
  if (canon !== expect) fail(`${p}.html: canonical ${canon} ≠ ${expect}`);
}
if (failures === before7) ok('og:image існує, canonical збігається зі сторінкою');
const sm = exists('sitemap.xml') ? read('sitemap.xml') : '';
const missing = PAGES.map((p) => SITE + (p === 'index' ? '' : p + '.html')).filter((u) => !sm.includes('<loc>' + u + '</loc>'));
missing.length ? fail('sitemap.xml не містить: ' + missing.join(', ')) : ok('sitemap.xml містить усі 5 сторінок');

console.log(failures ? `\n${failures} помилок` : '\nУсі перевірки пройдено');
process.exit(failures ? 1 : 0);
