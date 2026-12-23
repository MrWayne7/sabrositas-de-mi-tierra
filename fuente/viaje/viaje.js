/* ============================================================
   SABROSITAS DE MI TIERRA — Viaje 3D "Del maíz a tu mano"
   Basado en el motor de viaje 3D v3 de BASHI (infraestructura:
   carga diferida, calidad adaptativa, postprocesado, fondo de
   respaldo, movimiento reducido). Escena, cámara y actos propios.

   Actos (u = avance del viaje, 0 a 1):
   0.00 El maizal      cámara baja desde el cielo al amanecer
   0.12 La mazorca     se deshoja; los granos salen en remolino
   0.32 La masa        nube de harina → cocina; los granos forman la bola
   0.50 El relleno     papa y carne caen; se dobla; repulgue
   0.68 La paila       se zambulle en aceite, burbujea, se dora, se voltea
   0.88 A tu mano      sale y aterriza en la hoja de plátano junto a la arepa

   Parámetros de prueba: ?q=low|mid|high  ?u=0.5  ?snap  ?hideui
   ?cam=px,py,pz,tx,ty,tz[,fov]  (coordenadas del mundo)
   ============================================================ */
(function(){
'use strict';

var LIBS = window.VIAJE_LIBS || { three: 'js/three.min.js', lenis: 'js/lenis.min.js' };
var html = document.documentElement;
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var clamp = function(x, a, b){ a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, x)); };
var sstep = function(a, b, x){ var t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
var lerp = function(a, b, t){ return a + (b - a) * t; };
var bell = function(a, m, b, x){ return x < m ? sstep(a, m, x) : 1 - sstep(m, b, x); };
var easeIO = function(t){ return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
function bounce(x){
  var n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
}

function loadScript(src){
  return new Promise(function(ok, fail){
    var s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = ok; s.onerror = fail; document.head.appendChild(s);
  });
}

var QS = location.search;
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('mov');
var finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
var SNAP = /[?&]snap/.test(QS);
var FORCE_U = (function(){ var m = /[?&]u=([\d.]+)/.exec(QS); return m ? clamp(parseFloat(m[1])) : null; })();
var CAM = (function(){ var m = /[?&]cam=([-\d.,]+)/.exec(QS); return m ? m[1].split(',').map(parseFloat) : null; })();
if (/[?&]hideui/.test(QS)) html.classList.add('hideui');

/* ---------- calidad: se ajusta sola al equipo ---------- */
var Q = (function(){
  var m = /[?&]q=(high|mid|low)/.exec(QS);
  var coarse = matchMedia('(pointer:coarse)').matches;
  var mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  var tier = coarse ? 1 : 2;
  if (mem <= 4 || cores <= 4) tier = Math.max(0, tier - 1);
  if (m) tier = { high: 2, mid: 1, low: 0 }[m[1]];
  return { tier: tier, forced: !!m, coarse: coarse };
})();

var S = { p: 0, u: 0, mx: 0, my: 0, pS: 0 };
var tickers = [];
var hero = $('#viaje');
var heroMax = 1;
var lenis = null;

/* ---------- progreso: el scroll frena en los momentos clave ---------- */
var RM = [[0, 0], [0.1, 0.1], [0.2, 0.18], [0.27, 0.27], [0.33, 0.34], [0.46, 0.47], [0.6, 0.6], [0.7, 0.69], [0.84, 0.85], [0.93, 0.94], [1, 1]];
function remap(p){
  for (var i = 0; i < RM.length - 1; i++){ if (p <= RM[i + 1][0]) return RM[i][1] + (RM[i + 1][1] - RM[i][1]) * (p - RM[i][0]) / (RM[i + 1][0] - RM[i][0]); }
  return 1;
}
function unmap(u){
  for (var i = 0; i < RM.length - 1; i++){ if (u <= RM[i + 1][1]) return RM[i][0] + (RM[i + 1][0] - RM[i][0]) * (u - RM[i][1]) / (RM[i + 1][1] - RM[i][1]); }
  return 1;
}
function measure(){ heroMax = Math.max(1, hero.offsetHeight - window.innerHeight); }
function onScroll(){ S.p = clamp((window.scrollY - hero.offsetTop) / heroMax); }
measure(); onScroll();
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', function(){ measure(); onScroll(); });
tickers.push(function(){
  S.pS += (S.p - S.pS) * ((reduce || SNAP) ? 1 : 0.085);
  if (Math.abs(S.p - S.pS) < 0.00002) S.pS = S.p;
  S.u = FORCE_U !== null ? FORCE_U : remap(S.pS);
});

/* ---------- puntero (parallax suave) ---------- */
window.addEventListener('pointermove', function(e){ S.mx = e.clientX / innerWidth - 0.5; S.my = e.clientY / innerHeight - 0.5; }, { passive: true });

/* ---------- cargador: un grano de maíz que se llena ---------- */
var loaderEl = $('#loader'), loadN = $('#load-n'), loadFill = $('#load-fill');
var loadShown = 0, loadTarget = 0.3, loaderDone = false;
function setLoad(v){ loadTarget = Math.max(loadTarget, v); }
function finishLoader(){
  if (loaderDone) return; loaderDone = true; loadTarget = 1;
  setTimeout(function(){ if (loaderEl) loaderEl.classList.add('done'); html.classList.add('ready'); }, 380);
}
tickers.push(function(){
  if (loadShown > 0.999) return;
  loadShown += (loadTarget - loadShown) * 0.14;
  if (loadTarget === 1 && loadShown > 0.985) loadShown = 1;
  if (loadN) loadN.textContent = ('00' + Math.round(loadShown * 100)).slice(-3);
  if (loadFill) loadFill.style.transform = 'scaleY(' + loadShown.toFixed(3) + ')';
});
setTimeout(finishLoader, 4500);   // nunca se queda pegado

/* ---------- scroll con inercia (ratón/trackpad) ---------- */
if (!reduce && !Q.coarse && !SNAP) loadScript(LIBS.lenis).then(function(){
  if (!window.Lenis) return;
  lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 0.9, smoothWheel: true });
  window.__lenis = lenis;
  tickers.push(function(now){ lenis.raf(now); });
}).catch(function(){});

function scrollToY(y, dur){
  if (lenis) lenis.scrollTo(y, { duration: dur || 1.4 });
  else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
}

/* ============================================================
   SONIDO: viento del maizal y la paila chisporroteando.
   Todo se genera en el navegador (sin archivos). Apagado por defecto.
   ============================================================ */
var SND = (function(){
  var btn = $('#sound'), ctx = null, on = false, gWind, gFry, gMaster;
  function build(){
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC();
    var len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    var pop = 0, last = 0;
    for (var i = 0; i < len; i++){
      var w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;                 // ruido marrón para el viento
      if (Math.random() < 0.0009) pop = 0.6 + Math.random() * 0.6;
      pop *= 0.985;
      d[i] = w * 0.22 + (Math.random() * 2 - 1) * pop + last * 2.5;
    }
    function src(){ var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 2); return s; }
    gMaster = ctx.createGain(); gMaster.gain.value = 0; gMaster.connect(ctx.destination);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    gWind = ctx.createGain(); gWind.gain.value = 0; src().connect(lp); lp.connect(gWind); gWind.connect(gMaster);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.7;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    gFry = ctx.createGain(); gFry.gain.value = 0; src().connect(bp); bp.connect(hp); hp.connect(gFry); gFry.connect(gMaster);
    return true;
  }
  function set(v){
    on = v;
    if (on && !ctx && !build()) return;
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if (gMaster) gMaster.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.25);
    if (btn){ btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.querySelector('span').textContent = on ? 'Silenciar' : 'Oír la cocina'; }
  }
  if (btn) btn.addEventListener('click', function(){ set(!on); if (window.SAB) window.SAB.track('viaje_sonido', { on: on }); });
  tickers.push(function(){
    if (!ctx || !on) return;
    var u = S.u, inView = hero.getBoundingClientRect().bottom > 0 ? 1 : 0;
    var wind = (1 - sstep(0.28, 0.33, u)) * 0.35 * inView;
    var fry = sstep(0.72, 0.75, u) * (1 - sstep(0.87, 0.92, u)) * inView * (1 + 0.6 * bell(0.78, 0.8, 0.83, u));
    gWind.gain.setTargetAtTime(wind, ctx.currentTime, 0.2);
    gFry.gain.setTargetAtTime(fry * 0.9, ctx.currentTime, 0.15);
  });
  return { set: set };
})();

/* ============================================================
   THREE.JS — el viaje
   ============================================================ */
function glOff(){ html.classList.add('gl-off'); finishLoader(); }

