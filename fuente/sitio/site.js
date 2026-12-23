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
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var money = function(n){ return '$' + Math.round(n).toLocaleString('es-CO'); };
var KEY = 'sab_pedido_v1';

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
  a.addEventListener('click', function(){ track('whatsapp_click', { origen: a.getAttribute('data-origen') || 'boton' }); });
});
$$('a[href^="tel:"]').forEach(function(a){ a.addEventListener('click', function(){ track('llamada_click'); }); });

/* ---------- carrito ---------- */
var P = C.productos || {};
var cart = {};
try { cart = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cart = {}; }
Object.keys(cart).forEach(function(k){ if (!P[k] || !(cart[k] > 0)) delete cart[k]; });
function save(){ try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
function count(){ var n = 0; for (var k in cart) n += cart[k]; return n; }
function total(){ var s = 0; for (var k in cart) s += cart[k] * P[k].precio; return s; }
var drawer = $('#drawer'), list = $('#cart-list'), tot = $('#cart-total'), lastFocus = null;
function toast(t){
  var el = $('#toast'); if (!el) return;
  el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(function(){ el.classList.remove('on'); }, 1600);
}
function paint(){
  var n = count();
  $$('.cart-n').forEach(function(b){ b.textContent = n; b.classList.toggle('has', n > 0); });
  if (!list) return;
  list.innerHTML = '';
  if (!n){
    list.innerHTML = '<div class="empty">Tu pedido está vacío.<br><a href="' + C.raiz + '#menu">Mira el menú</a> y agrega unas sabrositas.</div>';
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
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeCart(); });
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
    a.href = waUrl(hola('Quiero pedir ' + q + ' x ' + P[id].nombre + ' (' + money(q * P[id].precio) + ').\n\nMi nombre: \nDirección / barrio: \nPago: ' + (C.pagos || 'efectivo o transferencia')));
    a.target = '_blank'; a.rel = 'noopener';
    track('whatsapp_click', { origen: 'pedir_ya', producto: id });
  });
});
var co = $('#checkout');
if (co) co.addEventListener('click', function(e){
  if (!count()){ e.preventDefault(); toast('Agrega al menos un producto'); return; }
  var lines = Object.keys(cart).map(function(id){ return '• ' + cart[id] + ' x ' + P[id].nombre + ' — ' + money(cart[id] * P[id].precio); }).join('\n');
  co.href = waUrl(hola('Quiero hacer este pedido:\n\n' + lines + '\n\nTotal: ' + money(total()) + '\n\nMi nombre: \nDirección / barrio: \nPago: ' + (C.pagos || 'efectivo o transferencia')));
  co.target = '_blank'; co.rel = 'noopener';
  track('whatsapp_click', { origen: 'carrito', valor: total(), unidades: count() });
  track('pedido_enviado', { valor: total(), unidades: count() });
});
/* ---------- los dibujos se abren: al entrar en pantalla, al pasar el ratón y al tocarlos ---------- */
$$('[data-abre]').forEach(function(b){
  var fijo = function(v){ b.classList.toggle('abierta', v); b.setAttribute('aria-pressed', v ? 'true' : 'false'); };
  b.addEventListener('click', function(){ var v = !b.classList.contains('abierta'); fijo(v); track('ver_relleno'); });
  if (reduce || !('IntersectionObserver' in window)){ fijo(true); return; }
  var io = new IntersectionObserver(function(es){
    if (!es[0].isIntersecting) return;
    io.disconnect(); setTimeout(function(){ fijo(true); }, b.classList.contains('hero-pieza') ? 1100 : 250);
  }, { threshold: 0.6 });
  io.observe(b);
});
paint();
window.addEventListener('storage', function(e){ if (e.key === KEY){ try { cart = JSON.parse(e.newValue || '{}') || {}; } catch (er) {} paint(); } });

/* ---------- formulario de pedidos grandes: arma el mensaje de WhatsApp ---------- */
var fg = $('#form-grande');
if (fg) fg.addEventListener('submit', function(e){
  e.preventDefault();
  var d = new FormData(fg);
  var txt = hola('Quiero cotizar un pedido grande.\n\nNombre: ' + (d.get('nombre') || '') + '\nFecha: ' + (d.get('fecha') || '') + '\nCantidad aproximada: ' + (d.get('cantidad') || ''));
  track('whatsapp_click', { origen: 'form_pedido_grande' });
  track('formulario_enviado', { tipo: 'pedido_grande' });
  window.open(waUrl(txt), '_blank', 'noopener');
});

/* ---------- navegación ---------- */
var nav = $('#nav'), burger = $('#burger'), links = $('#nav-links'), mbar = $('#mbar');
var viajeEl = $('#viaje');
function onScroll(){
  var y = window.scrollY;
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
window.SAB = { track: track, add: add, open: openCart };
})();
