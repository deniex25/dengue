"""Compila la guía CódigoDENGUE en un solo index.html (estilos, scripts y norma incluidos).

Salida:
  dist/                      versión independiente (artefacto publicado o uso sin internet: abrir dist/index.html)
  ../frontend/public/guia/   la misma guía, servida por la aplicación Angular
Uso: python build.py
"""
import json
import shutil
from pathlib import Path

RAIZ = Path(__file__).parent
SRC = RAIZ / "src"
# Orden de carga: núcleo, módulos y al final cuentas (que arranca la sesión cuando todo está registrado).
# Estilos base y, encima, la capa de vidrio
HOJAS = ["estilos", "vidrio"]
MODULOS = ["comun", "manejo", "menu", "vademecum", "norma", "enfermeria", "cuentas"]
DESTINOS = [RAIZ / "dist", RAIZ.parent / "frontend" / "public" / "guia"]


def compilar() -> str:
    html = (SRC / "index.html").read_text(encoding="utf-8")
    css = "\n".join((SRC / "css" / f"{h}.css").read_text(encoding="utf-8") for h in HOJAS)
    js = "\n".join((SRC / "js" / f"{m}.js").read_text(encoding="utf-8") for m in MODULOS)
    norma = (RAIZ / "norma" / "contenido.html").read_text(encoding="utf-8")
    # "</" se escapa para que el índice no cierre la etiqueta <script> que lo contiene
    indice = json.dumps(json.loads((RAIZ / "norma" / "indice.json").read_text(encoding="utf-8")), ensure_ascii=False).replace("</", "<\\/")
    partes = {
        "<!--@CSS-->": f"<style>\n{css}</style>",
        "<!--@JS-->": f"<script>\n{js}</script>",
        "<!--@NORMA-->": norma,
        "<!--@TOC-->": indice,
    }
    for marca, contenido in partes.items():
        if html.count(marca) != 1:
            raise SystemExit(f"Falta o se repite la marca {marca} en src/index.html")
        html = html.replace(marca, contenido)
    return html


def main() -> None:
    html = compilar()
    for destino in DESTINOS:
        destino.mkdir(parents=True, exist_ok=True)
        (destino / "index.html").write_text(html, encoding="utf-8")
        shutil.copy2(SRC / "logo.png", destino / "logo.png")
        shutil.copytree(RAIZ / "norma" / "img", destino / "norma", dirs_exist_ok=True)
        print(f"Guía compilada en {destino} ({len(html) // 1024} KB)")


if __name__ == "__main__":
    main()
