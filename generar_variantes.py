#!/usr/bin/env python3
"""
generar_variantes.py
---------------------
Recorre la carpeta "imagenes/" y hace dos cosas, en este orden:

  1. Convierte a .jpg cualquier foto "base" que esté en .webp o .png
     (las descargas de internet suelen venir en .webp). El archivo
     original se reemplaza por el .jpg equivalente.

  2. Para cada foto base .jpg que todavía no tenga sus variantes
     "-400w" y "-800w", las genera automáticamente (redimensiona +
     comprime).

Uso:
    python3 generar_variantes.py

Es seguro correrlo varias veces: no vuelve a convertir lo que ya es
.jpg, ni regenera variantes que ya existen. Ignora archivos que ya
terminan en "-400w" o "-800w" (para no procesar variantes de variantes).
"""

import os
import re
from PIL import Image

CARPETA = "imagenes"
ANCHOS = [400, 800]          # anchos máximos a generar
CALIDAD_JPG = 82             # calidad de compresión (0-100)
EXTENSIONES_FOTO = (".jpg", ".jpeg", ".png", ".webp")
EXTENSIONES_A_CONVERTIR = (".webp", ".png")   # se convierten a .jpg
PATRON_VARIANTE = re.compile(r"-(400w|800w)$")


def es_foto_base(nombre_archivo):
    """True si es una foto original (no una variante -400w/-800w ya generada)."""
    if not nombre_archivo.lower().endswith(EXTENSIONES_FOTO):
        return False
    nombre_sin_ext = os.path.splitext(nombre_archivo)[0]
    return not PATRON_VARIANTE.search(nombre_sin_ext)


def a_rgb_seguro(img):
    """Convierte a RGB componiendo transparencia sobre fondo blanco (evita
    bordes negros/raros cuando la foto original tenía canal alfa)."""
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        img = img.convert("RGBA")
        fondo = Image.new("RGB", img.size, (255, 255, 255))
        fondo.paste(img, mask=img.split()[-1])
        return fondo
    return img.convert("RGB")


def convertir_a_jpg(ruta_original):
    """Convierte una foto .webp/.png a .jpg con el mismo nombre base.
    Devuelve el nuevo nombre de archivo, o None si no se convirtió."""
    raiz, _ext = os.path.splitext(ruta_original)
    destino = raiz + ".jpg"
    if os.path.exists(destino):
        print(f"  ! Ya existe {os.path.basename(destino)}, no se pisa. Revisa {os.path.basename(ruta_original)} a mano.")
        return None
    with Image.open(ruta_original) as img:
        img = a_rgb_seguro(img)
        img.save(destino, "JPEG", quality=CALIDAD_JPG, optimize=True)
    os.remove(ruta_original)
    return os.path.basename(destino)


def ruta_variante(ruta_base, ancho):
    raiz, ext = os.path.splitext(ruta_base)
    return f"{raiz}-{ancho}w{ext}"


def generar_variante(ruta_base, ancho):
    destino = ruta_variante(ruta_base, ancho)
    if os.path.exists(destino):
        return False  # ya existe, no la regeneramos

    with Image.open(ruta_base) as img:
        img = a_rgb_seguro(img)
        proporcion = ancho / img.width
        if proporcion < 1:  # solo achicamos, nunca agrandamos
            nuevo_alto = round(img.height * proporcion)
            img = img.resize((ancho, nuevo_alto), Image.LANCZOS)
        img.save(destino, "JPEG", quality=CALIDAD_JPG, optimize=True)
    return True


def convertir_fotos_no_jpg():
    candidatas = sorted(
        f for f in os.listdir(CARPETA)
        if es_foto_base(f) and f.lower().endswith(EXTENSIONES_A_CONVERTIR)
    )
    convertidas = 0
    for nombre in candidatas:
        ruta = os.path.join(CARPETA, nombre)
        try:
            nuevo = convertir_a_jpg(ruta)
            if nuevo:
                print(f"  ~ {nombre}  ->  {nuevo}")
                convertidas += 1
        except Exception as e:
            print(f"  ! Error convirtiendo {nombre}: {e}")
    return convertidas


def main():
    if not os.path.isdir(CARPETA):
        print(f"No encuentro la carpeta '{CARPETA}/'. Corre este script desde la raíz del proyecto.")
        return

    print("Paso 1: convirtiendo fotos .webp/.png a .jpg...")
    convertidas = convertir_fotos_no_jpg()
    print(f"  Fotos convertidas: {convertidas}\n")

    print("Paso 2: generando variantes -400w/-800w...")
    archivos = sorted(f for f in os.listdir(CARPETA) if es_foto_base(f))
    generadas = 0
    saltadas = 0

    for nombre in archivos:
        ruta_base = os.path.join(CARPETA, nombre)
        for ancho in ANCHOS:
            try:
                if generar_variante(ruta_base, ancho):
                    generadas += 1
                    print(f"  + {ruta_variante(nombre, ancho)}")
                else:
                    saltadas += 1
            except Exception as e:
                print(f"  ! Error con {nombre} ({ancho}w): {e}")

    print()
    print(f"Listo. Fotos base encontradas: {len(archivos)}")
    print(f"Variantes nuevas generadas: {generadas}")
    print(f"Variantes que ya existían (sin tocar): {saltadas}")


if __name__ == "__main__":
    main()
