/** Конфігурація Tailwind CSS (токени дизайн-системи ЛР4 + семантичні кольори теми).
    Збірка: npx tailwindcss -i tailwind.input.css -o css/tailwind.min.css --minify
    Кольори теми задано CSS-змінними (css/custom-styles.css): перемикання світла/темна без дублювання класів. */
const v = (name) => `rgb(var(${name}) / <alpha-value>)`;

module.exports = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./src/**/*.html', './*.html', './js/*.js'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'Segoe UI', 'Arial', 'sans-serif'] },
      colors: {
        brand: { 400: '#ff6b6b', 500: '#e31e24', 600: '#d71920', 700: '#b3141a' },
        kent: { bg: v('--c-bg'), alt: v('--c-alt'), card: v('--c-card'), border: v('--c-border'), line: v('--c-line'), hover: v('--c-hover') },
        fg: { DEFAULT: v('--c-fg'), soft: v('--c-fg-soft'), mute: v('--c-fg-mute') },
        accent: v('--c-accent'),
        err: v('--c-err'),
      },
    },
  },
};
