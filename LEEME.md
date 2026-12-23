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
