/**
 * Hoberg Branded Staggered Mobile Menu (Inspired by React Bits StaggeredMenu)
 * - Runs strictly for mobile/tablet viewports (< 768px)
 * - Pre-layers wipe: Hoberg Obsidian (#0d0d0f) -> Hoberg Crimson (#c8102e) -> Editorial Panel (#f4efe6)
 * - Exact GSAP choreography: rolling Menu/Close label cycle, rotating +/x icon, skewed item reveal & social stagger
 * - Includes automatic CSS fallback if GSAP CDN is unavailable or prefers-reduced-motion is enabled
 */
(function () {
  'use strict';

  var wrapper = document.getElementById('staggeredMenu');
  var header = document.querySelector('.site-header');
  var toggleBtn = document.getElementById('smToggle');
  var panel = document.getElementById('staggered-menu-panel');
  if (!wrapper || !toggleBtn || !panel) return;

  var preLayersContainer = wrapper.querySelector('.sm-prelayers');
  var preLayers = Array.prototype.slice.call(wrapper.querySelectorAll('.sm-prelayer'));
  var icon = toggleBtn.querySelector('.sm-icon');
  var plusH = toggleBtn.querySelector('.sm-icon-line:not(.sm-icon-line-v)');
  var plusV = toggleBtn.querySelector('.sm-icon-line-v');
  var textInner = toggleBtn.querySelector('.sm-toggle-textInner');
  var itemLabels = Array.prototype.slice.call(panel.querySelectorAll('.sm-panel-itemLabel'));
  var itemRows = Array.prototype.slice.call(panel.querySelectorAll('.sm-panel-list[data-numbering] .sm-panel-item'));
  var socialTitle = panel.querySelector('.sm-socials-title');
  var socialLinks = Array.prototype.slice.call(panel.querySelectorAll('.sm-socials-link'));
  var ctaWrap = panel.querySelector('.sm-panel-cta');

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isOpen = false;
  var busy = false;
  var openTl = null;
  var closeTween = null;
  var spinTween = null;
  var textTween = null;
  var lastScrollY = 0;

  function initGSAPState() {
    if (!window.gsap || reduceMotion) return;
    var gsap = window.gsap;
    wrapper.classList.add('sm-gsap-ready');
    gsap.set([panel].concat(preLayers), { xPercent: 100, opacity: 1 });
    if (preLayersContainer) gsap.set(preLayersContainer, { xPercent: 0, opacity: 1 });
    if (plusH) gsap.set(plusH, { transformOrigin: '50% 50%', rotate: 0 });
    if (plusV) gsap.set(plusV, { transformOrigin: '50% 50%', rotate: 90 });
    if (icon) gsap.set(icon, { rotate: 0, transformOrigin: '50% 50%' });
    if (textInner) gsap.set(textInner, { yPercent: 0 });
  }

  function animateText(opening) {
    if (!textInner) return;
    if (!window.gsap || reduceMotion) {
      textInner.innerHTML = '<span class="sm-toggle-line">' + (opening ? 'Close' : 'Menu') + '</span>';
      return;
    }

    if (textTween) textTween.kill();
    var gsap = window.gsap;
    var currentLabel = opening ? 'Menu' : 'Close';
    var targetLabel = opening ? 'Close' : 'Menu';
    var cycles = 3;
    var seq = [currentLabel];
    var last = currentLabel;
    for (var i = 0; i < cycles; i++) {
      last = last === 'Menu' ? 'Close' : 'Menu';
      seq.push(last);
    }
    if (last !== targetLabel) seq.push(targetLabel);
    seq.push(targetLabel);

    textInner.innerHTML = seq
      .map(function (word) {
        return '<span class="sm-toggle-line">' + word + '</span>';
      })
      .join('');

    gsap.set(textInner, { yPercent: 0 });
    var lineCount = seq.length;
    var finalShift = ((lineCount - 1) / lineCount) * 100;
    textTween = gsap.to(textInner, {
      yPercent: -finalShift,
      duration: 0.5 + lineCount * 0.07,
      ease: 'power4.out'
    });
  }

  function animateIcon(opening) {
    if (!icon || !window.gsap || reduceMotion) return;
    if (spinTween) spinTween.kill();
    spinTween = window.gsap.to(icon, {
      rotate: opening ? 225 : 0,
      duration: opening ? 0.8 : 0.35,
      ease: opening ? 'power4.out' : 'power3.inOut',
      overwrite: 'auto'
    });
  }

  function playOpen() {
    if (!window.gsap || reduceMotion) {
      busy = false;
      return;
    }
    if (openTl) openTl.kill();
    if (closeTween) {
      closeTween.kill();
      closeTween = null;
    }

    var gsap = window.gsap;
    if (itemLabels.length) gsap.set(itemLabels, { yPercent: 140, rotate: 10 });
    if (itemRows.length) gsap.set(itemRows, { '--sm-num-opacity': 0 });
    if (socialTitle) gsap.set(socialTitle, { opacity: 0 });
    if (socialLinks.length) gsap.set(socialLinks, { y: 25, opacity: 0 });
    if (ctaWrap) gsap.set(ctaWrap, { y: 20, opacity: 0 });

    var tl = gsap.timeline({
      onComplete: function () {
        busy = false;
      }
    });

    preLayers.forEach(function (el, i) {
      tl.fromTo(el, { xPercent: 100 }, { xPercent: 0, duration: 0.5, ease: 'power4.out' }, i * 0.07);
    });

    var lastTime = preLayers.length ? (preLayers.length - 1) * 0.07 : 0;
    var panelInsertTime = lastTime + (preLayers.length ? 0.08 : 0);
    var panelDuration = 0.65;

    tl.fromTo(
      panel,
      { xPercent: 100 },
      { xPercent: 0, duration: panelDuration, ease: 'power4.out' },
      panelInsertTime
    );

    if (itemLabels.length) {
      var itemsStart = panelInsertTime + panelDuration * 0.15;
      tl.to(
        itemLabels,
        {
          yPercent: 0,
          rotate: 0,
          duration: 1,
          ease: 'power4.out',
          stagger: { each: 0.1, from: 'start' }
        },
        itemsStart
      );
      if (itemRows.length) {
        tl.to(
          itemRows,
          {
            duration: 0.6,
            ease: 'power2.out',
            '--sm-num-opacity': 1,
            stagger: { each: 0.08, from: 'start' }
          },
          itemsStart + 0.1
        );
      }
    }

    var socialsStart = panelInsertTime + panelDuration * 0.4;
    if (ctaWrap) {
      tl.to(ctaWrap, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, socialsStart - 0.05);
    }
    if (socialTitle) {
      tl.to(socialTitle, { opacity: 1, duration: 0.5, ease: 'power2.out' }, socialsStart);
    }
    if (socialLinks.length) {
      tl.to(
        socialLinks,
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          ease: 'power3.out',
          stagger: { each: 0.08, from: 'start' },
          onComplete: function () {
            gsap.set(socialLinks, { clearProps: 'opacity' });
          }
        },
        socialsStart + 0.04
      );
    }

    openTl = tl;
  }

  function playClose() {
    if (!window.gsap || reduceMotion) {
      busy = false;
      return;
    }
    if (openTl) {
      openTl.kill();
      openTl = null;
    }
    if (closeTween) closeTween.kill();

    var gsap = window.gsap;
    closeTween = gsap.to(preLayers.concat([panel]), {
      xPercent: 100,
      duration: 0.32,
      ease: 'power3.in',
      overwrite: 'auto',
      onComplete: function () {
        if (itemLabels.length) gsap.set(itemLabels, { yPercent: 140, rotate: 10 });
        if (itemRows.length) gsap.set(itemRows, { '--sm-num-opacity': 0 });
        if (socialTitle) gsap.set(socialTitle, { opacity: 0 });
        if (socialLinks.length) gsap.set(socialLinks, { y: 25, opacity: 0 });
        if (ctaWrap) gsap.set(ctaWrap, { y: 20, opacity: 0 });
        busy = false;
      }
    });
  }

  function openMenu() {
    if (isOpen || busy) return;
    isOpen = true;
    busy = true;
    lastScrollY = window.scrollY || 0;
    wrapper.setAttribute('data-open', 'true');
    if (header) header.setAttribute('data-menu-open', 'true');
    toggleBtn.setAttribute('aria-expanded', 'true');
    toggleBtn.setAttribute('aria-label', 'Close menu');
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    animateText(true);
    animateIcon(true);
    playOpen();
  }

  function closeMenu() {
    if (!isOpen) return;
    isOpen = false;
    busy = false;
    wrapper.removeAttribute('data-open');
    if (header) header.removeAttribute('data-menu-open');
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-label', 'Open menu');
    panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    animateText(false);
    animateIcon(false);
    playClose();
  }

  toggleBtn.addEventListener('click', function () {
    if (isOpen) closeMenu();
    else openMenu();
  });

  // Close when clicking menu links or outside
  panel.addEventListener('click', function (e) {
    if (e.target.closest('a[href]')) {
      closeMenu();
    }
  });

  document.addEventListener('mousedown', function (e) {
    if (!isOpen) return;
    if (!panel.contains(e.target) && !toggleBtn.contains(e.target)) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) {
      closeMenu();
      toggleBtn.focus();
    }
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth >= 768 && isOpen) {
      closeMenu();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGSAPState);
  } else {
    initGSAPState();
  }
})();