function initScene(){
  if (!window.THREE){ glOff(); return; }
  var THREE = window.THREE;
  var canvas = $('#gl'), renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { glOff(); return; }
  var gl2 = renderer.capabilities.isWebGL2;
  setLoad(0.55);

  var lost = false, shown = false;
  canvas.addEventListener('webglcontextlost', function(e){ e.preventDefault(); lost = true; html.classList.add('gl-lost'); });
  canvas.addEventListener('webglcontextrestored', function(){ lost = false; html.classList.remove('gl-lost'); post.forget(); resize(); });

  var tier = Q.tier;
  var U = { time: { value: 0 } };
  var scene = new THREE.Scene();
  var bg = new THREE.Color(0xffd49a);
  scene.background = bg;
  scene.fog = new THREE.Fog(0xffd49a, 6, 48);
  var camera = new THREE.PerspectiveCamera(45, 1, 0.04, 220);
  scene.add(camera);
  var K = new THREE.Vector3(100, 0, 0);          // la cocina vive lejos del maizal
  var field = new THREE.Group(); scene.add(field);
  var kitchen = new THREE.Group(); kitchen.position.copy(K); scene.add(kitchen);
  var noDepth = [];                               // lo que no entra al pase de profundidad
  var tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), dummy = new THREE.Object3D(), col = new THREE.Color();

  /* ---- luces ---- */
  var hemi = new THREE.HemisphereLight(0xffe2b0, 0x4a5a2a, 0.7); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xffd59a, 1.25); sun.position.set(-9, 4, -12); scene.add(sun);
  var fill = new THREE.DirectionalLight(0xbfd7ff, 0.35); fill.position.set(6, 8, 10); scene.add(fill);
  var key = new THREE.DirectionalLight(0xfff0dc, 0); key.position.copy(K).add(new THREE.Vector3(4, 7, 5)); key.target.position.copy(K); scene.add(key, key.target);
  var rim = new THREE.DirectionalLight(0xffc27a, 0); rim.position.copy(K).add(new THREE.Vector3(-6, 3, -6)); rim.target.position.copy(K); scene.add(rim, rim.target);
  var fire = new THREE.PointLight(0xff8a2a, 0, 6, 2); fire.position.copy(K).add(new THREE.Vector3(4, 1.4, 0.3)); scene.add(fire);

  /* ---- texturas generadas en canvas (sin archivos) ---- */
  function cv(w, h){ var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rep){
    var t = new THREE.CanvasTexture(c);
    if (rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  function radialTex(stops){
    var c = cv(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(function(s){ gr.addColorStop(s[0], s[1]); });
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  var softTex = radialTex([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
  var shadowTex = radialTex([[0, 'rgba(0,0,0,0.75)'], [0.5, 'rgba(0,0,0,0.35)'], [1, 'rgba(0,0,0,0)']]);
  function rand(seed){ var s = seed || 1; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  function woodTex(base, dark, seed, rings){
    var c = cv(512, 512), g = c.getContext('2d'), R = rand(seed);
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 140; i++){
      var y = R() * 512, a = 0.04 + R() * 0.12;
      g.strokeStyle = 'rgba(' + dark + ',' + a + ')'; g.lineWidth = 1 + R() * 3;
      g.beginPath(); g.moveTo(0, y);
      for (var x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.012 + i) * 6 + (R() - 0.5) * 3);
      g.stroke();
    }
    if (rings){
      for (var r = 6; r < 256; r += 7 + R() * 5){
        g.strokeStyle = 'rgba(' + dark + ',' + (0.08 + R() * 0.1) + ')'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke();
      }
    }
    return c;
  }
  function groundTex(){
    var c = cv(256, 256), g = c.getContext('2d'), R = rand(7);
    g.fillStyle = '#7a5a34'; g.fillRect(0, 0, 256, 256);
    for (var y = 0; y < 256; y += 16){
      g.fillStyle = 'rgba(70,48,24,0.55)'; g.fillRect(0, y, 256, 5);
      g.fillStyle = 'rgba(120,140,60,0.35)'; g.fillRect(0, y + 8, 256, 4);
    }
    for (var i = 0; i < 900; i++){ g.fillStyle = R() > 0.5 ? 'rgba(60,40,20,0.3)' : 'rgba(160,130,80,0.25)'; g.fillRect(R() * 256, R() * 256, 2, 2); }
    return c;
  }
  function leafTex(){
    var c = cv(512, 256), g = c.getContext('2d');
    g.save(); g.beginPath();
    g.moveTo(10, 128); g.bezierCurveTo(120, 4, 400, 0, 505, 120); g.bezierCurveTo(400, 252, 120, 252, 10, 128); g.closePath(); g.clip();
    var gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2f7a2c'); gr.addColorStop(0.5, '#4f9a3a'); gr.addColorStop(1, '#2b6e28');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(210,235,160,0.35)'; g.lineWidth = 1.2;
    for (var x = 20; x < 500; x += 9){ g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 70, 0); g.moveTo(x, 128); g.lineTo(x + 70, 256); g.stroke(); }
    g.strokeStyle = 'rgba(230,245,190,0.85)'; g.lineWidth = 6; g.beginPath(); g.moveTo(8, 128); g.lineTo(505, 122); g.stroke();
    g.restore();
    return c;
  }
  function arepaTex(){
    var c = cv(256, 256), g = c.getContext('2d'), R = rand(31);
    g.fillStyle = '#c48a3e'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 60; i++){
      var x = R() * 256, y = R() * 256, r = 4 + R() * 18, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(150,80,20,' + (0.35 + R() * 0.4) + ')'); gr.addColorStop(1, 'rgba(150,80,20,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (var k = 0; k < 2500; k++){ g.fillStyle = 'rgba(255,225,150,0.18)'; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
    return c;
  }
  function arepaCorteTex(){
    var c = cv(256, 256), g = c.getContext('2d'), R = rand(17), i;
    g.fillStyle = '#b9762c'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#cdb98f'; g.beginPath(); g.ellipse(128, 128, 119, 108, 0, 0, 7); g.fill();
    for (i = 0; i < 1500; i++){ var a = R() * 6.28, k = Math.sqrt(R()); g.fillStyle = i % 2 ? 'rgba(150,120,70,0.4)' : 'rgba(235,222,190,0.5)'; g.fillRect(128 + Math.cos(a) * k * 112, 128 + Math.sin(a) * k * 100, 3 + R() * 4, 3 + R() * 5); }
    g.fillStyle = '#d09a35'; g.beginPath(); g.moveTo(34, 124);
    [[70, 88], [104, 104], [140, 82], [182, 98], [224, 116], [206, 150], [176, 144], [160, 186], [138, 156], [96, 160], [82, 190], [66, 150], [34, 124]].forEach(function(q){ g.lineTo(q[0], q[1]); });
    g.closePath(); g.fill(); g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#d09a35'; g.stroke();
    [[96, 122, 20], [132, 116, 24], [166, 128, 19], [118, 140, 14]].forEach(function(q){
      g.beginPath(); for (i = 0; i < 6; i++){ var t = i * 1.047 + q[0], r = q[2] * (0.8 + R() * 0.4); g.lineTo(q[0] + Math.cos(t) * r, q[1] + Math.sin(t) * r * 0.85); }
      g.closePath(); g.fillStyle = '#8c1512'; g.fill(); g.strokeStyle = '#6a0d0d'; g.lineWidth = 3; g.stroke();
    });
    return c;
  }
  function ajiTex(){
    var c = cv(128, 128), g = c.getContext('2d'), R = rand(5);
    g.fillStyle = '#5f8f2e'; g.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 260; i++){
      g.fillStyle = ['#d93a2b', '#f3f0e0', '#2f5e1a', '#9cc455'][i % 4];
      g.fillRect(R() * 128, R() * 128, 2 + R() * 4, 2 + R() * 3);
    }
    return c;
  }

  /* ---- ruido 3D simple para la masa ---- */
  function hash3(x, y, z){ var h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
  function noise3(x, y, z){
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    function h(a, b, c){ return hash3(xi + a, yi + b, zi + c); }
    return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
                lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
  }

  /* ============ CIELO DEL AMANECER ============ */
  var SUN_DIR = new THREE.Vector3(-0.55, 0.1, -1).normalize();
  var sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { cTop: { value: new THREE.Color(0x8fb9dd) }, cHor: { value: new THREE.Color(0xffd49a) }, cSun: { value: new THREE.Color(0xfff0c8) }, sunDir: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 cTop,cHor,cSun,sunDir; varying vec3 vP; void main(){ vec3 d=normalize(vP); float h=clamp(d.y,0.0,1.0);' +
      ' vec3 c=mix(cHor,cTop,pow(h,0.5)); float s=max(dot(d,sunDir),0.0); c+=cSun*(pow(s,420.0)*1.6+pow(s,18.0)*0.35+pow(s,3.0)*0.12);' +
      ' c=mix(c,cHor*0.8,smoothstep(0.0,-0.15,d.y)); gl_FragColor=vec4(c,1.0); }'
  }));
  sky.renderOrder = -10; field.add(sky); noDepth.push(sky);

  /* ============ EL MAIZAL ============ */
  var gT = tex(groundTex(), 22);
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshLambertMaterial({ map: gT }));
  ground.rotation.x = -Math.PI / 2; field.add(ground);

  // una mata de maíz: tallo + hojas arqueadas + espiga, en una sola geometría con colores por vértice
  function plantGeo(h, R){
    var P = [], C = [];
    function tri(a, b, c, ca, cb, cc){ P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); C.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]); }
    var stalkC = [0.36, 0.46, 0.2], stalkT = [0.55, 0.6, 0.28];
    var segs = 6, rs = 5;
    for (var i = 0; i < segs; i++){
      var y0 = h * i / segs, y1 = h * (i + 1) / segs, r0 = lerp(0.045, 0.02, i / segs), r1 = lerp(0.045, 0.02, (i + 1) / segs);
      var c0 = [lerp(stalkC[0], stalkT[0], i / segs), lerp(stalkC[1], stalkT[1], i / segs), lerp(stalkC[2], stalkT[2], i / segs)];
      for (var j = 0; j < rs; j++){
        var a0 = j / rs * Math.PI * 2, a1 = (j + 1) / rs * Math.PI * 2;
        var p00 = [Math.cos(a0) * r0, y0, Math.sin(a0) * r0], p01 = [Math.cos(a1) * r0, y0, Math.sin(a1) * r0];
        var p10 = [Math.cos(a0) * r1, y1, Math.sin(a0) * r1], p11 = [Math.cos(a1) * r1, y1, Math.sin(a1) * r1];
        tri(p00, p10, p11, c0, c0, c0); tri(p00, p11, p01, c0, c0, c0);
      }
    }
    var nL = 7;
    for (var l = 0; l < nL; l++){
      var hy = h * lerp(0.18, 0.86, l / (nL - 1)), ang = l * 2.4 + R() * 0.8, L = lerp(1.05, 0.55, l / nL) * (0.85 + R() * 0.3);
      var ca = Math.cos(ang), sa = Math.sin(ang), n = 8, prev = null;
      var lc = R() > 0.5 ? [0.45, 0.6, 0.24] : [0.55, 0.66, 0.3], tipc = [0.72, 0.7, 0.38];
      for (var k = 0; k <= n; k++){
        var s = k / n, d = s * L * 0.85, vy = s * L * 0.55 - s * s * L * 0.75;
        var w = 0.055 * Math.sin(Math.min(1, s * 1.15) * Math.PI) * (1 - s * 0.3) + 0.004;
        var cx = ca * d, cz = sa * d;
        var pa = [cx - sa * w, hy + vy, cz + ca * w], pb = [cx + sa * w, hy + vy, cz - ca * w];
        var cc = [lerp(lc[0], tipc[0], s), lerp(lc[1], tipc[1], s), lerp(lc[2], tipc[2], s)];
        if (prev){ tri(prev[0], pa, pb, prev[2], cc, cc); tri(prev[0], pb, prev[1], prev[2], cc, prev[2]); }
        prev = [pa, pb, cc];
      }
    }
    var tc = [0.85, 0.72, 0.42];
    for (var q = 0; q < 5; q++){
      var ta = q / 5 * Math.PI * 2, tl = 0.28 + R() * 0.12;
      tri([0, h - 0.02, 0], [Math.cos(ta) * tl * 0.7, h + tl * 0.6, Math.sin(ta) * tl * 0.7], [Math.cos(ta + 0.25) * tl * 0.5, h + tl * 0.7, Math.sin(ta + 0.25) * tl * 0.5], tc, tc, tc);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    return g;
  }
  function swayMat(){
    var m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = function(sh){
      sh.uniforms.uTime = U.time;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        '#ifdef USE_INSTANCING',
        '  vec3 ip = instanceMatrix[3].xyz;',
        '#else',
        '  vec3 ip = vec3(0.0);',
        '#endif',
        '  float sw = sin(uTime*1.3 + ip.x*0.33 + ip.z*0.21) + 0.45*sin(uTime*2.4 + ip.z*0.6);',
        '  float hh = max(transformed.y, 0.0);',
        '  transformed.x += sw * 0.03 * hh * hh;',
        '  transformed.z += cos(uTime*1.05 + ip.x*0.27) * 0.018 * hh * hh;'
      ].join('\n'));
    };
    return m;
  }
  var R1 = rand(11);
  var pGeo = plantGeo(2.7, R1);
  var spots = [];
  function distSeg(px, pz, ax, az, bx, bz){
    var dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz));
    return Math.hypot(px - ax - dx * t, pz - az - dz * t);
  }
  for (var gx = -26; gx <= 26; gx += 0.95){
    for (var gz = -26; gz <= 26; gz += 0.72){
      var px = gx + (R1() - 0.5) * 0.3, pz = gz + (R1() - 0.5) * 0.25, rr = Math.hypot(px, pz);
      if (rr > 26 || rr < 0.75) continue;
      if (distSeg(px, pz, 0.35, 1.0, 3.6, 7.5) < 0.85) continue;   // pasillo por donde baja la cámara
      spots.push([px, pz, rr]);
    }
  }
  spots.sort(function(a, b){ return a[2] - b[2]; });
  var PLANT_T = [Math.min(spots.length, 520), Math.min(spots.length, 1200), spots.length];
  var plants = new THREE.InstancedMesh(pGeo, swayMat(), spots.length);
  spots.forEach(function(s, i){
    dummy.position.set(s[0], 0, s[1]); dummy.rotation.set(0, R1() * Math.PI * 2, 0); dummy.scale.setScalar(0.85 + R1() * 0.35);
    dummy.updateMatrix(); plants.setMatrixAt(i, dummy.matrix);
  });
  plants.count = PLANT_T[tier];
  field.add(plants);

  // la mata protagonista y su mazorca
  var hero0 = new THREE.Mesh(plantGeo(3.0, rand(3)), swayMat()); hero0.rotation.y = 2.2; field.add(hero0);
  var ear = new THREE.Group(); ear.position.set(0.1, 1.6, 0.02); ear.rotation.z = -0.32; ear.rotation.x = 0.12; field.add(ear);
  function cobR(y){ var t = clamp((y + 0.66) / 1.32); return 0.165 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(y) / 0.68, 4))) * lerp(1, 0.72, t); }
  var cobPts = []; for (var ci = 0; ci <= 24; ci++){ var cy = -0.68 + ci / 24 * 1.36; cobPts.push(new THREE.Vector2(cobR(cy), cy)); }
  var cob = new THREE.Mesh(new THREE.LatheGeometry(cobPts, 24), new THREE.MeshStandardMaterial({ color: 0xe9d9a6, roughness: 0.9 }));
  ear.add(cob);
  // granos
  var ROWS = 14, STEPS = 26, NK = ROWS * STEPS;
  var kGeo = new THREE.SphereGeometry(1, 8, 6);
  var kMat = new THREE.MeshStandardMaterial({ color: 0xf2c12e, roughness: 0.38, metalness: 0.02, emissive: 0x3a2200 });
  var kernels = new THREE.InstancedMesh(kGeo, kMat, NK);
  kernels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  kernels.frustumCulled = false;
  scene.add(kernels);
  ear.updateMatrixWorld(true);
  var KD = [], R2 = rand(23);
  for (var kr = 0; kr < ROWS; kr++){
    for (var ks = 0; ks < STEPS; ks++){
      var ky = -0.6 + ks / (STEPS - 1) * 1.18, ka = (kr + (ks % 2) * 0.5) / ROWS * Math.PI * 2, krr = cobR(ky) + 0.012;
      var lp = new THREE.Vector3(Math.sin(ka) * krr, ky, Math.cos(ka) * krr);
      dummy.position.copy(lp); dummy.lookAt(lp.x * 3, ky, lp.z * 3); dummy.updateMatrix();
      var wm = new THREE.Matrix4().multiplyMatrices(ear.matrixWorld, dummy.matrix);
      var P0 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), S0 = new THREE.Vector3();
      wm.decompose(P0, Q0, S0);
      var sc = lerp(1, 0.75, Math.pow(Math.abs(ky) / 0.6, 3));
      KD.push({ p0: P0, q0: Q0, s: new THREE.Vector3(0.042 * sc, 0.048 * sc, 0.03 * sc), d: R2() * 0.035, a: R2() * Math.PI * 2, r: R2(), r2: R2(),
                ax: new THREE.Vector3(R2() - 0.5, R2() - 0.5, R2() - 0.5).normalize(), sp: 2 + R2() * 5 });
    }
  }
  var spinQ = new THREE.Quaternion();
  // hojas de la mazorca (amero)
  var husks = [];
  for (var hi = 0; hi < 5; hi++){
    var th = hi / 5 * Math.PI * 2, tl = Math.PI * 2 / 5 * 1.3;
    var hg = new THREE.CylinderGeometry(0.2, 0.185, 1.5, 7, 8, true, th - tl / 2, tl);
    var hp = hg.attributes.position;
    for (var v = 0; v < hp.count; v++){
      var vy = hp.getY(v), f = vy > 0.25 ? lerp(1, 0.18, (vy - 0.25) / 0.5) : 1;
      hp.setX(v, hp.getX(v) * f); hp.setZ(v, hp.getZ(v) * f);
    }
    hg.translate(0, 0.75, 0); hg.computeVertexNormals();
    var piv = new THREE.Group(); piv.position.y = -0.7;
    var hm = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: hi % 2 ? 0xb7c98a : 0xa9be78, roughness: 0.85, side: THREE.DoubleSide }));
    piv.add(hm); ear.add(piv);
    husks.push({ g: piv, axis: new THREE.Vector3(Math.cos(th), 0, -Math.sin(th)), d: hi * 0.011, max: 2.0 + (hi % 3) * 0.2 });
  }

  // la nube de harina (va pegada a la cámara y tapa el corte entre el maizal y la cocina)
  var flour = new THREE.Group(); camera.add(flour); noDepth.push(flour);
  var FL = [], R3 = rand(41);
  for (var fi = 0; fi < 28; fi++){
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0xfff6e6, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }));
    sp.position.set((R3() - 0.5) * 2.6, (R3() - 0.5) * 1.8, -0.7 - R3() * 1.6);
    sp.userData = { s: 0.8 + R3() * 1.4, ph: R3() * 6, x: sp.position.x, y: sp.position.y };
    sp.renderOrder = 20; flour.add(sp); FL.push(sp);
  }

  /* ============ LA COCINA ============ */
  var table = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshStandardMaterial({ map: tex(woodTex('#7a4a2a', '60,30,12', 9), 7), roughness: 0.75 }));
  table.rotation.x = -Math.PI / 2; kitchen.add(table);

  function blob(w, d, op){
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: op, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
  }
  // tabla redonda de amasar
  var BOARD_TOP = 0.09;
  var board = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.32, 0.09, 64), [
    new THREE.MeshStandardMaterial({ color: 0xb98955, roughness: 0.7 }),
    new THREE.MeshStandardMaterial({ map: tex(woodTex('#b8814c', '90,48,18', 4, true)), roughness: 0.7 }),
    new THREE.MeshStandardMaterial({ color: 0xb98955 })
  ]);
  board.position.y = 0.045; kitchen.add(board);
  var bs = blob(3.4, 3.4, 0.5); bs.position.y = 0.002; kitchen.add(bs);
  var dust = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: softTex, color: 0xfff8ec, transparent: true, opacity: 0.32, depthWrite: false }));
  dust.rotation.x = -Math.PI / 2; dust.position.set(0.25, BOARD_TOP + 0.002, -0.1); kitchen.add(dust);

  // el rodillo
  var pin = new THREE.Group();
  var pinMat = new THREE.MeshStandardMaterial({ color: 0xd9b07a, roughness: 0.6 });
  var pinBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.75, 24), pinMat); pinBody.rotation.z = Math.PI / 2; pin.add(pinBody);
  [-1, 1].forEach(function(sgn){ var h = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.34, 12), new THREE.MeshStandardMaterial({ color: 0x9b6a3c, roughness: 0.6 })); h.rotation.z = Math.PI / 2; h.position.x = sgn * 1.04; pin.add(h); });
  pin.visible = false; kitchen.add(pin);

  /* ---- LA MASA: una sola geometría que pasa de bola a disco a empanada ---- */
  var DR = 0.5, RD = 0.95, HT = 0.035, RB = 0.075;
  function makeDough(seedOff){
    var g = new THREE.SphereGeometry(DR, 80, 44);
    var base = g.attributes.position.array.slice(), n = base.length / 3;
    var nz = new Float32Array(n), sp2 = new Float32Array(n);
    var groups = {}, dup = [];
    for (var i = 0; i < n; i++){
      var x = base[3 * i], y = base[3 * i + 1], z = base[3 * i + 2];
      nz[i] = noise3(x * 7 + seedOff, y * 7, z * 7);
      sp2[i] = noise3(x * 13 + 9 + seedOff, y * 13 + 3, z * 13 + 1);
      var k = Math.round(x * 1e4) + '|' + Math.round(y * 1e4) + '|' + Math.round(z * 1e4);
      (groups[k] = groups[k] || []).push(i);
    }
    for (var kk in groups) if (groups[kk].length > 1) dup.push(groups[kk]);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return { g: g, base: base, n: n, nz: nz, sp: sp2, dup: dup, key: '' };
  }
  var RAW = [0.86, 0.72, 0.46], GOLD = [0.86, 0.57, 0.2], DARK = [0.52, 0.27, 0.08];
  function deform(D, st){
    var key = [st.s, st.f, st.a, st.puff, st.c, st.k].map(function(v){ return v.toFixed(3); }).join(',');
    if (key === D.key) return; D.key = key;
    var P = D.g.attributes.position.array, Cc = D.g.attributes.color.array, B = D.base;
    var sx = lerp(1, RD / DR, st.f), sy = lerp(1, HT / DR, st.f), Th = st.a * Math.PI, L = Th * RB;
    for (var i = 0; i < D.n; i++){
      var nz = D.nz[i], lump = 1 + (nz - 0.5) * 0.1 * (1 - st.f);
      var x = B[3 * i] * lump * sx * st.s, y = B[3 * i + 1] * lump * sy * st.s, z = B[3 * i + 2] * lump * sx * st.s;
      var r = Math.hypot(x, z), e = sstep(RD * 0.8, RD * 0.99, r), folded = false;
      if (st.c > 0){
        var ang = Math.atan2(z, -Math.abs(x)), w = Math.sin(ang * 30);
        y = y * (1 - st.c * e * 0.35) + st.c * e * 0.022 * w;
        var o = 1 + st.c * e * 0.012 * (0.5 + 0.5 * w); x *= o; z *= o;
      }
      if (x > 0 && st.a > 0){
        var s = x, t = y, nx, ny;
        if (s <= L){ var ph = s / RB; nx = (RB - t) * Math.sin(ph); ny = RB - (RB - t) * Math.cos(ph); }
        else { nx = (RB - t) * Math.sin(Th) + (s - L) * Math.cos(Th); ny = RB - (RB - t) * Math.cos(Th) + (s - L) * Math.sin(Th); }
        x = nx; y = ny; folded = true;
        var rr = r / RD;
        if (st.puff > 0) y += st.puff * 0.15 * Math.max(0, 1 - rr * rr) * sstep(0, 0.32, s - L);
        var a4 = st.a * st.a * st.a * st.a;
        y -= sstep(RD * 0.72, RD * 0.98, r) * a4 * (2 * RB - 2 * HT);
      }
      P[3 * i] = x; P[3 * i + 1] = y; P[3 * i + 2] = z;
      var k = st.k * (0.8 + 0.4 * nz) + e * st.c * st.k * 0.25;
      var cr = lerp(RAW[0], GOLD[0], clamp(k)), cg = lerp(RAW[1], GOLD[1], clamp(k)), cb = lerp(RAW[2], GOLD[2], clamp(k));
      var spk = sstep(0.64, 0.82, D.sp[i]) * st.k * 0.45;
      Cc[3 * i] = lerp(cr, DARK[0], spk); Cc[3 * i + 1] = lerp(cg, DARK[1], spk); Cc[3 * i + 2] = lerp(cb, DARK[2], spk);
    }
    D.g.attributes.position.needsUpdate = true; D.g.attributes.color.needsUpdate = true;
    D.g.computeVertexNormals();
    var N = D.g.attributes.normal.array;
    for (var gI = 0; gI < D.dup.length; gI++){
      var grp = D.dup[gI], ax = 0, ay = 0, az = 0, j;
      for (j = 0; j < grp.length; j++){ ax += N[3 * grp[j]]; ay += N[3 * grp[j] + 1]; az += N[3 * grp[j] + 2]; }
      var l = Math.hypot(ax, ay, az) || 1;
      for (j = 0; j < grp.length; j++){ N[3 * grp[j]] = ax / l; N[3 * grp[j] + 1] = ay / l; N[3 * grp[j] + 2] = az / l; }
    }
    D.g.attributes.normal.needsUpdate = true;
    D.g.computeBoundingSphere();
  }
  var doughMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
  var DOUGH = makeDough(0);
  var dough = new THREE.Mesh(DOUGH.g, doughMat); dough.rotation.order = 'YXZ'; dough.frustumCulled = false; kitchen.add(dough);
  var dShadow = blob(2.2, 1.9, 0.5); kitchen.add(dShadow);
  var dState = { s: 0, f: 0, a: 0, puff: 0, c: 0, k: 0 };

  // relleno: papa y carne
  function fillMesh(geo, n, colors, rough){
    var m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: rough, vertexColors: false }), n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
    for (var i = 0; i < n; i++){ m.setColorAt(i, col.set(colors[i % colors.length])); }
    return m;
  }
  var R4 = rand(77), FILL = [];
  var papa = fillMesh(new THREE.BoxGeometry(0.085, 0.075, 0.08), 30, ['#f2d06a', '#eac65a', '#f7dc85'], 0.55);
  var carne = fillMesh(new THREE.DodecahedronGeometry(0.048, 0), 26, ['#7a3e1f', '#8f4a25', '#6a3418'], 0.7);
  var cil = fillMesh(new THREE.BoxGeometry(0.035, 0.008, 0.03), 14, ['#3f8a2f', '#5aa83c'], 0.6);
  [papa, carne, cil].forEach(function(m, mi){
    for (var i = 0; i < m.count; i++){
      var x, z; do { x = -0.12 - R4() * 0.62; z = (R4() - 0.5) * 1.3; } while (Math.hypot(x, z) > 0.74);
      var mound = 0.06 * (1 - Math.hypot(x + 0.42, z) / 0.75);
      FILL.push({ m: m, i: i, x: x, z: z, y: BOARD_TOP + 2 * HT + 0.035 + Math.max(0, mound) + mi * 0.01, d: R4() * 0.06, h: 1.3 + R4() * 0.8,
                  rx: R4() * 6, ry: R4() * 6, sp: 3 + R4() * 6 });
    }
    kitchen.add(m);
  });

  /* ---- LA PAILA ---- */
  var POT = new THREE.Vector3(4, 0, 0), OIL_Y = 0.6;
  var potPts = [[0, 0.16], [1.18, 0.16], [1.42, 0.28], [1.56, 0.6], [1.64, 0.86], [1.7, 0.89], [1.62, 0.92], [1.52, 0.86], [1.44, 0.6], [1.3, 0.3], [1.08, 0.22], [0, 0.22]]
    .map(function(p){ return new THREE.Vector2(p[0], p[1]); });
  var pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 72), new THREE.MeshStandardMaterial({ color: 0x35302e, roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide }));
  pot.position.copy(POT); kitchen.add(pot);
  [-1, 1].forEach(function(sgn){
    var hd = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.4, metalness: 0.6 }));
    hd.position.set(POT.x + sgn * 1.72, 0.74, 0); hd.rotation.set(0, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0); kitchen.add(hd);
  });
  var pS2 = blob(4.4, 4.4, 0.55); pS2.position.set(POT.x, 0.002, 0); kitchen.add(pS2);
  // fogón: llamas azules bajo la paila
  var flames = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.16, 6), new THREE.MeshBasicMaterial({ color: 0x5aa0ff, transparent: true, opacity: 0.85, fog: false }), 22);
  flames.instanceMatrix.setUsage(THREE.DynamicDrawUsage); flames.position.copy(POT); kitchen.add(flames);
  var oilMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uHeat: { value: 0 } }, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: [
      'uniform float uTime,uHeat; varying vec2 vUv;',
      'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
      'float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
      'void main(){',
      '  vec2 p=(vUv-0.5)*7.0; float r=length(vUv-0.5)*2.0;',
      '  float w=n(p+vec2(uTime*0.35,uTime*0.2))*0.6+n(p*2.3-uTime*0.6)*0.4;',
      '  vec3 deep=vec3(0.42,0.2,0.03), gold=vec3(0.98,0.68,0.2);',
      '  vec3 c=mix(deep,gold,0.3+0.45*w);',
      '  c+=pow(max(0.0,w-0.58),2.0)*3.0*vec3(1.0,0.92,0.7)*(0.6+uHeat);',
      '  c*=mix(0.62,1.05,1.0-r*r); c*=0.75+0.45*uHeat;',
      '  gl_FragColor=vec4(c,1.0);',
      '}'].join('\n')
  });
  var oil = new THREE.Mesh(new THREE.CircleGeometry(1.45, 64), oilMat);
  oil.rotation.x = -Math.PI / 2; oil.position.set(POT.x, OIL_Y, 0); kitchen.add(oil);
  // burbujas y salpicaduras
  var NB = 150, NB_T = [60, 110, 150];
  var bubMat = new THREE.MeshStandardMaterial({ color: 0xfff1c4, roughness: 0.12, metalness: 0.1, emissive: 0x6a4210, transparent: true, opacity: 0.9 });
  var bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), bubMat, NB);
  bubbles.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bubbles.frustumCulled = false; kitchen.add(bubbles);
  var R5 = rand(55), BD = [];
  for (var b = 0; b < NB; b++) BD.push({ a: R5() * Math.PI * 2, r: R5(), ph: R5(), sp: 0.6 + R5() * 1.4, s: 0.012 + R5() * 0.03 });
  var NS = 46, splash = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), bubMat, NS);
  splash.instanceMatrix.setUsage(THREE.DynamicDrawUsage); splash.frustumCulled = false; kitchen.add(splash);
  var SD = []; for (var sd = 0; sd < NS; sd++) SD.push({ a: R5() * Math.PI * 2, v: 0.4 + R5() * 0.9, h: 0.3 + R5() * 0.7, s: 0.012 + R5() * 0.02 });
  // vapor
  var steam = [];
  for (var st = 0; st < 16; st++){
    var sm = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0xfffaf0, transparent: true, opacity: 0, depthWrite: false }));
    sm.userData = { ph: R5(), x: (R5() - 0.5) * 0.7, z: (R5() - 0.5) * 0.5 }; kitchen.add(sm); steam.push(sm); noDepth.push(sm);
  }

  /* ---- EL PLATO: hoja de plátano, arepa con queso, otra empanada y ají ---- */
  var PLATE = new THREE.Vector3(-4.3, 0, 1.2);
  var leafG = new THREE.PlaneGeometry(4.9, 2.4, 30, 10);
  var lpA = leafG.attributes.position;
  for (var li = 0; li < lpA.count; li++){ var ly = lpA.getY(li) / 1.2; lpA.setZ(li, 0.07 * ly * ly + 0.03 * Math.sin(lpA.getX(li) * 2.2)); }
  leafG.computeVertexNormals();
  var leaf = new THREE.Mesh(leafG, new THREE.MeshStandardMaterial({ map: tex(leafTex()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45 }));
  leaf.rotation.set(-Math.PI / 2, 0, 0.18); leaf.position.set(PLATE.x, 0.012, PLATE.z); kitchen.add(leaf);
  var lsh = blob(5.2, 3.0, 0.35); lsh.position.set(PLATE.x, 0.003, PLATE.z); lsh.rotation.z = 0.18; kitchen.add(lsh);
  var arepa = new THREE.Group(); arepa.position.set(PLATE.x + 1.55, 0.06 + 0.07, PLATE.z + 0.5); arepa.scale.setScalar(1.15); arepa.rotation.set(0.04, 0.4, -0.03); kitchen.add(arepa);
  var aTop = new THREE.MeshStandardMaterial({ map: tex(arepaTex()), roughness: 0.75 });
  // la arepa va rellena: una entera y media partida, con la masa blanca, el queso y el bocadillo a la vista
  var cara = new THREE.MeshStandardMaterial({ map: tex(arepaCorteTex()), roughness: 0.85 });
  var entera = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28), aTop); entera.scale.set(1, 0.42, 1); entera.position.set(0.3, 0.15, -0.3); arepa.add(entera);
  var media = new THREE.Group(), mitad = new THREE.Group();
  mitad.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 36, 24, Math.PI, Math.PI), aTop));
  mitad.add(new THREE.Mesh(new THREE.CircleGeometry(0.497, 48), cara));
  mitad.scale.set(1, 0.5, 0.95); media.add(mitad); media.position.set(-0.12, 0.22, 0.42); media.rotation.set(-0.7, 0.2, 0, 'YXZ'); arepa.add(media);
  var aSh = blob(1.6, 1.6, 0.45); aSh.position.set(arepa.position.x, 0.06, arepa.position.z); kitchen.add(aSh);
  var POLLO = makeDough(5.3);
  deform(POLLO, { s: 1, f: 1, a: 1, puff: 1, c: 1, k: 0.92 });
  var pollo = new THREE.Mesh(POLLO.g, doughMat); pollo.position.set(PLATE.x - 1.15, 0.075, PLATE.z - 0.3); pollo.rotation.y = 2.75; pollo.scale.setScalar(0.88); kitchen.add(pollo);
  var poSh = blob(1.9, 1.6, 0.45); poSh.position.set(pollo.position.x - 0.35, 0.05, pollo.position.z); kitchen.add(poSh);
  var bowlPts = [[0, 0.01], [0.2, 0.01], [0.28, 0.06], [0.33, 0.2], [0.35, 0.22], [0.31, 0.22], [0.29, 0.2], [0.25, 0.08], [0.0, 0.06]].map(function(p){ return new THREE.Vector2(p[0], p[1]); });
  var bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 40), new THREE.MeshStandardMaterial({ color: 0xf3ede2, roughness: 0.3, side: THREE.DoubleSide }));
  bowl.position.set(PLATE.x - 1.4, 0, PLATE.z + 1.75); bowl.scale.setScalar(1.25); kitchen.add(bowl);
  var aji = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), new THREE.MeshStandardMaterial({ map: tex(ajiTex()), roughness: 0.3 }));
  aji.rotation.x = -Math.PI / 2; aji.scale.setScalar(1.25); aji.position.set(bowl.position.x, 0.21, bowl.position.z); kitchen.add(aji);
  var bSh = blob(1, 1, 0.4); bSh.position.set(bowl.position.x, 0.003, bowl.position.z); kitchen.add(bSh);

  /* ============ CÁMARA: puntos [u, posición, mirada] ============ */
  var FK = [
    [0.00, 0, 7.5, 15, 0, 4.2, -12],
    [0.07, 3.2, 6.2, 9.6, 0.05, 1.9, -1.5],
    [0.13, 2.3, 3.0, 4.3, 0.1, 1.62, 0],
    [0.20, 0.95, 1.85, 2.15, 0.12, 1.6, 0],
    [0.26, 0.55, 1.3, 1.8, 0.05, 2.25, 0],
    [0.32, 0.2, 1.55, 1.05, 0, 3.1, -0.5]
  ];
  var KK = [
    [0.32, 0, 4.4, 2.6, 0, 1.1, 0],
    [0.36, 1.3, 3.5, 3.1, 0, 0.85, 0],
    [0.41, 2.5, 2.0, 2.5, 0, 0.42, 0],
    [0.47, -0.7, 2.5, 2.9, 0, 0.12, 0],
    [0.53, -0.35, 3.3, 1.15, -0.3, 0.1, 0],
    [0.60, 1.0, 2.25, 1.95, -0.2, 0.14, 0],
    [0.665, 1.85, 1.05, 1.65, -0.25, 0.14, 0],
    [0.70, 2.5, 2.7, 3.1, 2.4, 0.6, 0],
    [0.745, 4.6, 2.75, 2.3, 4.0, 0.62, 0],
    [0.80, 5.1, 2.25, 1.9, 4.0, 0.62, 0],
    [0.855, 4.6, 1.9, 1.6, 3.95, 0.62, 0],
    [0.90, 0.6, 3.4, 4.4, -2.6, 0.55, 0.9],
    [0.95, -3.2, 3.0, 4.6, -4.0, 0.15, 1.2],
    [1.00, -3.7, 3.6, 5.2, -4.15, 0.1, 1.3]
  ];
  function cr(a, b, c, d, t){ return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); }
  function camAt(keys, u, off, outP, outT){
    var n = keys.length, i = 0;
    while (i < n - 2 && keys[i + 1][0] <= u) i++;
    var k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
    var t = easeIO(clamp((u - k1[0]) / (k2[0] - k1[0]))) * 0.35 + clamp((u - k1[0]) / (k2[0] - k1[0])) * 0.65;
    outP.set(cr(k0[1], k1[1], k2[1], k3[1], t), cr(k0[2], k1[2], k2[2], k3[2], t), cr(k0[3], k1[3], k2[3], k3[3], t)).add(off);
    outT.set(cr(k0[4], k1[4], k2[4], k3[4], t), cr(k0[5], k1[5], k2[5], k3[5], t), cr(k0[6], k1[6], k2[6], k3[6], t)).add(off);
  }
  var ZERO = new THREE.Vector3();

  /* ============ POSTPROCESADO (del motor): resplandor, foco, grano, viñeta ============ */
  var post = (function(){
    var tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    var VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
    var blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb*0.227; c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*0.316; c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*0.0703; gl_FragColor=vec4(c,1.0); }' });
    var comp = new THREE.ShaderMaterial({
      uniforms: { tS: { value: null }, tB: { value: null }, tD: { value: null }, uBloom: { value: 0.35 }, uGrain: { value: 0.03 }, uTime: U.time, uVig: { value: 0.42 },
                  uDof: { value: 0 }, uFocus: { value: 3 }, uNear: { value: 0.1 }, uFar: { value: 200 }, uRes: { value: new THREE.Vector2(1, 1) }, uWarm: { value: 0.5 } },
      vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: [
        'uniform sampler2D tS,tB,tD; uniform float uBloom,uGrain,uTime,uVig,uDof,uFocus,uNear,uFar,uWarm; uniform vec2 uRes; varying vec2 vUv;',
        'float unp(vec4 v){ return dot(v, (255.0/256.0)/vec4(16777216.0,65536.0,256.0,1.0)); }',
        'float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }',
        'void main(){',
        '  vec2 c=vUv-0.5; float r2=dot(c,c);',
        '  vec3 col=texture2D(tS,vUv).rgb; vec3 bl=texture2D(tB,vUv).rgb;',
        '  if(uDof>0.0){ float d=unp(texture2D(tD,vUv)); float dist=(uNear*uFar)/(uFar-(uFar-uNear)*d);',
        '    float coc=smoothstep(uFocus*1.15+0.4,uFocus*2.2+2.5,dist)*uDof; col=mix(col,bl,coc); }',
        '  float lum=dot(bl,vec3(0.3,0.59,0.11)); col+=bl*smoothstep(0.62,1.0,lum)*uBloom;',
        '  col=mix(col,col*vec3(1.06,1.0,0.9),uWarm);',
        '  col*=1.0-uVig*r2*1.6;',
        '  col+=(hs(vUv*uRes+fract(uTime)*61.0)-0.5)*uGrain;',
        '  gl_FragColor=vec4(col,1.0);',
        '}'].join('\n') });
    var qs = new THREE.Scene(), qc = new THREE.Camera(), qm = new THREE.Mesh(tri, blur); qm.frustumCulled = false; qs.add(qm);
    var depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    var rtS = null, rtA = null, rtB = null, rtD = null;
    function pass(mat, target){ qm.material = mat; renderer.setRenderTarget(target); renderer.render(qs, qc); }
    return {
      comp: comp,
      forget: function(){ rtS = rtA = rtB = rtD = null; },
      size: function(w, h, pr){
        var W = Math.max(2, Math.floor(w * pr)), H = Math.max(2, Math.floor(h * pr));
        [rtS, rtA, rtB, rtD].forEach(function(r){ if (r) r.dispose(); });
        if (gl2 && THREE.WebGLMultisampleRenderTarget){ rtS = new THREE.WebGLMultisampleRenderTarget(W, H); rtS.samples = 4; }
        else rtS = new THREE.WebGLRenderTarget(W, H);
        rtS.texture.minFilter = rtS.texture.magFilter = THREE.LinearFilter;
        var w4 = Math.max(2, W >> 2), h4 = Math.max(2, H >> 2);
        rtA = new THREE.WebGLRenderTarget(w4, h4, { depthBuffer: false }); rtB = new THREE.WebGLRenderTarget(w4, h4, { depthBuffer: false });
        rtD = new THREE.WebGLRenderTarget(Math.max(2, W >> 1), Math.max(2, H >> 1), { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        comp.uniforms.uRes.value.set(W, H);
      },
      render: function(sc, cam, dof){
        if (!rtS) resize();
        renderer.setRenderTarget(rtS); renderer.render(sc, cam);
        var w4 = rtA.width, h4 = rtA.height;
        blur.uniforms.t.value = rtS.texture; blur.uniforms.d.value.set(1 / w4, 0); pass(blur, rtA);
        blur.uniforms.t.value = rtA.texture; blur.uniforms.d.value.set(0, 1 / h4); pass(blur, rtB);
        blur.uniforms.t.value = rtB.texture; blur.uniforms.d.value.set(2 / w4, 0); pass(blur, rtA);
        blur.uniforms.t.value = rtA.texture; blur.uniforms.d.value.set(0, 2 / h4); pass(blur, rtB);
        if (dof > 0){
          var b0 = sc.background, f0 = sc.fog; sc.background = null; sc.fog = null; sc.overrideMaterial = depthMat;
          var vis = noDepth.map(function(o){ var v = o.visible; o.visible = false; return v; });
          renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(rtD); renderer.render(sc, cam);
          sc.overrideMaterial = null; sc.background = b0; sc.fog = f0; noDepth.forEach(function(o, i){ o.visible = vis[i]; }); renderer.setClearColor(0x000000, 1);
          comp.uniforms.tD.value = rtD.texture; comp.uniforms.uNear.value = cam.near; comp.uniforms.uFar.value = cam.far;
        }
        comp.uniforms.uDof.value = dof;
        comp.uniforms.tS.value = rtS.texture; comp.uniforms.tB.value = rtB.texture;
        pass(comp, null);
      }
    };
  })();

  /* ---- calidad adaptativa ---- */
  var PR_TIER = [1, 1.5, 2], aspect = 1, kR = 1, baseFov = 45;
  function applyTier(){ plants.count = PLANT_T[tier]; resize(); }
  var acc = 0, accN = 0, warm = 0, skipFrame = false;
  document.addEventListener('visibilitychange', function(){ skipFrame = true; });
  function watchFps(dt){
    if (Q.forced || tier === 0 || SNAP) return;
    if (skipFrame){ skipFrame = false; return; }
    warm += dt; if (warm < 1.5) return;
    acc += dt; accN++;
    if (acc >= 2.5){ if (acc / accN > 0.03){ tier--; warm = 0; applyTier(); } acc = 0; accN = 0; }
  }
  function resize(){
    var w = window.innerWidth, h = window.innerHeight;
    var pr = Math.min(window.devicePixelRatio || 1, PR_TIER[tier], w < 900 ? 1.5 : 2);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    if (tier > 0) post.size(w, h, pr);
    aspect = w / h; camera.aspect = aspect;
    kR = clamp((aspect - 0.46) / (1.6 - 0.46));
    baseFov = lerp(62, 40, kR);
    camera.fov = baseFov; camera.updateProjectionMatrix();
  }
  resize(); window.addEventListener('resize', resize);

  /* ---- color de fondo de la cocina por tramo ---- */
  var KBG = [[0.32, '#f6e8cf'], [0.38, '#ecd3a9'], [0.6, '#dcb886'], [0.69, '#6a4024'], [0.76, '#2a170c'], [0.86, '#36200f'], [0.94, '#b97c3f'], [1, '#c98f4f']]
    .map(function(s){ return [s[0], new THREE.Color(s[1])]; });
  function kitchenBg(u, out){
    if (u <= KBG[0][0]) return out.copy(KBG[0][1]);
    for (var i = 0; i < KBG.length - 1; i++){ if (u <= KBG[i + 1][0]) return out.copy(KBG[i][1]).lerp(KBG[i + 1][1], sstep(KBG[i][0], KBG[i + 1][0], u)); }
    return out.copy(KBG[KBG.length - 1][1]);
  }
  var FIELD_BG = new THREE.Color(0xffd49a);

  var t = 0, last = performance.now(), tx = 0, ty = 0, camP = new THREE.Vector3(), camT = new THREE.Vector3();
  var vel = 0, uPrev = 0;
  setLoad(0.9);

  function frame(now){
    var rawDt = (now - last) / 1000, dt = Math.min(0.05, rawDt); last = now;
    var hr = hero.getBoundingClientRect();
    if (hr.bottom < 0 || hr.top > window.innerHeight || lost) return;
    if (!shown){ shown = true; html.classList.add('gl-on'); finishLoader(); }
    if (!reduce) t += dt;
    U.time.value = t;
    var u = S.u;
    vel += (((u - uPrev) / Math.max(dt, 0.001)) - vel) * 0.1; uPrev = u;
    tx += (S.mx - tx) * 0.05; ty += (S.my - ty) * 0.05;
    var ptx = reduce ? 0 : tx, pty = reduce ? 0 : ty;
    var inK = u >= 0.32;
    field.visible = !inK; kitchen.visible = inK;

    /* ---- cámara ---- */
    if (inK) camAt(KK, u, K, camP, camT); else camAt(FK, u, ZERO, camP, camT);
    tmp.copy(camP).sub(camT).multiplyScalar(lerp(1.32, 1, kR)); camP.copy(camT).add(tmp);   // en vertical la cámara se aleja un poco
    camera.position.copy(camP); camera.position.x += ptx * 0.22; camera.position.y -= pty * 0.14;
    if (CAM){ camera.position.set(CAM[0], CAM[1], CAM[2]); camT.set(CAM[3], CAM[4], CAM[5]); if (CAM[6]) baseFov = CAM[6]; }
    camera.lookAt(camT);
    camera.fov = baseFov + (reduce ? 0 : Math.min(Math.abs(vel) * 9, 6)); camera.updateProjectionMatrix();
    var focusD = camera.position.distanceTo(camT);

    /* ---- luz, fondo y niebla ---- */
    if (!inK){
      bg.copy(FIELD_BG); scene.fog.color.copy(bg); scene.fog.near = 8; scene.fog.far = 52;
      sky.position.copy(camera.position);
      hemi.color.set(0xffe2b0); hemi.groundColor.set(0x4a5a2a); hemi.intensity = 0.72;
      sun.intensity = 1.3; fill.intensity = 0.35; key.intensity = 0; rim.intensity = 0; fire.intensity = 0;
    } else {
      kitchenBg(u, bg); scene.fog.color.copy(bg);
      var dark = bell(0.68, 0.79, 0.9, u);
      scene.fog.near = lerp(7, 4, dark); scene.fog.far = lerp(24, 14, dark);
      hemi.color.set(0xffe8c8); hemi.groundColor.set(0x3a2414); hemi.intensity = lerp(0.42, 0.26, dark);
      sun.intensity = 0; fill.intensity = lerp(0.18, 0.08, dark); key.intensity = lerp(0.82, 0.42, dark); rim.intensity = lerp(0.4, 0.7, dark);
    }

    /* ---- la mazorca se deshoja ---- */
    if (!inK){
      for (var h = 0; h < husks.length; h++){
        var hk = husks[h], pa = sstep(0.115 + hk.d, 0.195 + hk.d, u) * hk.max;
        hk.g.quaternion.setFromAxisAngle(hk.axis, pa + (reduce ? 0 : Math.sin(t * 1.3 + h) * 0.03));
      }
    }

    /* ---- granos: de la mazorca al remolino, y del remolino a la bola de masa ---- */
    if (u < 0.43){
      for (var i = 0; i < NK; i++){
        var kd = KD[i];
        if (!inK){
          var q = sstep(0.195 + kd.d, 0.285 + kd.d, u);
          if (q <= 0){ dummy.position.copy(kd.p0); dummy.quaternion.copy(kd.q0); dummy.scale.copy(kd.s); }
          else {
            var ang = kd.a + q * 5.5 + t * 0.9 * q, rad = lerp(0.2, 0.45 + kd.r * 1.25, easeIO(q)), hy = 1.6 + q * (0.5 + kd.r2 * 2.4);
            tmp.set(Math.sin(ang) * rad, hy, Math.cos(ang) * rad);
            dummy.position.copy(kd.p0).lerp(tmp, sstep(0, 0.4, q));
            spinQ.setFromAxisAngle(kd.ax, q * kd.sp + t * kd.sp * 0.4 * q);
            dummy.quaternion.copy(kd.q0).multiply(spinQ); dummy.scale.copy(kd.s);
          }
        } else {
          var q2 = sstep(0.322 + kd.d * 1.1, 0.392 + kd.d * 1.1, u);
          var a2 = kd.a + q2 * 7 + t * 0.6, r2 = lerp(0.9 + kd.r * 1.5, 0.04, q2), y2 = lerp(2.4 + kd.r2 * 2.2, 0.5, q2 * q2);
          dummy.position.set(K.x + Math.sin(a2) * r2, y2, K.z + Math.cos(a2) * r2);
          spinQ.setFromAxisAngle(kd.ax, t * kd.sp * 0.5 + q2 * 3); dummy.quaternion.copy(spinQ);
          dummy.scale.copy(kd.s).multiplyScalar(1 - sstep(0.78, 1, q2));
        }
        dummy.updateMatrix(); kernels.setMatrixAt(i, dummy.matrix);
      }
      kernels.instanceMatrix.needsUpdate = true; kernels.visible = true;
    } else kernels.visible = false;

    /* ---- harina: tapa el corte ---- */
    var fk = bell(0.292, 0.32, 0.352, u);
    flour.visible = fk > 0.001;
    if (flour.visible){
      for (var f = 0; f < FL.length; f++){
        var sp = FL[f], ud = sp.userData;
        sp.material.opacity = clamp(fk * 1.25);
        sp.scale.setScalar(ud.s * lerp(0.4, 1.6, fk) + Math.sin(t + ud.ph) * 0.05);
        sp.position.x = ud.x * lerp(1.6, 0.8, fk); sp.position.y = ud.y * lerp(1.6, 0.8, fk) + Math.sin(t * 0.7 + ud.ph) * 0.03;
      }
    }

    if (inK){
      /* ---- la masa ---- */
      dState.s = Math.max(0.0001, sstep(0.335, 0.41, u));
      dState.f = sstep(0.425, 0.495, u);
      dState.a = sstep(0.58, 0.63, u);
      dState.puff = sstep(0.6, 0.645, u);
      dState.c = sstep(0.635, 0.672, u);
      dState.k = sstep(0.745, 0.85, u);
      deform(DOUGH, dState);
      var halfH = lerp(DR * dState.s, HT, dState.f);
      var bx = 0, by = BOARD_TOP + halfH, bz = 0, ry = 0, rx = 0;
      var qT = sstep(0.672, 0.73, u), qF = sstep(0.785, 0.818, u), qE = sstep(0.862, 0.932, u);
      if (qT > 0){
        var et = easeIO(qT);
        bx = lerp(0, POT.x, et); by = lerp(by, OIL_Y + 0.045, et) + Math.sin(qT * Math.PI) * 1.05; ry = qT * 1.4;
      }
      var inOil = qT >= 1 && qE <= 0;
      if (inOil && !reduce) by += Math.sin(t * 3.1) * 0.008;
      if (qF > 0 && qE <= 0){ rx = qF * Math.PI * 2; by += Math.sin(qF * Math.PI) * 0.38; }
      if (qE > 0){
        var ee = easeIO(qE);
        bx = lerp(POT.x, PLATE.x + 0.35, ee); bz = lerp(0, PLATE.z + 0.05, ee);
        by = lerp(OIL_Y + 0.045, 0.075, ee) + Math.sin(qE * Math.PI) * 1.4; ry = 1.4 + ee * 0.75; rx = Math.PI * 2;
      }
      dough.position.set(bx, by, bz); dough.rotation.set(rx, ry, 0);
      dough.visible = u >= 0.333;
      var onBoard = qT < 0.25, onPlate = qE > 0.8;
      dShadow.visible = dough.visible && (onBoard || onPlate);
      dShadow.position.set(bx - 0.2 * (dState.a), onBoard ? BOARD_TOP + 0.003 : 0.06, bz);
      dShadow.scale.setScalar(lerp(0.55, 1, dState.f) * (onPlate ? 0.95 : 1) * dState.s);
      dShadow.material.opacity = 0.5 * (onBoard ? 1 - sstep(0.672, 0.7, u) : sstep(0.9, 0.932, u));

      /* ---- el rodillo ---- */
      var pinOn = bell(0.418, 0.44, 0.505, u);
      pin.visible = pinOn > 0.001 && !reduce;
      if (pin.visible){
        var qp = sstep(0.435, 0.49, u), pz = 0.8 * Math.cos(qp * Math.PI * 2.5);
        pin.position.set(0, BOARD_TOP + 2 * halfH + 0.075 + (1 - pinOn) * 1.2, pz);
        pinBody.rotation.x = -pz / 0.075;
      }

      /* ---- el relleno ---- */
      var fillOn = u > 0.495 && u < 0.64;
      papa.visible = carne.visible = cil.visible = fillOn;
      if (fillOn){
        var hide = 1 - sstep(0.59, 0.625, u);
        for (var fi2 = 0; fi2 < FILL.length; fi2++){
          var fd = FILL[fi2], qf2 = sstep(0.5 + fd.d, 0.545 + fd.d, u);
          dummy.position.set(fd.x, lerp(fd.y + fd.h, fd.y, bounce(qf2)), fd.z);
          dummy.rotation.set(fd.rx + (1 - qf2) * fd.sp, fd.ry + (1 - qf2) * fd.sp * 0.6, 0);
          dummy.scale.setScalar((qf2 > 0 ? 1 : 0) * hide);
          dummy.updateMatrix(); fd.m.setMatrixAt(fd.i, dummy.matrix);
        }
        papa.instanceMatrix.needsUpdate = carne.instanceMatrix.needsUpdate = cil.instanceMatrix.needsUpdate = true;
      }

      /* ---- la paila ---- */
      var heat = sstep(0.69, 0.735, u) * (1 - sstep(0.88, 0.93, u));
      oilMat.uniforms.uHeat.value = heat;
      fire.intensity = heat * 1.8;
      var fry = sstep(0.73, 0.75, u) * (1 - sstep(0.86, 0.885, u));
      var nb = NB_T[tier];
      bubbles.count = nb;
      bubbles.visible = fry > 0.001;
      if (bubbles.visible){
        for (var bi = 0; bi < nb; bi++){
          var bd = BD[bi], life = (t * bd.sp + bd.ph) % 1;
          var br = lerp(0.55, 1.35, bd.r), ba = bd.a + t * 0.05;
          dummy.position.set(POT.x + Math.cos(ba) * br, OIL_Y + 0.004 + life * 0.012, Math.sin(ba) * br * 0.95);
          dummy.scale.setScalar(bd.s * Math.sin(life * Math.PI) * fry * (1 + bell(0.78, 0.8, 0.83, u)));
          dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); bubbles.setMatrixAt(bi, dummy.matrix);
        }
        bubbles.instanceMatrix.needsUpdate = true;
      }
      var qs2 = sstep(0.726, 0.77, u);
      splash.visible = qs2 > 0 && qs2 < 1 && !reduce;
      if (splash.visible){
        for (var si = 0; si < NS; si++){
          var sd2 = SD[si], dd = qs2 * sd2.v;
          dummy.position.set(POT.x + Math.cos(sd2.a) * (0.45 + dd), OIL_Y + Math.sin(qs2 * Math.PI) * sd2.h, Math.sin(sd2.a) * (0.4 + dd));
          dummy.scale.setScalar(sd2.s * (1 - qs2)); dummy.updateMatrix(); splash.setMatrixAt(si, dummy.matrix);
        }
        splash.instanceMatrix.needsUpdate = true;
      }
      var fl = sstep(0.68, 0.72, u) * (1 - sstep(0.88, 0.92, u));
      flames.visible = fl > 0.01;
      if (flames.visible){
        for (var fj = 0; fj < 22; fj++){
          var fa = fj / 22 * Math.PI * 2;
          dummy.position.set(Math.cos(fa) * 0.75, 0.08, Math.sin(fa) * 0.75);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, fl * (0.8 + 0.35 * Math.sin(t * 17 + fj * 2.1)), 1);
          dummy.updateMatrix(); flames.setMatrixAt(fj, dummy.matrix);
        }
        flames.instanceMatrix.needsUpdate = true;
      }
      /* ---- vapor: sobre la paila y luego sobre el plato ---- */
      var stP = fry * 0.7, stL = sstep(0.925, 0.96, u);
      for (var sv = 0; sv < steam.length; sv++){
        var sm2 = steam[sv], su = sm2.userData, lf = (t * 0.22 + su.ph) % 1;
        var onL = sv % 2 === 0, k2 = onL ? stL : stP;
        var cx = onL ? (sv % 4 === 0 ? bx : arepa.position.x) : POT.x, cz = onL ? (sv % 4 === 0 ? bz : arepa.position.z) : 0;
        sm2.position.set(cx + su.x + Math.sin(t * 0.8 + su.ph * 6) * 0.15, (onL ? 0.25 : OIL_Y + 0.15) + lf * 1.3, cz + su.z);
        sm2.scale.setScalar(0.35 + lf * 0.9);
        sm2.material.opacity = Math.sin(lf * Math.PI) * 0.22 * k2;
        sm2.visible = k2 > 0.01 && !reduce;
      }
    }

    /* ---- render ---- */
    if (tier === 0){ renderer.setRenderTarget(null); renderer.render(scene, camera); }
    else {
      var cu = post.comp.uniforms, darkK = inK ? bell(0.68, 0.79, 0.9, u) : 0;
      cu.uBloom.value = 0.2 + darkK * 0.4 + (inK ? 0 : 0.12);
      cu.uVig.value = 0.38 + darkK * 0.25;
      cu.uGrain.value = 0.028;
      cu.uFocus.value = focusD;
      cu.uWarm.value = inK ? 0.35 : 0.5;
      var dofAmt = tier === 2 ? (inK ? 0.9 : sstep(0.1, 0.18, u) * 0.8) : 0;
      post.render(scene, camera, dofAmt);
    }
    watchFps(rawDt);
  }
  tickers.push(frame);
  window.__viaje = { scene: scene, camera: camera, tier: function(){ return tier; } };
}

