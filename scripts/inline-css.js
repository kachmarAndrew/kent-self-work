// Вбудовує зібраний Tailwind (css/tailwind.min.css) і css/custom-styles.css у <style id="critical-css"> в index.html.
// Запуск: node scripts/inline-css.js (або npm run build). Джерела CSS залишаються окремими файлами.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const minify = (css) => css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};:,>])\s*/g, '$1')
  .replace(/;}/g, '}')
  .trim();

const tailwind = read('css/tailwind.min.css').trim();
const custom = minify(read('css/custom-styles.css')).replace(/\.\.\/assets\//g, 'assets/');
const block = `<style id="critical-css">/*BUILD:START*/${tailwind}${custom}/*BUILD:END*/</style>`;

let html = read('index.html');
const re = /<style id="critical-css">[\s\S]*?<\/style>/;
if (re.test(html)) {
  html = html.replace(re, () => block);
} else {
  // перший запуск: замінюємо підключення двох файлів
  html = html
    .replace(/ *<link rel="stylesheet" href="css\/tailwind\.min\.css">\n/, '')
    .replace(/ *<link rel="stylesheet" href="css\/custom-styles\.css">\n/, () => `    ${block}\n`);
}
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('critical CSS inlined:', Math.round((tailwind.length + custom.length) / 1024) + ' KB');
