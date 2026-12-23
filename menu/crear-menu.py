#!/usr/bin/env python3
"""Menú del negocio, en dos piezas que no se mezclan:
  menu-local.pdf / .png     para imprimir (carta), con precio_local
  menu-domicilios.png       para WhatsApp y redes (1080x1350), con precio_pagina
Los precios salen de datos.json. Uso: python3.12 menu/crear-menu.py"""
import importlib.util, json, os, subprocess, tempfile
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)
sp = importlib.util.spec_from_file_location("arte", os.path.join(RAIZ, "fuente/arte/crear-arte.py")); arte = importlib.util.module_from_spec(sp); sp.loader.exec_module(arte)
D = json.load(open(os.path.join(RAIZ, "datos.json"), encoding="utf-8"))
pesos = lambda n: "$" + f"{n:,}".replace(",", ".")
QR = open(os.path.join(AQUI, "qr.svg")).read()
NOMBRES = {"empanada-papa-carne": ("Papa con carne", "Empanada de masa de maíz"), "empanada-papa-pollo": ("Papa con pollo", "Empanada de masa de maíz"), "arepa-maiz-queso": ("Queso y bocadillo", "Arepa de maíz")}

CSS = '''@page{size:816px 1056px;margin:0}*{margin:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Nunito Sans',sans-serif;font-weight:700;color:#fff}
.h{position:relative;width:816px;height:var(--alto);background:#2334B5;overflow:hidden}
.marca{position:absolute;left:52px;top:38px;font-family:'Baloo 2';font-weight:800;line-height:.86;letter-spacing:-2px}
.marca b{display:block;font-size:104px}.marca i{display:block;font-style:normal;font-size:61px;color:#FF9A2E;letter-spacing:-1px;margin-top:4px}
.precio{position:absolute;right:38px;top:34px;width:212px;height:212px;border-radius:50%;background:#FFCE3A;color:#1B1464;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:'Baloo 2';transform:rotate(7deg);line-height:.9}
.precio small{font-size:30px;font-weight:700}.precio b{font-size:57px;letter-spacing:-2px}
.fila{position:absolute;left:0;width:816px;height:var(--fila);display:flex;align-items:center;gap:22px;padding:0 52px}
.fila:nth-of-type(even){flex-direction:row-reverse;background:#1C2A98}
.fila .d{flex:0 0 330px;height:var(--fila);display:grid;place-items:center}.fila svg{overflow:visible}
.fila p{font-size:24px;color:#FFE08A}.fila h2{font-family:'Baloo 2';font-weight:800;font-size:62px;line-height:.92;letter-spacing:-1px;margin-top:4px}
.pie{position:absolute;left:0;right:0;bottom:0;height:var(--pie);background:#FFCE3A;color:#1B1464;display:flex;align-items:center;gap:28px;padding:0 52px}
.pie .qr{flex:none;width:138px;height:138px;border-radius:10px;overflow:hidden}.pie .qr svg{width:138px;height:138px}
.pie h3{font-family:'Baloo 2';font-weight:800;font-size:37px;line-height:1}.pie p{font-size:18.5px;line-height:1.38;margin-top:6px}'''

def hoja(precio, alto, fila, pie_h, pie):
    filas = ""
    for i, p in enumerate(D["productos"]):
        n, t = NOMBRES[p["id"]]
        filas += f'<section class="fila" style="top:{alto - pie_h - (3 - i) * fila}px"><div class="d">{arte.svg(arte.armado(p["id"]), 330, 210, "-20 70 840 535" if p["id"].startswith("arepa") else "-20 35 840 535")}</div><div><p>{t}</p><h2>{n}</h2></div></section>'
    return f'<!doctype html><meta charset="utf-8">{arte.FUENTES}<style>{CSS}</style><div class="h" style="--alto:{alto}px;--fila:{fila}px;--pie:{pie_h}px">{filas}<div class="marca"><b>Sabrositas</b><i>de mi tierra</i></div><div class="precio"><small>Todo a</small><b>{pesos(precio)}</b></div><div class="pie">{pie}</div></div>'

def chrome(args, html, tmp, n):
    f = os.path.join(tmp, n + ".html"); open(f, "w").write(html)
    subprocess.run([arte.CHROME, "--headless=new", "--hide-scrollbars", "--no-first-run", "--user-data-dir=" + os.path.join(tmp, n), "--virtual-time-budget=8000", *args, "file://" + f], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)

def main():
    hora = D["horario_texto"][0].upper() + D["horario_texto"][1:]; tel = D["telefono_visible"].replace(" ", "&nbsp;")
    local = hoja(D["precio_local"], 1056, 212, 178, f'<div class="qr">{QR}</div><div><h3>¿La quieres en tu casa?</h3><p>Escanea el código o escríbenos por WhatsApp al {tel}.<br>Ají incluido. A domicilio aplica el precio de la página.<br>{hora}</p></div>')
    dom = hoja(D["precio_pagina"], 1020, 206, 154, f'<div><h3>Pide por WhatsApp: {tel}</h3><p>Ají incluido. Domicilios en Suba y Usaquén, con valor aparte.<br>{hora}<br>{D["url"].replace("https://", "")}</p></div>')
    s = lambda x: os.path.join(AQUI, x)
    with tempfile.TemporaryDirectory() as t:
        chrome(["--no-pdf-header-footer", "--print-to-pdf=" + s("menu-local.pdf")], local, t, "a")
        chrome(["--window-size=816,1056", "--force-device-scale-factor=2", "--screenshot=" + s("menu-local.png")], local, t, "b")
        chrome(["--window-size=816,1020", "--force-device-scale-factor=1.3235294", "--screenshot=" + s("menu-domicilios.png")], dom, t, "c")
    print("Listo en", AQUI)
if __name__ == "__main__": main()
