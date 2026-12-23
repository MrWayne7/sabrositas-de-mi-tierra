#!/usr/bin/env python3
"""
Sabrositas De Mi Tierra — generador del sitio.

Uso:   python3 build.py
Lee datos.json + fuente/ y escribe el sitio listo para publicar en public/.
Solo usa la librería estándar de Python (no hay que instalar nada).
"""
import datetime
import hashlib
import html
import json
import os
import shutil
import sys
from urllib.parse import quote

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "fuente")
OUT = os.path.join(ROOT, "public")
D = json.load(open(os.path.join(ROOT, "datos.json"), encoding="utf-8"))

NEG = D["negocio"]
URL = D["url"].rstrip("/")
CIUDAD = D.get("ciudad", "").strip()
EN_CIUDAD = (" en " + CIUDAD) if CIUDAD else ""
HOY = datetime.date.today().isoformat()
PRODS = D["productos"]
RES = D["reservas"]
MIN_DOM = RES["min_domicilio"]          # unidades, entre empanadas y arepas
for _q in PRODS:                      # un solo precio para todo, salvo que el producto traiga el suyo
    _q.setdefault("precio", D["precio_pagina"])
PID = {p["id"]: p for p in PRODS}
WA = "".join(c for c in D.get("whatsapp", "") if c.isdigit())

def e(s):
    return html.escape(str(s), quote=True)

def money(n):
    return "$" + "{:,}".format(int(n)).replace(",", ".")

def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"

# ---------------------------------------------------------------- assets
VER = {}
def asset(rel):
    """Ruta pública con huella de versión para que el caché largo no sirva archivos viejos."""
    if rel not in VER:
        p = os.path.join(OUT, rel.lstrip("/"))
        h = hashlib.md5(open(p, "rb").read()).hexdigest()[:8] if os.path.exists(p) else "0"
        VER[rel] = rel + "?v=" + h
    return VER[rel]

def img(name):
    return "/img/" + name

# ---------------------------------------------------------------- iconos
I = {
    "wa": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.06 24l1.69-6.16A11.87 11.87 0 0 1 .16 11.9C.16 5.33 5.5 0 12.06 0a11.82 11.82 0 0 1 8.41 3.49 11.82 11.82 0 0 1 3.48 8.42c0 6.56-5.34 11.9-11.9 11.9a11.9 11.9 0 0 1-5.69-1.45zm6.6-3.81c1.68 1 3.28 1.59 5.39 1.59a9.9 9.9 0 0 0 9.89-9.88 9.88 9.88 0 0 0-9.88-9.9A9.9 9.9 0 0 0 2.17 11.9c0 2.23.65 3.9 1.75 5.65l-1 3.65zm11.39-5.47c-.07-.12-.27-.2-.57-.35s-1.76-.87-2.03-.97-.47-.15-.67.15-.77.97-.94 1.17-.35.22-.65.07a8.1 8.1 0 0 1-2.39-1.47 9 9 0 0 1-1.65-2.06c-.17-.3 0-.46.13-.6l.45-.52c.15-.17.2-.3.3-.5s.05-.37-.03-.52-.67-1.62-.92-2.22c-.24-.58-.49-.5-.67-.51h-.57a1.1 1.1 0 0 0-.8.37 3.35 3.35 0 0 0-1.04 2.49 5.8 5.8 0 0 0 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63a4.1 4.1 0 0 0 1.87.12c.57-.09 1.76-.72 2-1.41s.25-1.29.18-1.41z"/></svg>',
    "cart": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1.2 11.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>',
    "plus": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    "arrow": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    "fire": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4 0 7-2.7 7-7 0-4.5-4-7-4.5-11-2.5 2-3.5 4.5-3.5 6.5C9.5 9 9 7.5 9 6c-2.5 2-4 5-4 8.5C5 19 8 22 12 22z"/></svg>',
    "hand": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11V5a2 2 0 0 1 4 0v5M11 10V4a2 2 0 0 1 4 0v6M15 10V6a2 2 0 0 1 4 0v8a8 8 0 0 1-8 8h-1a7 7 0 0 1-5.6-2.8L2 15a2 2 0 0 1 3-2.6L7 14"/></svg>',
    "pin": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-5.6-7-11.5a7 7 0 0 1 14 0C19 15.4 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    "sound": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    "skip": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 5l7 7-7 7M14 5l7 7-7 7"/></svg>',
}
LOGO = ('<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 6a28 28 0 0 1 0 52c-5-4-5-8 0-9-5-4-5-8 0-9-5-4-5-8 0-9-5-4-5-8 0-9-5-4-5-8 0-9-5-1-5-5 0-7z" fill="#E0932C"/>'
        '<path d="M22 6a28 28 0 0 1 0 52" fill="none" stroke="#A85B12" stroke-width="2.5"/><circle cx="31" cy="23" r="2.4" fill="#A85B12"/><circle cx="33" cy="36" r="2" fill="#A85B12"/><circle cx="28" cy="45" r="1.7" fill="#A85B12"/></svg>')
FAVICON_SVG = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath d='M22 6a28 28 0 0 1 0 52c-5-4-5-8 0-9-5-4-5-8 0-9-5-4-5-8 0-9-5-4-5-8 0-9-5-4-5-8 0-9-5-1-5-5 0-7z' fill='%23E0932C'/%3E%3C/svg%3E")

NAV = [("/#menu", "Menú", "menu"), ("/domicilios/", "Domicilios", "domicilios"), ("/pedidos-grandes/", "Pedidos grandes", "grandes"), ("/reservar/", "Reservar", "reservar"),
       ("/preguntas/", "Preguntas", "preguntas"), ("/3d/", "Viaje 3D", "3d")]

MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
def cierres():
    """'Cerramos el 25 de diciembre y el 1 de enero.' con las fechas_cerradas que faltan por llegar."""
    f = [x for x in sorted(D.get("fechas_cerradas") or []) if x >= HOY]
    t = ["el " + str(int(x[8:])) + " de " + MESES[int(x[5:7]) - 1] for x in f]
    return ("Cerramos " + (", ".join(t[:-1]) + " y " if t[1:] else "") + t[-1] + ".") if t else ""

def formas_pago():
    return [x.strip() for x in (D.get("pagos") or "efectivo o transferencia").replace(" o ", ", ").split(",")]

# ---------------------------------------------------------------- datos de negocio para schema
def business(extra=None):
    b = {
        "@context": "https://schema.org", "@type": "Restaurant", "@id": URL + "/#negocio",
        "name": NEG, "alternateName": CORTA, "url": URL + "/", "image": [URL + img("og-sabrositas.jpg"), URL + img("foto-arepa-partida.webp")], "logo": URL + img("logo.png"),
        "servesCuisine": ["Colombiana", "Empanadas", "Arepas"], "priceRange": "$",
        "description": "Empanadas de papa con carne, papa con pollo y arepas de maíz con queso y bocadillo, fritas al momento" + EN_CIUDAD + ".",
        "acceptsReservations": False,
        "hasMenu": {"@type": "Menu", "name": "Menú", "url": URL + "/#menu", "hasMenuSection": {"@type": "MenuSection", "name": "Nuestros sabores",
            "hasMenuItem": [{"@type": "MenuItem", "name": p["nombre"], "description": p["resumen"], "url": URL + "/" + p["id"] + "/",
                             "offers": {"@type": "Offer", "price": p["precio"], "priceCurrency": "COP"}} for p in PRODS]}},
    }
    if WA:
        b["telephone"] = "+" + WA
    if CIUDAD:
        addr = {"@type": "PostalAddress", "addressLocality": CIUDAD, "addressCountry": "CO"}
        if D.get("departamento"):
            addr["addressRegion"] = D["departamento"]
        if D.get("direccion"):
            addr["streetAddress"] = D["direccion"]
        b["address"] = addr
        b["areaServed"] = [{"@type": "Place", "name": x + ", " + CIUDAD} for x in D.get("barrios") or []] or CIUDAD
        b["currenciesAccepted"] = "COP"
        b["paymentAccepted"] = ", ".join(formas_pago())
    if maps_url():
        b["hasMap"] = maps_url()
        b["geo"] = {"@type": "GeoCoordinates", "latitude": MAPA["lat"], "longitude": MAPA["lng"]}
    b["potentialAction"] = {"@type": "OrderAction", "target": URL + "/#menu"}
    if D.get("horario"):
        b["openingHoursSpecification"] = [{"@type": "OpeningHoursSpecification", "dayOfWeek": h["dias"], "opens": h["abre"], "closes": h["cierra"]} for h in D["horario"]]
    if D.get("fechas_cerradas"):
        b["specialOpeningHoursSpecification"] = [{"@type": "OpeningHoursSpecification", "validFrom": f, "validThrough": f, "opens": "00:00", "closes": "00:00"} for f in D["fechas_cerradas"]]
    same = [x for x in (D.get("instagram"), D.get("facebook")) if x]
    if same:
        b["sameAs"] = same
    if extra:
        b.update(extra)
    return b

MAPA = D.get("mapa") or {}
def maps_url(ruta=False):
    """Enlace a la ficha del negocio en Google Maps, o a la ruta para llegar."""
    if not MAPA.get("place_id"):
        return ""
    q = quote(NEG + ", " + CIUDAD)
    if ruta:
        return "https://www.google.com/maps/dir/?api=1&destination=" + q + "&destination_place_id=" + MAPA["place_id"]
    return "https://www.google.com/maps/search/?api=1&query=" + q + "&query_place_id=" + MAPA["place_id"]

def crumbs_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": URL + u} for i, (u, n) in enumerate(items)]}

def crumbs_html(items):
    lis = []
    for i, (u, n) in enumerate(items):
        if i == len(items) - 1:
            lis.append('<li aria-current="page">' + e(n) + "</li>")
        else:
            lis.append('<li><a href="' + u + '">' + e(n) + "</a></li>")
    return '<nav aria-label="Ruta"><ol class="crumbs">' + "".join(lis) + "</ol></nav>"

# ---------------------------------------------------------------- piezas comunes
def wa_btn(label, msg, origen, cls="btn btn-wa"):
    icon = "" if cls == "link" else I["wa"]
    return '<a class="' + cls + '" href="https://wa.me/' + WA + '" data-wa="' + e(msg) + '" data-origen="' + e(origen) + '">' + icon + "<span>" + e(label) + "</span></a>"

