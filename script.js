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

  // ── SMOOTH ANCHOR SCROLLING ───────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const target = this.getAttribute('href');
      if (target === '#') return; // home anchor — do nothing special

      const el = document.querySelector(target);
      if (!el) return;

      e.preventDefault();
      const offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h') || '76', 10);
      const top = el.getBoundingClientRect().top + window.scrollY - offset;

      window.scrollTo({ top, behavior: 'smooth' });
    });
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
        // Future: open lightbox here
        // For now, scroll to booking
        const booking = document.getElementById('booking');
        if (booking) {
          const offset = 76;
          const top = booking.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top, behavior: 'smooth' });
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

  // ── HERO CANVAS SCROLL SEQUENCE ENGINE (250 Frames) ────────
  (function initHeroScrollEngine() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const heroTrack = document.getElementById('hero');
    const progressBar = document.getElementById('hero-progress-bar');
    const preloadLine = document.getElementById('hero-preload-line');
    const stepPanels = document.querySelectorAll('.hero-step-panel');

    const TOTAL_FRAMES = 250;
    const FRAME_URL_PREFIX = 'images/hero-frames/ezgif-frame-';
    const FRAME_URL_SUFFIX = '.jpg';

    // Source image dimensions (active picture without 110px letterbox bars)
    const SRC_W = 1920;
    const SRC_H = 1080;
    const CROP_TOP = 110;
    const CROP_H = 860; // 1080 - 110 - 110 = 860 active content area

    const images = new Array(TOTAL_FRAMES);
    const isLoaded = new Array(TOTAL_FRAMES).fill(false);
    let loadedCount = 0;

    let currentFrame = 0;
    let targetFrame = 0;
    let isTicking = false;
    let lastRenderedFrame = -1;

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
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvasW = rect.width;
      canvasH = rect.height;
      canvas.width = Math.round(canvasW * dpr);
      canvas.height = Math.round(canvasH * dpr);

      // Re-render current frame after resize
      if (lastRenderedFrame >= 0) {
        renderImage(lastRenderedFrame);
      }
    }

    // Draw image to canvas using cover fit (cropping out letterbox bars seamlessly)
    function renderImage(frameIdx) {
      const img = getNearestLoadedFrame(frameIdx);
      if (!img) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Source rectangle (active balloon & room visuals)
      const sx = 0;
      const sy = CROP_TOP;
      const sw = SRC_W;
      const sh = CROP_H;

      // Destination cover calculation
      const srcRatio = sw / sh;
      const destRatio = canvasW / canvasH;
      let dx, dy, dw, dh;

      if (destRatio > srcRatio) {
        dw = canvasW;
        dh = canvasW / srcRatio;
        dx = 0;
        dy = (canvasH - dh) / 2;
      } else {
        dh = canvasH;
        dw = canvasH * srcRatio;
        dx = (canvasW - dw) / 2;
        dy = 0;
      }

      // Draw dark background & frame
      ctx.fillStyle = '#060507';
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      ctx.restore();

      lastRenderedFrame = frameIdx;
    }

    // Fallback: If requested frame is still caching, find nearest loaded frame
    function getNearestLoadedFrame(targetIdx) {
      if (isLoaded[targetIdx]) return images[targetIdx];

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
      return bestIdx !== -1 ? images[bestIdx] : null;
    }

    // Step management based on scroll progress
    let activeStep = 1;
    function updateNarrativeSteps(progress) {
      let newStep = 1;
      if (progress >= 0.66) {
        newStep = 3;
      } else if (progress >= 0.32) {
        newStep = 2;
      } else {
        newStep = 1;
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
    function tick() {
      const diff = targetFrame - currentFrame;

      if (Math.abs(diff) > 0.005) {
        // Smooth easing momentum factor
        currentFrame += diff * 0.10;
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

      requestTick();
    }

    // Smart Prioritized Loading Pipeline
    function preloadFrames() {
      // Step 1: Immediately load Frame 1 for zero-lag initial impression
      const firstImg = new Image();
      firstImg.src = getFrameUrl(0);
      firstImg.onload = function () {
        images[0] = firstImg;
        isLoaded[0] = true;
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

      for (let i = 1; i <= 30; i++) {
        if (!enqueued.has(i)) {
          queue.push(i);
          enqueued.add(i);
        }
      }

      for (let i = 35; i < TOTAL_FRAMES; i += 5) {
        if (!enqueued.has(i)) {
          queue.push(i);
          enqueued.add(i);
        }
      }

      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (!enqueued.has(i)) {
          queue.push(i);
          enqueued.add(i);
        }
      }

      // Concurrency controller: 8 parallel image downloads
      let activeRequests = 0;
      const MAX_CONCURRENT = 8;

      function pumpQueue() {
        while (activeRequests < MAX_CONCURRENT && queue.length > 0) {
          const idx = queue.shift();
          activeRequests++;

          const img = new Image();
          img.src = getFrameUrl(idx);
          img.onload = img.onerror = function () {
            images[idx] = img;
            isLoaded[idx] = true;
            loadedCount++;
            activeRequests--;

            if (preloadLine) {
              const pct = (loadedCount / TOTAL_FRAMES) * 100;
              preloadLine.style.width = pct + '%';
              if (loadedCount >= 30) {
                preloadLine.classList.add('loaded');
              }
            }

            // If the user is currently looking at or near this frame, re-render immediately
            if (Math.round(currentFrame) === idx) {
              renderImage(idx);
            }

            pumpQueue();
          };
        }
      }

      pumpQueue();
    }



    // Window events
    window.addEventListener('resize', resizeCanvas, { passive: true });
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

  // ── ACTIVE NAV LINK (highlight on scroll) ─────────────────
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  function updateActiveLink() {
    const scrollPos = window.scrollY + 120;

    sections.forEach(function (section) {
      const top    = section.offsetTop;
      const height = section.offsetHeight;
      const id     = section.getAttribute('id');

      if (scrollPos >= top && scrollPos < top + height) {
        navLinks.forEach(function (link) {
          link.classList.remove('active');
          if (link.getAttribute('href') === '#' + id) {
            link.classList.add('active');
          }
        });
      }
    });
  }

  window.addEventListener('scroll', updateActiveLink, { passive: true });

  // ── NAV ACTIVE LINK STYLE ─────────────────────────────────
  const style = document.createElement('style');
  style.textContent = '.nav-link.active { color: var(--burgundy); }';
  document.head.appendChild(style);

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
