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

  function smoothScrollTo(element, updateHash) {
    if (!element) return;
    if (typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const offset = getHeaderOffset();
      const top = element.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
    if (updateHash && element.id && history.pushState) {
      history.pushState(null, '', '#' + element.id);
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

  // ── HERO CANVAS SCROLL SEQUENCE ENGINE (200 Frames) ────────
  (function initHeroScrollEngine() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    if (!ctx) return;

    const heroTrack = document.getElementById('hero');
    const progressBar = document.getElementById('hero-progress-bar');
    const preloadLine = document.getElementById('hero-preload-line');
    const stepPanels = document.querySelectorAll('.hero-step-panel');

    const TOTAL_FRAMES = 200;
    const FRAME_URL_PREFIX = 'images/hero-frames/ezgif-frame-';
    const FRAME_URL_SUFFIX = '.jpg';
    const isSmallScreen = window.matchMedia('(max-width: 640px)').matches;
    const MOBILE_PRELOAD_RADIUS = 18;

    // Source image dimensions (active picture without letterbox bars)
    const SRC_W = 1280;
    const SRC_H = 720;
    const CROP_TOP = 0;
    const CROP_H = 720;

    const images = new Array(TOTAL_FRAMES);
    const isLoaded = new Array(TOTAL_FRAMES).fill(false);
    const hasLoaded = new Array(TOTAL_FRAMES).fill(false);
    let loadedCount = 0;

    let currentFrame = 0;
    let targetFrame = 0;
    let isTicking = false;
    let lastTickTime = 0;
    let lastRenderedFrame = -1;
    let lastRenderedSourceFrame = -1;
    let mobileCatchupRemainder = 0;
    let mobileCatchupDirection = 0;
    let pumpFrameQueue = function () {};
    let maintainMobileFrameWindow = function () {};

    // Pad index to 3 digits (e.g. 0 -> "001")
    function getFrameUrl(i) {
      const num = String(i + 1).padStart(3, '0');
      return FRAME_URL_PREFIX + num + FRAME_URL_SUFFIX;
    }

    // Resize canvas with devicePixelRatio for ultra-crisp Retina rendering
    let dpr = 1;
    let canvasW = 0;
    let canvasH = 0;

    function resizeCanvas() {
      const nextDpr = Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1 : 2);
      const rect = canvas.getBoundingClientRect();
      const nextWidth = rect.width;
      const nextHeight = rect.height;
      const pixelWidth = Math.round(nextWidth * nextDpr);
      const pixelHeight = Math.round(nextHeight * nextDpr);

      if (nextWidth === canvasW && nextHeight === canvasH && nextDpr === dpr &&
          canvas.width === pixelWidth && canvas.height === pixelHeight) return;

      dpr = nextDpr;
      canvasW = nextWidth;
      canvasH = nextHeight;
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;

      // Re-render current frame after resize
      if (lastRenderedFrame >= 0) {
        renderImage(lastRenderedFrame, true);
      }
    }

    // Draw image to canvas using cover fit (cropping out letterbox bars seamlessly)
    function renderImage(frameIdx, force = false) {
      const loadedFrame = getNearestLoadedFrame(frameIdx);
      if (!loadedFrame) return;

      if (!force && loadedFrame.index === lastRenderedSourceFrame) {
        lastRenderedFrame = frameIdx;
        return;
      }
      const img = loadedFrame.image;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = isSmallScreen ? 'medium' : 'high';

      // Crop to the visible area before drawing, avoiding off-canvas work on phones.
      let sx = 0;
      let sy = CROP_TOP;
      let sw = SRC_W;
      let sh = CROP_H;
      const destRatio = canvasW / canvasH;
      const srcRatio = sw / sh;

      if (destRatio < srcRatio) {
        sw = sh * destRatio;
        sx = (SRC_W - sw) / 2;
      } else {
        sh = sw / destRatio;
        sy += (CROP_H - sh) / 2;
      }

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
      ctx.restore();

      lastRenderedFrame = frameIdx;
      lastRenderedSourceFrame = loadedFrame.index;
    }

    // Fallback: If requested frame is still caching, find nearest loaded frame
    function getNearestLoadedFrame(targetIdx) {
      if (isLoaded[targetIdx]) return { image: images[targetIdx], index: targetIdx };

      let bestIdx = -1;
      let minDiff = Infinity;
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (isLoaded[i]) {
          const diff = Math.abs(i - targetIdx);
          if (diff < minDiff) {
            minDiff = diff;
            bestIdx = i;
          }
        }
      }
      return bestIdx !== -1 ? { image: images[bestIdx], index: bestIdx } : null;
    }

    function getFrameWindowCenter() {
      if (isSmallScreen && Math.abs(targetFrame - currentFrame) > MOBILE_PRELOAD_RADIUS) {
        return Math.round(currentFrame);
      }
      return Math.round(targetFrame);
    }

    // Step management based on scroll progress
    let activeStep = 1;
    function updateNarrativeSteps(progress) {
      let newStep = 1;
      if (!isSmallScreen) {
        if (progress >= 0.66) {
          newStep = 3;
        } else if (progress >= 0.30) {
          newStep = 2;
        }
      }

      if (newStep !== activeStep) {
        activeStep = newStep;
        stepPanels.forEach(panel => {
          const stepVal = parseInt(panel.dataset.step, 10);
          if (stepVal === activeStep) {
            panel.classList.add('is-active');
          } else {
            panel.classList.remove('is-active');
          }
        });
      }

      // Update Bottom Hairline Progress Bar
      if (progressBar) {
        progressBar.style.width = (progress * 100).toFixed(1) + '%';
      }
    }

    // Buttery Smooth LERP animation loop
    function tick(timestamp) {
      const diff = targetFrame - currentFrame;
      const elapsed = lastTickTime ? timestamp - lastTickTime : 16.67;
      lastTickTime = timestamp;

      if (isSmallScreen) {
        const targetIndex = Math.round(targetFrame);
        const diffToTarget = targetIndex - currentFrame;

        if (diffToTarget !== 0) {
          const direction = Math.sign(diffToTarget);
          let framesToAdvance = 1;

          if (Math.abs(diffToTarget) > 1) {
            if (direction !== mobileCatchupDirection) {
              mobileCatchupRemainder = 0;
              mobileCatchupDirection = direction;
            }
            mobileCatchupRemainder += 0.2;
            if (mobileCatchupRemainder >= 1) {
              framesToAdvance = 2;
              mobileCatchupRemainder -= 1;
            }
          } else {
            mobileCatchupRemainder = 0;
            mobileCatchupDirection = 0;
          }

          let nextFrame = currentFrame + direction * Math.min(framesToAdvance, Math.abs(diffToTarget));
          maintainMobileFrameWindow();
          pumpFrameQueue();

          if (!isLoaded[nextFrame] && framesToAdvance > 1) {
            nextFrame = currentFrame + direction;
          }
          if (!isLoaded[nextFrame]) {
            requestAnimationFrame(tick);
            return;
          }

          currentFrame = nextFrame;
          renderImage(currentFrame, true);
        }

        updateNarrativeSteps(currentFrame / (TOTAL_FRAMES - 1));
        if (currentFrame !== targetIndex) {
          requestAnimationFrame(tick);
        } else {
          isTicking = false;
        }
        return;
      }

      if (Math.abs(diff) > 0.05) {
        currentFrame += diff * (1 - Math.exp(-Math.max(elapsed, 1) / 65));
        const frameToDraw = Math.min(Math.max(Math.round(currentFrame), 0), TOTAL_FRAMES - 1);
        renderImage(frameToDraw);

        const progress = currentFrame / (TOTAL_FRAMES - 1);
        updateNarrativeSteps(progress);

        requestAnimationFrame(tick);
      } else {
        currentFrame = targetFrame;
        const frameToDraw = Math.min(Math.max(Math.round(currentFrame), 0), TOTAL_FRAMES - 1);
        renderImage(frameToDraw);

        const progress = currentFrame / (TOTAL_FRAMES - 1);
        updateNarrativeSteps(progress);
        isTicking = false;
      }
    }

    function requestTick() {
      if (!isTicking) {
        isTicking = true;
        lastTickTime = 0;
        requestAnimationFrame(tick);
      }
    }

    // Calculate scroll fraction inside hero track
    function onScroll() {
      if (!heroTrack) return;
      const rect = heroTrack.getBoundingClientRect();
      const trackHeight = heroTrack.offsetHeight;
      const winHeight = window.innerHeight;

      // Scroll progress through the track (0 at top, 1 at bottom of pin)
      const scrolledPast = -rect.top;
      const maxScroll = trackHeight - winHeight;

      if (maxScroll <= 0) return;

      const progress = Math.min(Math.max(scrolledPast / maxScroll, 0), 1);
      targetFrame = progress * (TOTAL_FRAMES - 1);

      maintainMobileFrameWindow();
      pumpFrameQueue();
      requestTick();
    }

    // Smart Prioritized Loading Pipeline
    function preloadFrames() {
      // Step 1: Immediately load Frame 1 for zero-lag initial impression
      const firstImg = new Image();
      firstImg.decoding = 'async';
      firstImg.src = getFrameUrl(0);
      firstImg.onload = function () {
        images[0] = firstImg;
        isLoaded[0] = true;
        hasLoaded[0] = true;
        loadedCount++;
        resizeCanvas();
        renderImage(0);
      };

      // Step 2: Queue batches
      // Priority A: Frames 1 to 30 (initial scrub)
      // Priority B: Keyframes (every 5th frame up to 250)
      // Priority C: All remaining frames
      const queue = [];
      const enqueued = new Set([0]);
      const isLoading = new Array(TOTAL_FRAMES).fill(false);
      const frameStep = 1;
      const totalLoadableFrames = Math.ceil(TOTAL_FRAMES / frameStep);
      let lastTrimCenter = -1;

      for (let i = frameStep; i <= 35; i += frameStep) {
        if (!enqueued.has(i)) {
          queue.push(i);
          enqueued.add(i);
        }
      }

      for (let i = 40; i < TOTAL_FRAMES; i += 5) {
        if (i % frameStep === 0 && !enqueued.has(i)) {
          queue.push(i);
          enqueued.add(i);
        }
      }

      for (let i = frameStep; i < TOTAL_FRAMES; i += frameStep) {
        if (!enqueued.has(i)) {
          queue.push(i);
          enqueued.add(i);
        }
      }

      // Concurrency controller: 8 parallel image downloads
      let activeRequests = 0;
      const MAX_CONCURRENT = isSmallScreen ? 4 : 8;

      function trimMobileFrameCache() {
        if (!isSmallScreen) return;

        const frameWindowCenter = getFrameWindowCenter();
        if (lastTrimCenter >= 0 && Math.abs(frameWindowCenter - lastTrimCenter) < MOBILE_PRELOAD_RADIUS / 4) return;
        lastTrimCenter = frameWindowCenter;

        for (let i = 1; i < TOTAL_FRAMES; i++) {
          if (!isLoaded[i] || Math.abs(i - frameWindowCenter) <= MOBILE_PRELOAD_RADIUS) continue;

          images[i] = null;
          isLoaded[i] = false;
          if (i % frameStep === 0 && !isLoading[i] && !queue.includes(i)) {
            queue.push(i);
          }
        }
      }

      function pumpQueue() {
        while (activeRequests < MAX_CONCURRENT && queue.length > 0) {
          let queueIndex = 0;
          if (isSmallScreen) {
            let nearestDistance = Infinity;
            const desiredFrame = getFrameWindowCenter();
            queue.forEach(function (frameIndex, index) {
              const distance = Math.abs(frameIndex - desiredFrame);
              if (distance < nearestDistance) {
                nearestDistance = distance;
                queueIndex = index;
              }
            });
            if (nearestDistance > MOBILE_PRELOAD_RADIUS) break;
          }
          const idx = queue.splice(queueIndex, 1)[0];
          activeRequests++;
          isLoading[idx] = true;

          const img = new Image();
          img.decoding = 'async';
          img.src = getFrameUrl(idx);
          img.onload = function () {
            images[idx] = img;
            isLoaded[idx] = true;
            isLoading[idx] = false;
            if (!hasLoaded[idx]) {
              hasLoaded[idx] = true;
              loadedCount++;
            }
            activeRequests--;

            if (preloadLine) {
              const pct = (loadedCount / totalLoadableFrames) * 100;
              preloadLine.style.width = pct + '%';
              if (loadedCount >= 30) {
                preloadLine.classList.add('loaded');
              }
            }

            // If the user is currently looking at or near this frame, re-render immediately
            if (Math.abs(currentFrame - idx) <= frameStep || lastRenderedFrame < 0) {
              renderImage(idx);
            }

            trimMobileFrameCache();
            pumpQueue();
          };
          img.onerror = function () {
            isLoading[idx] = false;
            activeRequests--;
            pumpQueue();
          };
        }
      }

      pumpFrameQueue = pumpQueue;
      maintainMobileFrameWindow = trimMobileFrameCache;
      pumpQueue();
    }



    // Window events
    const heroStage = document.getElementById('hero-stage');
    if (heroStage && 'ResizeObserver' in window) {
      new ResizeObserver(resizeCanvas).observe(heroStage);
    }
    window.addEventListener('resize', resizeCanvas, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', resizeCanvas, { passive: true });
    }
    window.addEventListener('scroll', onScroll, { passive: true });

    // Initial run
    resizeCanvas();
    preloadFrames();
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