def nav_html(active, dark):
    links = "".join('<a href="' + h + '"' + (' aria-current="page"' if k == active else "") + ">" + t + "</a>" for h, t, k in NAV)
    return f'''<header class="nav{" on-dark" if dark else ""}" id="nav">
  <div class="wrap nav-in">
    <a class="brand" href="/">{LOGO}<span>Sabrositas <small>De Mi Tierra</small></span></a>
    <nav class="nav-links" id="nav-links" aria-label="Principal">{links}</nav>
    <div class="nav-cta">
      {wa_btn("Pedir", "Quiero hacer un pedido.", "nav")}
      <button class="cart-btn" type="button" data-open-cart aria-label="Ver mi pedido: 0">{I["cart"]}<span class="cart-n">0</span></button>
      <button class="burger" id="burger" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="nav-links"><i></i><i></i></button>
    </div>
  </div>
</header>'''

def foot_html():
    contacto = []
    if WA:
        contacto.append('<li><a href="https://wa.me/' + WA + '" data-wa="Quiero hacer un pedido." data-origen="pie">WhatsApp' + ((' <span class="nw">' + e(D["telefono_visible"]) + "</span>") if D.get("telefono_visible") else "") + "</a></li>")
    else:
        contacto.append('<li><a href="https://wa.me/" data-wa="Quiero hacer un pedido." data-origen="pie">Pedir por WhatsApp</a></li>')
    if D.get("instagram"):
        contacto.append('<li><a href="' + e(D["instagram"]) + '" rel="noopener" target="_blank">Instagram</a></li>')
    if D.get("facebook"):
        contacto.append('<li><a href="' + e(D["facebook"]) + '" rel="noopener" target="_blank">Facebook</a></li>')
    if D.get("google_resenas"):
        contacto.append('<li><a href="' + e(D["google_resenas"]) + '" rel="noopener" target="_blank">Déjanos tu reseña en Google</a></li>')
    datos = []
    if D.get("direccion") or CIUDAD:
        datos.append("<p>" + e(", ".join(x for x in (D.get("direccion", ""), CIUDAD) if x)) + "</p>")
    if maps_url():
        datos.append('<p><a class="link-pie" href="' + e(maps_url(True)) + '" data-mapa="pie" rel="noopener" target="_blank">Cómo llegar</a></p>')
    if D.get("horario_texto"):
        datos.append("<p>" + e(D["horario_texto"][0].upper() + D["horario_texto"][1:]) + "</p>")
    menu = "".join('<li><a href="/' + p["id"] + '/">' + e(p["nombre"]) + "</a></li>" for p in PRODS)
    firma = D.get("firma") or {}
    sello = (' · <a href="' + e(firma["url"]) + '" rel="noopener">' + e(firma["texto"]) + "</a>") if firma.get("url") else ""
    return f'''<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <a class="brand" href="/">{LOGO}<span>Sabrositas<small>De Mi Tierra</small></span></a>
        <p class="about">Negocio familiar de empanadas y arepas{e(EN_CIUDAD)}. Masa de maíz, receta de la casa y fritas al momento de tu pedido.</p>
        {"".join(datos)}
      </div>
      <div><h2>Menú</h2><ul>{menu}<li><a href="/#menu">Ver todo el menú</a></li></ul></div>
      <div><h2>Pedidos</h2><ul><li><a href="/reservar/">Reservar un pedido</a></li><li><a href="/domicilios/">Domicilios</a></li><li><a href="/pedidos-grandes/">Pedidos grandes y eventos</a></li><li><a href="/empanadas-villa-del-prado/">El local en Villa del Prado</a></li><li><a href="/preguntas/">Preguntas frecuentes</a></li><li><a href="/3d/">Viaje 3D: del maíz a tu mano</a></li></ul></div>
      <div><h2>Contacto</h2><ul>{"".join(contacto)}</ul></div>
    </div>
    <div class="foot-bottom"><span>© <span data-year>{datetime.date.today().year}</span> {e(NEG)}{sello}</span><a href="/privacidad/">Privacidad y datos personales</a></div>
  </div>
</footer>'''

def chrome_tail(pagina_nombre):
    cfg = {
        "negocio": NEG, "whatsapp": WA, "pagos": D.get("pagos", ""), "pagina": pagina_nombre, "paginaNombre": FRASE.get(pagina_nombre, "de " + pagina_nombre), "raiz": "/", "minDomicilio": MIN_DOM, "horario": D.get("horario") or [], "cerradas": D.get("fechas_cerradas") or [],
        "lenis": "/js/lenis.min.js", "analitica": {k: v for k, v in D.get("analitica", {}).items() if k != "cloudflare_token"},
        "productos": {p["id"]: {"nombre": p["nombre"], "precio": p["precio"], "img": asset(img("t-" + p["id"] + ".webp"))} for p in PRODS},
    }
    pagos = "".join('<label class="op"><input type="radio" name="pago" value="' + e(x) + '"><span>' + e(x[0].upper() + x[1:]) + "</span></label>" for x in formas_pago())
    return f'''<div class="drawer" id="drawer" aria-hidden="true">
  <div class="veil" data-close-cart></div>
  <aside class="panel" role="dialog" aria-modal="true" aria-labelledby="cart-h">
    <div class="head"><h2 id="cart-h">Tu pedido</h2><button class="x" type="button" data-close-cart aria-label="Cerrar">✕</button></div>
    <div class="list">
      <div class="its" id="cart-list"></div>
      <form class="datos" id="cart-datos" data-clarity-mask="true" hidden>
        <h3>Para la entrega</h3>
        <label>Tu nombre<input name="nombre" autocomplete="name" maxlength="60"></label>
        <label>Dirección y barrio<input name="direccion" autocomplete="street-address" maxlength="140" placeholder="Calle, número, apto y barrio"></label>
        <fieldset><legend>¿Cómo pagas?</legend>{pagos}</fieldset>
        <label>Nota (opcional)<input name="nota" maxlength="160" placeholder="Hora, portería, algo especial"></label>
        <label class="chk"><input type="checkbox" name="recordar"><span>Recordar mis datos en este dispositivo</span></label>
      </form>
    </div>
    <div class="foot2">
      <p class="estado" data-estado hidden></p>
      <div class="tot"><b>Total</b><span class="n" id="cart-total">$0</span></div>
      <p class="note" id="cart-min" hidden><b>A domicilio son mínimo {MIN_DOM}.</b> Con menos, recoges en el local.</p>
      <p class="note">Sin domicilio: te confirmamos ese valor por WhatsApp según tu zona.</p>
      <a class="btn btn-wa" id="checkout" href="https://wa.me/{WA}">{I["wa"]}<span>Enviar pedido por WhatsApp</span></a>
      <a class="link para-luego" href="/reservar/" data-reservar="carrito">Reservar para otro día u otra hora</a>
    </div>
  </aside>
</div>
<div class="mbar" id="mbar">
  <button class="btn mcart" type="button" data-open-cart aria-label="Ver mi pedido: 0">{I["cart"]}<span class="cart-n">0</span></button>
  {wa_btn("Pedir por WhatsApp", "Quiero hacer un pedido.", "barra_movil")}
  <button class="btn btn-wa mver" type="button" data-open-cart hidden><span>Ver mi pedido</span><b id="mbar-total"></b></button>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div class="cookies" id="cookies" hidden><p>Usamos cookies de analítica para saber qué páginas sirven y mejorar el sitio. ¿Nos dejas?</p><div class="row"><button class="btn btn-aji" id="ck-si" type="button">Sí, está bien</button><button class="btn btn-ghost" id="ck-no" type="button">No, gracias</button></div></div>
<script>window.SAB_CFG={json.dumps(cfg, ensure_ascii=False)};</script>
<script src="{asset("/js/site.js")}" defer></script>'''

