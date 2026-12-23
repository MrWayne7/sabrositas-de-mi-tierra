// Piezas comunes de las reservas. build.py escribe _negocio.js con los datos de datos.json.
import { N } from './_negocio.js';
export { N };
export const activo = env => !!env.ALMACEN && (env.PANEL_CLAVE || '').length >= 10;
export async function bd(env, ...lista) {        // cada consulta: [sql, valor, valor…]; devuelve { filas, cambios } de la última
  const r = await env.ALMACEN.get(env.ALMACEN.idFromName('reservas')).fetch('https://almacen/', { method: 'POST', body: JSON.stringify(lista.map(([q, ...v]) => [q, v])) });
  if (!r.ok) throw new Error('almacén ' + r.status);
  return (await r.json()).pop();
}
export const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' } });
export const falla = (error, status = 400) => json({ error }, status);
export const bogota = (ms = Date.now()) => new Date(ms - 5 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
export const min = h => { const [a, b] = h.split(':'); return a * 60 + +b; };
const enc = new TextEncoder();
export async function huella(t) {
  const b = await crypto.subtle.digest('SHA-256', enc.encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export async function iguales(a, b) {           // compara huellas: tarda lo mismo acierte o no
  const [x, y] = await Promise.all([huella('c' + a), huella('c' + b)]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
const ALFA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function azar(n) {
  let s = ''; while (s.length < n) for (const x of crypto.getRandomValues(new Uint8Array(n * 2))) if (x < 248 && s.length < n) s += ALFA[x % 31];
  return s;
}
export async function quien(request, env) { return (await huella((request.headers.get('CF-Connecting-IP') || 'local') + env.PANEL_CLAVE)).slice(0, 20); }
export async function suma(env, clave, minutos) {
  const v = Math.floor(Date.now() / (minutos * 60e3));
  const r = await bd(env, ['INSERT INTO intentos (clave, ventana, n) VALUES (?, ?, 1) ON CONFLICT(clave, ventana) DO UPDATE SET n = n + 1 RETURNING n', clave + ':' + minutos, v]);
  return r.filas[0].n;
}
export async function van(env, clave, minutos) {
  const r = await bd(env, ['SELECT n FROM intentos WHERE clave = ? AND ventana = ?', clave + ':' + minutos, Math.floor(Date.now() / (minutos * 60e3))]);
  return r.filas[0] ? r.filas[0].n : 0;
}
// Un día y una hora sirven si el modo atiende a esa hora, no es domingo ni fecha cerrada y todavía no pasa.
export function cuandoVale(modo, dia, hora) {
  const m = Object.hasOwn(N.modos, modo) && N.modos[modo]; if (!m) return 'Escoge cómo lo quieres.';
  if (!/^\d{4}-\d\d-\d\d$/.test(dia) || !/^\d\d:\d\d$/.test(hora)) return 'Escoge el día y la hora.';
  const f = new Date(dia + 'T12:00:00Z'); if (isNaN(f) || f.toISOString().slice(0, 10) !== dia) return 'Ese día no existe.';
  if (!N.dias_semana.includes(f.getUTCDay()) || N.cerradas.includes(dia)) return 'Ese día no abrimos.';
  if (min(hora) < min(m.desde) || min(hora) > min(m.hasta) || min(hora) % N.cada_min) return 'A esa hora no atendemos.';
  const ahora = bogota(); if (dia + ' ' + hora <= ahora.slice(0, 16)) return 'Esa hora ya pasó.';
  if (dia > bogota(Date.now() + N.dias * 864e5).slice(0, 10)) return 'Para una fecha tan lejana, escríbenos por WhatsApp.';
  return '';
}
