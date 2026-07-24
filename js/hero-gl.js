/* Hero background — particle sphere in raw WebGL (no three.js).
   ~4200 points on a fibonacci sphere, breathing displacement,
   mouse parallax + scroll rotation. Falls back to the CSS glow
   if WebGL is unavailable. */

(function () {
  "use strict";

  var canvas = document.getElementById("gl");
  if (!canvas) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
  });

  if (!gl) {
    canvas.remove();
    return;
  }

  var VERT = [
    "precision mediump float;",
    "attribute vec3 aPos;",
    "attribute float aSeed;",
    "uniform float uTime;",
    "uniform float uAspect;",
    "uniform float uPx;",
    "uniform vec2 uMouse;",
    "uniform float uScroll;",
    "varying float vSeed;",
    "varying float vDepth;",
    "void main(){",
    "  vSeed = aSeed;",
    "  float breathe = 1.0 + 0.06 * sin(uTime * 0.55 + aSeed * 21.0);",
    "  breathe += 0.045 * sin(aPos.y * 3.2 + uTime * 0.8);",
    "  vec3 p = aPos * breathe;",
    "  float ry = uTime * 0.07 + uMouse.x * 0.45 + uScroll * 0.6;",
    "  float rx = -0.28 + uMouse.y * 0.3 + uScroll * 0.35;",
    "  float cy = cos(ry); float sy = sin(ry);",
    "  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);",
    "  float cx = cos(rx); float sx = sin(rx);",
    "  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);",
    "  float w = 2.6 - p.z;",
    "  float f = 3.17;",
    "  gl_Position = vec4(p.x * f / uAspect, p.y * f, 0.0, w);",
    "  vDepth = clamp((p.z + 1.15) / 2.3, 0.0, 1.0);",
    "  gl_PointSize = uPx * (0.6 + 1.1 * fract(aSeed * 7.31)) * (2.6 / w);",
    "}",
  ].join("\n");

  var FRAG = [
    "precision mediump float;",
    "varying float vSeed;",
    "varying float vDepth;",
    "void main(){",
    "  float d = length(gl_PointCoord - 0.5);",
    "  float a = smoothstep(0.5, 0.12, d);",
    "  vec3 offwhite = vec3(0.95, 0.94, 0.93);",
    "  vec3 lime = vec3(0.788, 0.949, 0.31);",
    "  float isLime = step(0.8, fract(vSeed * 13.7));",
    "  vec3 col = mix(offwhite, lime, isLime);",
    "  float fade = mix(0.12, 0.7, vDepth);",
    "  gl_FragColor = vec4(col, a * fade);",
    "}",
  ].join("\n");

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
    return s;
  }

  var vs = shader(gl.VERTEX_SHADER, VERT);
  var fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) {
    canvas.remove();
    return;
  }

  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    canvas.remove();
    return;
  }
  gl.useProgram(prog);

  /* fibonacci sphere */
  var COUNT = 4200;
  var pos = new Float32Array(COUNT * 3);
  var seed = new Float32Array(COUNT);
  var GA = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < COUNT; i++) {
    var y = 1 - (i / (COUNT - 1)) * 2;
    var r = Math.sqrt(1 - y * y);
    var th = GA * i;
    pos[i * 3] = Math.cos(th) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(th) * r;
    seed[i] = Math.random();
  }

  function attrib(name, data, size) {
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  attrib("aPos", pos, 3);
  attrib("aSeed", seed, 1);

  var uTime = gl.getUniformLocation(prog, "uTime");
  var uAspect = gl.getUniformLocation(prog, "uAspect");
  var uPx = gl.getUniformLocation(prog, "uPx");
  var uMouse = gl.getUniformLocation(prog, "uMouse");
  var uScroll = gl.getUniformLocation(prog, "uScroll");

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.clearColor(0, 0, 0, 0);

  var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  var scrollN = 0;
  var running = false;
  var visible = true;
  var raf = 0;

  function resize() {
    var w = canvas.clientWidth || canvas.parentElement.clientWidth;
    var h = canvas.clientHeight || canvas.parentElement.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uAspect, canvas.width / canvas.height);
    gl.uniform1f(uPx, 2.4 * dpr);
  }

  function draw(t) {
    mouse.x += (mouse.tx - mouse.x) * 0.045;
    mouse.y += (mouse.ty - mouse.y) * 0.045;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uTime, t);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uScroll, scrollN);
    gl.drawArrays(gl.POINTS, 0, COUNT);
  }

  function loop(now) {
    if (!running) return;
    draw(now * 0.001);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (running || reduced) return;
    running = true;
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  resize();

  if (reduced) {
    /* single elegant static frame */
    document.documentElement.classList.add("gl-static");
    draw(8);
  } else {
    window.addEventListener("pointermove", function (e) {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    window.addEventListener("scroll", function () {
      var h = window.innerHeight || 1;
      scrollN = Math.min(window.scrollY / h, 1.4);
    }, { passive: true });

    var io = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !document.hidden) start();
      else stop();
    });
    io.observe(canvas);

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else if (visible) start();
    });

    start();
  }

  var rT;
  window.addEventListener("resize", function () {
    clearTimeout(rT);
    rT = setTimeout(function () {
      resize();
      if (reduced) draw(8);
    }, 150);
  });
})();