def page(path, title, desc, body, *, active="", dark=False, schema=(), og="og-sabrositas.jpg", pagina="", head_extra="", tail_extra="", noindex=False, body_cls=""):
    canon = URL + path
    schemas = "\n".join(ld(s) for s in schema)
    robots = "noindex, follow" if noindex else "index, follow, max-image-preview:large"
    doc = f'''<!DOCTYPE html>
<html lang="es-CO">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{canon}">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#2B1A10">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_CO">
<meta property="og:site_name" content="{e(NEG)}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{URL}{img(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(title)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
{GSC}<link rel="apple-touch-icon" href="{img("logo.png")}">
<link rel="preload" as="font" type="font/woff2" href="/fonts/baloo-2.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="/fonts/nunito-sans.woff2" crossorigin>
<link rel="stylesheet" href="{asset("/css/site.css")}">
{head_extra}
{schemas}
{BEACON}
{VT}
</head>
<body class="{body_cls}">
<a class="skip" href="#contenido">Saltar al contenido</a>
{nav_html(active, dark)}
<main id="contenido">
{body}
</main>
{foot_html()}
{chrome_tail(pagina)}
{tail_extra}
</body>
</html>
'''
    out = os.path.join(OUT, path.strip("/"), "index.html") if path.endswith("/") else os.path.join(OUT, path.lstrip("/"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(doc)
    PAGES.append((path, noindex, title + desc + body, img(og)))

_tok = (D.get("analitica") or {}).get("cloudflare_token")
# Medición sin cookies de Cloudflare. Pages ya la inyecta sola: el token va vacío para no contar cada visita dos veces.
# Clarity sí usa cookies: lo carga site.js cuando la persona acepta.
BEACON = ("<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='" + json.dumps({"token": _tok}) + "'></script><!-- End Cloudflare Web Analytics -->") if _tok else ""

# Al cambiar de página, el dibujo del menú viaja hasta la página del producto, y al volver regresa a su sitio.
VT = """<script>(function(){var h=document.documentElement;h.classList.add('js');
/* ?movimiento=1 muestra las animaciones aunque el equipo pida reducirlas; dura lo que dure la pestaña */
try{if(/[?&]movimiento=1/.test(location.search))sessionStorage.setItem('mov','1');if(sessionStorage.getItem('mov'))h.classList.add('mov')}catch(e){}
if(!('onpagereveal' in window))return;
var ids=%s;function pone(u){var i=ids.indexOf(new URL(u,location.href).pathname.split('/')[1]);if(i<0)return;var e=document.querySelector('.prod .f-'+ids[i]+' .pieza');if(e){e.style.viewTransitionName='pieza';return e}}
addEventListener('pageswap',function(e){if(e.viewTransition&&e.activation&&!document.querySelector('.pd-img .pieza'))pone(e.activation.entry.url)});
addEventListener('pagereveal',function(e){var a=window.navigation&&navigation.activation;if(!e.viewTransition||!a)return;
if(a.navigationType==='traverse'&&a.from&&a.entry.index<a.from.index&&e.viewTransition.types)e.viewTransition.types.add('atras');
if(!document.querySelector('.pd-img .pieza')&&a.from&&a.from.url){var p=pone(a.from.url);if(p)e.viewTransition.finished.then(function(){p.style.viewTransitionName=''})}})})();</script>""" % json.dumps([p["id"] for p in PRODS])

PAGES = []
GSC = ('<meta name="google-site-verification" content="' + e(D["google_verificacion"]) + '">\n') if D.get("google_verificacion") else ""
CORTA = NEG.split(" ")[0]
def titulo(t):
    """Nombre completo si cabe: hay otra marca grande que se llama Sabrositas."""
    return t + " | " + (NEG if len(t) + len(NEG) + 3 <= 68 else CORTA)
FRASE = {"portada": "principal", "el local": "del local", "reservar": "de reservas", "viaje 3D": "del viaje 3D", "404": "de error"}
for _p in PRODS:
    FRASE[_p["corto"].lower()] = "de la " + _p["nombre"].lower() if _p["nombre"].lower().startswith(("empanada", "arepa")) else "de " + _p["nombre"].lower()

def fuentes(nombre, chica, grande, sizes):
    """src + srcset: el celular baja la versión pequeña (la crea crear-arte.py)."""
    a, b = asset(img(nombre + "-" + str(chica) + ".webp")), asset(img(nombre + ".webp"))
    return 'src="' + b + '" srcset="' + a + " " + str(chica) + "w, " + b + " " + str(grande) + 'w" sizes="' + sizes + '"'

def pieza(p, eager=False, alt="", sizes="(max-width:760px) 82vw, 380px"):
    """Tres capas transparentes: la empanada o la arepa se parte y deja ver el relleno."""
    lz = "" if eager else ' loading="lazy" decoding="async"'
    capas = "".join('<img class="capa k' + str(i) + '" ' + fuentes("l" + str(i) + "-" + p["id"], 400, 800, sizes) + ' alt="" width="800" height="600"' + lz + ">" for i in range(3))
    rol = ' role="img" aria-label="' + e(alt) + '"' if alt else ""
    return '<span class="pieza" data-pieza' + rol + ">" + capas + "</span>"

def prod_card(p, h="h3", lazy=True):
    tag = '<span class="prod-tag">' + e(p["etiqueta"]) + "</span>" if p.get("etiqueta") else ""
    return f'''<article class="prod">
  <button class="prod-img f-{p["id"]}" type="button" data-abre aria-pressed="false" aria-label="{e(p.get("etiqueta") or p["corto"])}. Ver qué lleva: {e(", ".join(p["ingredientes"]).lower())}">{pieza(p, not lazy)}{tag}</button>
  <div class="prod-body">
    <{h}><a href="/{p["id"]}/">{e(p["nombre"])}</a></{h}>
    <p>{e(p["resumen"])}</p>
    <div class="prod-foot">
      <span class="price">{money(p["precio"])}<small>c/u</small></span>
      <button class="add" type="button" data-add="{p["id"]}" aria-label="Agregar {e(p["nombre"])} al pedido">{I["plus"]}<span>Agregar</span></button>
    </div>
    <a class="prod-more" href="/{p["id"]}/">Ver detalle de {e(p["corto"].lower())}</a>
  </div>
</article>'''

def foto_arepa(eager=False):
    """Fotos reales: la arepa entera y, al tocar, partida."""
    lz = "" if eager else ' loading="lazy" decoding="async"'
    return ('<button class="parte" type="button" data-abre aria-pressed="false">'
            '<img class="ent" ' + fuentes("foto-arepa-entera", 720, 1200, "(max-width:860px) 92vw, 620px") + ' alt="Tres arepas de maíz doradas en un plato oscuro" width="1200" height="900"' + lz + ">"
            '<img class="par" ' + fuentes("foto-arepa-partida", 720, 1200, "(max-width:860px) 92vw, 620px") + ' alt="Arepa partida en dos, con queso derretido y bocadillo en el centro" width="1200" height="900"' + lz + ">"
            '<span class="tab"><i>Entera</i><i>Partida</i></span></button>')

def rapidos():
    """Pedidos surtidos con un toque. Precio normal: suma de lo que lleva."""
    out = ""
    for n in (1, 2, 4):
        lleva = {p["id"]: n for p in PRODS}
        tot = sum(p["precio"] * n for p in PRODS)
        out += ('<button class="rap" type="button" data-pack="' + e(json.dumps(lleva)) + '"><b>' + str(n * len(PRODS)) + " surtidas</b><span>" + ("Una" if n == 1 else str(n)) + " de cada sabor</span><em>" + money(tot) + "</em></button>")
    return ('<div class="rapidos"><h3>¿No sabes cuál? Lleva surtido</h3><div class="raps">' + out + '</div>'
            '<button class="link" id="repetir" type="button" hidden>Repetir mi último pedido</button></div>')

def menu_grid(h="h3", lazy=True):
    return '<div class="menu-grid">' + "".join(prod_card(p, h, lazy) for p in PRODS) + "</div>"

def faq_html(items):
    return '<div class="faq">' + "".join("<details><summary>" + e(q) + '</summary><div class="a">' + "".join("<p>" + a + "</p>" for a in ans) + "</div></details>" for q, ans in items) + "</div>"

def cta_final(titulo, texto, msg, origen):
    return f'''<section class="sec oscuro cta-final">
  <div class="wrap">
    <h2>{e(titulo)}</h2>
    <p>{e(texto)}</p>
    <div class="hero-actions">{wa_btn("Pedir por WhatsApp", msg, origen)}<button class="btn btn-line" type="button" data-open-cart>{I["cart"]}<span>Ver mi pedido</span></button></div>
  </div>
</section>'''

# ---------------------------------------------------------------- preguntas (fuente única: portada, /preguntas y schema)
def preguntas():
    zona = D.get("zona_entrega") or ""
    q = []
    q.append(("¿Hacen domicilios?", ["Sí. Haces tu pedido por WhatsApp y te lo llevamos" + (" en " + e(zona) if zona else " en nuestra zona de cobertura") + ". "
              + ("El domicilio cuesta " + e(D["costo_domicilio"]) + "." if D.get("costo_domicilio") else "Te confirmamos el valor del domicilio según tu dirección.") + " El pedido mínimo a domicilio es de " + str(MIN_DOM) + ", entre empanadas y arepas."
              + ' Más detalles en <a href="/domicilios/">domicilios</a>.']))
    if D.get("horario_texto"):
        q.append(("¿Cuál es el horario?", ["Atendemos " + e(D["horario_texto"] + " " + cierres()).rstrip()]))
    if D.get("direccion"):
        q.append(("¿Dónde queda el local?", ["En la " + e(D["direccion"][0].lower() + D["direccion"][1:]) + ", " + e(CIUDAD) + "." + (' <a href="' + e(maps_url(True)) + '" data-mapa="preguntas" rel="noopener" target="_blank">Cómo llegar</a>.' if maps_url() else "")]))
        q.append(("¿Puedo comer en el local?", ['Sí. Puedes comer en el <a href="/empanadas-villa-del-prado/">local</a> o pedir para llevar.']))
    q.append(("¿El ají va incluido?", ["Sí, siempre va incluido con tu pedido, sin costo."]))
    q.append(("¿Las empanadas son fritas al momento?", ["Sí. Las armamos con anticipación, pero las freímos cuando llega tu pedido para que te lleguen crocantes y calienticas."]))
    q.append(("¿De qué es la masa?", ["De maíz. Las empanadas de papa con carne y de papa con pollo llevan la misma masa de maíz, y la arepa también es de maíz, rellena de queso y bocadillo."]))
    q.append(("¿Cómo pago?", ["Puedes pagar con " + e(D.get("pagos") or "efectivo o transferencia") + ". Te confirmamos el total, con domicilio, antes de despachar."]))
    q.append(("¿Cuánto se demora el pedido?", ["Depende de la cantidad y de tu zona. Al recibir tu mensaje te decimos el tiempo estimado de entrega."]))
    q.append(("¿Hacen pedidos grandes para eventos?", ['Sí, para reuniones, cumpleaños, oficinas y eventos. Escríbenos con tiempo desde <a href="/pedidos-grandes/">pedidos grandes</a> para confirmar disponibilidad.']))
    q.append(("¿Puedo reservar un pedido para otro día?", ['Sí. En <a href="/reservar/">reservar</a> escoges el día, la hora y si lo recoges o te lo llevamos. Queda confirmado cuando te respondemos por WhatsApp.']))
    q.append(("¿Cuántas empanadas calculo por persona?", ["Para picar, " + str(PICAR) + " por persona. Si son la comida, " + str(COMIDA) + '. Haz la cuenta en <a href="/pedidos-grandes/#calculadora">la calculadora</a>.']))
    q.append(("¿Cuánto cuesta una empanada?", ["Por la página todo cuesta " + money(D["precio_pagina"]) + " la unidad, empanadas y arepas, sin contar el domicilio."]))
    q.append(("¿Puedo combinar sabores en un mismo pedido?", ["Claro. Agrega lo que quieras al pedido desde el menú: empanadas de carne, de pollo y arepas, en las cantidades que necesites."]))
    return q

def faq_ld(items):
    import re
    strip = lambda s: re.sub("<[^>]+>", "", s)
    return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": html.unescape(strip(" ".join(a)))}} for q, a in items]}

def sabores():
    """Un aviso de pantalla completa por sabor. Se montan uno sobre otro y se abren al bajar; al subir se cierran (site.js pone --p)."""
    palabra = {"empanada-papa-carne": "Carne", "empanada-papa-pollo": "Pollo", "arepa-maiz-queso": "Queso"}
    out = ""
    for p in PRODS:
        lleva = "".join('<li style="--i:' + str(i) + '">' + e(x) + "</li>" for i, x in enumerate(p["ingredientes"]))
        out += f'''<article class="sabor f-{p["id"]}" data-sabor>
    <div class="s-in"><span class="s-palabra" aria-hidden="true">{palabra.get(p["id"], p["corto"].split()[-1])}</span>
      <div class="s-dib">{pieza(p, sizes="(max-width:760px) 100vw, 800px")}</div>
      <div class="s-pie"><div><h3>{e(p["nombre"])}</h3><ul>{lleva}</ul></div>
        <button class="btn s-add" type="button" data-add="{p["id"]}" aria-label="Agregar {e(p["nombre"])} al pedido">{I["plus"]}<span>Agregar por {money(p["precio"])}</span></button></div></div>
  </article>
  '''
    return '<section class="sabores" data-sabores aria-labelledby="sab-h"><h2 class="sr" id="sab-h">Qué lleva cada una</h2>' + out + "</section>"

# ================================================================ páginas
def build_home():
    ruta = maps_url(True)
    visita = f'''<section class="sec" aria-labelledby="vis-h">
  <div class="wrap visita">
    <div><h2 id="vis-h">También estamos en el barrio</h2>
      <p>{e(D["direccion"])}, {e(CIUDAD)}. {e(D["horario_texto"][0].upper() + D["horario_texto"][1:])} {cierres()}</p>
      <p>Come en el local o pide para llevar. <a class="link" href="/empanadas-villa-del-prado/">Conoce el local</a></p>
      <p class="estado" data-estado hidden></p></div>
    <div class="hero-actions"><a class="btn btn-ghost" href="{e(ruta)}" data-mapa="portada" rel="noopener" target="_blank">{I["pin"]}<span>Cómo llegar</span></a>
      <a class="link" href="{e(D["google_resenas"])}" rel="noopener" target="_blank">¿Ya las probaste? Deja tu reseña</a>
      <button class="link" type="button" data-compartir>Compartir con un amigo</button></div>
  </div>
</section>''' if ruta and D.get("direccion") and D.get("google_resenas") else ""
    facts = [(I["fire"], "Fritas al momento"), (I["hand"], "Hechas a mano")]
    if D.get("zona_entrega") or CIUDAD:
        facts.append((I["pin"], "Domicilios" + ((" en " + D["zona_entrega"]) if D.get("zona_entrega") else EN_CIUDAD)))
    else:
        facts.append((I["pin"], "Domicilios en tu zona"))
    facts_html = "".join("<li>" + ic + e(t) + "</li>" for ic, t in facts)
    linea3 = ("en " + CIUDAD) if CIUDAD else "fritas al momento"
    revs = ""
    if D.get("resenas"):
        cards = "".join('<figure class="rev">' + ('<div class="stars" role="img" aria-label="' + str(r["estrellas"]) + ' de 5">' + "★" * int(r["estrellas"]) + "</div>" if r.get("estrellas") else "") + "<blockquote><p>" + e(r["texto"]) + "</p></blockquote><figcaption><b>" + e(r["nombre"]) + "</b></figcaption></figure>" for r in D["resenas"])
        extra = ('<p style="margin-top:20px"><a class="link" href="' + e(maps_url() or D["google_resenas"]) + '" rel="noopener" target="_blank">Ver todas las reseñas en Google</a></p>') if D.get("google_resenas") else ""
        revs = '<section class="sec"><div class="wrap"><div class="sec-head"><h2>Lo que dicen en Google</h2></div><div class="revs">' + cards + "</div>" + extra + "</div></section>"
        if len(D["resenas"]) == 1:      # una sola: cita grande, no una fila de tarjetas con una tarjeta
            r = D["resenas"][0]
            revs = ('<section class="sec una" aria-label="Reseña en Google"><div class="wrap"><blockquote><p>«' + e(r["texto"].rstrip(".")) + '»</p></blockquote><p class="de">' + e(r["nombre"])
                    + ' en <a class="link" href="' + e(maps_url()) + '" rel="noopener" target="_blank">Google</a></p></div></section>')
    elif D.get("google_resenas") and not visita:
        revs = '<section class="sec" style="padding-top:0"><div class="wrap"><div class="sec-head"><h2>¿Ya las probaste?</h2><p>Tu reseña nos ayuda a que más vecinos nos encuentren.</p></div><a class="btn btn-ghost" href="' + e(D["google_resenas"]) + '" rel="noopener" target="_blank">Déjanos tu reseña en Google</a></div></section>'
    body = f'''<section class="hero con-foto" aria-labelledby="h1">
  <div class="hero-foto"><picture><source media="(min-width:1101px)" srcset="{asset(img("foto-mixto-ancha-1440.webp"))} 1440w, {asset(img("foto-mixto-ancha.webp"))} 2048w" sizes="100vw" width="2048" height="1152"><img src="{asset(img("foto-mixto.webp"))}" alt="Empanadas de maíz y arepas de Sabrositas en un plato oscuro, con una arepa partida que muestra el queso y el bocadillo" width="900" height="900" fetchpriority="high"></picture><img class="plato" data-src="{asset(img("plato.webp"))}" data-chica="{asset(img("plato-720.webp"))}" alt="" width="980" height="980" hidden></div>
  <div class="wrap hero-grid">
    <div>
      <h1 id="h1"><span class="l"><span>Empanadas</span></span><span class="l"><span>y arepas <span class="dor">sabrositas</span></span></span><span class="l"><span>{e(linea3)}</span></span></h1>
      <p class="lede">Papa con carne, papa con pollo y arepa de maíz con queso y bocadillo. Receta de familia, masa de maíz y entrega en tu zona.</p>
      <div class="hero-actions">{wa_btn("Pedir por WhatsApp", "Quiero hacer un pedido.", "hero")}<a class="btn btn-line" href="/reservar/" data-reservar="hero">Reservar para después</a></div>
      <ul class="hero-facts"><li class="estado" data-estado hidden></li>{facts_html}</ul>
    </div>
    <a class="precio-sello" href="#menu"><small>Todo a</small>{money(D["precio_pagina"])}</a>
  </div>
</section>

<section class="sec" id="menu" aria-labelledby="menu-h" style="padding-top:clamp(40px,6vw,72px)">
  <div class="wrap">
    <div class="sec-head"><h2 id="menu-h">Nuestro menú</h2><p>Agrega lo que quieras y cierra el pedido por WhatsApp. Puedes combinar sabores y el ají va incluido.</p></div>
    {menu_grid("h3", lazy=False)}
    {rapidos()}
    <p class="note" style="margin-top:18px;color:var(--texto-2);font-weight:600;font-size:.92rem">Dibujos ilustrativos del menú. Toca cada uno para ver qué lleva. Precio de pedidos por la página, sin domicilio. A domicilio, mínimo {MIN_DOM}.</p>
  </div>
</section>

{sabores()}

<section class="sec oscuro" aria-labelledby="dentro-h">
  <div class="wrap dentro">
    {foto_arepa()}
    <div><h2 id="dentro-h">Y así se ve de verdad</h2>
      <p>Una arepa recién partida: dorada por fuera, blanca y suave por dentro, con el queso derretido y el bocadillo en el centro. Toca la foto para verla entera o partida.</p>
      <div class="hero-actions"><button class="btn btn-aji" type="button" data-add="arepa-maiz-queso">{I["plus"]}<span>Agregar arepa</span></button><span class="price">{money(PID["arepa-maiz-queso"]["precio"])}<small>c/u</small></span></div></div>
  </div>
</section>

<section class="banda" data-banda aria-labelledby="viaje-h">
  <a href="/3d/">
    <span class="marco"><img src="{asset(img("viaje-paila.webp"))}" srcset="{asset(img("viaje-paila-900.webp"))} 900w, {asset(img("viaje-paila.webp"))} 1600w" sizes="100vw" alt="Empanada friéndose en la paila, escena del viaje 3D" width="1600" height="1000" loading="lazy" decoding="async"></span>
    <span class="wrap banda-t"><span class="t" id="viaje-h" role="heading" aria-level="2">Del maíz a tu mano</span><span class="d">Baja por la mazorca, la masa y la paila en 3D, con sonido de cocina.</span><span class="btn btn-aji">Empezar el viaje</span></span>
  </a>
</section>

<section class="sec" aria-labelledby="como-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="como-h">Así pides</h2><p>Sin apps ni comisiones: directo con nosotros.</p></div>
    <ol class="steps linea">
      <li><h3>Arma tu pedido</h3><p>Agrega empanadas y arepas desde el menú. El pedido se guarda mientras navegas.</p></li>
      <li><h3>Envíalo por WhatsApp</h3><p>Pon tu nombre, tu dirección y cómo pagas. Se abre WhatsApp con todo escrito y solo tocas enviar.</p></li>
      <li><h3>Recíbelo calientico</h3><p>Lo freímos al momento y te confirmamos el tiempo de entrega y el total.</p></li>
    </ol>
  </div>
</section>

<section class="sec papel" aria-label="Más formas de pedir" style="padding-block:clamp(40px,6vw,72px)">
  <div class="wrap duo">
    <a class="tile t0" href="/reservar/" data-reservar="portada"><h3>Aparta tu pedido</h3><p>Escoge el día y la hora. Lo recoges recién frito en el local o te lo llevamos.</p><span class="link">Reservar un pedido</span></a>
    <a class="tile t1" href="/pedidos-grandes/"><h3>Pedidos grandes y eventos</h3><p>Cumpleaños, reuniones, oficinas. Te cotizamos por cantidad y coordinamos la hora de entrega.</p><span class="link">Cotizar un pedido grande</span></a>
    <a class="tile t2" href="/domicilios/"><h3>Domicilios{e(EN_CIUDAD)}</h3><p>Zona de cobertura, horario, formas de pago y cómo funciona la entrega.</p><span class="link">Ver zona de entrega</span></a>
  </div>
</section>

{revs}{visita}

<section class="sec" aria-labelledby="faq-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="faq-h">Preguntas rápidas</h2></div>
    {faq_html(preguntas()[:4])}
    <p style="margin-top:22px"><a class="link" href="/preguntas/">Ver todas las preguntas</a></p>
  </div>
</section>

{cta_final("¿Antojado? Pídelas recién fritas", "Escríbenos y te confirmamos tu pedido y la hora de entrega.", "Quiero hacer un pedido.", "cta_final_portada")}'''
    site_ld = {"@context": "https://schema.org", "@type": "WebSite", "name": NEG, "alternateName": CORTA, "url": URL + "/", "inLanguage": "es-CO", "publisher": {"@id": URL + "/#negocio"}}
    title = titulo("Empanadas y arepas en el norte de " + CIUDAD)
    desc = "Empanadas de papa con carne o pollo y arepas con queso y bocadillo a " + money(D["precio_pagina"]) + ", fritas al momento. Domicilio en Suba y Usaquén o en el local de Villa del Prado."
    page("/", title, desc, body, active="", dark=True, schema=[business(), site_ld], pagina="portada",
         head_extra='<link rel="preload" as="image" fetchpriority="high" media="(min-width:1101px)" imagesrcset="' + asset(img("foto-mixto-ancha-1440.webp")) + " 1440w, " + asset(img("foto-mixto-ancha.webp")) + ' 2048w" imagesizes="100vw"><link rel="preload" as="image" fetchpriority="high" media="(max-width:1100px)" href="' + asset(img("foto-mixto.webp")) + '">')

def build_products():
    for p in PRODS:
        others = [o for o in PRODS if o["id"] != p["id"]]
        chips = "".join("<li>" + e(x) + "</li>" for x in p.get("ingredientes", []))
        desc_html = "".join("<p>" + e(x) + "</p>" for x in p.get("descripcion", []))
        pair = PID.get("arepa-maiz-queso") if p["id"] != "arepa-maiz-queso" else others[0]
        pair = pair or others[0]
        vista = f'''<div class="pd-img f-{p["id"]}"><button type="button" data-abre aria-pressed="false" aria-label="Ver qué lleva: {e(", ".join(p["ingredientes"]).lower())}">{pieza(p, True)}</button><span class="ilus">Ilustración</span></div>'''
        if p["id"] == "arepa-maiz-queso":
            vista = '<div class="pd-img real">' + foto_arepa(True) + "</div>"
        body = f'''<section class="page-hero">
  <div class="wrap">
    {crumbs_html([("/", "Inicio"), ("/#menu", "Menú"), ("/" + p["id"] + "/", p["nombre"])])}
    <div class="pd">
      {vista}
      <div>
        <h1>{e(p["nombre"])}{e(EN_CIUDAD)}</h1>
        <p class="lede">{e(p["resumen"])}</p>
        <div class="pd-buy">
          <div class="row"><span class="price">{money(p["precio"])}<small>c/u</small></span>
            <div class="qty" data-qty><button type="button" aria-label="Menos">−</button><output id="qty" aria-live="polite">1</output><button type="button" aria-label="Más">+</button></div></div>
          <div class="actions">
            <button class="add" type="button" data-add="{p["id"]}" data-qty-from="#qty">{I["plus"]}<span>Agregar al pedido</span></button>
            <a class="btn btn-wa" href="https://wa.me/{WA}" data-wa-now="{p["id"]}" data-qty-from="#qty">{I["wa"]}<span>Pedir ya</span></a>
          </div>
        </div>
        <div class="prose">
          {desc_html}
          <h2>Qué lleva</h2>
          <ul class="chips">{chips}</ul>
          <h2>Cómo te llega</h2>
          <p>Se prepara cuando confirmamos tu pedido y sale directo a tu casa. Si quieres ver todo el proceso, del maíz a la paila, mira el <a href="/3d/">viaje 3D de nuestras empanadas</a>.</p>
          <p>Para reuniones o eventos, pídela por cantidad desde <a href="/pedidos-grandes/">pedidos grandes</a>. Para saber si llegamos a tu barrio, revisa <a href="/domicilios/">domicilios</a>.</p>
          <h2>Va bien con</h2>
          <p><a href="/{pair["id"]}/">{e(pair["nombre"])}</a>: {e(pair["resumen"][0].lower() + pair["resumen"][1:])}</p>
        </div>
      </div>
    </div>
  </div>
</section>
<section class="sec papel" aria-labelledby="mas-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="mas-h">Completa tu pedido</h2></div>
    <div class="menu-grid">{"".join(prod_card(o, "h3") for o in others)}</div>
  </div>
</section>
{cta_final("Pídela calientica", "Agrega al pedido y envíalo por WhatsApp, o pide ya con un toque.", "Quiero pedir " + p["nombre"].lower() + ".", "cta_final_" + p["id"])}'''
        prod_ld = {"@context": "https://schema.org", "@type": "Product", "name": p["nombre"], "description": " ".join(p.get("descripcion", [])) or p["resumen"],
                   "image": [URL + img("foto-arepa-partida.webp" if p["id"] == "arepa-maiz-queso" else "p-" + p["id"] + ".webp")], "brand": {"@type": "Brand", "name": NEG}, "category": "Comida colombiana",
                   "offers": {"@type": "Offer", "url": URL + "/" + p["id"] + "/", "price": p["precio"], "priceCurrency": "COP",
                              "availability": "https://schema.org/InStock", "seller": {"@id": URL + "/#negocio"}}}
        title = titulo(p["nombre"] + EN_CIUDAD)
        desc = p["resumen"] + " Ají incluido. Pídela a domicilio en Suba y Usaquén o recógela en Villa del Prado."
        page("/" + p["id"] + "/", title, desc, body, schema=[prod_ld, crumbs_ld([("/", "Inicio"), ("/#menu", "Menú"), ("/" + p["id"] + "/", p["nombre"])])],
             og="og-" + p["id"] + ".jpg", pagina=p["corto"].lower())

def build_domicilios():
    zona = D.get("zona_entrega")
    barrios = D.get("barrios") or []
    info = []
    info.append("<div><b>Zona</b><span>" + (e(zona[0].upper() + zona[1:]) if zona else "Escríbenos tu dirección y te confirmamos si llegamos.") + "</span></div>")
    info.append("<div><b>Horario</b><span>" + (e(D["horario_texto"][0].upper() + D["horario_texto"][1:] + " " + cierres()).rstrip() if D.get("horario_texto") else "Pregúntanos por WhatsApp el horario de hoy.") + "</span></div>")
    info.append("<div><b>Domicilio</b><span>" + (e(D["costo_domicilio"]) if D.get("costo_domicilio") else "El valor depende de tu zona; te lo decimos antes de despachar.") + "</span></div>")
    info.append("<div><b>Pedido mínimo</b><span>" + str(MIN_DOM) + ", entre empanadas y arepas. Para recoger no hay mínimo.</span></div>")
    info.append("<div><b>Pago</b><span>" + e((D.get("pagos") or "efectivo o transferencia").capitalize()) + ".</span></div>")
    if maps_url() and D.get("direccion"):
        info.append('<div><b>El local</b><span>' + e(D["direccion"]) + '. <a href="' + e(maps_url(True)) + '" data-mapa="domicilios" rel="noopener" target="_blank">Cómo llegar</a></span></div>')
    bl = ("<h2>Barrios donde entregamos</h2><ul class='chips'>" + "".join("<li>" + e(b) + "</li>" for b in barrios) + "</ul><p>¿Tu barrio no está en la lista? Escríbenos igual: muchas veces sí llegamos.</p>") if barrios else ""
    body = f'''<section class="page-hero">
  <div class="wrap">
    {crumbs_html([("/", "Inicio"), ("/domicilios/", "Domicilios")])}
    <h1>Empanadas y arepas a domicilio en Suba y Usaquén</h1>
    <p class="lede">Pides por WhatsApp, las freímos al momento y te las llevamos calienticas. Sin apps de domicilios: pides directo a la familia.</p>
    <div class="hero-actions">{wa_btn("Pedir domicilio", "Quiero un domicilio. Mi dirección es: ", "domicilios_hero")}<a class="btn btn-ghost" href="/#menu">Ver el menú</a></div>
  </div>
</section>
<section class="sec" style="padding-top:clamp(28px,4vw,48px)">
  <div class="wrap">
    <div class="info">{"".join(info)}</div>
    <div class="prose" style="margin-top:40px">
      {bl}
      <h2>Cómo funciona</h2>
      <ol class="steps tres">
        <li><h3>Haces el pedido</h3><p>Desde el <a href="/#menu">menú</a> o escribiéndonos directo por WhatsApp.</p></li>
        <li><h3>Confirmamos</h3><p>Te decimos el total con domicilio y el tiempo estimado de entrega.</p></li>
        <li><h3>Freímos y despachamos</h3><p>Salen de la paila al domicilio para que lleguen crocantes.</p></li>
      </ol>
      <h2>¿Es para muchas personas?</h2>
      <p>Si necesitas varias docenas para una reunión, un cumpleaños o la oficina, mira <a href="/pedidos-grandes/">pedidos grandes y eventos</a> para coordinar con tiempo.</p>
      <h2>¿Estás cerca?</h2>
      <p>También puedes pasar por <a href="/empanadas-villa-del-prado/">el local de Villa del Prado</a>, comer ahí o pedir para llevar.</p>
    </div>
  </div>
</section>
{cta_final("Te las llevamos calienticas", "Escríbenos tu dirección y lo que quieres pedir.", "Quiero un domicilio.", "cta_final_domicilios")}'''
    page("/domicilios/", titulo("Empanadas a domicilio en Suba y Usaquén"),
         "Empanadas y arepas a domicilio en Villa del Prado, Mazurén, Colina Campestre, Cedritos y más barrios del norte de " + CIUDAD + ". Pide directo por WhatsApp, sin apps.",
         body, active="domicilios", schema=[crumbs_ld([("/", "Inicio"), ("/domicilios/", "Domicilios")])], pagina="domicilios")

PICAR, COMIDA = 2, 4      # unidades por persona; cuenta orientativa
def cuantas(personas, por):
    """Redondea al múltiplo de tres más cercano hacia arriba, para llevar igual de cada sabor."""
    n = personas * por
    return n + (-n % len(PRODS))

def calculadora():
    precio = D["precio_pagina"]
    filas = "".join("<tr><th scope='row'>" + str(p) + " personas</th>" + "".join("<td>" + str(cuantas(p, x)) + " <span>" + money(cuantas(p, x) * precio) + "</span></td>" for x in (PICAR, COMIDA)) + "</tr>" for p in (10, 20, 30, 50))
    return f'''<section class="sec papel" id="calculadora" aria-labelledby="calc-h">
  <div class="wrap calc">
    <div>
      <h2 id="calc-h">¿Cuántas empanadas por persona?</h2>
      <p>Para picar calcula {PICAR} por persona. Si son la comida, {COMIDA}. Mezcla empanadas y arepas para que haya de todo.</p>
      <form class="calc-form" id="calc" data-precio="{precio}" data-ids="{e(",".join(PID))}">
        <label>¿Cuántas personas son?<input name="personas" type="number" inputmode="numeric" min="1" max="70" value="12"></label>
        <fieldset class="calc-op"><legend>¿Para qué es?</legend>
          <label class="op"><input type="radio" name="por" value="{PICAR}" checked><span>Para picar</span></label>
          <label class="op"><input type="radio" name="por" value="{COMIDA}"><span>Es la comida</span></label></fieldset>
        <p class="calc-r" aria-live="polite"><b id="calc-n">{cuantas(12, PICAR)} unidades</b><span id="calc-d">{cuantas(12, PICAR) // 3} de cada sabor, {money(cuantas(12, PICAR) * precio)} sin domicilio</span></p>
        <button class="btn btn-aji" type="submit">{I["plus"]}<span>Agregar al pedido</span></button>
      </form>
    </div>
    <table class="calc-t"><caption>Cuentas rápidas, con precio sin domicilio</caption>
      <thead><tr><td></td><th scope="col">Para picar</th><th scope="col">Es la comida</th></tr></thead><tbody>{filas}</tbody></table>
  </div>
</section>'''

def build_local():
    """El local: la página para quien busca empanadas en Villa del Prado, Suba o la calle 170."""
    path, nombre = "/empanadas-villa-del-prado/", "El local en Villa del Prado"
    hora = D["horario_texto"]
    items = [
        ("¿Dónde queda el local?", ["En la " + e(D["direccion"][0].lower() + D["direccion"][1:]) + ", localidad de Suba, a pocas cuadras de la calle 170 y de la Autopista Norte."]),
        ("¿A qué hora abren?", ["Atendemos " + e(hora + " " + cierres()).rstrip()]),
        ("¿Puedo recoger mi pedido?", ["Sí. <a href=\"/reservar/\">Resérvalo</a> para la hora en que pasas, o escríbenos por WhatsApp antes de salir."]),
        ("¿Cómo puedo pagar?", ["Con " + e(D["pagos"]) + "."]),
    ]
    info = [("Dirección", e(D["direccion"]) + ", " + e(CIUDAD)), ("Horario", e(hora[0].upper() + hora[1:] + " " + cierres()).rstrip()), ("Para comer", "En el local o para llevar, con ají incluido."), ("Pago", e(D["pagos"][0].upper() + D["pagos"][1:]) + ".")]
    body = f'''<section class="page-hero">
  <div class="wrap">
    {crumbs_html([("/", "Inicio"), (path, nombre)])}
    <div class="local">
      <div>
        <h1>Empanadas en Villa del Prado, Suba</h1>
        <p class="lede">Empanadas de papa con carne, de papa con pollo y arepas con queso y bocadillo, fritas al momento a la altura de la calle 171.</p>
        <p class="estado" data-estado hidden></p>
        <div class="hero-actions"><a class="btn btn-aji" href="{e(maps_url(True))}" data-mapa="local" rel="noopener" target="_blank">{I["pin"]}<span>Cómo llegar</span></a>{wa_btn("Pedir para recoger", "Quiero pedir para recoger en el local.", "local_hero")}</div>
      </div>
      <img class="local-foto" src="{asset(img("foto-local.webp"))}" srcset="{asset(img("foto-local-720.webp"))} 720w, {asset(img("foto-local.webp"))} 1280w" sizes="(max-width:860px) 92vw, 560px" width="1280" height="960" alt="Tres empanadas de maíz de Sabrositas en un plato oscuro" fetchpriority="high">
    </div>
  </div>
</section>
<section class="sec" style="padding-top:clamp(28px,4vw,48px)">
  <div class="wrap">
    <div class="info">{"".join("<div><b>" + a + "</b><span>" + b + "</span></div>" for a, b in info)}</div>
    <div class="prose" style="margin-top:40px">
      <h2>Cómo encontrarnos</h2>
      <p>Estamos sobre la carrera 49B, entre las calles 171 y 172, en el barrio Villa del Prado. Quedamos a pocas cuadras de la calle 170 y del Portal del Norte de TransMilenio.</p>
      <p>Somos vecinos de la Universidad ECCI, sede calle 170, y de la Liga de Tenis de Bogotá. Buen plan para después de clase o de entrenar.</p>
      <h2>Qué hay para comer</h2>
      <ul>{"".join('<li><a href="/' + p["id"] + '/">' + e(p["nombre"]) + "</a>: " + e(p["resumen"][0].lower() + p["resumen"][1:]) + "</li>" for p in PRODS)}</ul>
      <h2>¿Prefieres quedarte en casa?</h2>
      <p>Llevamos a Villa del Prado, Britalia, Mazurén, Nueva Zelandia y otros barrios cercanos. Mira la <a href="/domicilios/">zona de domicilios</a>. Si es para un grupo, empieza por <a href="/pedidos-grandes/">pedidos grandes</a>.</p>
      <p><a class="link" href="{e(D["google_resenas"])}" rel="noopener" target="_blank">¿Ya viniste? Deja tu reseña en Google</a></p>
    </div>
  </div>
</section>
<section class="sec papel" aria-labelledby="lf-h"><div class="wrap"><div class="sec-head"><h2 id="lf-h">Antes de venir</h2></div>{faq_html(items)}</div></section>
{cta_final("Pide y pasa a recoger", "Escríbenos qué quieres y a qué hora llegas.", "Quiero pedir para recoger en el local.", "cta_final_local")}'''
    page(path, titulo("Empanadas en Villa del Prado, Suba"),
         "Empanadas y arepas fritas al momento en la " + D["direccion"].split(",")[0].lower().replace("49b", "49B") + ", Villa del Prado. " + hora[0].upper() + hora[1:] + " Para comer ahí o llevar.",
         body, schema=[business(), crumbs_ld([("/", "Inicio"), (path, nombre)])], pagina="el local")

def build_grandes():
    body = f'''<section class="page-hero">
  <div class="wrap">
    {crumbs_html([("/", "Inicio"), ("/pedidos-grandes/", "Pedidos grandes")])}
    <h1>Empanadas para eventos y pedidos grandes{e(EN_CIUDAD)}</h1>
    <p class="lede">Cumpleaños, reuniones familiares, oficinas, novenas o la previa del partido. Te cotizamos por cantidad y coordinamos la hora para que lleguen recién fritas.</p>
  </div>
</section>
<section class="sec" style="padding-top:clamp(28px,4vw,48px)">
  <div class="wrap pd" style="align-items:start">
    <div class="form aparta">
      <h2 style="font-size:var(--fs-2)">Aparta tu fecha</h2>
      <p>Di cuántas quieres, el día, la hora y la dirección. Ves el total al instante y te confirmamos por WhatsApp.</p>
      <a class="btn btn-aji" href="/reservar/#evento" data-reservar="grandes">Reservar para un evento</a>
      {wa_btn("Preguntar por WhatsApp", "Quiero cotizar un pedido grande.", "grandes")}
      <p class="fine">Entregamos pedidos grandes de lunes a sábado, de {h12(RES["evento"]["desde"])} a {h12(RES["evento"]["hasta"])}</p>
    </div>
    <div class="prose">
      <h2 style="margin-top:0">Qué puedes pedir</h2>
      <ul>{"".join('<li><a href="/' + p["id"] + '/">' + e(p["nombre"]) + "</a></li>" for p in PRODS)}</ul>
      <p>Puedes combinar sabores en el mismo pedido. Si no sabes cuántas llevar, usa <a href="#calculadora">la calculadora</a>.</p>
      <h2>Para que todo salga bien</h2>
      <ul>
        <li>Escríbenos con tiempo para confirmar disponibilidad en la fecha.</li>
        <li>Acordamos la hora de entrega para freírlas justo antes.</li>
        <li>Te confirmamos el total y el domicilio por WhatsApp antes de empezar.</li>
      </ul>
      <p>¿Es algo más pequeño? Pide directo desde el <a href="/#menu">menú</a> o revisa <a href="/domicilios/">domicilios</a>.</p>
    </div>
  </div>
</section>
{calculadora()}
{cta_final("¿Prefieres hablarlo directo?", "Escríbenos y cuadramos cantidades, sabores y hora.", "Quiero cotizar un pedido grande.", "cta_final_grandes")}'''
    page("/pedidos-grandes/", titulo("Empanadas para eventos en " + CIUDAD + ", por docenas"),
         "Calcula cuántas empanadas por persona necesitas y cuánto cuestan. Por docenas para cumpleaños, oficinas y reuniones en el norte de " + CIUDAD + ". Reserva la fecha en línea.",
         body, active="grandes", schema=[crumbs_ld([("/", "Inicio"), ("/pedidos-grandes/", "Pedidos grandes")])], pagina="pedidos grandes")

def h12(t):
    h, m = t.split(":")
    return str(int(h) % 12 or 12) + ":" + m + (" a.m." if int(h) < 12 else " p.m.")

DIAS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
def reglas():
    """Las mismas reglas para el formulario y para el servidor."""
    return {"modos": {"recoger": RES["local"], "domicilio": RES["local"], "evento": RES["evento"]}, "cada_min": RES["cada_min"], "min_domicilio": MIN_DOM, "dias": RES["dias"], "max_unidades": RES["max_unidades"],
            "dias_semana": [i for i, n in enumerate(DIAS_EN) if any(n in h["dias"] for h in D["horario"])], "cerradas": D.get("fechas_cerradas") or []}

def build_reservar():
    path = "/reservar/"
    filas = "".join(f'''<div class="r-prod"><img src="{asset(img("t-" + p["id"] + ".webp"))}" alt="" width="64" height="64"><div><b>{e(p["nombre"])}</b><span>{money(p["precio"])} c/u</span></div>
          <div class="qty"><button type="button" data-r="-1" aria-label="Quitar {e(p["nombre"])}">−</button><input name="n-{p["id"]}" data-id="{p["id"]}" type="number" inputmode="numeric" min="0" max="{RES["max_unidades"]}" value="0" aria-label="Cantidad de {e(p["nombre"])}"><button type="button" data-r="1" aria-label="Agregar {e(p["nombre"])}">+</button></div></div>''' for p in PRODS)
    modos = "".join(f'''<label class="op"><input type="radio" name="modo" value="{v}"{" checked" if v == "recoger" else ""}><span><b>{t}</b>{d}</span></label>''' for v, t, d in (
        ("recoger", "Paso por el local", "Para llevar o comer ahí"), ("domicilio", "A domicilio", "Suba y Usaquén, mínimo " + str(MIN_DOM)), ("evento", "Para un evento", "Desde las " + h12(RES["evento"]["desde"]))))
    items = [
        ("¿Cuándo queda confirmada mi reserva?", ["Cuando te respondemos por WhatsApp. Mientras tanto queda como solicitada."]),
        ("¿Puedo reservar una mesa?", ["Aquí reservas el pedido, no la mesa. Si vienes con un grupo, cuéntanos en la nota cuántos son y te decimos cómo está el local."]),
        ("¿Tengo que pagar para reservar?", ["En esta página no se paga nada. Puedes pagar con " + e(D["pagos"]) + "."]),
        ("¿Y si cambio de planes?", ["Escríbenos por WhatsApp con tu nombre y la hora que habías pedido."]),
    ]
    body = f'''<section class="page-hero r-hero">
  <div class="wrap">
    {crumbs_html([("/", "Inicio"), (path, "Reservar")])}
    <h1>Reserva tu pedido</h1>
    <p class="lede">Escoge el día y la hora, y las freímos para ese momento.</p>
  </div>
</section>
<section class="sec r-sec">
  <div class="wrap r-grid">
    <form class="r-form" id="reserva" data-clarity-mask="true" novalidate>
      <fieldset id="r-que"><legend>¿Qué quieres?</legend>
        {filas}
        <div class="r-atajos"><span>Surtidas:</span><button type="button" data-surtido="4">12</button><button type="button" data-surtido="8">24</button><button type="button" data-surtido="16">48</button><button type="button" data-surtido="32">96</button></div>
      </fieldset>
      <fieldset id="r-cuando"><legend>¿Cómo y cuándo?</legend>
        <div class="r-modos">{modos}</div>
        <div class="r-dias" id="r-dias" role="radiogroup" aria-label="Día"></div>
        <div class="r-horas" id="r-horas" role="radiogroup" aria-label="Hora"></div>
      </fieldset>
      <fieldset id="r-quien"><legend>¿A nombre de quién?</legend>
        <label>Tu nombre<input name="nombre" autocomplete="name" maxlength="60"></label>
        <label>Tu WhatsApp<input name="telefono" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="300 000 0000"></label>
        <div class="r-dir" id="r-dir"><div><label>Dirección y barrio<input name="direccion" autocomplete="street-address" maxlength="140"></label></div></div>
        <label>Nota (opcional)<input name="nota" maxlength="200" placeholder="Cuántos son, portería, algo especial"></label>
        <label class="r-trampa" aria-hidden="true">Página<input name="pagina" tabindex="-1" autocomplete="off"></label>
        <label class="chk"><input type="checkbox" name="acepta"><span>Autorizo que usen estos datos para atender mi reserva. <a href="/privacidad/">Privacidad</a></span></label>
      </fieldset>
      <p class="r-error" id="r-error" role="alert"></p>
      <button class="btn btn-aji" type="submit" id="r-enviar"><span>Pedir la reserva</span></button>
      <noscript><p>Para reservar, escríbenos por <a href="https://wa.me/{WA}">WhatsApp</a>.</p></noscript>
    </form>
    <aside class="r-lado"><div class="comanda" id="comanda" data-clarity-mask="true" tabindex="-1" aria-live="polite">
      <p class="c-neg">{e(NEG)}</p>
      <p class="c-est" id="c-est">Tu reserva</p>
      <p class="c-cuando" id="c-cuando">Escoge día y hora</p>
      <ul id="c-items"></ul>
      <p class="c-tot"><span>Total</span><b id="c-total">$0</b></p>
      <p class="c-nota" id="c-nota">Te confirmamos el total y el pago por WhatsApp.</p>
      <div class="c-acc" id="c-acc" hidden></div>
    </div></aside>
  </div>
</section>
<section class="sec papel" aria-labelledby="rf-h"><div class="wrap"><div class="sec-head"><h2 id="rf-h">Antes de reservar</h2></div>{faq_html(items)}</div></section>'''
    page(path, titulo("Reserva empanadas para el día que quieras"),
         "Reserva empanadas y arepas para un día y una hora. Recógelas recién fritas en Villa del Prado, pídelas a domicilio o apártalas para un evento en el norte de " + CIUDAD + ".",
         body, active="reservar", schema=[crumbs_ld([("/", "Inicio"), (path, "Reservar")])], pagina="reservar",
         tail_extra="<script>window.SAB_RES=" + json.dumps(reglas()) + ';</script>\n<script src="' + asset("/js/reservar.js") + '" defer></script>', body_cls="p-reservar")

def build_servidor():
    """Funciones de Cloudflare: guardan la reserva y alimentan /panel/. No son archivos públicos."""
    shutil.copytree(os.path.join(SRC, "servidor"), os.path.join(OUT, "functions"), ignore=shutil.ignore_patterns("*.sql", ".*"), dirs_exist_ok=True)
    n = dict(reglas(), guardar_dias=RES["guardar_dias"], precios={p["id"]: p["precio"] for p in PRODS}, nombres={p["id"]: p["nombre"] for p in PRODS})
    open(os.path.join(OUT, "functions", "_negocio.js"), "w", encoding="utf-8").write("export const N = " + json.dumps(n, ensure_ascii=False) + ";\n")
    shutil.copytree(os.path.join(SRC, "panel"), os.path.join(OUT, "panel"), dirs_exist_ok=True)
    open(os.path.join(OUT, "_redirects"), "w").write("/wrangler.toml / 301\n")      # Pages lo sube junto con el sitio
    open(os.path.join(OUT, "wrangler.toml"), "w").write('name = "sabrositas-de-mi-tierra"\ncompatibility_date = "2026-09-01"\npages_build_output_dir = "."\n\n[[durable_objects.bindings]]\nname = "ALMACEN"\nclass_name = "Reservas"\nscript_name = "sabrositas-reservas"\n')

def build_preguntas():
    items = preguntas()
    body = f'''<section class="page-hero">
  <div class="wrap">
    {crumbs_html([("/", "Inicio"), ("/preguntas/", "Preguntas frecuentes")])}
    <h1>Preguntas frecuentes</h1>
    <p class="lede">Lo que más nos preguntan por WhatsApp sobre pedidos, domicilios y nuestras empanadas.</p>
  </div>
</section>
<section class="sec" style="padding-top:clamp(28px,4vw,48px)">
  <div class="wrap">{faq_html(items)}
    <p style="margin-top:26px;font-weight:700">¿No está tu pregunta? {wa_btn("Pregúntanos por WhatsApp", "Tengo una pregunta: ", "preguntas", "link")}</p>
  </div>
</section>
{cta_final("¿Listo para pedir?", "Arma tu pedido en el menú y envíalo por WhatsApp.", "Quiero hacer un pedido.", "cta_final_preguntas")}'''
    page("/preguntas/", titulo("Horario, domicilios y pagos"),
         "Horario, dirección, domicilios, medios de pago, ají y pedidos grandes de " + NEG + ", empanadas y arepas en Villa del Prado, " + CIUDAD + ".",
         body, active="preguntas", schema=[faq_ld(items), crumbs_ld([("/", "Inicio"), ("/preguntas/", "Preguntas frecuentes")])], pagina="preguntas")

def build_3d():
    vcss = open(os.path.join(SRC, "viaje", "viaje.css"), encoding="utf-8").read()
    pasos = [
        ("El maizal", "Todo empieza con maíz amarillo. La mazorca se deshoja y se desgrana."),
        ("La masa", "El grano se muele y se amasa hasta que la masa queda suave y se deja estirar."),
        ("El disco", "Con el rodillo se abre la masa en un disco delgado, parejo para que fría bien."),
        ("El relleno", "Va la papa con carne guisada, o con pollo desmechado. Se dobla en media luna y se cierra el borde."),
        ("La paila", "Aceite bien caliente. Se fríe cuando llega tu pedido, se voltea y sale doradita."),
        ("A tu mano", "Sale crocante y calientica, lista para comer junto a una arepa de maíz con queso y bocadillo."),
    ]
    receta = "".join("<li><div><h3>" + e(t) + "</h3><p>" + e(d) + "</p></div></li>" for t, d in pasos)
    body = f'''<section class="viaje" id="viaje" aria-labelledby="v-h">
  <div class="stage">
    <div class="poster" style="background-image:url({img("viaje-poster.webp")})" aria-hidden="true"></div>
    <canvas id="gl" aria-hidden="true"></canvas>
    <div id="harina" aria-hidden="true"></div>
    <div class="v-ui">
      <div class="v-title" id="v-title">
        <h1 id="v-h">Del maíz a tu mano</h1>
        <p>Así se hace una empanada de {e(NEG)}. Baja despacio.</p>
      </div>
      <div class="v-tools">
        <a class="chipbtn" href="#receta" data-skip>{I["skip"]}<span>Saltar el viaje</span></a>
        <button class="chipbtn" id="sound" type="button" aria-pressed="false">{I["sound"]}<span>Oír la cocina</span></button>
      </div>
      <div class="v-hint" id="v-hint" aria-hidden="true"><span>Desliza para empezar</span><i></i></div>
      <div class="cap" id="cap" aria-live="polite"><div class="n" id="cap-n">01</div><h2 id="cap-t">El maizal</h2><p id="cap-s"></p></div>
      <div class="v-final" id="v-final"><div class="v-final-in">
        <h2>Ya está lista. ¿Te la llevamos?</h2>
        <p>Pide ahora y la freímos para ti.</p>
        <div class="hero-actions">{wa_btn("Pedir por WhatsApp", "Vi el viaje 3D y quiero pedir.", "viaje_final")}<a class="btn btn-line" href="#pide" data-skip>Ver el menú</a></div>
      </div></div>
      <div class="bar"><div class="bar-line" id="bar-line"><span id="bar-fill"></span></div><span id="bar-idx">01 / 06</span></div>
    </div>
  </div>
</section>
<section class="sec receta" id="receta" aria-labelledby="receta-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="receta-h">La receta, paso a paso</h2><p>Lo mismo que viste en el viaje, en palabras.</p></div>
    <ol>{receta}</ol>
  </div>
</section>
<section class="sec papel" id="pide" aria-labelledby="pide-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="pide-h">Ahora, pídelas</h2><p>Agrega al pedido y envíalo por WhatsApp.</p></div>
    {menu_grid("h3")}
  </div>
</section>
{cta_final("Recién salidas de la paila", "Te confirmamos el pedido y la hora de entrega por WhatsApp.", "Vi el viaje 3D y quiero pedir.", "cta_final_3d")}'''
    loader = f'''<div id="loader" role="status" aria-live="polite"><div class="load-in">
  <div class="grano" aria-hidden="true"><div class="fillw"><span id="load-fill"></span></div><svg viewBox="0 0 64 84"><path d="M32 2C14 2 4 22 4 44c0 22 12 38 28 38s28-16 28-38C60 22 50 2 32 2z" fill="none" stroke="#F6C56B" stroke-width="3"/></svg></div>
  <div class="load-row"><span>Calentando la paila</span><span id="load-n">000</span></div>
</div></div>'''
    head = ("<style>" + vcss + "</style>\n" + '<link rel="preload" as="script" href="' + asset("/js/three.min.js") + '">' +
            '<link rel="preload" as="image" href="' + img("viaje-poster.webp") + '">')
    tail = (loader + '\n<script>window.VIAJE_LIBS={three:"' + asset("/js/three.min.js") + '",lenis:"' + asset("/js/lenis.min.js") + '"};</script>\n'
            '<script src="' + asset("/js/viaje.js") + '" defer></script>')
    vid = {"@context": "https://schema.org", "@type": "WebPage", "name": "Del maíz a tu mano: así se hace una empanada", "url": URL + "/3d/",
           "description": "Viaje 3D por el proceso de una empanada de " + NEG + ": maíz, masa, relleno, paila y plato.", "isPartOf": {"@id": URL + "/#negocio"},
           "primaryImageOfPage": URL + img("og-3d.jpg")}
    page("/3d/", "Del maíz a tu mano: así se hace una empanada | " + NEG,
         "Un viaje 3D por la cocina de " + NEG + ": la mazorca, la masa de maíz, el relleno de papa con carne, la paila y el plato. Mira cómo hacemos cada empanada.",
         body, active="3d", dark=True, schema=[vid, crumbs_ld([("/", "Inicio"), ("/3d/", "Viaje 3D")])], og="og-3d.jpg", pagina="viaje 3D",
         head_extra=head, tail_extra=tail, body_cls="p-viaje")

def build_privacidad():
    body = f'''<section class="page-hero">
  <div class="wrap">
    {crumbs_html([("/", "Inicio"), ("/privacidad/", "Privacidad")])}
    <h1>Privacidad y tratamiento de datos personales</h1>
    <p class="lede">Cómo usamos los datos que nos compartes al hacer un pedido.</p>
  </div>
</section>
<section class="sec" style="padding-top:clamp(28px,4vw,48px)">
  <div class="wrap prose">
    <h2>Quién es responsable</h2>
    <p>{e(NEG)}, negocio familiar{e(EN_CIUDAD)}. Puedes escribirnos por <a href="https://wa.me/{WA}" data-wa="Tengo una consulta sobre mis datos personales." data-origen="privacidad">WhatsApp</a> para cualquier consulta sobre tus datos.</p>
    <h2>Qué datos recibimos</h2>
    <p>Cuando haces un pedido por WhatsApp nos compartes tu nombre, tu número, tu dirección y lo que quieres pedir. El pedido del carrito se arma en tu navegador y se envía directamente a WhatsApp: la página no lo guarda.</p>
    <h2>Si haces una reserva</h2>
    <p>Con tu autorización guardamos tu nombre, tu número de WhatsApp, lo que pediste, el día, la hora, la nota y, si es a domicilio, la dirección. Solo los ve el negocio, con clave. Se borran {RES["guardar_dias"]} días después de la fecha de la reserva, o antes si nos lo pides. Para frenar abusos guardamos por poco tiempo una huella cifrada de tu conexión, que no permite saber quién eres.</p>
    <h2>Lo que queda en tu navegador</h2>
    <p>Tu pedido en curso se guarda solo en tu propio navegador (almacenamiento local) para que no se pierda mientras navegas. Puedes borrarlo vaciando el pedido.</p>
    <p>Al enviar un pedido, tu navegador recuerda qué productos pediste para que puedas repetirlo. Tu nombre, tu dirección y tu forma de pago solo quedan guardados en tu dispositivo si marcas «Recordar mis datos en este dispositivo». Si quitas la marca, se borran.</p>
    <h2>Para qué los usamos</h2>
    <ul><li>Preparar y entregar tu pedido.</li><li>Confirmarte el total, el tiempo de entrega y resolver novedades.</li><li>Responder tus preguntas.</li></ul>
    <p>No vendemos ni compartimos tus datos con terceros para publicidad.</p>
    <h2>Analítica</h2>
    <p>Medimos visitas de forma agregada para saber qué páginas sirven. Si en algún momento usamos herramientas que requieran cookies, te pediremos permiso antes de activarlas.</p>
    <h2>Tus derechos</h2>
    <p>De acuerdo con la Ley 1581 de 2012, puedes conocer, actualizar, rectificar y pedir que eliminemos tus datos personales, y revocar la autorización que nos diste. Escríbenos por WhatsApp y lo atendemos.</p>
    <p>Última actualización: {HOY}.</p>
  </div>
</section>'''
    page("/privacidad/", "Privacidad y datos personales | " + NEG, "Cómo trata " + NEG + " los datos que compartes al hacer un pedido por WhatsApp.",
         body, schema=[crumbs_ld([("/", "Inicio"), ("/privacidad/", "Privacidad")])], pagina="privacidad")

def build_404():
    body = f'''<section class="page-hero" style="min-height:70vh">
  <div class="wrap">
    <h1>Esta empanada se nos quemó</h1>
    <p class="lede">La página que buscas no existe o cambió de lugar. Pero el menú sí está calientico.</p>
    <div class="hero-actions"><a class="btn btn-aji" href="/#menu">Ver el menú</a>{wa_btn("Pedir por WhatsApp", "Quiero hacer un pedido.", "404", "btn btn-ghost")}</div>
  </div>
</section>
<section class="sec papel"><div class="wrap">{menu_grid("h2")}</div></section>'''
    page("/404.html", "Página no encontrada | " + NEG, "La página no existe. Mira el menú de " + NEG + ".", body, pagina="404", noindex=True)

# ================================================================ archivos de servidor
def build_server_files():
    # lastmod solo cambia cuando cambia el texto de la página: así Google le cree
    import re
    reg = os.path.join(SRC, "fechas.json")
    fechas = json.load(open(reg, encoding="utf-8")) if os.path.exists(reg) else {}
    urls = []
    for path, noidx, texto, foto in PAGES:
        if noidx or path.endswith(".html"):
            continue
        h = hashlib.md5(re.sub(r"\?v=\w+|" + HOY, "", texto).encode()).hexdigest()[:12]
        if (fechas.get(path) or [""])[0] != h:
            fechas[path] = [h, HOY]
        urls.append("  <url><loc>" + URL + path + "</loc><lastmod>" + fechas[path][1] + "</lastmod><image:image><image:loc>" + URL + foto + "</image:loc></image:image></url>")
    json.dump(fechas, open(reg, "w", encoding="utf-8"), indent=1)
    w = lambda n, t: open(os.path.join(OUT, n), "w", encoding="utf-8").write(t)
    from urllib.parse import unquote
    w("favicon.svg", unquote(FAVICON_SVG.split(",", 1)[1]))
    w("manifest.webmanifest", json.dumps({"name": NEG, "short_name": CORTA, "lang": "es-CO", "start_url": "/", "display": "browser", "background_color": "#FFFAEE", "theme_color": "#2B1A10",
        "icons": [{"src": img("icono-192.png"), "sizes": "192x192", "type": "image/png"}, {"src": img("logo.png"), "sizes": "512x512", "type": "image/png"}]}, ensure_ascii=False))
    shutil.copy(os.path.join(SRC, "favicon.ico"), os.path.join(OUT, "favicon.ico"))
    if D.get("indexnow"):
        w(D["indexnow"] + ".txt", D["indexnow"])
    w("llms.txt", "# " + NEG + "\n\n> Negocio familiar de empanadas y arepas en Villa del Prado, Suba, " + CIUDAD + ", Colombia.\n\n"
      + "- Dirección: " + D["direccion"] + ", " + CIUDAD + "\n- Horario: " + (D["horario_texto"] + " " + cierres()).strip() + "\n- WhatsApp: +" + WA + "\n- Domicilios: " + D["zona_entrega"] + "\n- Pedido mínimo a domicilio: " + str(MIN_DOM) + " unidades\n- Pagos: " + D["pagos"] + "\n- Se puede comer en el local o pedir para llevar. El ají va incluido.\n\n## Menú (precio por la página, sin domicilio)\n\n"
      + "".join("- [" + p["nombre"] + "](" + URL + "/" + p["id"] + "/): " + money(p["precio"]) + " COP. " + p["resumen"] + "\n" for p in PRODS)
      + "\n## Páginas\n\n- [El local](" + URL + "/empanadas-villa-del-prado/)\n- [Domicilios](" + URL + "/domicilios/)\n- [Reservar un pedido para un día y una hora](" + URL + "/reservar/)\n- [Pedidos grandes y calculadora](" + URL + "/pedidos-grandes/)\n- [Preguntas](" + URL + "/preguntas/)\n")
    open(os.path.join(OUT, "sitemap.xml"), "w", encoding="utf-8").write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + "\n".join(urls) + "\n</urlset>\n")
    open(os.path.join(OUT, "robots.txt"), "w", encoding="utf-8").write("User-agent: *\nAllow: /\n\nSitemap: " + URL + "/sitemap.xml\n")
    open(os.path.join(OUT, "_headers"), "w", encoding="utf-8").write("""/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Strict-Transport-Security: max-age=31536000

/panel/*
  Cache-Control: no-store
  X-Robots-Tag: noindex, nofollow
  X-Frame-Options: DENY

/js/*
  Cache-Control: public, max-age=31536000, immutable
/css/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/img/*
  Cache-Control: public, max-age=2592000
""")

# ================================================================ main
def main():
    if os.path.exists(OUT):
        try:
            shutil.rmtree(OUT)
        except OSError:
            print("Aviso: no se pudo limpiar public/, se sobrescriben los archivos.")
    for d in ("css", "js", "img"):
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
    shutil.copy(os.path.join(SRC, "sitio", "site.css"), os.path.join(OUT, "css", "site.css"))
    shutil.copy(os.path.join(SRC, "sitio", "site.js"), os.path.join(OUT, "js", "site.js"))
    shutil.copy(os.path.join(SRC, "sitio", "reservar.js"), os.path.join(OUT, "js", "reservar.js"))
    shutil.copy(os.path.join(SRC, "viaje", "viaje.js"), os.path.join(OUT, "js", "viaje.js"))
    for f in ("three.min.js", "lenis.min.js"):
        shutil.copy(os.path.join(SRC, "vendor", f), os.path.join(OUT, "js", f))
    shutil.copytree(os.path.join(SRC, "fonts"), os.path.join(OUT, "fonts"), dirs_exist_ok=True)
    imgdir = os.path.join(SRC, "img")
    if os.path.isdir(imgdir):
        for f in os.listdir(imgdir):
            if not f.startswith("."):
                shutil.copy(os.path.join(imgdir, f), os.path.join(OUT, "img", f))
    build_home(); build_products(); build_domicilios(); build_local(); build_grandes(); build_reservar(); build_preguntas(); build_3d(); build_privacidad(); build_404()
    build_server_files(); build_servidor()

    print("Listo: " + str(len(PAGES)) + " páginas en public/")
    falta = []
    if not CIUDAD: falta.append("ciudad")
    if not WA: falta.append("whatsapp")
    if not D.get("zona_entrega"): falta.append("zona_entrega")
    if not D.get("horario_texto"): falta.append("horario_texto")
    if not D.get("precios_confirmados"): falta.append("precios_confirmados (revisa los precios y pon true)")
    if not D.get("instagram"): falta.append("instagram")
    if falta:
        print("Pendiente en datos.json: " + ", ".join(falta))
    missing = [n for n in ("viaje-poster.webp", "og-sabrositas.jpg") if not os.path.exists(os.path.join(OUT, "img", n))]
    if missing:
        print("Faltan imágenes en fuente/img: " + ", ".join(missing))

if __name__ == "__main__":
    main()
