#!/usr/bin/env python3
"""Dibuja los tres productos y saca las imágenes del sitio a fuente/img/.
Uso: python3.12 fuente/arte/crear-arte.py      Necesita Google Chrome y cwebp."""
import math, os, random, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
AQUI = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(os.path.dirname(AQUI), "img")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
FONDO = {"empanada-papa-carne": "#B52B1E", "empanada-papa-pollo": "#2F6E2A", "arepa-maiz-queso": "#2334B5"}

DEFS = '''<defs>
<radialGradient id="masa" cx=".42" cy=".3" r=".85"><stop offset="0" stop-color="#FFE07A"/><stop offset=".45" stop-color="#F9C146"/><stop offset=".8" stop-color="#E9992B"/><stop offset="1" stop-color="#BF6A17"/></radialGradient>
<linearGradient id="borde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBCF5E"/><stop offset="1" stop-color="#CE7D1E"/></linearGradient>
<radialGradient id="maiz" cx=".42" cy=".35" r=".8"><stop offset="0" stop-color="#FFE9A8"/><stop offset=".6" stop-color="#F6CF72"/><stop offset="1" stop-color="#D99A38"/></radialGradient>
<linearGradient id="canto" x1="0" x2="1"><stop offset="0" stop-color="#B9731F"/><stop offset=".4" stop-color="#E9B552"/><stop offset="1" stop-color="#A4611A"/></linearGradient>
<linearGradient id="queso" x1="0" y1="0" x2=".2" y2="1"><stop offset="0" stop-color="#FFFBE6"/><stop offset="1" stop-color="#FFE59A"/></linearGradient>
<linearGradient id="bTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D8463A"/><stop offset="1" stop-color="#A3201C"/></linearGradient>
<filter id="frito" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="4" seed="7" result="n"/><feDiffuseLighting in="n" surfaceScale="5" diffuseConstant="1.05" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting><feComposite in="l" in2="SourceAlpha" operator="in" result="lc"/><feBlend in="SourceGraphic" in2="lc" mode="multiply"/></filter>
<filter id="asado" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="3" result="n"/><feDiffuseLighting in="n" surfaceScale="2.4" diffuseConstant="1.1" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting><feComposite in="l" in2="SourceAlpha" operator="in" result="lc"/><feBlend in="SourceGraphic" in2="lc" mode="multiply"/></filter>
<filter id="suave"><feGaussianBlur stdDeviation="9"/></filter><filter id="suave2"><feGaussianBlur stdDeviation="3"/></filter>
</defs>'''
FUERA = "M104 398C100 210 250 104 400 104S700 210 696 398C690 446 560 462 400 462S110 446 104 398Z"
DENTRO = "M132 402C132 232 268 134 400 134S668 232 668 402C652 440 545 450 400 450S148 440 132 402Z"

def corte(rng):
    pts, y = [], 90
    while y < 480:
        pts.append((400 + rng.uniform(-17, 17), y)); y += rng.uniform(16, 30)
    return pts

