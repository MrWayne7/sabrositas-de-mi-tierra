/* ============================================================
   Sabrositas De Mi Tierra — interacción común a todas las páginas
   Carrito (sigue contigo entre páginas), WhatsApp con mensaje según
   la página, analítica con eventos de conversión, menú, scroll suave.
   ============================================================ */
(function(){
'use strict';
var C = window.SAB_CFG || {};
var html = document.documentElement;
html.classList.add('js');
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('mov');
var money = function(n){ return '$' + Math.round(n).toLocaleString('es-CO'); };
var KEY = 'sab_pedido_v1', ULT = 'sab_ultimo_v1', DAT = 'sab_datos_v1';
function leer(k){ try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
function guardar(k, v){ try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) {} }

/* ---------- analítica ---------- */
var queue = [];
function track(name, params){
  params = params || {};
  params.pagina = C.pagina;
  try {
    if (window.gtag) window.gtag('event', name, params);
    if (window.clarity) window.clarity('event', name);
  } catch (e) {}
  queue.push([name, params]);
}
function loadAnalytics(){
  var A = C.analitica || {};
  if (A.ga4){
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + A.ga4; document.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', A.ga4);
  }
  if (A.clarity){
    (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,'clarity','script',A.clarity);
  }
  queue.forEach(function(q){ try { if (window.gtag) window.gtag('event', q[0], q[1]); } catch (e) {} });
}
(function(){
  var A = C.analitica || {};
  if (!A.ga4 && !A.clarity) return;
  var ok = null; try { ok = localStorage.getItem('sab_cookies'); } catch (e) {}
  if (ok === 'si'){ loadAnalytics(); return; }
  if (ok === 'no') return;
  var b = $('#cookies'); if (!b) return;
  b.hidden = false;
  $('#ck-si').addEventListener('click', function(){ try { localStorage.setItem('sab_cookies', 'si'); } catch (e) {} b.hidden = true; loadAnalytics(); });
  $('#ck-no').addEventListener('click', function(){ try { localStorage.setItem('sab_cookies', 'no'); } catch (e) {} b.hidden = true; });
})();

/* ---------- WhatsApp ---------- */
function waUrl(text){
  var n = (C.whatsapp || '').replace(/\D/g, '');
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
}
function hola(extra){
  return '¡Hola ' + C.negocio + '! 🥟 Vengo de la página ' + (C.paginaNombre || 'web') + '.' + (extra ? ' ' + extra : '');
}
$$('[data-wa]').forEach(function(a){
  var msg = a.getAttribute('data-wa') || '';
  a.href = waUrl(hola(msg));
  a.target = '_blank'; a.rel = 'noopener';
  a.addEventListener('click', function(e){
    // si ya armó un pedido, el botón lo abre en vez de mandar un mensaje vacío
    if (/^Quiero (hacer un pedido|un domicilio|pedir)/.test(msg) && drawer && count()){ e.preventDefault(); openCart(); return; }
    track('whatsapp_click', { origen: a.getAttribute('data-origen') || 'boton' }); });
});
$$('a[href^="tel:"]').forEach(function(a){ a.addEventListener('click', function(){ track('llamada_click'); }); });

$$('[data-mapa]').forEach(function(a){ a.addEventListener('click', function(){ track('como_llegar', { origen: a.getAttribute('data-mapa') }); }); });

/* ---------- abierto o cerrado, con la hora de Bogotá (UTC-5 todo el año) ---------- */
function estado(ahora){
  var H = C.horario || [], cerradas = C.cerradas || []; if (!H.length) return null;
  var D = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], N = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  var b = new Date((ahora || Date.now()) - 5 * 3600e3), min = b.getUTCHours() * 60 + b.getUTCMinutes();
  var aMin = function(t){ t = t.split(':'); return t[0] * 60 + +t[1]; };
  var h12 = function(t){ t = t.split(':'); return (t[0] % 12 || 12) + ':' + t[1] + (t[0] < 12 ? ' a.m.' : ' p.m.'); };
  for (var i = 0; i < 15; i++){
    var d = new Date(b.getTime() + i * 864e5), dia = d.getUTCDay();
    if (cerradas.indexOf(d.toISOString().slice(0, 10)) >= 0) continue;
    for (var j = 0; j < H.length; j++){
      if (H[j].dias.indexOf(D[dia]) < 0) continue;
      if (!i && min >= aMin(H[j].abre) && min < aMin(H[j].cierra)) return { abierto: true, texto: 'Abierto hasta las ' + h12(H[j].cierra) };
      if (i || min < aMin(H[j].abre)) return { abierto: false, texto: 'Abrimos ' + (i === 0 ? 'hoy' : i === 1 ? 'mañana' : i < 7 ? 'el ' + N[dia] : 'el ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1)) + ' a las ' + h12(H[j].abre) };
    }
  }
  return null;
}
function pintaEstado(){
  var s = estado(); if (!s) return;
  $$('[data-estado]').forEach(function(el){
    el.hidden = false; el.classList.toggle('abierto', s.abierto);
    el.textContent = s.texto + (!s.abierto && el.closest('.drawer') ? ' Deja tu pedido y te respondemos al abrir.' : '');
  });
}
pintaEstado(); setInterval(pintaEstado, 60000);

/* ---------- carrito ---------- */
var P = C.productos || {};
var cart = {};
try { cart = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cart = {}; }
Object.keys(cart).forEach(function(k){ if (!P[k] || !(cart[k] > 0)) delete cart[k]; });
function save(){ try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
function count(){ var n = 0; for (var k in cart) n += cart[k]; return n; }
function total(){ var s = 0; for (var k in cart) s += cart[k] * P[k].precio; return s; }
function ultimo(){
  var u = leer(ULT), o = {}, hay = false;
  for (var k in (u || {})) if (P[k] && u[k] > 0){ o[k] = Math.min(99, u[k]); hay = true; }
  return hay ? o : null;
}
function repetir(){ var u = ultimo(); if (!u) return; cart = u; save(); paint(); openCart(); track('repetir_pedido'); }
var datos = $('#cart-datos');
var drawer = $('#drawer'), list = $('#cart-list'), tot = $('#cart-total'), lastFocus = null;
function toast(t){
  var el = $('#toast'); if (!el) return;
  el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(function(){ el.classList.remove('on'); }, 1600);
}
function paint(){
  var n = count();
  $$('.cart-n').forEach(function(b){ b.textContent = n; b.classList.toggle('has', n > 0); if (b.parentNode.hasAttribute('data-open-cart')) b.parentNode.setAttribute('aria-label', 'Ver mi pedido: ' + n); });
  $$('.mver').forEach(function(b){ b.hidden = !n; });
  var mw = $('#mbar .btn-wa[data-wa]'), mt = $('#mbar-total'); if (mw) mw.hidden = n > 0; if (mt) mt.textContent = money(total());
  var ult = ultimo(), rep = $('#repetir'); if (rep) rep.hidden = !ult || n > 0;
  if (!list) return;
  if (datos) datos.hidden = !n;
  list.innerHTML = '';
  if (!n){
    list.innerHTML = '<div class="empty">Tu pedido está vacío.<br><a href="' + C.raiz + '#menu">Mira el menú</a> y agrega unas sabrositas.</div>';
    if (ult){
      var r = document.createElement('button'); r.type = 'button'; r.className = 'btn btn-ghost'; r.textContent = 'Repetir mi último pedido';
      r.addEventListener('click', repetir); list.appendChild(r);
    }
  }
  Object.keys(cart).forEach(function(id){
    var p = P[id], row = document.createElement('div'); row.className = 'it';
    row.innerHTML = '<img src="' + p.img + '" alt="" width="56" height="56" loading="lazy">' +
      '<div><b>' + p.nombre + '</b><span>' + money(p.precio) + ' c/u</span></div>' +
      '<div class="qty"><button type="button" aria-label="Quitar uno">−</button><output>' + cart[id] + '</output><button type="button" aria-label="Agregar uno">+</button></div>';
    var bs = row.querySelectorAll('button');
    bs[0].addEventListener('click', function(){ set(id, cart[id] - 1); });
    bs[1].addEventListener('click', function(){ set(id, cart[id] + 1); });
    list.appendChild(row);
  });
  if (tot) tot.textContent = money(total());
  var mn = $('#cart-min'); if (mn) mn.hidden = !n || n >= C.minDomicilio;
}
function set(id, q){ if (q <= 0) delete cart[id]; else cart[id] = Math.min(99, q); save(); paint(); }
function add(id, q){
  if (!P[id]) return;
  set(id, (cart[id] || 0) + (q || 1));
  track('agregar_al_pedido', { producto: id, cantidad: q || 1 });
  toast('Agregada a tu pedido ✓');
}
function openCart(){
  if (!drawer) return;
  lastFocus = document.activeElement;
  drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
  if (window.__lenis) window.__lenis.stop();
  setTimeout(function(){ var x = $('.x', drawer); if (x) x.focus(); }, 50);
  track('ver_pedido');
}
function closeCart(){
  if (!drawer || !drawer.classList.contains('open')) return;
  drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
  if (window.__lenis) window.__lenis.start();
  if (lastFocus) lastFocus.focus();
}
$$('[data-open-cart]').forEach(function(b){ b.addEventListener('click', openCart); });
$$('[data-close-cart]').forEach(function(b){ b.addEventListener('click', closeCart); });
document.addEventListener('keydown', function(e){ 
  if (!drawer || !drawer.classList.contains('open')) return;
  if (e.key === 'Escape') return closeCart();
  if (e.key !== 'Tab') return;
  var f = $$('button,a[href],input', drawer).filter(function(x){ return x.offsetParent !== null; }), a = document.activeElement;
  if (e.shiftKey && a === f[0]){ e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && a === f[f.length - 1]){ e.preventDefault(); f[0].focus(); }
});
$$('[data-add]').forEach(function(b){
  b.addEventListener('click', function(){
    var q = 1, src = b.getAttribute('data-qty-from');
    if (src){ var o = $(src); if (o) q = parseInt(o.value || o.textContent, 10) || 1; }
    add(b.getAttribute('data-add'), q);
    var lbl = b.querySelector('span');
    if (lbl){ var t0 = lbl.textContent; b.classList.add('ok'); lbl.textContent = '¡Agregada!'; setTimeout(function(){ b.classList.remove('ok'); lbl.textContent = t0; }, 1200); }
  });
});
// selector de cantidad en la página de producto
$$('[data-qty]').forEach(function(box){
  var out = $('output', box), bs = $$('button', box);
  bs[0].addEventListener('click', function(){ out.value = out.textContent = Math.max(1, (parseInt(out.textContent, 10) || 1) - 1); });
  bs[1].addEventListener('click', function(){ out.value = out.textContent = Math.min(99, (parseInt(out.textContent, 10) || 1) + 1); });
});
// pedir ya un solo producto
$$('[data-wa-now]').forEach(function(a){
  a.addEventListener('click', function(e){
    var id = a.getAttribute('data-wa-now'), o = $(a.getAttribute('data-qty-from')), q = o ? parseInt(o.textContent, 10) || 1 : 1;
    a.href = waUrl(hola('Quiero pedir ' + q + ' x ' + P[id].nombre + ' (' + money(q * P[id].precio) + ').\n\nMi nombre: \n' + (q < C.minDomicilio ? 'Lo recojo en el local a las: ' : 'Dirección / barrio: ') + '\nPago: ' + (C.pagos || 'efectivo o transferencia')));
    a.target = '_blank'; a.rel = 'noopener';
    track('whatsapp_click', { origen: 'pedir_ya', producto: id });
  });
});
// surtidos con un toque
$$('[data-pack]').forEach(function(b){
  b.addEventListener('click', function(){
    var p = JSON.parse(b.getAttribute('data-pack')), n = 0;
    for (var k in p) if (P[k]){ cart[k] = Math.min(99, (cart[k] || 0) + p[k]); n += p[k]; }
    save(); paint(); track('agregar_surtido', { cantidad: n }); openCart();
  });
});
if ($('#repetir')) $('#repetir').addEventListener('click', repetir);
// datos de entrega: van en el mensaje; solo se guardan aquí si la persona lo pide
function campo(n){ var v = datos ? new FormData(datos).get(n) : ''; return String(v || '').replace(/\s+/g, ' ').trim(); }
function recuerda(){ guardar(DAT, campo('recordar') ? { nombre: campo('nombre'), direccion: campo('direccion'), pago: campo('pago') } : null); }
if (datos){
  var g = leer(DAT);
  if (g){
    datos.elements.nombre.value = g.nombre || ''; datos.elements.direccion.value = g.direccion || ''; datos.elements.recordar.checked = true;
    $$('[name=pago]', datos).forEach(function(r){ r.checked = r.value === g.pago; });
  }
  datos.addEventListener('change', recuerda);
  datos.addEventListener('submit', function(e){ e.preventDefault(); if (co) co.click(); });
}
var co = $('#checkout');
if (co) co.addEventListener('click', function(e){
  if (!count()){ e.preventDefault(); toast('Agrega al menos un producto'); return; }
  var pocas = count() < C.minDomicilio;
  if (pocas && campo('direccion')){ e.preventDefault(); toast('A domicilio son mínimo ' + C.minDomicilio); datos.elements.direccion.focus(); return; }
  var lines = Object.keys(cart).map(function(id){ return '• ' + cart[id] + ' x ' + P[id].nombre + ' — ' + money(cart[id] * P[id].precio); }).join('\n');
  co.href = waUrl(hola('Quiero hacer este pedido:\n\n' + lines + '\n\nTotal: ' + money(total()) + (pocas ? '' : ' (sin domicilio)') + '\n\nMi nombre: ' + campo('nombre') + '\n' + (pocas ? 'Lo recojo en el local' : 'Dirección / barrio: ' + campo('direccion')) + '\nPago: ' + (campo('pago') || C.pagos || 'efectivo o transferencia') + (campo('nota') ? '\nNota: ' + campo('nota') : '')));
  guardar(ULT, cart); recuerda();
  co.target = '_blank'; co.rel = 'noopener';
  track('whatsapp_click', { origen: 'carrito', valor: total(), unidades: count() });
  track('pedido_enviado', { valor: total(), unidades: count(), con_direccion: !!campo('direccion') });
});
/* ---------- los dibujos se abren: al entrar en pantalla, al pasar el ratón y al tocarlos ---------- */
$$('[data-abre]').forEach(function(b){
  var fijo = function(v){ b.classList.toggle('abierta', v); b.setAttribute('aria-pressed', v ? 'true' : 'false'); };
  b.addEventListener('click', function(){ var v = !b.classList.contains('abierta'); fijo(v); track('ver_relleno'); });
  if (b.closest('.menu-grid') && $('[data-sabores]')) return;   // en la portada se abren más abajo, al ritmo del scroll
  if (reduce || !('IntersectionObserver' in window)){ fijo(true); return; }
  var io = new IntersectionObserver(function(es){
    if (!es[0].isIntersecting) return;
    io.disconnect(); setTimeout(function(){ fijo(true); }, b.classList.contains('hero-pieza') ? 1100 : 250);
  }, { threshold: 0.6 });
  io.observe(b);
});
$$('[data-reservar]').forEach(function(a){ a.addEventListener('click', function(){ track('clic_reservar', { origen: a.getAttribute('data-reservar') }); }); });
paint();
window.addEventListener('storage', function(e){ if (e.key === KEY){ try { cart = JSON.parse(e.newValue || '{}') || {}; } catch (er) {} paint(); } });

/* ---------- cuántas empanadas por persona ---------- */
var calc = $('#calc');
if (calc){
  var ids = calc.getAttribute('data-ids').split(','), pr = +calc.getAttribute('data-precio');
  var cuenta = function(){
    var g = Math.max(1, Math.min(70, parseInt(calc.elements.personas.value, 10) || 1)), n = g * calc.elements.por.value;
    return Math.ceil(n / ids.length);
  };
  var pintaCalc = function(){
    var c = cuenta(), n = c * ids.length;
    $('#calc-n').textContent = n + ' unidades';
    $('#calc-d').textContent = c + ' de cada sabor, ' + money(n * pr) + ' sin domicilio';
  };
  calc.addEventListener('input', pintaCalc);
  calc.addEventListener('submit', function(e){
    e.preventDefault();
    var c = cuenta(); ids.forEach(function(k){ cart[k] = Math.min(99, c); });
    save(); paint(); track('calculadora', { unidades: c * ids.length }); openCart();
  });
  pintaCalc();
}

/* ---------- compartir ---------- */
$$('[data-compartir]').forEach(function(b){
  b.addEventListener('click', function(){
    var t = 'Mira las empanadas y arepas de ' + C.negocio + ', en Villa del Prado', u = location.origin + '/';
    track('compartir');
    if (navigator.share) navigator.share({ title: C.negocio, text: t, url: u }).catch(function(){});
    else window.open('https://wa.me/?text=' + encodeURIComponent(t + ' ' + u), '_blank', 'noopener');
  });
});

/* ---------- navegación ---------- */
var nav = $('#nav'), burger = $('#burger'), links = $('#nav-links'), mbar = $('#mbar');
var viajeEl = $('#viaje');
var yAntes = 0, vistos = {};
function onScroll(){
  var y = window.scrollY;
  // el encabezado se esconde al bajar y vuelve al subir
  if (nav && !viajeEl && Math.abs(y - yAntes) > 6){ nav.classList.toggle('arriba', y > yAntes && y > 420 && !html.classList.contains('menu-open')); yAntes = y; }
  var pr = (y + innerHeight) / html.scrollHeight;
  [50, 90].forEach(function(n){ if (y > 60 && pr * 100 >= n && !vistos[n]){ vistos[n] = 1; track('scroll_' + n); } });
  var vEnd = viajeEl ? viajeEl.offsetTop + viajeEl.offsetHeight - window.innerHeight : 0;
  if (nav) nav.classList.toggle('solid', (viajeEl ? y > vEnd : y > 30) && !html.classList.contains('menu-open'));
  if (mbar) mbar.classList.toggle('show', viajeEl ? y > vEnd + 40 : y > 280);
}
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
if (burger) burger.addEventListener('click', function(){
  var open = !links.classList.contains('open');
  links.classList.toggle('open', open); burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  html.classList.toggle('menu-open', open); html.style.overflow = open ? 'hidden' : '';
  if (open && nav) nav.classList.remove('solid'); else onScroll();
});
if (links) $$('a', links).forEach(function(a){ a.addEventListener('click', function(){ if (links.classList.contains('open')) burger.click(); }); });

if (nav) nav.addEventListener('focusin', function(){ nav.classList.remove('arriba'); });

/* ---------- movimiento atado al scroll: el plato gira, cada sabor se abre y la banda del viaje se agranda ---------- */
(function(){
  if (reduce) return;
  var plato = $('.plato'), sab = $('[data-sabores]'), banda = $('[data-banda]');
  if (!plato && !sab && !banda) return;
  var arts = sab ? $$('[data-sabor]', sab) : [], vh = 0, topS = 0, topB = 0, altoS = 0, pedido = 0, giro = 0;
  var lim = function(n){ return n < 0 ? 0 : n > 1 ? 1 : n; };
  if (sab) sab.classList.add('viva');
  if (banda) banda.classList.add('viva');
  function pon(el, k, v){ v = v.toFixed(3); if (el['_' + k] !== v){ el['_' + k] = v; el.style.setProperty(k, v); } }
  function mide(){
    vh = arts[0] ? arts[0].offsetHeight : innerHeight;
    if (sab){ topS = sab.getBoundingClientRect().top + scrollY; altoS = arts[1] ? parseFloat(getComputedStyle(arts[1]).marginTop) : 0; }
    if (banda) topB = banda.getBoundingClientRect().top + scrollY;
    pide();
  }
  function pinta(){
    pedido = 0; var y = scrollY;
    if (plato && giro && y < innerHeight * 1.2) plato.style.setProperty('--g', (y * .045).toFixed(2) + 'deg');
    arts.forEach(function(a, i){
      var t = topS + i * (vh + altoS) - y;                         // 0 = el aviso llena la pantalla
      pon(a, '--p', lim((vh * .3 - t) / (vh * .62)));
      if (arts[i + 1]) pon(a, '--q', lim((-t - altoS) / vh));      // cuánto lo tapa el siguiente
    });
    if (banda) pon(banda, '--p', lim((innerHeight - (topB - y)) / (innerHeight * .95)));
  }
  function pide(){ if (!pedido) pedido = requestAnimationFrame(pinta); }
  addEventListener('scroll', pide, { passive: true }); addEventListener('resize', mide); addEventListener('load', mide);
  if ('ResizeObserver' in window) new ResizeObserver(mide).observe(document.body);
  mide();
  if (plato) addEventListener('load', function(){                  // después de cargar, para no competir con la foto principal
    plato.onload = function(){ (plato.decode ? plato.decode() : Promise.resolve()).then(function(){ plato.hidden = false; giro = 1; pinta(); requestAnimationFrame(function(){ requestAnimationFrame(function(){ plato.classList.add('gira'); }); }); }).catch(function(){}); };
    plato.src = plato.getAttribute(innerWidth * Math.min(devicePixelRatio, 2) > 900 ? 'data-src' : 'data-chica');
  });
})();
addEventListener('error', function(e){ if (e.filename && e.filename.indexOf(location.host) > 0) track('error_js'); });

/* ---------- entrada orquestada del héroe ---------- */
function ready(){ requestAnimationFrame(function(){ html.classList.add('loaded'); }); }
if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(function(r){ setTimeout(r, 900); })]).then(ready); else ready();

/* ---------- scroll con inercia (ratón/trackpad) ---------- */
if (!window.VIAJE_LIBS && !reduce && matchMedia('(hover:hover) and (pointer:fine)').matches && C.lenis){
  var s = document.createElement('script'); s.src = C.lenis; s.async = true;
  s.onload = function(){
    if (!window.Lenis) return;
    var l = new window.Lenis({ lerp: 0.1, smoothWheel: true }); window.__lenis = l;
    (function raf(t){ l.raf(t); requestAnimationFrame(raf); })(performance.now());
    $$('a[href^="#"]').forEach(function(a){ a.addEventListener('click', function(e){ var h = a.getAttribute('href'); if (h.length < 2) return; var el = $(h); if (!el) return; e.preventDefault(); l.scrollTo(el, { offset: -80, duration: 1.3 }); }); });
  };
  document.head.appendChild(s);
}

$$('[data-year]').forEach(function(e){ e.textContent = new Date().getFullYear(); });
window.SAB = { track: track, add: add, open: openCart, waUrl: waUrl, hola: hola, money: money, productos: P, carrito: function(){ return cart; },
  cerrarPedido: function(){ guardar(ULT, cart); cart = {}; save(); paint(); } };
})();
