/* Reservar un pedido: día, hora y modalidad. Si el servidor guarda reservas, queda con código y estado;
   si no, o si falla, la misma reserva se manda por WhatsApp y aquí no se guarda nada. */
(function(){
'use strict';
var S = window.SAB, R = window.SAB_RES, f = document.getElementById('reserva'); if (!S || !f) return;
var $ = function(i){ return document.getElementById(i); }, P = S.productos, E = f.elements;
var DS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
var MS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
var MODO = { recoger: 'En el local', domicilio: 'A domicilio', evento: 'Para un evento' };
var min = function(h){ h = h.split(':'); return h[0] * 60 + +h[1]; }, dos = function(n){ return (n < 10 ? '0' : '') + n; };
var h12 = function(h){ h = h.split(':'); return (h[0] % 12 || 12) + ':' + h[1] + (h[0] < 12 ? ' a.m.' : ' p.m.'); };
var bogota = function(){ return new Date(Date.now() - 5 * 3600e3); }, iso = function(d){ return d.toISOString().slice(0, 10); };
var fecha = function(d){ return new Date(d + 'T12:00:00Z'); };
var largo = function(d){ var x = fecha(d); return DL[x.getUTCDay()] + ' ' + x.getUTCDate() + ' de ' + MS[x.getUTCMonth()]; };
var val = function(n){ var e = E[n]; return String((e && e.value) || '').replace(/\s+/g, ' ').trim(); };
var activo = false, tocado = false;

/* ---------- días y horas ---------- */
function horas(modo, dia){
  var m = R.modos[modo], out = [], a = bogota(), hoy = iso(a), ya = a.getUTCHours() * 60 + a.getUTCMinutes();
  for (var t = min(m.desde); t <= min(m.hasta); t += R.cada_min) if (dia !== hoy || t > ya) out.push(dos(Math.floor(t / 60)) + ':' + dos(t % 60));
  return out;
}
function dias(modo){
  var out = [], a = bogota();
  for (var i = 0; i <= R.dias; i++){
    var d = new Date(a.getTime() + i * 864e5), s = iso(d);
    if (R.dias_semana.indexOf(d.getUTCDay()) >= 0 && R.cerradas.indexOf(s) < 0 && horas(modo, s).length) out.push(s);
  }
  return out;
}
function opcion(caja, nombre, valor, marcado){
  var l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
  l.className = 'op'; i.type = 'radio'; i.name = nombre; i.value = valor; i.checked = marcado; l.appendChild(i); l.appendChild(s); caja.appendChild(l); return s;
}
function pintaDias(){
  var antes = val('dia'), c = $('r-dias'), L = dias(val('modo')), hoy = iso(bogota()); c.textContent = '';
  if (L.indexOf(antes) < 0) antes = L[0];
  L.forEach(function(d){
    var x = fecha(d), s = opcion(c, 'dia', d, d === antes), b = document.createElement('b');
    b.textContent = x.getUTCDate();
    s.appendChild(document.createTextNode(d === hoy ? 'hoy' : DS[x.getUTCDay()])); s.appendChild(b); s.appendChild(document.createTextNode(MS[x.getUTCMonth()].slice(0, 3)));
    s.previousSibling.setAttribute('aria-label', largo(d));
  });
  pintaHoras();
}
function pintaHoras(){
  var antes = val('hora'), c = $('r-horas'), L = horas(val('modo'), val('dia')); c.textContent = '';
  L.forEach(function(h, i){ var s = opcion(c, 'hora', h, h === antes); s.textContent = h12(h); s.parentNode.style.animationDelay = Math.min(i, 12) * 18 + 'ms'; });
}

/* ---------- cantidades y comanda ---------- */
var cajas = Array.prototype.slice.call(f.querySelectorAll('[data-id]'));
function items(){ var o = {}; cajas.forEach(function(c){ var n = Math.max(0, Math.floor(+c.value || 0)); if (n) o[c.getAttribute('data-id')] = n; }); return o; }
function cuenta(it){ var u = 0, t = 0; for (var k in it){ u += it[k]; t += it[k] * P[k].precio; } return { unidades: u, total: t }; }
function linea(a, b){ var l = document.createElement('li'), x = document.createElement('span'), y = document.createElement('span'); x.textContent = a; y.textContent = b; l.appendChild(x); l.appendChild(y); return l; }
function comanda(it, dia, hora, modo){
  var u = $('c-items'), n = cuenta(it); u.textContent = '';
  for (var k in it) u.appendChild(linea(it[k] + ' x ' + P[k].nombre, S.money(it[k] * P[k].precio)));
  if (!n.unidades) u.appendChild(linea('Todavía no hay nada', ''));
  $('c-total').textContent = S.money(n.total);
  $('c-cuando').textContent = (dia ? largo(dia).replace(/^./, function(x){ return x.toUpperCase(); }) : '') + (hora ? ', ' + h12(hora) : '') + ', ' + MODO[modo].toLowerCase();
}
function pinta(){ comanda(items(), val('dia'), val('hora'), val('modo')); }
function direccion(){ var v = val('modo') !== 'recoger'; $('r-dir').classList.toggle('ver', v); }

f.addEventListener('click', function(e){
  var b = e.target.closest('[data-r],[data-surtido]'); if (!b) return;
  if (b.hasAttribute('data-r')){ var c = b.parentNode.querySelector('input'); c.value = Math.max(0, Math.min(R.max_unidades, (Math.floor(+c.value) || 0) + +b.getAttribute('data-r'))); }
  else cajas.forEach(function(c){ c.value = b.getAttribute('data-surtido'); });
  $('r-error').textContent = ''; pinta();
});
f.addEventListener('focusin', function(){ if (!tocado){ tocado = true; S.track('form_inicio', { tipo: 'reserva' }); } });
f.addEventListener('input', function(e){ e.target.removeAttribute('aria-invalid'); $('r-error').textContent = ''; pinta(); });
f.addEventListener('change', function(e){
  if (e.target.name === 'modo'){ direccion(); pintaDias(); }
  if (e.target.name === 'dia') pintaHoras();
  pinta();
});

/* ---------- enviar ---------- */
function revisa(){
  var n = cuenta(items()), tel = val('telefono').replace(/\D/g, '');
  if (!n.unidades) return ['Agrega al menos una empanada o arepa.', cajas[0]];
  if (val('modo') !== 'recoger' && n.unidades < R.min_domicilio) return ['A domicilio son mínimo ' + R.min_domicilio + ', entre empanadas y arepas. Agrega ' + (R.min_domicilio - n.unidades) + ' más o recógelas en el local.', cajas[0]];
  if (n.unidades > R.max_unidades) return ['Para más de ' + R.max_unidades + ' unidades, escríbenos por WhatsApp.', cajas[0]];
  if (!val('hora')) return ['Escoge la hora.', $('r-horas').querySelector('input')];
  if (horas(val('modo'), val('dia')).indexOf(val('hora')) < 0){ pintaDias(); return ['Esa hora ya pasó. Escoge otra.', $('r-horas').querySelector('input')]; }
  if (val('nombre').length < 2) return ['Escribe tu nombre.', E.nombre];
  if (tel.length < 10 || tel.length > 15) return ['Revisa tu número de WhatsApp.', E.telefono];
  if (val('modo') !== 'recoger' && val('direccion').length < 6) return ['Escribe la dirección de entrega.', E.direccion];
  if (!E.acepta.checked) return ['Marca la autorización para usar tus datos.', E.acepta];
  return null;
}
function mensaje(r){
  var l = Object.keys(r.items).map(function(k){ return '• ' + r.items[k] + ' x ' + P[k].nombre; }).join('\n');
  return S.hola('Quiero reservar un pedido' + (r.codigo ? ' (código ' + r.codigo + ')' : '') + ':\n\n' + l + '\n\nPara el ' + largo(r.dia) + ' a las ' + h12(r.hora) + '\n' + MODO[r.modo] + (r.direccion ? ': ' + r.direccion : '') +
    '\nTotal: ' + S.money(r.total) + (r.modo === 'recoger' ? '' : ' (sin domicilio)') + (r.nombre ? '\n\nA nombre de: ' + r.nombre : '') + (r.nota ? '\nNota: ' + r.nota : ''));
}
function boton(clase, texto, href, alClic){
  var a = document.createElement(href ? 'a' : 'button'); a.className = clase; a.textContent = texto;
  if (href){ a.href = href; if (/^https/.test(href)){ a.target = '_blank'; a.rel = 'noopener'; } } else a.type = 'button';
  if (alClic) a.addEventListener('click', alClic); $('c-acc').appendChild(a); return a;
}
var ESTADO = {
  solicitada: ['Solicitada', 'Ya quedó guardada. Mándala también por WhatsApp para que la veamos enseguida. Queda firme cuando te respondamos.'],
  confirmada: ['Confirmada', 'Te esperamos. Si cambias de planes, avísanos por WhatsApp.'],
  rechazada: ['No alcanzamos', 'No podemos tener tu pedido a esa hora. Escríbenos y buscamos otra.'],
  entregada: ['Entregada', 'Gracias por pedirnos. ¡Buen provecho!'],
  whatsapp: ['Falta enviarla', 'Toca el botón y envía el mensaje. Sin ese mensaje no nos llega la reserva.']
};
function muestra(r){
  var e = ESTADO[r.estado];
  comanda(r.items, r.dia, r.hora, r.modo);
  $('c-est').textContent = e[0] + (r.codigo ? ' (' + r.codigo + ')' : ''); $('c-nota').textContent = e[1] + (r.modo === 'recoger' || r.estado === 'entregada' ? '' : ' El total no incluye el domicilio.');
  $('c-acc').textContent = ''; $('c-acc').hidden = false;
  boton('btn btn-wa', r.estado === 'solicitada' || r.estado === 'whatsapp' ? 'Enviar por WhatsApp' : 'Escribir por WhatsApp', S.waUrl(r.estado === 'solicitada' || r.estado === 'whatsapp' ? mensaje(r) : S.hola('Tengo la reserva ' + r.codigo + '. ')), function(){ S.track('whatsapp_click', { origen: 'reserva' }); });
  if (r.estado === 'whatsapp') boton('btn btn-ghost', 'Cambiar algo', '', function(){ document.body.classList.remove('lista'); $('c-acc').hidden = true; $('c-est').textContent = 'Tu reserva'; $('c-nota').textContent = 'Te confirmamos el total y el pago por WhatsApp.'; });
  else boton('btn btn-ghost', 'Hacer otra reserva', '', function(){ history.replaceState(null, '', location.pathname); location.reload(); });
  var ya = document.body.classList.contains('lista'); document.body.classList.add('lista');
  if (!ya){ var y = document.querySelector('.r-sec').getBoundingClientRect().top + scrollY - 90; if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y); $('comanda').focus({ preventScroll: true }); }
}
f.addEventListener('submit', function(e){
  e.preventDefault();
  var mal = revisa();
  if (mal){ $('r-error').textContent = mal[0]; if (mal[1]){ mal[1].setAttribute('aria-invalid', 'true'); mal[1].focus(); } S.track('form_error', { tipo: 'reserva' }); return; }
  var it = items(), n = cuenta(it), b = $('r-enviar');
  var r = { modo: val('modo'), dia: val('dia'), hora: val('hora'), nombre: val('nombre'), telefono: val('telefono'), direccion: val('modo') === 'recoger' ? '' : val('direccion'), nota: val('nota'), items: it, total: n.total, unidades: n.unidades, estado: 'whatsapp' };
  var fin = function(){ b.disabled = false; muestra(r); S.track('form_envio', { tipo: 'reserva', modo: r.modo, unidades: r.unidades, guardada: !!r.codigo }); };
  if (!activo) return fin();
  b.disabled = true;
  fetch('/api/reservas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ modo: r.modo, dia: r.dia, hora: r.hora, nombre: r.nombre, telefono: r.telefono, direccion: r.direccion, nota: r.nota, items: it, acepta: E.acepta.checked, pagina: E.pagina.value }) })
    .then(function(x){ return x.json().then(function(d){ return { s: x.status, d: d }; }); })
    .then(function(x){
      if (x.s === 201){ r.codigo = x.d.codigo; r.estado = 'solicitada'; history.replaceState(null, '', '#r=' + x.d.token); S.cerrarPedido(); return fin(); }
      if (x.s === 400){ b.disabled = false; $('r-error').textContent = x.d.error; return; }
      fin();
    }).catch(fin);
});

/* ---------- arranque ---------- */
var c = S.carrito(); cajas.forEach(function(x){ var n = c[x.getAttribute('data-id')]; if (n) x.value = n; });
if (location.hash === '#evento') f.querySelector('[value=evento]').checked = true;
direccion(); pintaDias(); pinta();
fetch('/api/reservas').then(function(x){ return x.json(); }).then(function(d){ activo = d.activo === true; }).catch(function(){});
var tk = /^#r=([A-Z2-9]{26})$/.exec(location.hash);
if (tk){
  var trae = function(){ fetch('/api/reservas?r=' + tk[1]).then(function(x){ if (!x.ok) throw 0; return x.json(); }).then(muestra).catch(function(){ if (!document.body.classList.contains('lista')) $('r-error').textContent = 'No encontramos esa reserva. Puedes hacer una nueva.'; }); };
  trae(); setInterval(function(){ if (!document.hidden) trae(); }, 45000);
}
})();