/* ============================================================
   INTERFAZ: capítulos, barra, título, cierre
   ============================================================ */
(function(){
  var CH = [
    [0,    'El maizal',  'Todo empieza con maíz amarillo, del bueno.'],
    [0.12, 'La mazorca', 'Se deshoja y se desgrana a mano.'],
    [0.32, 'La masa',    'Grano molido y amasado hasta que quede suavecito.'],
    [0.5,  'El relleno', 'Papa amarilla y carne guisada. Se dobla y se cierra el borde.'],
    [0.68, 'La paila',   'Aceite bien caliente. Se fríe al momento de tu pedido.'],
    [0.88, 'A tu mano',  'Doradita, crocante y calientica. Con ají, mejor.']
  ];
  var title = $('#v-title'), hint = $('#v-hint'), cap = $('#cap'), capN = $('#cap-n'), capT = $('#cap-t'), capS = $('#cap-s');
  var fillEl = $('#bar-fill'), idx = $('#bar-idx'), fin = $('#v-final'), harina = $('#harina'), line = $('#bar-line');
  var cur = -1, tm = 0, swapping = false, lastU = -1;
  if (line){
    CH.forEach(function(c, i){
      var b = document.createElement('button'); b.type = 'button'; b.className = 'bar-tick'; b.style.left = (unmap(c[0]) * 100).toFixed(2) + '%';
      b.setAttribute('aria-label', 'Ir a: ' + c[1]); b.title = c[1];
      b.addEventListener('click', function(){ scrollToY(hero.offsetTop + (i ? unmap(c[0]) + 0.012 : 0) * heroMax); });
      line.appendChild(b);
    });
  }
  document.addEventListener('keydown', function(e){
    var y = window.scrollY - hero.offsetTop;
    if (y < 0 || y > heroMax || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var k = clamp(cur + (e.key === 'ArrowRight' ? 1 : -1), 0, CH.length - 1);
    scrollToY(hero.offsetTop + (k ? unmap(CH[k][0]) + 0.012 : 0) * heroMax);
  });
  $$('[data-skip]').forEach(function(a){
    a.addEventListener('click', function(e){
      var el = document.querySelector(a.getAttribute('href')); if (!el) return;
      e.preventDefault(); scrollToY(el.getBoundingClientRect().top + window.scrollY, 1.8);
      if (window.SAB) window.SAB.track('viaje_saltar', { u: +S.u.toFixed(2) });
    });
  });
  var tracked = {};
  tickers.push(function(){
    var u = S.u, p = S.pS;
    if (Math.abs(u - lastU) < 0.00004 && cur !== -1) return;
    lastU = u;
    if (title) title.style.opacity = (1 - sstep(0.012, 0.05, u)).toFixed(3);
    if (title) title.style.transform = 'translate3d(0,' + (-sstep(0, 0.06, u) * 60).toFixed(1) + 'px,0)';
    if (hint) hint.style.opacity = (1 - sstep(0.004, 0.03, p)).toFixed(3);
    if (fillEl) fillEl.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (harina) harina.style.opacity = bell(0.296, 0.32, 0.346, u).toFixed(3);
    if (fin){ var fo = sstep(0.955, 0.985, u); fin.style.opacity = fo.toFixed(3); fin.style.pointerEvents = fo > 0.5 ? 'auto' : 'none'; fin.style.transform = 'translate3d(0,' + ((1 - fo) * 24).toFixed(1) + 'px,0)'; }
    var a = 0; for (var i = 0; i < CH.length; i++){ if (u >= CH[i][0]) a = i; }
    var want = u > 0.045 && u < 0.95;
    [0.25, 0.5, 0.75, 0.98].forEach(function(m){ if (u >= m && !tracked[m]){ tracked[m] = 1; if (window.SAB) window.SAB.track('viaje_progreso', { hasta: Math.round(m * 100) }); } });
    if (a !== cur){
      cur = a; swapping = true; if (cap) cap.classList.remove('on'); clearTimeout(tm);
      tm = setTimeout(function(){
        capN.textContent = ('0' + (cur + 1)).slice(-2); capT.textContent = CH[cur][1]; capS.textContent = CH[cur][2];
        if (idx) idx.textContent = ('0' + (cur + 1)).slice(-2) + ' / 0' + CH.length;
        swapping = false; lastU = -1;
      }, 220);
    }
    if (!swapping && cap) cap.classList.toggle('on', want);
  });
})();

/* ---------- arranque ---------- */
var fontsReady = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(function(r){ setTimeout(r, 2000); })]) : Promise.resolve();
fontsReady.then(function(){ setLoad(0.45); });
if (/[?&]nogl/.test(QS)) glOff();
else loadScript(LIBS.three).then(function(){ setLoad(0.6); try { initScene(); } catch (e) { console.error(e); glOff(); } }, glOff);

(function loop(now){ for (var i = 0; i < tickers.length; i++){ try { tickers[i](now); } catch (e) { console.error(e); } } requestAnimationFrame(loop); })(performance.now());
})();
