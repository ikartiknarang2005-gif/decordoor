/* ============================================================
   DECORDOOR — Interactive Behaviour & Animations
============================================================ */

(function () {
  'use strict';

  // ── NAVBAR: scroll state ─────────────────────────────────
  const navbar = document.getElementById('navbar');

  function handleScroll() {
    const heroTrack = document.getElementById('hero');
    const heroBottom = heroTrack ? heroTrack.getBoundingClientRect().bottom : 0;

    if (heroBottom > 80) {
      navbar.classList.add('navbar--hero');
      navbar.classList.remove('scrolled');
    } else {
      navbar.classList.remove('navbar--hero');
      navbar.classList.add('scrolled');
    }
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll(); // run once on load

  // ── MOBILE MENU ───────────────────────────────────────────
  const hamburger    = document.getElementById('hamburger');
  const mobileMenu   = document.getElementById('mobile-menu');
  const mobileClose  = document.getElementById('mobile-close');
  const mobileOverlay = document.getElementById('mobile-overlay');
  const mobileLinks  = document.querySelectorAll('.mobile-nav-link, .mobile-cta');

  function openMenu() {
    mobileMenu.classList.add('open');
    mobileOverlay.classList.add('active');
    hamburger.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    mobileMenu.setAttribute('aria-hidden', 'false');
    mobileOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    mobileMenu.classList.remove('open');
    mobileOverlay.classList.remove('active');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileMenu.setAttribute('aria-hidden', 'true');
    mobileOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  hamburger.addEventListener('click', openMenu);
  mobileClose.addEventListener('click', closeMenu);
  mobileOverlay.addEventListener('click', closeMenu);

  mobileLinks.forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  // Close on Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
      closeMenu();
      hamburger.focus();
    }
  });

  // ── SMOOTH SCROLLING & NAVIGATION LOGIC ───────────────────
  function getHeaderOffset() {
    const nav = document.getElementById('navbar');
    return (nav ? nav.offsetHeight : 76) + 16;
  }

  let activeScrollAnimId = 0;

  function cancelProgrammaticScroll() {
    if (activeScrollAnimId) {
      cancelAnimationFrame(activeScrollAnimId);
      activeScrollAnimId = 0;
      document.documentElement.style.scrollBehavior = '';
    }
  }

  window.addEventListener('wheel', cancelProgrammaticScroll, { passive: true });
  window.addEventListener('touchstart', cancelProgrammaticScroll, { passive: true });

  function fastSmoothScrollTo(targetY, duration, callback) {
    cancelProgrammaticScroll();

    const startY = window.scrollY;
    const distance = targetY - startY;
    if (Math.abs(distance) < 2) {
      if (callback) callback();
      return;
    }

    const root = document.documentElement;
    const prevScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';

    const startTime = performance.now();
    const dur = duration || Math.min(Math.max(Math.abs(distance) * 0.4, 400), 750);

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / dur, 1);
      // Custom cubic ease-in-out: starts gently, sweeps through the animation fast, lands softly
      const ease = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      window.scrollTo(0, startY + distance * ease);

      if (progress < 1) {
        activeScrollAnimId = requestAnimationFrame(step);
      } else {
        activeScrollAnimId = 0;
        root.style.scrollBehavior = prevScrollBehavior;
        if (callback) callback();
      }
    }
    activeScrollAnimId = requestAnimationFrame(step);
  }

  function smoothScrollTo(element, updateHash) {
    if (!element) return;
    const offset = getHeaderOffset();
    const targetY = Math.max(0, element.getBoundingClientRect().top + window.scrollY - offset);

    const isDesktop = window.matchMedia('(min-width: 769px)').matches;
    if (isDesktop) {
      const isOccasions = element.id === 'occasions';
      // Fast, silky smooth transition directly through the doorway
      const duration = isOccasions ? 700 : undefined;
      fastSmoothScrollTo(targetY, duration, function () {
        if (updateHash && element.id && history.pushState) {
          history.pushState(null, '', '#' + element.id);
        }
      });
    } else {
      if (typeof element.scrollIntoView === 'function') {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      if (updateHash && element.id && history.pushState) {
        history.pushState(null, '', '#' + element.id);
      }
    }
  }

  function isCurrentPageHome() {
    const p = window.location.pathname.toLowerCase();
    return p.endsWith('index.html') || p.endsWith('/') || !p.includes('.html');
  }

  function findTargetElement(id) {
    if (!id) return null;
    let el = document.getElementById(id);
    if (!el && id === 'booking') el = document.getElementById('plan-your-celebration');
    if (!el && id === 'plan-your-celebration') el = document.getElementById('booking');
    return el;
  }

  // Intercept in-page and homepage section clicks
  document.addEventListener('click', function (e) {
    const anchor = e.target.closest('a');
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!href) return;

    // Direct hash on current page
    if (href.startsWith('#')) {
      if (href === '#') {
        if (isCurrentPageHome()) {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      const targetId = href.slice(1);
      const targetEl = findTargetElement(targetId);
      if (targetEl) {
        e.preventDefault();
        if (mobileMenu && mobileMenu.classList.contains('open')) {
          closeMenu();
        }
        smoothScrollTo(targetEl, true);
      }
      return;
    }

    // Link pointing to index.html#section while already on index.html
    if (isCurrentPageHome() && (href.startsWith('index.html#') || href.startsWith('./index.html#') || href.startsWith('/#'))) {
      const parts = href.split('#');
      const targetId = parts[1];
      const targetEl = findTargetElement(targetId);
      if (targetEl) {
        e.preventDefault();
        if (mobileMenu && mobileMenu.classList.contains('open')) {
          closeMenu();
        }
        smoothScrollTo(targetEl, true);
      }
    }
  });

  // Handle incoming hash on page load (e.g. index.html#occasions or index.html#plan-your-celebration)
  function handleInitialHash() {
    if (!window.location.hash) return;
    const hash = window.location.hash.slice(1);
    const targetEl = findTargetElement(hash);
    if (targetEl) {
      setTimeout(function () {
        smoothScrollTo(targetEl, false);
      }, 180);
    }
  }

  if (document.readyState === 'complete') {
    handleInitialHash();
  } else {
    window.addEventListener('load', handleInitialHash);
  }

  // Browser back/forward button hash changes
  window.addEventListener('popstate', function () {
    if (window.location.hash) {
      const hash = window.location.hash.slice(1);
      const targetEl = findTargetElement(hash);
      if (targetEl) {
        smoothScrollTo(targetEl, false);
      }
    } else if (isCurrentPageHome()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });


  // ── SCROLL REVEAL (Intersection Observer) ─────────────────
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion) {
    const revealElements = document.querySelectorAll(
      '.occasion-card, .gallery-item, .package-card, .about-image-side, .about-content-side, .section-header'
    );

    // Add reveal class
    revealElements.forEach(function (el, i) {
      el.classList.add('reveal');
      // Stagger siblings within the same grid parent
      const siblings = el.parentElement ? el.parentElement.children : [];
      const sibIndex = Array.prototype.indexOf.call(siblings, el);
      if (sibIndex > 0 && sibIndex <= 4) {
        el.classList.add('reveal-delay-' + sibIndex);
      }
    });

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -48px 0px'
      }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
  }

  // ── GALLERY ITEM KEYBOARD SUPPORT ─────────────────────────
  document.querySelectorAll('.gallery-item').forEach(function (item) {
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const booking = findTargetElement('plan-your-celebration') || findTargetElement('booking');
        if (booking) {
          smoothScrollTo(booking, true);
        }
      }
    });
  });

  // ── OCCASION CARD KEYBOARD SUPPORT ────────────────────────
  document.querySelectorAll('.occasion-card').forEach(function (card) {
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const link = card.querySelector('.occasion-link');
        if (link) link.click();
      }
    });
  });

  // ── HERO ANIMATION ENGINE ──────────────────────────────────
  // Mobile:  sprite-strip player  — 5 HTTP requests, zero per-frame JS decode
  // Desktop: canvas scroll engine — 200 frames, exponential lerp
  (function initHeroEngine() {

    const heroTrack  = document.getElementById('hero');
    const progressBar = document.getElementById('hero-progress-bar');
    const preloadLine = document.getElementById('hero-preload-line');
    const stepPanels  = document.querySelectorAll('.hero-step-panel');
    const isMobile    = window.matchMedia('(max-width: 768px)').matches;

    // ── SHARED: NARRATIVE STEP MANAGEMENT ─────────────────────
    let activeStep = 1;
    function updateNarrativeSteps(progress) {
      let newStep = 1;
      if (!isMobile) {
        if (progress >= 0.58)      newStep = 3;
        else if (progress >= 0.24) newStep = 2;
      }
      if (newStep === activeStep) return;
      activeStep = newStep;
      stepPanels.forEach(function (panel) {
        panel.classList.toggle('is-active', parseInt(panel.dataset.step, 10) === activeStep);
      });
    }

    function updateProgressBar(progress) {
      if (progressBar) progressBar.style.width = (progress * 100).toFixed(1) + '%';
    }

    // ── SHARED: SCROLL PROGRESS CALCULATION ───────────────────
    let targetProgress = 0; // 0..1

    function readScrollProgress() {
      if (!heroTrack) return 0;
      const rect       = heroTrack.getBoundingClientRect();
      const trackH     = heroTrack.offsetHeight;
      const winH       = window.innerHeight;
      const maxScroll  = trackH - winH;
      if (maxScroll <= 0) return 0;
      return Math.min(Math.max(-rect.top / maxScroll, 0), 1);
    }


    // ══════════════════════════════════════════════════════════
    //  MOBILE PATH — Static Showcase (Animation removed totally)
    // ══════════════════════════════════════════════════════════
    if (isMobile) {
      // Mobile uses static image hero. Animation totally disabled.
      if (preloadLine) preloadLine.classList.add('loaded');
      return; // Mobile setup complete — skip desktop canvas engine
    }


    // ══════════════════════════════════════════════════════════
    //  DESKTOP PATH — Canvas + 200 individual frames + lerp
    // ══════════════════════════════════════════════════════════
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    if (!ctx) return;

    const TOTAL_FRAMES = 200;
    const FRAME_PREFIX = 'images/hero-frames/ezgif-frame-';
    const FRAME_SUFFIX = '.jpg';
    const SRC_W = 1280;
    const SRC_H = 720;

    const images     = new Array(TOTAL_FRAMES).fill(null);
    const isLoaded   = new Uint8Array(TOTAL_FRAMES);
    const hasLoaded  = new Uint8Array(TOTAL_FRAMES);
    let loadedCount  = 0;

    let currentFrameF  = 0;
    let targetFrame    = 0;
    let rafId          = 0;
    let lastRenderedIdx = -1;
    let lastRAFTime    = 0;

    let dpr = 1, canvasW = 0, canvasH = 0;
    let drawSx = 0, drawSy = 0, drawSw = SRC_W, drawSh = SRC_H;

    function frameUrl(i) {
      return FRAME_PREFIX + String(i + 1).padStart(3, '0') + FRAME_SUFFIX;
    }

    function resizeCanvas() {
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const nw = rect.width, nh = rect.height;
      const pw = Math.round(nw * nextDpr), ph = Math.round(nh * nextDpr);
      if (nw === canvasW && nh === canvasH && nextDpr === dpr &&
          canvas.width === pw && canvas.height === ph) return;
      dpr = nextDpr; canvasW = nw; canvasH = nh;
      canvas.width = pw; canvas.height = ph;
      computeDrawParams();
      if (lastRenderedIdx >= 0) drawFrame(lastRenderedIdx, true);
    }

    function computeDrawParams() {
      const destRatio = canvasW / canvasH;
      const srcRatio  = SRC_W / SRC_H;
      let sx = 0, sy = 0, sw = SRC_W, sh = SRC_H;
      if (destRatio < srcRatio) { sw = sh * destRatio; sx = (SRC_W - sw) / 2; }
      else                      { sh = sw / destRatio; sy = (SRC_H - sh) / 2; }
      drawSx = sx; drawSy = sy; drawSw = sw; drawSh = sh;
    }

    function nearestLoaded(idx) {
      if (isLoaded[idx]) return idx;
      for (let d = 1; d < TOTAL_FRAMES; d++) {
        const lo = idx - d, hi = idx + d;
        if (lo >= 0 && isLoaded[lo]) return lo;
        if (hi < TOTAL_FRAMES && isLoaded[hi]) return hi;
      }
      return -1;
    }

    function drawFrame(frameIdx, force) {
      const src = nearestLoaded(frameIdx);
      if (src < 0 || (!force && src === lastRenderedIdx)) return;
      const img = images[src];
      if (!img) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, drawSx, drawSy, drawSw, drawSh, 0, 0, canvas.width, canvas.height);
      lastRenderedIdx = src;
    }

    function tick(ts) {
      rafId = 0;
      const target = targetFrame;
      const elapsed = lastRAFTime ? Math.min(ts - lastRAFTime, 50) : 16.67;
      lastRAFTime = ts;
      const diff = target - currentFrameF;
      if (Math.abs(diff) > 0.05) {
        // Fast, adaptive smoothing: snappier tracking on large movements (like Occasions click), buttery-smooth on mousewheel
        const tau = Math.abs(diff) > 12 ? 22 : 34;
        currentFrameF += diff * (1 - Math.exp(-elapsed / tau));
        const fIdx = Math.min(Math.max(Math.round(currentFrameF), 0), TOTAL_FRAMES - 1);
        drawFrame(fIdx, false);
        updateNarrativeSteps(currentFrameF / (TOTAL_FRAMES - 1));
        updateProgressBar(currentFrameF / (TOTAL_FRAMES - 1));
        rafId = requestAnimationFrame(tick);
      } else {
        currentFrameF = target;
        const fIdx = Math.min(Math.max(Math.round(currentFrameF), 0), TOTAL_FRAMES - 1);
        drawFrame(fIdx, false);
        updateNarrativeSteps(currentFrameF / (TOTAL_FRAMES - 1));
        updateProgressBar(currentFrameF / (TOTAL_FRAMES - 1));
      }
    }

    function scheduleTick() {
      if (!rafId) { lastRAFTime = 0; rafId = requestAnimationFrame(tick); }
    }

    function onScroll() {
      const progress  = readScrollProgress();
      const newTarget = Math.round(progress * (TOTAL_FRAMES - 1));
      if (newTarget !== targetFrame) {
        targetFrame = newTarget;
        pumpQueue();
        scheduleTick();
      }
    }

    // ── Desktop preloader ─────────────────────────────────────
    const MAX_CONCURRENT = 12;
    const queue     = [];
    const enqueued  = new Uint8Array(TOTAL_FRAMES);
    const isLoading = new Uint8Array(TOTAL_FRAMES);
    let activeReqs  = 0;
    let pumpQueue   = function () {};

    function enqueueFrame(i) {
      if (enqueued[i] || isLoaded[i] || isLoading[i]) return;
      enqueued[i] = 1; queue.push(i);
    }

    function buildInitialQueue() {
      // 1. Initial 15 frames for instant first interaction
      for (let i = 0; i < Math.min(15, TOTAL_FRAMES); i++) enqueueFrame(i);
      // 2. Keyframes distributed across the entire sequence (every 5th frame)
      for (let i = 15; i < TOTAL_FRAMES; i += 5) enqueueFrame(i);
      // 3. Stride of 2 across the sequence
      for (let i = 1; i < TOTAL_FRAMES; i += 2) enqueueFrame(i);
      // 4. Fill in all remaining frames
      for (let i = 0; i < TOTAL_FRAMES; i++) enqueueFrame(i);
    }

    function reorderQueue() {
      const c = targetFrame;
      queue.sort(function (a, b) { return Math.abs(a - c) - Math.abs(b - c); });
    }

    const supportsImageBitmap = (typeof createImageBitmap === 'function');

    function loadFrame(idx) {
      if (isLoaded[idx] || isLoading[idx]) return;
      isLoading[idx] = 1; activeReqs++;
      if (supportsImageBitmap) {
        fetch(frameUrl(idx))
          .then(function (r) { return r.blob(); })
          .then(function (blob) { return createImageBitmap(blob); })
          .then(function (bmp) { images[idx] = bmp; isLoaded[idx] = 1; onFrameReady(idx); })
          .catch(function () { loadViaImage(idx, true); });
      } else {
        loadViaImage(idx, false);
      }
    }

    function loadViaImage(idx, alreadyCounted) {
      if (!alreadyCounted) { isLoading[idx] = 1; activeReqs++; }
      const img = new Image();
      img.decoding = 'async';
      img.src = frameUrl(idx);
      img.onload  = function () { images[idx] = img; isLoaded[idx] = 1; onFrameReady(idx); };
      img.onerror = function () { isLoading[idx] = 0; activeReqs--; pumpQueue(); };
    }

    function onFrameReady(idx) {
      isLoading[idx] = 0; activeReqs--;
      if (!hasLoaded[idx]) { hasLoaded[idx] = 1; loadedCount++; }
      if (preloadLine) {
        const pct = (loadedCount / TOTAL_FRAMES) * 100;
        preloadLine.style.width = pct + '%';
        if (loadedCount >= 40) preloadLine.classList.add('loaded');
      }
      const tgt = targetFrame;
      if (idx === tgt || nearestLoaded(tgt) === idx) drawFrame(idx, true);
      pumpQueue();
    }

    function _pumpQueue() {
      if (queue.length > 0 && activeReqs === 0) reorderQueue();
      while (activeReqs < MAX_CONCURRENT && queue.length > 0) {
        const idx = queue.shift();
        if (isLoaded[idx] || isLoading[idx]) continue;
        loadFrame(idx);
      }
    }
    pumpQueue = _pumpQueue;

    // ── Desktop init ─────────────────────────────────────────
    const heroStage = document.getElementById('hero-stage');
    if (heroStage && 'ResizeObserver' in window) {
      new ResizeObserver(resizeCanvas).observe(heroStage);
    }
    window.addEventListener('resize', resizeCanvas, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', resizeCanvas, { passive: true });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    buildInitialQueue();
    resizeCanvas();
    pumpQueue();
    onScroll();
  })();

  // ── PACKAGE CARDS: WhatsApp link enhancement ──────────────
  // Adds the page URL as context to WhatsApp messages
  document.querySelectorAll('.btn-whatsapp[href^="https://wa.me"]').forEach(function (btn) {
    // Preserve existing URLs — no modifications needed
  });

  // ── FOOTER: Current year auto-update ──────────────────────
  const yearEl = document.querySelector('.footer-copy');
  if (yearEl) {
    const currentYear = new Date().getFullYear();
    yearEl.textContent = yearEl.textContent.replace(/\d{4}/, currentYear);
  }

  // ── ACTIVE NAV LINK MANAGEMENT ───────────────────────────
  if (isCurrentPageHome()) {
    const occasionsSec = document.getElementById('occasions');
    const homeLinks = document.querySelectorAll('.nav-link[href="index.html"], .nav-link[href="#"]');
    const occLinks = document.querySelectorAll('.nav-link[href="#occasions"], .nav-link[href="index.html#occasions"]');

    function updateHomeActiveNav() {
      const scrollPos = window.scrollY + 140;
      if (occasionsSec) {
        const top = occasionsSec.offsetTop;
        const bottom = top + occasionsSec.offsetHeight;
        if (scrollPos >= top && scrollPos < bottom) {
          homeLinks.forEach(l => l.classList.remove('active'));
          occLinks.forEach(l => l.classList.add('active'));
          return;
        }
      }
      occLinks.forEach(l => l.classList.remove('active'));
      homeLinks.forEach(l => l.classList.add('active'));
    }

    window.addEventListener('scroll', updateHomeActiveNav, { passive: true });
    updateHomeActiveNav();
  }

  // ── DEDICATED PAGES FILTER CONTROLS (Gallery & Reviews) ───
  (function initFilterControls() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    if (filterButtons.length === 0) return;

    filterButtons.forEach(btn => {
      btn.addEventListener('click', function () {
        const filterCategory = this.getAttribute('data-filter');
        const filterGroup = this.closest('.filter-nav');
        if (!filterGroup) return;

        filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');

        // Filter gallery or reviews items
        const items = document.querySelectorAll('[data-category]');
        let visibleCount = 0;

        items.forEach(item => {
          const itemCat = item.getAttribute('data-category');
          if (filterCategory === 'all' || itemCat === filterCategory || (itemCat && itemCat.includes(filterCategory))) {
            item.style.display = '';
            visibleCount++;
          } else {
            item.style.display = 'none';
          }
        });

        // Toggle empty state if present
        const emptyState = document.querySelector('.reviews-empty-state');
        if (emptyState) {
          if (visibleCount === 0) {
            emptyState.classList.add('active');
          } else {
            emptyState.classList.remove('active');
          }
        }
      });
    });
  })();

  // ── TESTIMONIALS 2-BY-2 HORIZONTAL CAROUSEL ───────────────
  (function initTestimonialsCarousel() {
    const carousel   = document.getElementById('testimonials-carousel');
    const track      = document.getElementById('testimonials-track');
    const slides     = track ? track.querySelectorAll('.testimonials-slide') : [];
    const prevBtn    = document.getElementById('testimonials-prev');
    const nextBtn    = document.getElementById('testimonials-next');
    const counterCur = document.getElementById('counter-current');
    const dots       = document.querySelectorAll('.pagination-dot');

    if (!carousel || !track || slides.length === 0) return;

    let currentIndex = 0;
    const totalSlides = slides.length;
    let autoPlayTimer = null;

    function updateCarousel(index, animate = true) {
      currentIndex = (index + totalSlides) % totalSlides;

      // Animate track translation horizontally
      track.style.transition = animate ? 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      track.style.transform  = 'translateX(-' + (currentIndex * 100) + '%)';

      // Update slide active state
      slides.forEach(function (slide, i) {
        if (i === currentIndex) {
          slide.classList.add('active');
          slide.setAttribute('aria-hidden', 'false');
        } else {
          slide.classList.remove('active');
          slide.setAttribute('aria-hidden', 'true');
        }
      });

      // Update counter with smooth fade
      if (counterCur) {
        counterCur.style.opacity = '0';
        counterCur.style.transform = 'translateY(-4px)';
        setTimeout(function () {
          counterCur.textContent = '0' + (currentIndex + 1);
          counterCur.style.opacity = '1';
          counterCur.style.transform = 'translateY(0)';
        }, 150);
      }

      // Update pagination dots
      dots.forEach(function (dot, i) {
        if (i === currentIndex) {
          dot.classList.add('active');
          dot.setAttribute('aria-selected', 'true');
        } else {
          dot.classList.remove('active');
          dot.setAttribute('aria-selected', 'false');
        }
      });
    }

    // Prev / Next button clicks
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        updateCarousel(currentIndex - 1);
        resetAutoPlay();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        updateCarousel(currentIndex + 1);
        resetAutoPlay();
      });
    }

    // Dot clicks
    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        const targetIndex = parseInt(this.getAttribute('data-index') || '0', 10);
        updateCarousel(targetIndex);
        resetAutoPlay();
      });
    });

    // Touch and pointer swipe (horizontal only, never captures vertical scroll)
    const viewport = document.getElementById('testimonials-viewport');
    let startX = 0;
    let startY = 0;
    let isTouching = false;
    let isHorizontalGesture = null;

    if (viewport) {
      viewport.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isTouching = true;
        isHorizontalGesture = null;
      }, { passive: true });

      viewport.addEventListener('touchmove', function (e) {
        if (!isTouching || e.touches.length !== 1) return;
        const currentX = e.touches[0].clientX;
        const currentY = e.touches[0].clientY;
        const diffX = currentX - startX;
        const diffY = currentY - startY;

        // Determine orientation intent on first significant move
        if (isHorizontalGesture === null) {
          if (Math.abs(diffX) > 8 || Math.abs(diffY) > 8) {
            isHorizontalGesture = Math.abs(diffX) > Math.abs(diffY);
          }
        }

        // If purely horizontal gesture, we can handle it; otherwise vertical scroll happens normally
      }, { passive: true });

      viewport.addEventListener('touchend', function (e) {
        if (!isTouching) return;
        isTouching = false;
        if (isHorizontalGesture) {
          const endX = e.changedTouches[0].clientX;
          const diffX = endX - startX;
          if (diffX < -40) {
            updateCarousel(currentIndex + 1);
            resetAutoPlay();
          } else if (diffX > 40) {
            updateCarousel(currentIndex - 1);
            resetAutoPlay();
          }
        }
        isHorizontalGesture = null;
      }, { passive: true });
    }

    // Subtle auto-advance every 6.5s (pauses when hovering or focusing)
    function startAutoPlay() {
      stopAutoPlay();
      autoPlayTimer = setInterval(function () {
        updateCarousel(currentIndex + 1);
      }, 6500);
    }

    function stopAutoPlay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
    }

    function resetAutoPlay() {
      stopAutoPlay();
      startAutoPlay();
    }

    carousel.addEventListener('mouseenter', stopAutoPlay);
    carousel.addEventListener('mouseleave', startAutoPlay);
    carousel.addEventListener('focusin', stopAutoPlay);
    carousel.addEventListener('focusout', startAutoPlay);

    // Initial setup
    updateCarousel(0, false);
    startAutoPlay();
  })();

  // ── INIT ─────────────────────────────────────────────────
  console.log('%cDecordoor — Thoughtfully styled. Beautifully remembered.', 'color: #772F3A; font-family: Georgia, serif; font-size: 14px; font-style: italic;');

})();
