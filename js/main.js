/* KENT — ініціалізація плагінів: Typed.js, Swiper, Fancybox.
   Swiper і Fancybox (CSS + JS з CDN jsDelivr) підвантажуються лише тоді, коли їхня секція
   наближається до екрана, тому вони не блокують перший показ сторінки (FCP/LCP). */
document.addEventListener('DOMContentLoaded', () => {
  // Користувачі з reduce motion не бачать анімацій: лишається статичний текст у розмітці
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CDN = {
    swiperCss: 'https://cdn.jsdelivr.net/npm/swiper@11.1.15/swiper-bundle.min.css',
    swiperJs: 'https://cdn.jsdelivr.net/npm/swiper@11.1.15/swiper-bundle.min.js',
    fancyCss: 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0.36/dist/fancybox/fancybox.css',
    fancyJs: 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0.36/dist/fancybox/fancybox.umd.js',
  };

  const loadCss = (href) => new Promise((resolve, reject) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href; l.onload = resolve; l.onerror = reject;
    document.head.appendChild(l);
  });
  const loadJs = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });

  // Виконує callback один раз, коли елемент наближається до вікна перегляду
  function whenNear(selector, callback) {
    const el = document.querySelector(selector);
    if (!el) return;
    if (!('IntersectionObserver' in window)) { callback(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); callback(); }
    }, { rootMargin: '600px 0px' });
    io.observe(el);
  }

  // ───── Typed.js: ефект друку в hero ─────
  if (window.Typed && !reduceMotion && document.getElementById('typed-text')) {
    new Typed('#typed-text', {
      strings: ['Nike Air Jordan', 'Adidas Originals', 'Zara Man', 'New Balance', 'знижки до 60%'],
      typeSpeed: 50,
      backSpeed: 30,
      backDelay: 1600,
      startDelay: 400,
      loop: true,
    });
  }

  // ───── Swiper.js: слайдер відгуків ─────
  whenNear('.reviews-swiper', () => {
    Promise.all([loadCss(CDN.swiperCss), loadJs(CDN.swiperJs)]).then(() => {
      new Swiper('.reviews-swiper', {
        loop: true,
        spaceBetween: 24,
        grabCursor: true,
        keyboard: { enabled: true },
        autoplay: reduceMotion ? false : { delay: 3500, disableOnInteraction: false, pauseOnMouseEnter: true },
        pagination: { el: '.reviews-swiper .swiper-pagination', clickable: true },
        navigation: { nextEl: '.reviews-next', prevEl: '.reviews-prev' },
        a11y: { prevSlideMessage: 'Попередній відгук', nextSlideMessage: 'Наступний відгук', paginationBulletMessage: 'Перейти до відгуку {{index}}' },
        breakpoints: {
          320: { slidesPerView: 1 },
          768: { slidesPerView: 2 },
          1024: { slidesPerView: 3 },
        },
      });
    }).catch(() => { /* без CDN слайдер лишається статичним списком відгуків */ });
  });

  // ───── Fancybox v5: галерея з масштабуванням ─────
  whenNear('#gallery', () => {
    Promise.all([loadCss(CDN.fancyCss), loadJs(CDN.fancyJs)]).then(() => {
      Fancybox.bind("[data-fancybox='kent-gallery']", {
        Carousel: { Transition: 'fade' },
        Images: { Panzoom: { maxScale: 3 } },
        l10n: {
          CLOSE: 'Закрити', NEXT: 'Наступне', PREV: 'Попереднє', MODAL: 'Закрити вікно можна клавішею Esc',
          ERROR: 'Сталася помилка, спробуйте пізніше', IMAGE_ERROR: 'Зображення не знайдено',
          TOGGLE_ZOOM: 'Змінити масштаб', TOGGLE_THUMBS: 'Мініатюри', TOGGLE_SLIDESHOW: 'Слайдшоу',
          TOGGLE_FULLSCREEN: 'На весь екран', DOWNLOAD: 'Завантажити',
        },
      });
    }).catch(() => { /* без CDN зображення відкриваються звичайним переходом за посиланням */ });
  });

  // ───── YouTube-фасад: iframe створюється лише після кліку (немає сторонніх запитів і cookie до цього) ─────
  const ytBtn = document.getElementById('yt-play');
  const ytBox = document.getElementById('yt-box');
  if (ytBtn && ytBox) {
    ytBtn.addEventListener('click', () => {
      const id = ytBtn.dataset.videoId;
      if (!/^[\w-]{11}$/.test(id || '')) return; // ідентифікатор відео має бути рівно 11 символів
      const frame = document.createElement('iframe');
      frame.className = 'absolute inset-0 h-full w-full border-0';
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&autoplay=1';
      frame.title = ytBtn.dataset.videoTitle || 'Відео YouTube';
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allowFullscreen = true;
      ytBox.replaceChildren(frame);
      frame.focus();
    });
  }
});
