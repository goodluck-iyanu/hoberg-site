/**
 * Hoberg Branded PixelCard Engine (Inspired by React Bits PixelCard)
 * Zero-dependency Vanilla JS implementation attaching animated pixel matrices,
 * spring-damped cursor spotlight, intro shimmer wave, and click ripple pulses
 * to any element matching `.pixel-card`.
 */
(function () {
  'use strict';

  var VARIANTS = {
    crimson: {
      gap: 6,
      speed: 42,
      pixelSize: 2.2,
      shape: 'square',
      colors: {
        dark: ['#c8102e', '#ff314a', '#f0b35e', '#fffdf8'],
        light: ['#8f0b20', '#c8102e', '#171513']
      },
      glow: { dark: '#c8102e', light: '#c8102e' }
    },
    editorial: {
      gap: 6,
      speed: 32,
      pixelSize: 2,
      shape: 'square',
      colors: {
        dark: ['#f8fafc', '#cbd5e1', '#c8102e'],
        light: ['#171513', '#c8102e', '#756f68']
      },
      glow: { dark: '#c8102e', light: '#c8102e' }
    },
    gold: {
      gap: 5,
      speed: 28,
      pixelSize: 2,
      shape: 'diamond',
      colors: {
        dark: ['#fde047', '#eab308', '#f0b35e'],
        light: ['#171513', '#c8102e', '#b88928']
      },
      glow: { dark: '#eab308', light: '#c8102e' }
    },
    ink: {
      gap: 6,
      speed: 36,
      pixelSize: 2.1,
      shape: 'square',
      colors: {
        dark: ['#f8fafc', '#94a3b8', '#c8102e'],
        light: ['#171513', '#524c46', '#c8102e']
      },
      glow: { dark: '#e11d48', light: '#171513' }
    }
  };

  var SHAPES = { square: 0, circle: 1, diamond: 2 };
  var APPEAR = 0.26;
  var EXIT = 0.22;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function smoothstep(edge0, edge1, value) {
    var t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeOutBack(t) {
    var c = 1.9;
    var u = t - 1;
    return 1 + (c + 1) * u * u * u + c * u * u;
  }

  var colorCtx = null;
  function toRgb(color) {
    if (!colorCtx) {
      var c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      colorCtx = c.getContext('2d', { willReadFrequently: true });
    }
    if (!colorCtx) return [200, 16, 46];
    colorCtx.clearRect(0, 0, 1, 1);
    colorCtx.fillStyle = '#fff';
    colorCtx.fillStyle = color;
    colorCtx.fillRect(0, 0, 1, 1);
    var data = colorCtx.getImageData(0, 0, 1, 1).data;
    return [data[0], data[1], data[2]];
  }

  function initPixelCard(container) {
    var canvas = container.querySelector('.pixel-card-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'pixel-card-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      container.insertBefore(canvas, container.firstChild);
    }

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var variantName = container.getAttribute('data-pixel-variant') || 'editorial';
    var preset = VARIANTS[variantName] || VARIANTS.editorial;
    var tone = container.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    var palette = preset.colors[tone];

    var s = {
      colors: palette,
      gap: Math.max(2, Number(container.getAttribute('data-pixel-gap')) || preset.gap),
      speed: clamp(Number(container.getAttribute('data-pixel-speed')) || preset.speed, 0, 100),
      pixelSize: Math.max(0.5, Number(container.getAttribute('data-pixel-size')) || preset.pixelSize),
      shape: SHAPES[container.getAttribute('data-pixel-shape') || preset.shape] || 0,
      origin: container.getAttribute('data-pixel-origin') || 'pointer',
      revealDuration: 560,
      spotlight: 0.55,
      glow: tone === 'dark' ? 0.58 : 0.42,
      glowColor: toRgb(preset.glow[tone]),
      opacity: tone === 'dark' ? 0.85 : 0.65,
      fade: 0.15,
      trigger: 'hover',
      clickPulse: true,
      intro: true,
      introDelay: Number(container.getAttribute('data-pixel-delay')) || 0
    };

    var state = {
      alive: true,
      raf: 0,
      last: 0,
      time: 0,
      visible: true,
      width: 0,
      height: 0,
      ratio: 1,
      key: '',
      count: 0,
      x: new Float32Array(0),
      y: new Float32Array(0),
      tint: new Uint8Array(0),
      size: new Float32Array(0),
      phase: new Float32Array(0),
      rate: new Float32Array(0),
      jitter: new Float32Array(0),
      presence: new Float32Array(0),
      delay: new Float32Array(0),
      mask: new Float32Array(0),
      maskKey: '',
      active: false,
      changedAt: 0,
      originX: 0,
      originY: 0,
      maxDistance: 1,
      pointerX: 0,
      pointerY: 0,
      spotX: 0,
      spotY: 0,
      spotVX: 0,
      spotVY: 0,
      spotPower: 0,
      hovering: false,
      pulses: [],
      dt: 1 / 60,
      releaseAt: -1,
      introAt: -1
    };

    function schedule() {
      var span = s.revealDuration / 1000;
      var far = 1;
      for (var i = 0; i < state.count; i++) {
        far = Math.max(far, Math.hypot(state.x[i] - state.originX, state.y[i] - state.originY));
      }
      state.maxDistance = far;
      for (var j = 0; j < state.count; j++) {
        var distance = Math.hypot(state.x[j] - state.originX, state.y[j] - state.originY) / far;
        state.delay[j] = state.active
          ? distance * span * 0.82 + state.jitter[j] * span * 0.18
          : (1 - distance) * span * 0.45 + state.jitter[j] * span * 0.1;
      }
    }

    function build() {
      var rect = container.getBoundingClientRect();
      var width = Math.max(1, Math.round(rect.width));
      var height = Math.max(1, Math.round(rect.height));
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var key = [width, height, ratio, s.gap, s.pixelSize].join('|');
      if (key === state.key) return;
      state.key = key;
      state.width = width;
      state.height = height;
      state.ratio = ratio;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);

      var columns = Math.floor((width - 1) / s.gap) + 1;
      var rows = Math.floor((height - 1) / s.gap) + 1;
      var offsetX = (width - (columns - 1) * s.gap) / 2;
      var offsetY = (height - (rows - 1) * s.gap) / 2;
      var count = columns * rows;
      var previous = state.presence;

      state.count = count;
      state.x = new Float32Array(count);
      state.y = new Float32Array(count);
      state.tint = new Uint8Array(count);
      state.size = new Float32Array(count);
      state.phase = new Float32Array(count);
      state.rate = new Float32Array(count);
      state.jitter = new Float32Array(count);
      state.presence = new Float32Array(count);
      state.delay = new Float32Array(count);

      var i = 0;
      for (var column = 0; column < columns; column++) {
        for (var row = 0; row < rows; row++) {
          state.x[i] = offsetX + column * s.gap;
          state.y[i] = offsetY + row * s.gap;
          state.tint[i] = Math.floor(Math.random() * s.colors.length);
          state.size[i] = s.pixelSize * (0.25 + Math.random() * 0.75);
          state.phase[i] = Math.random() * Math.PI * 2;
          state.rate[i] = 0.55 + Math.random() * 0.9;
          state.jitter[i] = Math.random();
          if (previous.length) state.presence[i] = previous[Math.min(i, previous.length - 1)];
          i++;
        }
      }
      state.maxDistance = Math.hypot(width, height);
      schedule();
    }

    function setActiveState(value, x, y) {
      if (state.active === value) return;
      state.active = value;
      state.changedAt = state.time;
      if (value) {
        var usePointer = s.origin === 'pointer' && x !== undefined && y !== undefined;
        state.originX = usePointer ? x : state.width / 2;
        state.originY = usePointer ? y : state.height / 2;
      }
      schedule();
      if (value) container.setAttribute('data-active', 'true');
      else container.removeAttribute('data-active');
      wake();
    }

    function draw() {
      var width = state.width;
      var height = state.height;
      var ratio = state.ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      var maskKey = state.count + '|' + width + '|' + height + '|' + s.fade;
      if (state.maskKey !== maskKey) {
        state.maskKey = maskKey;
        state.mask = new Float32Array(state.count);
        var near = Math.min(width, height) * 0.05;
        var far = Math.min(width, height) * 0.42;
        for (var m = 0; m < state.count; m++) {
          var edge = Math.min(state.x[m], width - state.x[m], state.y[m], height - state.y[m]);
          var t = clamp((edge - near) / (far - near), 0, 1);
          state.mask[m] = 1 - s.fade * t * t * t * (t * (t * 6 - 15) + 10);
        }
      }

      var presenceSum = 0;
      var elapsed = state.time - state.changedAt;
      var appearStep = state.dt / APPEAR;
      var exitStep = state.dt / EXIT;
      for (var i = 0; i < state.count; i++) {
        var current = state.presence[i];
        var ready = elapsed >= state.delay[i] || reduce;
        var target = state.active ? (ready ? 1 : 0) : ready ? 0 : current;
        if (reduce) state.presence[i] = target;
        else if (target > current) state.presence[i] = Math.min(1, current + appearStep);
        else if (target < current) state.presence[i] = Math.max(0, current - exitStep);
        presenceSum += state.presence[i];
      }
      var presenceAvg = state.count ? presenceSum / state.count : 0;

      if (s.glow > 0 && presenceAvg > 0.001) {
        var r = s.glowColor[0];
        var g = s.glowColor[1];
        var b = s.glowColor[2];
        var cx = state.spotPower > 0.01 ? state.spotX : state.originX;
        var cy = state.spotPower > 0.01 ? state.spotY : state.originY;
        var reach = Math.max(width, height) * 0.85;
        var gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach);
        var strength = s.glow * s.opacity * 0.28 * Math.min(1, presenceAvg * 1.4);
        gradient.addColorStop(0, 'rgba(' + r + ', ' + g + ', ' + b + ', ' + strength + ')');
        gradient.addColorStop(0.45, 'rgba(' + r + ', ' + g + ', ' + b + ', ' + strength * 0.35 + ')');
        gradient.addColorStop(1, 'rgba(' + r + ', ' + g + ', ' + b + ', 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      }

      var spotRadius = Math.min(width, height) * 0.38 + 30;
      var spotStrength = s.spotlight * state.spotPower;
      var pulses = state.pulses;
      var twinkle = reduce ? 0 : smoothstep(0, 100, s.speed) > 0 ? 1 : 0;
      var frequency = (s.speed / 35) * 1.35;

      for (var color = 0; color < s.colors.length; color++) {
        ctx.fillStyle = s.colors[color];
        for (var idx = 0; idx < state.count; idx++) {
          if (state.tint[idx] !== color) continue;
          var presence = state.presence[idx];
          if (presence <= 0.002) continue;
          var x = state.x[idx];
          var y = state.y[idx];
          var size = state.size[idx];
          var alpha = 0.5 + presence * 0.38;
          if (twinkle) {
            var wave = Math.sin(state.phase[idx] + state.time * frequency * state.rate[idx]);
            size *= 0.62 + 0.38 * wave;
            alpha += 0.12 * wave + (state.jitter[idx] > 0.92 ? 0.35 * Math.max(0, wave) : 0);
          }
          size *= easeOutBack(presence);
          var flash = presence < 1 && state.active ? Math.sin(presence * Math.PI) : 0;
          size *= 1 + flash * 0.9;
          alpha += flash * 0.6;
          if (spotStrength > 0.001) {
            var nearSpot = smoothstep(spotRadius, 0, Math.hypot(x - state.spotX, y - state.spotY));
            size *= 1 + spotStrength * nearSpot * nearSpot * 2.4;
            alpha += spotStrength * nearSpot * 0.45;
          }
          alpha = Math.min(1, alpha) * state.mask[idx] * s.opacity;
          if (alpha <= 0.004) continue;
          for (var p = 0; p < pulses.length; p++) {
            var pulse = pulses[p];
            var band = (Math.hypot(x - pulse.x, y - pulse.y) - pulse.radius) / 26;
            var pWave = Math.exp(-band * band) * pulse.power;
            size *= 1 + pWave * 1.4;
            alpha = Math.min(1, alpha + pWave * 0.5);
          }
          if (size <= 0.05) continue;
          ctx.globalAlpha = alpha;
          if (s.shape === 1) {
            ctx.beginPath();
            ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (s.shape === 2) {
            var half = size * 0.62;
            ctx.beginPath();
            ctx.moveTo(x, y - half);
            ctx.lineTo(x + half, y);
            ctx.lineTo(x, y + half);
            ctx.lineTo(x - half, y);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
          }
        }
      }
      ctx.globalAlpha = 1;
      return presenceSum;
    }

    function frame(now) {
      state.raf = 0;
      if (!state.alive) return;
      var dt = state.last ? Math.min(0.05, (now - state.last) / 1000) : 1 / 60;
      state.last = now;
      state.dt = dt;
      state.time += dt;
      build();

      if (state.introAt >= 0 && state.time >= state.introAt) {
        state.introAt = -1;
        if (!state.active) {
          setActiveState(true);
          state.releaseAt = state.time + s.revealDuration / 1000 + 0.65;
        }
      }

      if (state.releaseAt >= 0 && state.time >= state.releaseAt && !state.hovering) {
        state.releaseAt = -1;
        setActiveState(false);
      }

      var want = state.hovering && !reduce ? 1 : 0;
      state.spotPower += (want - state.spotPower) * (1 - Math.exp(-(want ? 6 : 3) * dt));
      var stiffness = 120;
      var damping = 2 * Math.sqrt(stiffness) * 0.9;
      state.spotVX += (stiffness * (state.pointerX - state.spotX) - damping * state.spotVX) * dt;
      state.spotVY += (stiffness * (state.pointerY - state.spotY) - damping * state.spotVY) * dt;
      state.spotX += state.spotVX * dt;
      state.spotY += state.spotVY * dt;

      var pulseSpeed = state.maxDistance / Math.max(0.35, (s.revealDuration / 1000) * 0.9);
      state.pulses = state.pulses.filter(function (pulse) {
        pulse.radius += pulseSpeed * dt;
        pulse.power = Math.max(0, 1 - pulse.radius / (state.maxDistance + 40));
        return pulse.power > 0;
      });

      var presence = draw();
      var settling =
        state.active ||
        state.introAt >= 0 ||
        presence > 0 ||
        state.pulses.length > 0 ||
        state.spotPower > 0.002 ||
        Math.abs(state.spotVX) + Math.abs(state.spotVY) > 0.5;
      if (settling && state.visible) state.raf = requestAnimationFrame(frame);
      else state.last = 0;
    }

    function wake() {
      if (!state.raf && state.alive && state.visible) state.raf = requestAnimationFrame(frame);
    }

    function localCoords(event) {
      var rect = container.getBoundingClientRect();
      return [event.clientX - rect.left, event.clientY - rect.top];
    }

    container.addEventListener('pointerenter', function (event) {
      var xy = localCoords(event);
      state.hovering = event.pointerType !== 'touch';
      state.pointerX = xy[0];
      state.pointerY = xy[1];
      if (state.spotPower < 0.01) {
        state.spotX = xy[0];
        state.spotY = xy[1];
        state.spotVX = 0;
        state.spotVY = 0;
      }
      state.releaseAt = -1;
      state.introAt = -1;
      setActiveState(true, xy[0], xy[1]);
      wake();
    });

    container.addEventListener('pointermove', function (event) {
      var xy = localCoords(event);
      state.pointerX = xy[0];
      state.pointerY = xy[1];
      wake();
    });

    container.addEventListener('pointerleave', function (event) {
      state.hovering = false;
      if (event.pointerType === 'touch') state.releaseAt = state.time + 1.0;
      else setActiveState(false);
      wake();
    });

    container.addEventListener('pointerdown', function (event) {
      var xy = localCoords(event);
      if (!state.active) setActiveState(true, xy[0], xy[1]);
      if (s.clickPulse && !reduce && state.active) {
        state.pulses.push({ x: xy[0], y: xy[1], radius: 0, power: 1 });
      }
      wake();
    });

    container.addEventListener('focusin', function () {
      setActiveState(true);
    });

    container.addEventListener('focusout', function (event) {
      if (container.contains(event.relatedTarget)) return;
      if (!state.hovering) setActiveState(false);
    });

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function () {
        build();
        wake();
      });
      ro.observe(container);
    }

    var introStarted = false;
    if (typeof IntersectionObserver === 'function') {
      var io = new IntersectionObserver(function (entries) {
        state.visible = entries.some(function (entry) {
          return entry.isIntersecting;
        });
        if (state.visible && !introStarted && s.intro && !reduce) {
          introStarted = true;
          build();
          state.introAt = state.time + s.introDelay / 1000;
        }
        if (state.visible) wake();
      });
      io.observe(container);
    }

    build();
    state.pointerX = state.width / 2;
    state.pointerY = state.height / 2;
    state.spotX = state.pointerX;
    state.spotY = state.pointerY;
    state.originX = state.width / 2;
    state.originY = state.height / 2;
  }

  function boot() {
    document.querySelectorAll('.pixel-card').forEach(initPixelCard);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
