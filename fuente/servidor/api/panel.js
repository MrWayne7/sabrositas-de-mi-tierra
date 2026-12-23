import { N, activo, bd, json, falla, bogota, iguales, quien, suma, van } from '../_comun.js';
const ESTADOS = ['solicitada', 'confirmada', 'rechazada', 'entregada'];

async function entra(request, env) {
  if (!activo(env)) return falla('Falta poner la clave del panel.', 503);
  const yo = 'p' + await quien(request, env);
  if (await van(env, yo, 15) >= 8) return falla('Muchos intentos. Espera 15 minutos.', 429);
  let c = ''; try { c = decodeURIComponent((request.headers.get('authorization') || '').replace(/^Bearer /, '')); } catch {}
  if (c && await iguales(c, env.PANEL_CLAVE)) return null;
  await suma(env, yo, 15);
  return falla('La clave no es correcta.', 401);
}

export async function onRequestGet({ request, env }) {
  const no = await entra(request, env); if (no) return no;
  // aquí mismo se borra lo viejo: los datos no se quedan guardados para siempre
  const { filas } = await bd(env,
    ['DELETE FROM reservas WHERE dia < ?', bogota(Date.now() - N.guardar_dias * 864e5).slice(0, 10)],
    ["DELETE FROM intentos WHERE (clave LIKE '%:60' AND ventana < ?) OR (clave LIKE '%:15' AND ventana < ?)", Math.floor(Date.now() / 36e5) - 24, Math.floor(Date.now() / 9e5) - 96],
    ['SELECT id, codigo, creado, dia, hora, modo, nombre, telefono, direccion, nota, items, unidades, total, estado FROM reservas WHERE dia >= ? ORDER BY dia, hora, id LIMIT 500', bogota(Date.now() - 864e5).slice(0, 10)]);
  return json({ hoy: bogota().slice(0, 10), productos: N.nombres, reservas: filas.map(r => ({ ...r, items: JSON.parse(r.items) })) });
}

export async function onRequestPost({ request, env }) {
  const no = await entra(request, env); if (no) return no;
  let b; try { b = await request.json(); } catch { b = {}; }
  if (!b || !Number.isInteger(b.id) || !ESTADOS.includes(b.estado)) return falla('Cambio no válido.');
  const r = await bd(env, ['UPDATE reservas SET estado = ?, actualizado = ? WHERE id = ?', b.estado, bogota(), b.id]);
  return r.cambios ? json({ ok: true }) : falla('Esa reserva ya no está.', 404);
}
