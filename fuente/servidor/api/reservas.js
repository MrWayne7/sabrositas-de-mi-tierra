import { N, activo, bd, json, falla, bogota, azar, quien, suma, cuandoVale } from '../_comun.js';
const limpio = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim().slice(0, n);

// ¿Se guardan reservas, o van solo por WhatsApp?  Con ?r=<token>, el estado de una.
export async function onRequestGet({ request, env }) {
  const t = new URL(request.url).searchParams.get('r');
  if (!activo(env)) return t ? falla('No encontramos esa reserva.', 404) : json({ activo: false });
  if (t === null) return json({ activo: true });
  const r = /^[A-Z2-9]{26}$/.test(t) && (await bd(env, ['SELECT codigo, dia, hora, modo, items, unidades, total, estado FROM reservas WHERE token = ?', t])).filas[0];
  if (!r) return falla('No encontramos esa reserva.', 404);
  r.items = JSON.parse(r.items);
  return json(r);
}

export async function onRequestPost({ request, env }) {
  if (!activo(env)) return falla('Las reservas van por WhatsApp.', 503);
  if (!(request.headers.get('content-type') || '').includes('application/json')) return falla('Formato no válido.', 415);
  const crudo = await request.text(); if (crudo.length > 4000) return falla('La reserva es demasiado larga.', 413);
  let b; try { b = JSON.parse(crudo); } catch { b = null; }
  if (!b || typeof b !== 'object') return falla('Formato no válido.');
  if (b.pagina) return falla('No pudimos guardar la reserva.');       // casilla trampa: solo la llenan los robots
  if (b.acepta !== true) return falla('Necesitamos tu autorización para guardar los datos.');
  const modo = String(b.modo || ''), dia = String(b.dia || ''), hora = String(b.hora || '');
  const mal = cuandoVale(modo, dia, hora); if (mal) return falla(mal);
  const nombre = limpio(b.nombre, 60), direccion = limpio(b.direccion, 140), nota = limpio(b.nota, 200);
  const telefono = String(b.telefono || '').replace(/\D/g, '');
  if (nombre.length < 2) return falla('Escribe tu nombre.');
  if (telefono.length < 10 || telefono.length > 15) return falla('Revisa el número de WhatsApp.');
  if (modo !== 'recoger' && direccion.length < 6) return falla('Escribe la dirección de entrega.');
  const items = {}; let unidades = 0, total = 0;
  for (const [id, precio] of Object.entries(N.precios)) {
    const n = Number((b.items || {})[id] || 0);
    if (!Number.isInteger(n) || n < 0) return falla('Revisa las cantidades.');
    if (n) { items[id] = n; unidades += n; total += n * precio; }
  }
  if (!unidades) return falla('Agrega al menos una unidad.');
  if (modo !== 'recoger' && unidades < N.min_domicilio) return falla('A domicilio son mínimo ' + N.min_domicilio + ', entre empanadas y arepas.');
  if (unidades > N.max_unidades) return falla('Para más de ' + N.max_unidades + ' unidades, escríbenos por WhatsApp.');
  const yo = await quien(request, env);
  if (await suma(env, 'r' + yo, 60) > 6 || await suma(env, 'todas', 60) > 80) return falla('Hay muchas reservas en este momento. Escríbenos por WhatsApp.', 429);
  const token = azar(26);
  for (let i = 0; i < 4; i++) {
    const codigo = azar(4);
    const r = await bd(env, ['INSERT INTO reservas (codigo, token, creado, dia, hora, modo, nombre, telefono, direccion, nota, items, unidades, total) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
      codigo, token, bogota(), dia, hora, modo, nombre, telefono, modo === 'recoger' ? '' : direccion, nota, JSON.stringify(items), unidades, total]);
    if (r.cambios) return json({ codigo, token, estado: 'solicitada', dia, hora, modo, items, unidades, total }, 201);
  }
  return falla('No pudimos guardar la reserva.', 500);
}
