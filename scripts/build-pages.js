// Збирає багатосторінковий сайт зі спільних частин: src/partials/*.html + src/pages/<name>.body.html → <name>.html.
// Шапка, футер, модальне вікно та SVG-спрайт живуть в одному місці, тому правка меню чи іконки діє на всі сторінки.
// Запуск: node scripts/build-pages.js (виконується першим кроком npm run build; CSS вбудовує scripts/inline-css.js).
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const BASE = 'https://kachmarandrew.github.io/kent-self-work/';
const OG_IMAGE = BASE + 'assets/images/og-kent.png';

// scripts: що підключати наприкінці сторінки (defer); lib: зовнішні бібліотеки з CDN
const PAGES = [
  {
    name: 'index',
    title: 'KENT — оригінальний одяг зі знижками до 60%',
    description: 'KENT — каталог оригінального одягу та кросівок зі знижками до 60% із зарубіжних платформ. Оплата в гривнях, доставка Новою поштою, Укрпоштою та Meest.',
    scripts: ['main.js'], typed: true,
  },
  {
    name: 'catalog',
    title: 'Каталог знижок на кросівки та одяг — KENT',
    description: 'Каталог KENT: Air Jordan, Nike та Adidas зі знижками до 60%. Пошук, фільтри за категорією та наявністю, сортування за ціною й знижкою.',
    scripts: ['catalog.js'],
  },
  {
    name: 'calculator',
    title: 'Калькулятор вартості викупу та доставки — KENT',
    description: 'Порахуйте повну вартість замовлення в гривнях: товар, послуга викупу, доставка Новою поштою, Укрпоштою чи Meest, страхування. Курс НБУ та конвертер розмірів.',
    scripts: ['widget.js', 'tools.js'],
  },
  {
    name: 'about',
    title: 'Про KENT: відео, галерея, відгуки та питання — KENT',
    description: 'Про команду KENT: як ми викуповуємо товари, відео про перевірку оригіналу, галерея колекції, відгуки клієнтів і відповіді на часті питання.',
    scripts: ['main.js'],
  },
  {
    name: 'contacts',
    title: 'Контакти KENT — напишіть нам',
    description: 'Контакти KENT: форма зворотного зв’язку, електронна пошта, адреса офісу у Львові та пункт самовивозу. Відповідаємо протягом 2 годин у робочий час.',
    scripts: ['contact-validation.js', 'qr.js'],
  },
];

const headTop = read('src/partials/head-top.html');
const header = read('src/partials/header.html');
const footer = read('src/partials/footer.html');
const modal = read('src/partials/modal.html');
// Рання ініціалізація теми вбудовується в <head>: без окремого блокуючого запиту й без «блимання» світлої/темної теми
const themeInit = read('src/theme-init.js').trim();

// Стилі та SVG-спрайт беремо з уже зібраного head-top (<style id="critical-css"> оновлює inline-css.js)
const styleBlock = (headTop.match(/<style id="critical-css">[\s\S]*?<\/style>/) || [''])[0];
const sprite = (headTop.match(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="0"[\s\S]*?<\/svg>/) || [''])[0];
if (!sprite) throw new Error('SVG-спрайт не знайдено в src/partials/head-top.html');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function build(page) {
  const url = BASE + (page.name === 'index' ? '' : page.name + '.html');
  const body = read(`src/pages/${page.name}.body.html`);
  const cur = (n) => (n === page.name ? ' aria-current="page"' : '');
  const nav = header.replace(/\{\{cur:(\w+)\}\}/g, (_, n) => cur(n));

  const head = `<!DOCTYPE html>
<html lang="uk" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="${esc(page.description)}">
    <title>${esc(page.title)}</title>
    <link rel="canonical" href="${url}">
    <meta name="theme-color" content="#111111">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="uk_UA">
    <meta property="og:site_name" content="KENT">
    <meta property="og:title" content="${esc(page.title)}">
    <meta property="og:description" content="${esc(page.description)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${OG_IMAGE}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="KENT — каталог оригінального одягу зі знижками до 60%">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(page.title)}">
    <meta name="twitter:description" content="${esc(page.description)}">
    <meta name="twitter:image" content="${OG_IMAGE}">

    <link rel="icon" type="image/webp" href="assets/images/logo-kent.webp">
${page.name === 'index' ? '    <link rel="preload" as="image" href="assets/images/hero-bg.webp" type="image/webp" fetchpriority="high">\n' : ''}    <link rel="preload" href="assets/fonts/inter-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
    <script>${themeInit}</script>
    ${styleBlock}
</head>
<body class="bg-kent-bg font-sans text-fg antialiased">
<!-- Іконки: Font Awesome Free 6.5.1 (CC BY 4.0, https://fontawesome.com/license/free), вбудований SVG-спрайт замість шрифту; місяць і сонце — власні -->
${sprite}

<a href="#main-content" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-600 focus:px-4 focus:py-2">Перейти до вмісту</a>

${nav}

<main id="main-content">

${body}
</main>

${footer}

${page.name === 'contacts' ? modal + '\n' : ''}${page.typed ? '<script src="https://cdn.jsdelivr.net/npm/typed.js@2.0.12/lib/typed.min.js" defer></script>\n' : ''}<script src="js/theme.js" defer></script>
<script src="js/site.js" defer></script>
${page.scripts.map((s) => `<script src="js/${s}" defer></script>`).join('\n')}
</body>
</html>
`;
  fs.writeFileSync(path.join(root, page.name + '.html'), head);
  return head.length;
}

PAGES.forEach((p) => console.log(p.name + '.html', Math.round(build(p) / 1024) + ' KB'));
