(function () {
  'use strict';

  var body = document.body;

  /* -------------------------------------------------------
     Smooth scroll (Lenis / DAC)
     ------------------------------------------------------- */
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    /* iOS Safari: アドレスバーの伸縮による resize で refresh が走りカクつくのを防ぐ */
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ duration: 1.2 });
    lenis.stop();
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var raf = function (time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  /* -------------------------------------------------------
     Split text into .char-i (Gorakadan)
     ------------------------------------------------------- */
  function splitChars(el) {
    var lines = el.children.length ? Array.prototype.slice.call(el.children) : [el];
    var index = 0;
    lines.forEach(function (line) {
      var text = line.textContent.trim();
      line.textContent = '';
      Array.prototype.forEach.call(text, function (ch) {
        var span = document.createElement('span');
        span.className = 'char-i';
        span.textContent = ch;
        span.style.transitionDelay = (0.1 + index * 0.07).toFixed(2) + 's';
        line.appendChild(span);
        index++;
      });
    });
  }
  document.querySelectorAll('.js-split').forEach(splitChars);

  /* -------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------- */
  var revealTargets = document.querySelectorAll('[data-anim], .text-fade, .mask, [data-draw]');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      el.classList.add(el.classList.contains('mask') ? 'is-show' : 'is-in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  function startReveal() {
    revealTargets.forEach(function (el) {
      if (el.classList.contains('js-kv-anim')) return;
      io.observe(el);
    });
  }

  /* -------------------------------------------------------
     Home animation (Gorakadan HomeAnimation と同値)
     ------------------------------------------------------- */
  var kvCard = document.getElementById('kv-card');
  var kvLogo = document.getElementById('kv-logo');
  var homeContents = document.getElementById('home-contents');

  /* タイトルを1文字ずつ分割 */
  var cardTtl = kvCard.querySelector('.js-card-ttl');
  cardTtl.querySelectorAll(':scope > span').forEach(function (line) {
    var text = line.textContent.trim();
    line.textContent = '';
    Array.prototype.forEach.call(text, function (ch) {
      var span = document.createElement('span');
      span.className = 'card-char';
      span.textContent = ch;
      line.appendChild(span);
    });
  });

  function initHomeAnimation() {
    if (!hasGsap) return;
    var isPc = window.innerWidth >= 1024;

    /* kvEffects : ロゴ */
    var logoH = isPc ? kvLogo.offsetHeight : kvLogo.offsetHeight / 2;
    gsap.timeline({
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'top+=' + window.innerHeight + ' top', scrub: true },
    }).to(kvLogo, { yPercent: -150, autoAlpha: 0, filter: 'blur(16px)' });
    ScrollTrigger.create({
      trigger: document.body, start: 'top top',
      endTrigger: kvCard, end: 'top-=' + logoH + ' top',
      pin: kvLogo, pinSpacing: false,
    });

    /* cardEffects : コピー */
    var copies = kvCard.querySelector('.js-card-copies');
    var cardTl = gsap.timeline({
      paused: true,
      onComplete: function () {
        /* アニメーション後は GPU レイヤーを解放 */
        gsap.set(kvCard.querySelectorAll('.card-char, .kv-card__con > span'), { willChange: 'auto', filter: 'none' });
      },
    });
    cardTl
      .to(cardTtl.querySelectorAll('.card-char'), { duration: 1.6, opacity: 1, y: 0, filter: 'blur(0px)', stagger: 0.15, ease: 'power2.out' })
      .to(kvCard.querySelectorAll('.kv-card__con > span'), { duration: 1.8, opacity: 1, filter: 'blur(0px)', y: 0, stagger: 0.1, ease: 'power2.out' }, 0.25);
    ScrollTrigger.create({ trigger: copies, start: 'top 90%', once: true, onEnter: function () { cardTl.restart(); } });

    /* cardEffects : 背景 → 画像枠 → 画像パララックス */
    gsap.from(kvCard.querySelector('.js-card-bg'), {
      clipPath: 'inset(0 20%)',
      scrollTrigger: { trigger: kvCard, start: 'top bottom', end: 'bottom bottom', scrub: 2 },
    });
    var picWrap = kvCard.querySelector('.js-card-pic-wrap');
    gsap.from(picWrap, {
      clipPath: 'inset(0 10%)',
      scrollTrigger: { trigger: kvCard, start: 'top bottom', end: 'bottom bottom', scrub: 2 },
    });
    gsap.fromTo(kvCard.querySelector('.js-card-pic'), { yPercent: -40, scale: 1.8 }, {
      duration: 1, yPercent: 40, scale: 1.8,
      scrollTrigger: { trigger: picWrap, start: 'top bottom', end: 'bottom top', scrub: true },
    });

    /* homeContentsEffects */
    gsap.timeline({
      scrollTrigger: { trigger: homeContents, start: 'top bottom', end: 'top top', scrub: 2 },
    }).from(homeContents, {
      clipPath: 'inset(' + homeContents.offsetWidth / 10 + 'px 60px 0 60px)',
      y: 200,
    });
  }
  initHomeAnimation();
  window.addEventListener('load', function () { if (hasGsap) ScrollTrigger.refresh(); });

  /* -------------------------------------------------------
     Loading -> KV
     ------------------------------------------------------- */
  var loading = document.getElementById('loading');
  var loadingCopy = document.getElementById('loading-copy');
  var finished = false;

  function showKv() {
    document.querySelectorAll('.js-kv-anim').forEach(function (el, i) {
      setTimeout(function () { el.classList.add('is-in'); }, 300 + i * 250);
    });
  }

  function finishLoading() {
    if (finished) return;
    finished = true;
    loading.classList.add('is-done');
    body.classList.remove('is-loading');
    if (lenis) lenis.start();
    showKv();
    startReveal();
    if (hasGsap) ScrollTrigger.refresh();
  }

  requestAnimationFrame(function () {
    loading.classList.add('is-show');
    loadingCopy.classList.add('is-show');
  });
  setTimeout(finishLoading, 4200);
  loading.addEventListener('click', finishLoading);

  /* -------------------------------------------------------
     Header (DAC)
     ------------------------------------------------------- */
  var header = document.getElementById('header');
  var headerGradient = document.getElementById('header-gradient');
  var kv = document.getElementById('kv');

  function onScroll() {
    var past = window.scrollY > kv.offsetHeight * 0.8;
    header.classList.toggle('is-scrolled', past);
    headerGradient.classList.toggle('is-hidden', past);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* -------------------------------------------------------
     SP menu (DAC button + Gorakadan panel)
     ------------------------------------------------------- */
  var menuBtn = document.getElementById('menu-btn');
  var spMenu = document.getElementById('sp-menu');

  function toggleMenu(open) {
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    spMenu.classList.toggle('is-open', open);
    body.classList.toggle('is-menu-open', open);
    if (lenis) open ? lenis.stop() : lenis.start();
  }
  menuBtn.addEventListener('click', function () {
    toggleMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  document.querySelectorAll('.js-menu-link').forEach(function (link) {
    link.addEventListener('click', function () { toggleMenu(false); });
  });

  /* anchor links via Lenis */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = id === '#' ? null : document.querySelector(id);
      if (id !== '#' && !target) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(target || 0, { offset: target ? -80 : 0 });
      } else {
        window.scrollTo({ top: target ? target.offsetTop - 80 : 0, behavior: 'smooth' });
      }
    });
  });

  /* -------------------------------------------------------
     Sliders (Swiper)
     ------------------------------------------------------- */
  if (window.Swiper) {
    /* KV news ticker (DAC) */
    new Swiper('#ticker', {
      direction: 'vertical',
      loop: true,
      speed: 800,
      autoplay: { delay: 4000, disableOnInteraction: false },
      navigation: { prevEl: '.js-ticker-prev', nextEl: '.js-ticker-next' },
    });

    /* About (Gorakadan room slider) */
    new Swiper('#about-slider', {
      loop: true,
      speed: 1600,
      effect: 'fade',
      fadeEffect: { crossFade: true },
      autoplay: { delay: 4500, disableOnInteraction: false },
      pagination: { el: '.js-about-pagination', clickable: true },
    });

    /* Flow (Gorakadan wellness slider) */
    new Swiper('#flow-slider', {
      slidesPerView: 'auto',
      speed: 800,
      grabCursor: true,
      watchSlidesProgress: true,
      scrollbar: { el: '.js-flow-scrollbar', draggable: true },
      pagination: { el: '.js-flow-pagination', clickable: true },
    });
  }

  /* -------------------------------------------------------
     Vision overlay (DAC --scroll-ratio)
     ------------------------------------------------------- */
  var vision = document.getElementById('vision');
  var visionOverlay = document.getElementById('vision-overlay');
  function onVisionScroll() {
    var rect = vision.getBoundingClientRect();
    var ratio = 1 - rect.top / window.innerHeight;
    visionOverlay.style.opacity = Math.min(Math.max(0.55 + ratio * 0.45, 0.55), 1);
  }
  window.addEventListener('scroll', onVisionScroll, { passive: true });
  onVisionScroll();
})();
