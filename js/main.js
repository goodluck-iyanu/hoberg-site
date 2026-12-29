/**
 * Hoberg Digital Agency — Motion, Interaction & Conversion Engine
 * Coordinates:
 *   - First-visit cinematic preloader (respects repeat visits & prefers-reduced-motion)
 *   - Lenis smooth scroll + GSAP ScrollTrigger orchestration (graceful fallback if CDN blocked)
 *   - Desktop contextual custom cursor & magnetic button physics
 *   - Split-text kinetic reveals, spotlight mouse tracking, 3D hover tilt
 *   - Interactive Service Scope drawers, Shipped Work / AI Research tabs
 *   - Accessible FAQ accordion, Mobile Drawer with Escape/focus handling
 *   - Validated, honeypot-protected #auditForm Growth Audit Generator
 */
(function () {
  'use strict';

  var REDUCED_MOTION =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE_POINTER =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ── 1. Cinematic Preloader (First Visit Only) ─────────────────────────── */
  var preloader = document.getElementById('preloader');
  var loaderPct = document.getElementById('loaderPct');
  var loaderFill = document.getElementById('loaderFill');

  function finishLoader() {
    document.documentElement.classList.remove('js-loader-pending');
    if (preloader) {
      preloader.classList.add('is-done');
      preloader.setAttribute('aria-hidden', 'true');
    }
    try {
      sessionStorage.setItem('hoberg_visited', '1');
    } catch (_) {}
    document.dispatchEvent(new CustomEvent('hoberg:ready'));
  }

  if (preloader && document.documentElement.classList.contains('js-loader-pending') && !REDUCED_MOTION) {
    var progress = 0;
    var loaderTimer = window.setInterval(function () {
      progress += progress < 70 ? 11 : 16;
      if (progress >= 100) {
        progress = 100;
        window.clearInterval(loaderTimer);
        if (loaderPct) loaderPct.textContent = '100';
        if (loaderFill) loaderFill.style.width = '100%';
        window.setTimeout(finishLoader, 240);
        return;
      }
      if (loaderPct) loaderPct.textContent = String(progress).padStart(2, '0');
      if (loaderFill) loaderFill.style.width = progress + '%';
    }, 38);

    // Failsafe guarantee so loader never stalls on slow devices
    window.setTimeout(function () {
      window.clearInterval(loaderTimer);
      if (!preloader.classList.contains('is-done')) finishLoader();
    }, 1600);
  } else {
    finishLoader();
  }

  /* ── 2. Split Words Utility for Kinetic Typography ─────────────────────── */
  var splitTargets = document.querySelectorAll('[data-split]');
  splitTargets.forEach(function (el) {
    if (REDUCED_MOTION) return;
    var childNodes = Array.prototype.slice.call(el.childNodes);
    el.innerHTML = '';
    childNodes.forEach(function (node) {
      if (node.nodeType === 3) {
        var words = node.textContent.split(/(\s+)/);
        words.forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            el.appendChild(document.createTextNode(part));
          } else {
            var line = document.createElement('span');
            line.className = 'split-line';
            var word = document.createElement('span');
            word.className = 'split-word';
            word.textContent = part;
            line.appendChild(word);
            el.appendChild(line);
          }
        });
      } else if (node.nodeType === 1) {
        var tagClone = node.cloneNode(false);
        var innerWords = node.textContent.split(/(\s+)/);
        innerWords.forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            tagClone.appendChild(document.createTextNode(part));
          } else {
            var l = document.createElement('span');
            l.className = 'split-line';
            var w = document.createElement('span');
            w.className = 'split-word';
            w.textContent = part;
            l.appendChild(w);
            tagClone.appendChild(l);
          }
        });
        el.appendChild(tagClone);
      }
    });
  });

  /* ── 3. Sticky Header, Scroll Progress & Back to Top ───────────────────── */
  var header = document.getElementById('siteHeader');
  var progressBar = document.getElementById('scrollProgressBar');
  var lenisInstance = null;

  function updateScrollUI(scrollY) {
    var y = typeof scrollY === 'number' ? scrollY : window.scrollY || window.pageYOffset || 0;
    if (header) {
      header.classList.toggle('is-scrolled', y > 36);
    }
    if (progressBar) {
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!lenisInstance) updateScrollUI();
    },
    { passive: true }
  );
  updateScrollUI(0);

  var backToTop = document.getElementById('backToTop');
  if (backToTop) {
    backToTop.addEventListener('click', function () {
      if (lenisInstance) {
        lenisInstance.scrollTo(0, { duration: 1.1 });
      } else {
        window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
      }
    });
  }

  // Smooth anchor scroll when Lenis is active
  document.addEventListener('click', function (e) {
    var anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    var href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    var targetEl = document.querySelector(href);
    if (!targetEl) return;
    e.preventDefault();
    if (mobileNav && mobileNav.classList.contains('is-open')) closeMobileNav();
    if (lenisInstance) {
      lenisInstance.scrollTo(targetEl, { offset: -72, duration: 1.05 });
    } else {
      targetEl.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
    }
  });

  /* ── 4. Accessible Mobile Drawer ───────────────────────────────────────── */
  var menuBtn = document.getElementById('menuBtn');
  var mobileNav = document.getElementById('mobileNav');

  function openMobileNav() {
    if (!menuBtn || !mobileNav) return;
    mobileNav.classList.add('is-open');
    mobileNav.setAttribute('aria-hidden', 'false');
    menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    var firstLink = mobileNav.querySelector('a, button');
    if (firstLink) firstLink.focus();
  }

  function closeMobileNav() {
    if (!menuBtn || !mobileNav) return;
    mobileNav.classList.remove('is-open');
    mobileNav.setAttribute('aria-hidden', 'true');
    menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () {
      if (mobileNav.classList.contains('is-open')) {
        closeMobileNav();
      } else {
        openMobileNav();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        closeMobileNav();
        menuBtn.focus();
      }
    });
  }

  /* ── 5. Custom Contextual Cursor & Magnetic Surfaces ───────────────────── */
  var cursorEl = document.getElementById('customCursor');
  var cursorDot = document.getElementById('cursorDot');
  var cursorRing = document.getElementById('cursorRing');
  var cursorLabel = document.getElementById('cursorLabel');

  if (cursorEl && FINE_POINTER && !REDUCED_MOTION) {
    var cx = -100;
    var cy = -100;
    var rx = -100;
    var ry = -100;
    var cursorActivated = false;

    window.addEventListener(
      'mousemove',
      function (e) {
        cx = e.clientX;
        cy = e.clientY;
        if (!cursorActivated) {
          cursorActivated = true;
          cursorEl.classList.add('is-active');
        }
        if (cursorDot) {
          cursorDot.style.left = cx + 'px';
          cursorDot.style.top = cy + 'px';
        }
      },
      { passive: true }
    );

    (function loopCursor() {
      rx += (cx - rx) * 0.16;
      ry += (cy - ry) * 0.16;
      if (cursorRing) {
        cursorRing.style.left = rx + 'px';
        cursorRing.style.top = ry + 'px';
      }
      requestAnimationFrame(loopCursor);
    })();

    document.addEventListener('mouseover', function (e) {
      var target = e.target.closest('a, button, [data-cursor]');
      if (!target) {
        cursorEl.classList.remove('is-hover', 'has-label');
        return;
      }
      var label = target.getAttribute('data-cursor');
      if (label && cursorLabel) {
        cursorLabel.textContent = label;
        cursorEl.classList.add('has-label');
      } else {
        cursorEl.classList.remove('has-label');
        cursorEl.classList.add('is-hover');
      }
    });

    // Magnetic buttons
    document.querySelectorAll('[data-magnetic]').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var rect = btn.getBoundingClientRect();
        var dx = (e.clientX - rect.left - rect.width / 2) * 0.22;
        var dy = (e.clientY - rect.top - rect.height / 2) * 0.22;
        btn.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)';
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.transform = '';
      });
    });

    // Service card radial spotlight & subtle 3D tilt
    document.querySelectorAll('.service-card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        card.style.setProperty('--mx', x + 'px');
        card.style.setProperty('--my', y + 'px');
        var tiltX = ((y / rect.height) - 0.5) * -3.5;
        var tiltY = ((x / rect.width) - 0.5) * 3.5;
        card.style.transform =
          'perspective(900px) rotateX(' + tiltX.toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });
  }

  /* ── 6. Expandable Service Scope Drawers & Pre-Select Audit Goal ───────── */
  document.querySelectorAll('.service-expand-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('aria-controls');
      var drawer = targetId ? document.getElementById(targetId) : null;
      if (!drawer) return;
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      drawer.classList.toggle('is-open', !expanded);
      var labelSpan = btn.querySelector('span');
      if (labelSpan) labelSpan.textContent = !expanded ? 'Hide Deliverables' : 'Inspect Deliverables';
    });
  });

  document.querySelectorAll('[data-select-goal]').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      var goalVal = trigger.getAttribute('data-select-goal');
      var select = document.getElementById('auditGoal');
      if (select && goalVal) {
        select.value = goalVal;
        select.dispatchEvent(new Event('change'));
      }
    });
  });

  /* ── 7. Interactive Shipped Work & Research Showcase Tabs ──────────────── */
  var workTabs = document.querySelectorAll('.work-tab');
  var workPanels = document.querySelectorAll('.work-panel');

  workTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var panelId = tab.getAttribute('aria-controls');
      workTabs.forEach(function (t) {
        t.setAttribute('aria-selected', String(t === tab));
      });
      workPanels.forEach(function (p) {
        p.classList.toggle('is-active', p.id === panelId);
      });
    });
  });

  /* ── 8. Accessible FAQ Accordion ───────────────────────────────────────── */
  document.querySelectorAll('.faq-q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.faq-item');
      var isOpen = btn.getAttribute('aria-expanded') === 'true';
      document.querySelectorAll('.faq-item.is-open').forEach(function (openItem) {
        if (openItem !== item) {
          openItem.classList.remove('is-open');
          var q = openItem.querySelector('.faq-q');
          if (q) q.setAttribute('aria-expanded', 'false');
        }
      });
      if (item) item.classList.toggle('is-open', !isOpen);
      btn.setAttribute('aria-expanded', String(!isOpen));
    });
  });

  /* ── 9. Lazy Video Loading ─────────────────────────────────────────────── */
  var lazyVideos = document.querySelectorAll('video[data-lazy]');
  if (lazyVideos.length && 'IntersectionObserver' in window) {
    var vidIo = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var vid = entry.target;
          var src = vid.getAttribute('data-lazy');
          if (src && !vid.getAttribute('src')) {
            vid.src = src;
            vid.load();
            if (!REDUCED_MOTION) {
              var p = vid.play();
              if (p && p.catch) p.catch(function () {});
            }
          }
          vidIo.unobserve(vid);
        });
      },
      { rootMargin: '250px 0px' }
    );
    lazyVideos.forEach(function (v) {
      vidIo.observe(v);
    });
  }

  /* ── 10. GSAP + ScrollTrigger + Lenis Coordinated Motion Engine ────────── */
  function initMotionEngine() {
    if (REDUCED_MOTION) return;

    // Optional Lenis smooth scrolling
    if (typeof window.Lenis === 'function') {
      lenisInstance = new window.Lenis({
        duration: 1.05,
        easing: function (t) {
          return Math.min(1, 1.001 - Math.pow(2, -10 * t));
        },
        smoothWheel: true,
        touchMultiplier: 1.5
      });

      lenisInstance.on('scroll', function (e) {
        updateScrollUI(e.scroll);
        if (window.ScrollTrigger) window.ScrollTrigger.update();
      });

      if (window.gsap) {
        window.gsap.ticker.add(function (time) {
          lenisInstance.raf(time * 1000);
        });
        window.gsap.ticker.lagSmoothing(0);
      } else {
        (function rafLoop(time) {
          lenisInstance.raf(time);
          requestAnimationFrame(rafLoop);
        })(0);
      }
    }

    if (!window.gsap) return;
    var gsap = window.gsap;
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    // Hero entrance choreography (runs after preloader clears)
    function playHeroEntrance() {
      var heroWords = document.querySelectorAll('.hero .split-word');
      var heroItems = document.querySelectorAll('.hero [data-hero-reveal]');
      if (heroWords.length) {
        gsap.from(heroWords, {
          yPercent: 110,
          opacity: 0,
          duration: 0.95,
          stagger: 0.045,
          ease: 'power4.out',
          clearProps: 'transform,opacity'
        });
      }
      if (heroItems.length) {
        gsap.from(heroItems, {
          y: 22,
          opacity: 0,
          duration: 0.8,
          stagger: 0.08,
          delay: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        });
      }
    }

    if (document.documentElement.classList.contains('js-loader-pending')) {
      document.addEventListener('hoberg:ready', playHeroEntrance, { once: true });
    } else {
      playHeroEntrance();
    }

    if (!window.ScrollTrigger) return;

    // Section split-word headings on scroll
    document.querySelectorAll('section [data-split], footer [data-split]').forEach(function (heading) {
      if (heading.closest('.hero')) return;
      var words = heading.querySelectorAll('.split-word');
      if (!words.length) return;
      gsap.from(words, {
        yPercent: 105,
        opacity: 0,
        duration: 0.85,
        stagger: 0.038,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: heading,
          start: 'top 86%',
          once: true
        }
      });
    });

    // Staggered cards & panels
    gsap.utils.toArray('[data-reveal]').forEach(function (el) {
      gsap.from(el, {
        y: 30,
        opacity: 0,
        duration: 0.78,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true
        }
      });
    });

    // Scrubbed Process Timeline Spine
    var processSpine = document.getElementById('processSpineFill');
    var processList = document.getElementById('processTimeline');
    if (processSpine && processList) {
      gsap.to(processSpine, {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: processList,
          start: 'top 72%',
          end: 'bottom 78%',
          scrub: 0.35
        }
      });
    }

    // Subtle parallax on gallery media
    gsap.utils.toArray('.gallery-card img').forEach(function (img) {
      gsap.fromTo(
        img,
        { scale: 1.09, yPercent: -3 },
        {
          scale: 1.02,
          yPercent: 3,
          ease: 'none',
          scrollTrigger: {
            trigger: img.closest('.gallery-card'),
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.5
          }
        }
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMotionEngine);
  } else {
    initMotionEngine();
  }

  /* ── 11. Free 48-Hr Growth & AI Visibility Audit Generator (#auditForm) ─── */
  var auditForm = document.getElementById('auditForm');
  var auditError = document.getElementById('auditError');
  var auditResult = document.getElementById('auditResult');
  var auditResultTitle = document.getElementById('auditResultTitle');
  var auditResultTier = document.getElementById('auditResultTier');
  var auditResultChecks = document.getElementById('auditResultChecks');
  var auditWaBtn = document.getElementById('auditWaBtn');
  var auditMailBtn = document.getElementById('auditMailBtn');
  var auditCopyBtn = document.getElementById('auditCopyBtn');

  var goalPlans = {
    'More leads and paid ad enquiries': {
      tier: 'Marketing & Growth · From ₦150k / mo',
      checks: [
        'Audit current Instagram, Meta, Google & TikTok campaign structure and creative hooks',
        'Map landing page & WhatsApp enquiry drop-off points costing you ready-to-buy leads',
        'Deliver a 30-day paid + organic growth sprint designed for immediate enquiries'
      ]
    },
    'Show up on Google, ChatGPT and Gemini': {
      tier: 'Search & AI Visibility · Audit is free',
      checks: [
        'Run technical SEO, Schema.org, Google Business Profile & local Lagos ranking diagnostics',
        'Test how ChatGPT, Claude, Gemini and Perplexity currently describe or miss your brand',
        'Receive a prioritized citation, structured-data, and content visibility roadmap'
      ]
    },
    'New website or Paystack online store': {
      tier: 'Websites & E-Commerce · From ₦150k',
      checks: [
        'Review mobile speed, trust architecture, copywriting, and checkout friction',
        'Architect a fast conversion-focused storefront or site with Paystack / Flutterwave & WhatsApp flows',
        'Ship clean semantic SEO foundations so customers and search engines find you immediately'
      ]
    },
    'Custom software or workflow automation': {
      tier: 'Software & Automation · From ₦500k',
      checks: [
        'Map repetitive manual bottlenecks across sales, bookings, billing, or operations',
        'Design custom web app, API integration, or AI workflow architecture',
        'Deliver phased engineering scope, milestones, and transparent build timeline'
      ]
    }
  };

  if (auditForm) {
    var lastPlanText = '';

    auditForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (auditError) {
        auditError.textContent = '';
        auditError.classList.remove('is-error');
      }

      // Honeypot spam defense
      var hp = document.getElementById('auditHp');
      if (hp && hp.value.trim() !== '') {
        return;
      }

      var goalEl = document.getElementById('auditGoal');
      var bizEl = document.getElementById('auditBiz');
      var urlEl = document.getElementById('auditUrl');
      var budgetEl = document.getElementById('auditBudget');

      var goal = goalEl ? goalEl.value.trim() : '';
      var biz = bizEl ? bizEl.value.trim() : '';
      var url = urlEl ? urlEl.value.trim() : '';
      var budget = budgetEl ? budgetEl.value.trim() : '';

      if (biz.length < 2) {
        if (auditError) {
          auditError.textContent = 'Please enter your business name (at least 2 characters) to generate your brief.';
          auditError.classList.add('is-error');
        }
        if (bizEl) bizEl.focus();
        return;
      }

      if (url && !/^([a-z0-9-]+\.)+[a-z]{2,}|^https?:\/\/|^@[\w.]+/i.test(url)) {
        if (auditError) {
          auditError.textContent = 'Enter a valid website URL (e.g. yourbrand.com) or @instagram handle, or leave it blank.';
          auditError.classList.add('is-error');
        }
        if (urlEl) urlEl.focus();
        return;
      }

      var plan = goalPlans[goal] || goalPlans['More leads and paid ad enquiries'];

      if (auditResultTitle) {
        auditResultTitle.textContent = '48-Hour Action Plan for ' + biz;
      }
      if (auditResultTier) {
        auditResultTier.textContent = plan.tier;
      }
      if (auditResultChecks) {
        auditResultChecks.innerHTML = '';
        plan.checks.forEach(function (item) {
          var li = document.createElement('li');
          li.textContent = item;
          auditResultChecks.appendChild(li);
        });
      }

      lastPlanText = [
        'HOBERG DIGITAL AGENCY — FREE 48-HR GROWTH AUDIT',
        'Business: ' + biz,
        'Goal: ' + goal,
        'Website / Handle: ' + (url || 'To be shared'),
        'Budget Range: ' + (budget || 'Flexible'),
        'Recommended Track: ' + plan.tier,
        '',
        'Priority Checks:',
        '- ' + plan.checks.join('\n- ')
      ].join('\n');

      if (auditWaBtn) {
        auditWaBtn.href = 'https://wa.me/2348104289365?text=' + encodeURIComponent(lastPlanText);
      }
      if (auditMailBtn) {
        auditMailBtn.href =
          'mailto:hello@hoberg.com.ng?subject=' +
          encodeURIComponent('Free 48-Hr Growth Audit: ' + biz) +
          '&body=' +
          encodeURIComponent(lastPlanText);
      }

      if (auditResult) {
        auditResult.classList.add('is-visible');
        auditResult.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'nearest' });
      }
    });

    if (auditCopyBtn) {
      auditCopyBtn.addEventListener('click', function () {
        if (!lastPlanText) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lastPlanText).then(function () {
            var orig = auditCopyBtn.textContent;
            auditCopyBtn.textContent = 'Brief Copied';
            window.setTimeout(function () {
              auditCopyBtn.textContent = orig;
            }, 2200);
          });
        }
      });
    }
  }
})();
