# KENT — фінальний реліз (ЛР12)

Лендінг каталогу зі знижками: аудит Lighthouse, оптимізація, CI/CD через GitHub Actions.

## Збірка

```
npm install
npm run build     # Tailwind + вбудовування критичного CSS в index.html
npm start         # локальний сервер
```

## Що оптимізовано (Lighthouse, мобільний режим)

- Font Awesome (шрифти ≈ 320 КБ) → SVG-спрайт із 24 іконок
- Зображення: перекодування WebP, варіанти 480w, `srcset`
- Swiper та Fancybox підвантажуються з CDN лише коли секція поруч з екраном
- Inter розміщено локально (cyrillic + latin), `font-display: swap`
- Критичний CSS вбудовано в `<head>`, власні скрипти з `defer`
- Доступність: цільові зони пагінації ≥ 24 px
- SEO: canonical, Open Graph, robots.txt, sitemap.xml

## CI/CD

`.github/workflows/deploy.yml`: build → Lighthouse CI (усі категорії ≥ 90) → деплой на GitHub Pages після кожного `push` у `main`.
