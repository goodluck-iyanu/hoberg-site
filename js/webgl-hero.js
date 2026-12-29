/**
 * HOBERG DIGITAL AGENCY — REAL-TIME WEBGL / GLSL HERO SHADER
 * Renders an obsidian, crimson (#C8102E), and selective gold (#D4A843)
 * reactive liquid-light field responding to cursor movement and scroll.
 * Automatically pauses offscreen and respects prefers-reduced-motion.
 */
(function () {
  'use strict';

  const canvas = document.getElementById('hero-webgl');
  if (!canvas) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl =
    canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'high-performance' }) ||
    canvas.getContext('experimental-webgl', { alpha: true });

  if (!gl) {
    canvas.style.display = 'none';
    return;
  }

  const vertexSrc = `
    attribute vec2 a_position;
    varying vec2 v_uv;
    void main() {
      v_uv = a_position * 0.5 + 0.5;
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  const fragmentSrc = `
    precision mediump float;
    varying vec2 v_uv;
    uniform float u_time;
    uniform vec2 u_resolution;
    uniform vec2 u_mouse;
    uniform float u_scroll;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.02;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy;
      float aspect = u_resolution.x / max(u_resolution.y, 1.0);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
      vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);

      float t = u_time * 0.16;
      float distMouse = length(p - m);
      float mousePull = exp(-distMouse * 2.8) * 0.35;

      vec2 q = vec2(
        fbm(p * 1.45 + vec2(t, u_scroll * 0.35)),
        fbm(p * 1.45 + vec2(5.2 - t * 0.7, 1.3))
      );
      float f = fbm(p * 1.7 + q * 1.65 + vec2(mousePull));

      vec3 obsidian = vec3(0.027, 0.024, 0.024);
      vec3 deepCrimson = vec3(0.45, 0.02, 0.08);
      vec3 hobergRed = vec3(0.784, 0.063, 0.18);
      vec3 warmGold = vec3(0.831, 0.659, 0.263);

      vec3 col = mix(obsidian, deepCrimson, smoothstep(0.28, 0.68, f));
      col = mix(col, hobergRed, smoothstep(0.55, 0.88, f + mousePull * 0.8));

      float goldRibbon = smoothstep(0.72, 0.94, f * q.x * 1.85);
      col += warmGold * goldRibbon * 0.28;

      // Subtle architectural grid pulse
      vec2 gridUv = fract(p * 8.0);
      float gridLine = smoothstep(0.97, 1.0, max(gridUv.x, gridUv.y));
      col += vec3(1.0, 0.95, 0.9) * gridLine * 0.035 * (0.4 + mousePull * 2.0);

      // Vignette for hero legibility
      float vig = smoothstep(1.15, 0.25, length(p * 0.85));
      col *= mix(0.45, 1.0, vig);

      gl_FragColor = vec4(col, 0.78);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vShader = compileShader(gl.VERTEX_SHADER, vertexSrc);
  const fShader = compileShader(gl.FRAGMENT_SHADER, fragmentSrc);
  if (!vShader || !fShader) {
    canvas.style.display = 'none';
    return;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vShader);
  gl.attachShader(program, fShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    canvas.style.display = 'none';
    return;
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  const posLoc = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, 'u_time');
  const uRes = gl.getUniformLocation(program, 'u_resolution');
  const uMouse = gl.getUniformLocation(program, 'u_mouse');
  const uScroll = gl.getUniformLocation(program, 'u_scroll');

  let targetMouse = { x: 0.5, y: 0.45 };
  let currentMouse = { x: 0.5, y: 0.45 };
  let scrollProgress = 0;
  let isVisible = true;
  let rafId = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  window.addEventListener(
    'pointermove',
    (e) => {
      targetMouse.x = e.clientX / Math.max(window.innerWidth, 1);
      targetMouse.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      scrollProgress = Math.min(1, window.scrollY / Math.max(window.innerHeight, 1));
    },
    { passive: true }
  );

  const io = new IntersectionObserver(
    ([entry]) => {
      isVisible = Boolean(entry && entry.isIntersecting);
      if (isVisible && !rafId && !reduceMotion) {
        rafId = requestAnimationFrame(render);
      }
    },
    { threshold: 0.02 }
  );
  io.observe(canvas);

  const startTime = performance.now();
  function render(now) {
    if (!isVisible) {
      rafId = null;
      return;
    }
    currentMouse.x += (targetMouse.x - currentMouse.x) * 0.06;
    currentMouse.y += (targetMouse.y - currentMouse.y) * 0.06;

    const elapsed = (now - startTime) * 0.001;
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform2f(uMouse, currentMouse.x, currentMouse.y);
    gl.uniform1f(uScroll, scrollProgress);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (!reduceMotion) {
      rafId = requestAnimationFrame(render);
    }
  }

  if (reduceMotion) {
    render(startTime);
  } else {
    rafId = requestAnimationFrame(render);
  }
})();
