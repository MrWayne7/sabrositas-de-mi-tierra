# Sabrositas De Mi Tierra — sitio

- `datos.json` — ciudad, WhatsApp, horario, precios, redes, analítica. Lo vacío se oculta solo.
- `build.py` — genera el sitio en `public/` (solo Python, nada que instalar).
- `fuente/` — CSS, JS, el viaje 3D (`fuente/viaje/viaje.js`) e imágenes (`fuente/img/`).
- `public/` — lo que se publica. No se edita a mano: se regenera con `python3 build.py`.

Fotos reales: reemplaza en `fuente/img/` los archivos `p-*.webp` (1000x1000), `c-*.webp` (800x600),
`t-*.webp` (112x112) y `hero.webp` (1000x1000) con el mismo nombre, y vuelve a correr `build.py`.

Publicar:
    python3 build.py
    git add -A
    git commit -m "cambios"
    git push
    npx wrangler@latest pages deploy public --project-name=sabrositas-de-mi-tierra --commit-dirty=true
