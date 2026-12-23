#!/usr/bin/env python3
"""Tarjeta para el mostrador (media carta) con el QR que abre la reseña en Google.
El QR sale de google_resenas en datos.json y está en menu/qr-resena.svg. Uso: python3.12 menu/crear-tarjeta.py"""
import importlib.util, os, tempfile
AQUI = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location("menu", os.path.join(AQUI, "crear-menu.py")); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
qr = open(os.path.join(AQUI, "qr-resena.svg")).read()
dib = m.arte.svg(m.arte.armado("empanada-papa-carne"), 300, 190, "-20 35 840 535")
html = f'''<!doctype html><meta charset="utf-8">{m.arte.FUENTES}<style>@page{{size:528px 816px;margin:0}}*{{margin:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.t{{width:528px;height:816px;background:#2334B5;color:#fff;font-family:'Nunito Sans';font-weight:700;padding:44px 46px;position:relative;overflow:hidden}}
h1{{font-family:'Baloo 2';font-weight:800;font-size:76px;line-height:.9;letter-spacing:-2px}}h1 i{{display:block;font-style:normal;color:#FFCE3A}}
p{{font-size:24px;line-height:1.35;margin-top:16px;max-width:400px}}
.q{{position:absolute;left:46px;bottom:128px;width:290px;height:290px;border-radius:20px;overflow:hidden;background:#fff}}.q svg{{width:290px;height:290px;display:block}}
.d{{position:absolute;right:-78px;bottom:190px}}.d svg{{overflow:visible}}
.b{{position:absolute;left:0;right:0;bottom:0;height:94px;background:#FFCE3A;color:#1B1464;padding:0 46px;display:flex;align-items:center;font-family:'Baloo 2';font-weight:800;font-size:31px}}</style>
<div class="t"><h1>¿Te gustó?<i>Cuéntalo en Google</i></h1><p>Apunta la cámara al código. Tu reseña ayuda a que más vecinos nos encuentren.</p><div class="d">{dib}</div><div class="q">{qr}</div><div class="b">Sabrositas de mi tierra</div></div>'''
s = lambda x: os.path.join(AQUI, x)
with tempfile.TemporaryDirectory() as t:
    m.chrome(["--no-pdf-header-footer", "--print-to-pdf=" + s("tarjeta-resena.pdf")], html, t, "a")
    m.chrome(["--window-size=528,816", "--force-device-scale-factor=2", "--screenshot=" + s("tarjeta-resena.png")], html, t, "b")
print("Listo")
