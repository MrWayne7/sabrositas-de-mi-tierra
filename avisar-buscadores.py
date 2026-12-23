#!/usr/bin/env python3
"""Avisa por IndexNow (Bing, Yandex y otros) que las páginas cambiaron. Correr después de desplegar."""
import json, os, re, urllib.request
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "datos.json"), encoding="utf-8"))
URL = D["url"]; UA = {"User-Agent": "Mozilla/5.0"}
mapa = urllib.request.urlopen(urllib.request.Request(URL + "/sitemap.xml", headers=UA), timeout=20).read().decode()
urls = re.findall(r"<url><loc>(.*?)</loc>", mapa)
datos = {"host": URL.split("//")[1], "key": D["indexnow"], "keyLocation": URL + "/" + D["indexnow"] + ".txt", "urlList": urls}
r = urllib.request.urlopen(urllib.request.Request("https://api.indexnow.org/indexnow", data=json.dumps(datos).encode(), headers={**UA, "Content-Type": "application/json; charset=utf-8"}), timeout=20)
print(len(urls), "páginas avisadas. Respuesta:", r.status)