def empanada(lado, seed=4):
    r = random.Random(seed); c = corte(r)
    linea = " ".join(f"L{x:.0f} {y:.0f}" for x, y in c)
    ext = 60 if lado == "izq" else 740
    clip = f"M{ext} 60 L{c[0][0]:.0f} 60 {linea} L{c[-1][0]:.0f} 500 L{ext} 500Z"
    s = f'<clipPath id="k"><path d="{clip}"/></clipPath><clipPath id="cuerpo"><path d="{FUERA}"/></clipPath><g clip-path="url(#k)"><g filter="url(#frito)"><path d="{FUERA}" fill="url(#borde)"/><path d="{DENTRO}" fill="#8E430A" opacity=".55" filter="url(#suave2)" transform="translate(0 -5)"/><path d="{DENTRO}" fill="url(#masa)"/></g>'
    for _ in range(150):                      # puntos de maíz tostado
        x, y = r.uniform(110, 690), r.uniform(112, 456); q = r.uniform(1.4, 4)
        s += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{q*1.4:.1f}" ry="{q:.1f}" fill="{r.choice(["#8A430D","#FFF3B8","#8A430D"])}" opacity="{r.uniform(.3,.7):.2f}" clip-path="url(#cuerpo)"/>'
    s += '<g clip-path="url(#cuerpo)">'
    for _ in range(34):                       # burbujas y tostado
        x, y = r.uniform(170, 630), r.uniform(180, 440); q = r.uniform(4, 13)
        s += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{q*1.25:.1f}" ry="{q:.1f}" fill="#A8500C" opacity="{r.uniform(.14,.34):.2f}"/><ellipse cx="{x-q*.3:.0f}" cy="{y-q*.35:.0f}" rx="{q*.7:.1f}" ry="{q*.45:.1f}" fill="#FFE29A" opacity=".55"/>'
    s += '<path d="M210 300C240 215 320 180 395 178" stroke="#FFF0C0" stroke-width="20" stroke-linecap="round" fill="none" opacity=".5" filter="url(#suave)"/></g>'
    s += f'<g clip-path="url(#cuerpo)"><path d="M{c[0][0]:.0f} 60 {linea}" fill="none" stroke="#C9771E" stroke-width="34" stroke-linejoin="round"/><path d="M{c[0][0]:.0f} 60 {linea}" fill="none" stroke="#FBE3A0" stroke-width="24" stroke-linejoin="round"/></g></g>'
    return s

def poli(r, x, y, q, n, fill, borde):
    pts = []
    a0 = r.uniform(0, 6)
    for i in range(n):
        a = a0 + i / n * 2 * math.pi; k = q * r.uniform(.78, 1.12)
        pts.append(f"{x + math.cos(a) * k:.1f},{y + math.sin(a) * k * .86:.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" stroke="{borde}" stroke-width="7" stroke-linejoin="round"/>'

def relleno(tipo, seed=11):
    r = random.Random(seed)
    s = '<path d="M262 402C254 290 306 186 400 176S546 290 538 402C520 446 280 446 262 402Z" fill="#B4581A"/>'
    lugares = []
    for _ in range(4000):
        x, y = r.uniform(272, 528), r.uniform(192, 426)
        if ((x - 400) / 132) ** 2 + ((y - 318) / 122) ** 2 < 1 and all(math.hypot(x - a, y - b) > 27 for a, b in lugares): lugares.append((x, y))
    lugares.sort(key=lambda p: p[1])
    for i, (x, y) in enumerate(lugares):
        if i % 5 in (0, 2):
            q = r.uniform(19, 25); f = r.choice(["#FFD95E", "#FBCB45", "#FFE27A"])
            s += poli(r, x, y + 3, q, 5, "#B9741A", "#B9741A") + poli(r, x, y, q, 5, f, f) + f'<ellipse cx="{x-6:.0f}" cy="{y-8:.0f}" rx="8" ry="4" fill="#FFF6CC" opacity=".8"/>'
        elif tipo == "carne":
            q = r.uniform(15, 22); f = r.choice(["#7A3417", "#8C421E", "#642811"])
            s += poli(r, x, y + 3, q, 7, "#3F1607", "#3F1607") + poli(r, x, y, q, 7, f, f) + f'<ellipse cx="{x-4:.0f}" cy="{y-7:.0f}" rx="7" ry="3" fill="#D08A58" opacity=".65"/>'
        else:                                 # pollo desmechado: hebras
            a = r.uniform(-50, 50)
            for j in range(4):
                d = (j - 1.5) * 8; f = ["#FFF1D8", "#F3D6A8", "#FBE5C2", "#E6BF88"][j]
                s += f'<path transform="translate({x:.0f} {y+d:.0f}) rotate({a+r.uniform(-9,9):.0f})" d="M-27 3Q-8 {-9+j*2} 6 -1T27 {r.uniform(-6,6):.0f}" fill="none" stroke="#9C6328" stroke-width="11" stroke-linecap="round"/><path transform="translate({x:.0f} {y+d-1.5:.0f}) rotate({a:.0f})" d="M-27 3Q-8 {-9+j*2} 6 -1T27 0" fill="none" stroke="{f}" stroke-width="7.5" stroke-linecap="round"/>'
    for _ in range(18):
        a = r.uniform(0, 6.28); k = r.uniform(0, 1) ** .5
        x, y = 400 + 112 * k * math.cos(a), 318 + 104 * k * math.sin(a)
        s += f'<rect x="{x:.0f}" y="{y:.0f}" width="{r.uniform(7,13):.0f}" height="6" rx="2" fill="{r.choice(["#3F8A2F","#5AA83C","#D8432B"])}" transform="rotate({r.uniform(0,180):.0f} {x:.0f} {y:.0f})"/>'
    return s

def arepa():
    r = random.Random(5)
    s = '<g filter="url(#asado)"><path d="M112 300V362A288 158 0 0 0 688 362V300Z" fill="url(#canto)"/><ellipse cx="400" cy="300" rx="288" ry="158" fill="url(#maiz)"/></g><ellipse cx="400" cy="300" rx="284" ry="154" fill="none" stroke="#FFF1BC" stroke-width="6" opacity=".6"/><clipPath id="t"><ellipse cx="400" cy="300" rx="286" ry="156"/></clipPath><g clip-path="url(#t)">'
    for _ in range(46):
        x, y, q = r.uniform(120, 680), r.uniform(150, 452), r.uniform(8, 30)
        s += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{q*1.5:.0f}" ry="{q*.7:.0f}" fill="#8A430D" opacity="{r.uniform(.18,.5):.2f}" filter="url(#suave2)"/>'
    return s + "</g>"

def queso():
    d = "M206 292C212 226 300 204 372 200C452 192 566 214 594 268C612 306 590 336 560 350C552 372 556 408 536 414C514 418 512 380 498 368C470 380 446 378 430 384C420 408 424 462 400 466C376 468 380 410 366 388C330 388 300 384 282 370C270 384 268 402 252 400C234 396 240 366 234 350C214 336 204 316 206 292Z"
    return f'<path d="{d}" fill="#A8631A" opacity=".45" transform="translate(4 10)" filter="url(#suave2)"/><path d="{d}" fill="url(#queso)" stroke="#F2C860" stroke-width="4"/><path d="M250 276C280 240 350 226 410 226" stroke="#fff" stroke-width="13" stroke-linecap="round" fill="none" opacity=".9"/><path d="M401 420V444M536 382V396" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/>'

def bocadillo():
    s = ""
    for x, y, a in [(330, 226, -5), (468, 232, 6), (282, 290, 4), (412, 286, -3), (516, 296, 5), (352, 338, -4)]:
        s += f'<g transform="translate({x} {y}) rotate({a})"><path d="M-54 16L-26 40H62L46 20Z" fill="#7A2A08" opacity=".35" filter="url(#suave2)"/><path d="M-50 -6L-22 -28H52L32 -4V26L-50 26Z" fill="#7C1212"/><path d="M-50 -4H30V28Q30 32 26 32H-46Q-50 32 -50 28Z" fill="#A81F1C"/><path d="M30 -4L54 -26V2Q54 6 51 9L30 31Z" fill="#6E0F10"/><path d="M-50 -4L-24 -26Q-22 -28 -19 -28H54L30 -4Z" fill="url(#bTop)"/><path d="M-26 -18L-32 -12M-14 -21H26" stroke="#FFB8A6" stroke-width="5" stroke-linecap="round"/><path d="M-40 8H-8" stroke="#D9584A" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>'
    return s

SOMBRA = '<ellipse cx="400" cy="{y}" rx="{rx}" ry="34" fill="#1d0d05" opacity=".38" filter="url(#suave)"/>'
ABRE = {"izq": 'translate(-104 14) rotate(-10 250 440)', "der": 'translate(104 14) rotate(10 550 440)'}
def capas(pid):
    if pid.startswith("arepa"):
        return [arepa(), queso(), bocadillo()]
    return [relleno("carne" if "carne" in pid else "pollo"), empanada("izq"), empanada("der")]
def armado(pid):
    c = capas(pid)
    if pid.startswith("arepa"):
        return SOMBRA.format(y=505, rx=270) + "".join(c)
    # cada mitad trae sus propios clipPath: se renombran para que no choquen
    iz, de = [c[i].replace('"k"', f'"k{i}"').replace("#k)", f"#k{i})").replace('"cuerpo"', f'"cu{i}"').replace("#cuerpo)", f"#cu{i})") for i in (1, 2)]
    return SOMBRA.format(y=470, rx=330) + c[0] + f'<g transform="{ABRE["izq"]}">{iz}</g><g transform="{ABRE["der"]}">{de}</g>'

def svg(dentro, w, h, vb="0 0 800 600"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{vb}">{DEFS}{dentro}</svg>'
FUENTES = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito+Sans:wght@700;800&display=block">'
def foto(html, w, h, salida, tmp, calidad=84):
    base = os.path.join(tmp, os.path.basename(salida)); png = base + ".png"
    open(base + ".html", "w").write(f'<!doctype html><meta charset="utf-8">{FUENTES if "font" in html else ""}<style>*{{margin:0;box-sizing:border-box}}body{{width:{w}px;height:{h}px;overflow:hidden}}svg{{display:block}}</style>{html}')
    subprocess.run([CHROME, "--headless=new", "--hide-scrollbars", "--user-data-dir=" + base + ".perfil", "--no-first-run", "--default-background-color=00000000", "--virtual-time-budget=6000", f"--window-size={w},{h}", "--screenshot=" + png, "file://" + base + ".html"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
    if salida.endswith(".webp"): subprocess.run(["cwebp", "-quiet", "-q", str(calidad), "-alpha_q", "90", png, "-o", salida], check=True)
    elif salida.endswith(".jpg"): subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "86", png, "--out", salida], check=True, stdout=subprocess.DEVNULL)
    else: os.replace(png, salida)

LUNA = '<path d="M22 6a28 28 0 0 1 0 52c-5-4-5-8 0-9-5-4-5-8 0-9-5-4-5-8 0-9-5-4-5-8 0-9-5-4-5-8 0-9-5-1-5-5 0-7z" fill="#E0932C"/><path d="M22 6a28 28 0 0 1 0 52" fill="none" stroke="#A85B12" stroke-width="2.5"/><circle cx="31" cy="23" r="2.4" fill="#A85B12"/><circle cx="33" cy="36" r="2" fill="#A85B12"/><circle cx="28" cy="45" r="1.7" fill="#A85B12"/>'
def og(pid, titulo, texto, fondo):
    return f'<div style="width:1200px;height:630px;background:{fondo};color:#fff;position:relative;font-family:\'Baloo 2\'"><div style="position:absolute;right:0;top:70px">{svg(armado(pid), 660, 495, "-20 0 840 630")}</div><div style="position:absolute;left:64px;top:56px;width:500px"><b style="font-size:34px;color:#F6C56B">Sabrositas De Mi Tierra</b><h1 style="font-size:72px;line-height:.98;margin-top:70px;letter-spacing:-1px">{titulo}</h1><p style="font:700 30px/1.35 \'Nunito Sans\';margin-top:22px;color:#FFF1D2">{texto}</p></div></div>'

def main():
    tareas = []
    with tempfile.TemporaryDirectory() as tmp:
        for pid, f in FONDO.items():
            for i, c in enumerate(capas(pid)): tareas.append((svg(c, 800, 600), 800, 600, f"l{i}-{pid}.webp", 80))
            a = armado(pid)
            tareas.append((f'<div style="background:{f}">{svg(a, 1000, 1000, "-20 -120 840 840")}</div>', 1000, 1000, f"p-{pid}.webp", 84))
            tareas.append((f'<div style="background:{f}">{svg(a, 112, 112, "-20 -120 840 840")}</div>', 112, 112, f"t-{pid}.webp", 84))
        tareas.append((f"""<div style="font-family:'Baloo 2';width:1200px;height:630px;color:#fff;background:linear-gradient(90deg,rgba(23,13,7,.8),rgba(23,13,7,.5) 40%,transparent 60%),url('file://{os.path.join(AQUI, "..", "fotos", "trio-16x9.jpg")}') 60% 50%/cover;padding:56px 64px"><b style="font-size:34px;color:#F6C56B">Sabrositas De Mi Tierra</b><h1 style="font-size:80px;line-height:.98;margin-top:70px;letter-spacing:-1px">Empanadas<br>y arepas</h1><p style="font:700 30px/1.35 'Nunito Sans';margin-top:22px;color:#FFF1D2">Pide por WhatsApp</p></div>""", 1200, 630, "og-sabrositas.jpg", 0))
        tareas.append((og("empanada-papa-carne", "Empanada de papa con carne", "Masa de maíz. Pídela por WhatsApp.", FONDO["empanada-papa-carne"]), 1200, 630, "og-empanada-papa-carne.jpg", 0))
        tareas.append((og("empanada-papa-pollo", "Empanada de papa con pollo", "Masa de maíz. Pídela por WhatsApp.", FONDO["empanada-papa-pollo"]), 1200, 630, "og-empanada-papa-pollo.jpg", 0))
        tareas.append((og("arepa-maiz-queso", "Arepa con queso y bocadillo", "De maíz. Pídela por WhatsApp.", FONDO["arepa-maiz-queso"]), 1200, 630, "og-arepa-maiz-queso.jpg", 0))
        tareas.append((f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-8 -4 72 72"><rect x="-8" y="-4" width="72" height="72" fill="#2B1A10"/>{LUNA}</svg>', 512, 512, "logo.png", 0))
        with ThreadPoolExecutor(4) as ex:
            list(ex.map(lambda t: foto(t[0], t[1], t[2], os.path.join(IMG, t[3]), tmp, t[4]), tareas))
    print("Listo:", len(tareas), "imágenes en fuente/img")
if __name__ == "__main__": main()
