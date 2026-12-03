// Вбудовує зібраний Tailwind (css/tailwind.min.css) і css/custom-styles.css у <style id="critical-css"> в src/partials/head-top.html.
// build-pages.js бере цей блок і кладе в кожну зі сторінок, тому CSS не блокує перший показ (FCP/LCP).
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

const target = 'src/partials/head-top.html';
let html = read(target);
const re = /<style id="critical-css">[\s\S]*?<\/style>/;
if (!re.test(html)) throw new Error('У ' + target + ' немає <style id="critical-css">');
html = html.replace(re, () => block);
fs.writeFileSync(path.join(root, target), html);
console.log('critical CSS inlined:', Math.round((tailwind.length + custom.length) / 1024) + ' KB');
