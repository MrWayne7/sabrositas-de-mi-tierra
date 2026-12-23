# Sabrositas De Mi Tierra — sitio

- `datos.json` — ciudad, WhatsApp, horario, precios, redes, analítica. Lo vacío se oculta solo.
- `build.py` — genera el sitio en `public/` (solo Python, nada que instalar).
- `fuente/` — CSS, JS, el viaje 3D (`fuente/viaje/viaje.js`) e imágenes (`fuente/img/`).
- `public/` — lo que se publica. No se edita a mano: se regenera con `python3 build.py`.

Precios: `precio_pagina` (pedidos por la web) y `precio_local` (solo menú impreso) en `datos.json`.

Dibujos de los productos: salen de `fuente/arte/crear-arte.py`.
Menú imprimible: `menu/crear-menu.py`. No se publica.

Publicar, desde ~/sites, después de `python3 build.py`:
    ./desplegar.sh "$HOME/Documents/CLIENTS/WEBSITES/SABROSITAS/public" sabrositas-de-mi-tierra

## Buscadores (23 dic 2026)
- Cada página apunta a una búsqueda distinta: portada (norte de Bogotá), `/empanadas-villa-del-prado/` (barrio, Suba, calle 170), `/domicilios/` (a domicilio, Suba y Usaquén), `/pedidos-grandes/` (eventos, cuántas por persona). No crear una página por barrio: Google lo trata como spam.
- `google_verificacion` en `datos.json` mantiene la página verificada en Search Console. No borrarla.
- `python3 avisar-buscadores.py`, después de desplegar, avisa a Bing y otros por IndexNow. Google se entera por el sitemap.
- `fuente/fechas.json` guarda la fecha en que cambió cada página, para el sitemap.
- `menu/crear-tarjeta.py` hace la tarjeta con QR para pedir reseñas en el local.

## Pedidos, horario y fotos (22 dic 2026)
- El carrito pide nombre, dirección, pago y nota, y los pone en el mensaje de WhatsApp. Solo se guardan en el navegador de la persona, y solo si marca "Recordar mis datos".
- Aviso de abierto o cerrado: sale de `horario` en `datos.json`. Los días que no abran van en `fechas_cerradas`, por ejemplo `["2026-12-25"]`, y salen también en los textos de horario y en los datos para Google; luego `python3 build.py` y desplegar.
- Los surtidos (3, 6 y 12) se calculan con el precio de la página; no hay descuento.
- `mapa` en `datos.json` arma el botón "Cómo llegar" con la ficha de Google Maps.
- Fotos en `fuente/fotos`: las arepas y empanadas son reales; plato y mesa son generados. Los originales vienen de la biblioteca del proyecto (`disenos/fotos`).

## Reservas y movimiento (23 dic 2026)
- `/reservar/` pide día, hora y modalidad. Reglas en `reservas` de `datos.json` (horas del local, horas para eventos, mínimo a domicilio, tope de unidades, días que se guardan). Las usan el formulario y el servidor.
- Servidor: `fuente/servidor` (Pages Functions, `build.py` las copia a `public/functions`). Almacén: `fuente/almacen`, un Worker con SQLite sin dirección pública; se publica aparte con `npx wrangler deploy` desde esa carpeta y solo cuando cambie. No es D1 porque la cuenta gratuita ya tiene el máximo de bases.
- `/panel/` es para ver y confirmar. Entra con la clave `PANEL_CLAVE` (10 caracteres o más). Sin esa clave no se guarda nada y las reservas salen solo por WhatsApp:
      cd ~/sites
      npx wrangler pages secret put PANEL_CLAVE --project-name=sabrositas-de-mi-tierra
  Después hay que volver a desplegar.
- Movimiento: `site.js` pone `--p` y `--q` según el scroll. Con "Reducir movimiento" activado en el equipo todo queda quieto; `?movimiento=1` lo muestra igual en esa pestaña.
