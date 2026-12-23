// Almacén de reservas: un Durable Object con SQLite. No tiene dirección pública;
// solo le habla la página, por el enlace ALMACEN de su wrangler.toml.
const ESQUEMA = `
CREATE TABLE IF NOT EXISTS reservas (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo      TEXT NOT NULL UNIQUE,
  token       TEXT NOT NULL UNIQUE,              -- enlace del cliente para ver el estado
  creado      TEXT NOT NULL,                     -- hora de Bogotá
  actualizado TEXT,
  dia         TEXT NOT NULL,
  hora        TEXT NOT NULL,
  modo        TEXT NOT NULL,                     -- recoger · domicilio · evento
  nombre      TEXT NOT NULL,
  telefono    TEXT NOT NULL,
  direccion   TEXT,
  nota        TEXT,
  items       TEXT NOT NULL,                     -- {"id": cantidad}
  unidades    INTEGER NOT NULL,
  total       INTEGER NOT NULL,                  -- sin domicilio
  estado      TEXT NOT NULL DEFAULT 'solicitada' -- solicitada · confirmada · rechazada · entregada
);
CREATE INDEX IF NOT EXISTS idx_reservas_dia ON reservas(dia, hora);
-- Freno contra abuso: la dirección de red se guarda cifrada y se borra al día siguiente.
CREATE TABLE IF NOT EXISTS intentos (
  clave   TEXT NOT NULL,
  ventana INTEGER NOT NULL,
  n       INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (clave, ventana)
);
`;
export class Reservas {
  constructor(estado) { this.sql = estado.storage.sql; this.estado = estado; this.sql.exec(ESQUEMA); }
  async fetch(peticion) {
    const lista = await peticion.json();               // [[sql, [valores]], …] en una sola transacción
    return Response.json(this.estado.storage.transactionSync(() => lista.map(([q, v]) => {
      const c = this.sql.exec(q, ...v), filas = c.toArray();
      return { filas, cambios: c.rowsWritten };
    })));
  }
}
export default { fetch: () => new Response('No hay nada aquí.', { status: 404 }) };
