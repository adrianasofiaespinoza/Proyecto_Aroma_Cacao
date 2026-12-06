"""Genera docs/manual-usuario.pdf a partir de docs/manual-usuario.md.

Usa la misma tipografía y los colores del sistema, agrega una portada y pone cada captura
como figura numerada. El texto se edita solo en el .md; el PDF se vuelve a generar con:

    python -m venv /tmp/manual-venv
    /tmp/manual-venv/bin/pip install markdown playwright pillow
    /tmp/manual-venv/bin/playwright install chromium
    /tmp/manual-venv/bin/python docs/manual/generar_pdf.py

(desde la raíz del repositorio)
"""

import re
import unicodedata
from datetime import date
from pathlib import Path

import tempfile

import markdown
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
SOURCE = DOCS / "manual-usuario.md"
TARGET = DOCS / "manual-usuario.pdf"
PUBLIC = ROOT / "frontend" / "public"

MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
          "septiembre", "octubre", "noviembre", "diciembre"]


def github_slug(value: str, separator: str = "-") -> str:
    """El mismo id que GitHub les da a los títulos: así los enlaces internos sirven en los dos."""
    value = unicodedata.normalize("NFC", value).strip().lower()
    value = "".join(ch for ch in value if ch.isalnum() or ch in " -_")
    return value.replace(" ", separator)


def to_html(md_text: str) -> str:
    # El título y la nota de la primera página van en la portada; el índice se arma aparte
    body = md_text.split("\n", 1)[1]
    # El párrafo de presentación ya está en «Cómo usar este manual»
    body = re.sub(r"^\s*Para el personal de la bodega[^\n]*\n", "", body, count=1)
    # Python-Markdown pide 4 espacios en las listas anidadas; GitHub acepta 2 o 3
    body = re.sub(r"^ {2,3}(?=\S)", "    ", body, flags=re.M)
    body = re.sub(r"\n## Contenido\n.*?\n---\n", "\n", body, count=1, flags=re.S)
    html = markdown.markdown(
        body,
        extensions=["tables", "sane_lists", "toc"],
        extension_configs={"toc": {"slugify": github_slug, "toc_depth": "2-3"}},
    )
    counter = iter(range(1, 1000))

    def figure(match: re.Match) -> str:
        src, alt = match.group("src"), match.group("alt")
        n = next(counter)
        return (f'<figure><img src="{src}" alt="">'
                f"<figcaption><b>Figura {n}.</b> {alt}</figcaption></figure>")

    # <p><img alt="..." src="..." /></p> → figura numerada con su pie
    html = re.sub(r'<p><img alt="(?P<alt>[^"]*)" src="(?P<src>[^"]*)" ?/?></p>', figure, html)
    html = html.replace("<hr />", "")
    return html


def table_of_contents(html: str) -> str:
    items = []
    for level, slug, text in re.findall(r'<h([23]) id="([^"]+)">(.*?)</h\1>', html):
        if level == "2":
            items.append(f'<li class="toc-2"><a href="#{slug}">{text}</a></li>')
        else:
            items.append(f'<li class="toc-3"><a href="#{slug}">{text}</a></li>')
    return "<ol class='toc'>" + "".join(items) + "</ol>"


CSS = """
@font-face { font-family: Barlow; src: url(fonts/barlow-latin-400-normal.woff2); font-weight: 400; }
@font-face { font-family: Barlow; src: url(fonts/barlow-latin-500-normal.woff2); font-weight: 500; }
@font-face { font-family: Barlow; src: url(fonts/barlow-latin-600-normal.woff2); font-weight: 600; }
@font-face { font-family: Barlow; src: url(fonts/barlow-latin-700-normal.woff2); font-weight: 700; }
@font-face { font-family: "Barlow Condensed"; src: url(fonts/barlow-condensed-latin-600-normal.woff2); font-weight: 600; }
@font-face { font-family: "Barlow Condensed"; src: url(fonts/barlow-condensed-latin-700-normal.woff2); font-weight: 700; }
@page { size: A4; margin: 18mm 17mm 20mm; }
@page :first { margin: 0; }
:root { --ink: #2b211a; --muted: #6b5a4d; --brown: #4a3528; --orange: #f39c12; --sand: #f6efe7; --line: #e3d6c8; }
* { box-sizing: border-box; }
body { font: 400 10.5pt/1.5 Barlow, sans-serif; color: var(--ink); margin: 0; }
h1, h2, h3 { font-family: "Barlow Condensed", sans-serif; color: var(--brown); line-height: 1.15; }
h2 { font-size: 22pt; margin: 0 0 6mm; padding-bottom: 2mm; border-bottom: 2px solid var(--orange); break-before: page; }
h3 { font-size: 14pt; margin: 7mm 0 2mm; break-after: avoid; }
p, li { orphans: 3; widows: 3; }
ul, ol { padding-left: 6mm; }
li { margin: 1mm 0; }
strong { color: var(--brown); }
a { color: inherit; text-decoration: none; }
code { font: 9pt ui-monospace, monospace; background: var(--sand); padding: 0 1.5mm; border-radius: 1mm; }
blockquote { margin: 4mm 0; padding: 3mm 5mm; background: var(--sand); border-left: 3px solid var(--orange); color: var(--muted); }
table { width: 100%; border-collapse: collapse; margin: 3mm 0 4mm; font-size: 10pt; break-inside: avoid; }
th { text-align: left; background: var(--brown); color: #fff; padding: 2mm 3mm; font-weight: 600; }
td { padding: 2mm 3mm; border-bottom: 1px solid var(--line); vertical-align: top; }
figure { margin: 5mm 0 6mm; break-inside: avoid; text-align: center; }
figure img { max-width: 100%; max-height: 120mm; border: 1px solid var(--line); border-radius: 2mm; box-shadow: 0 1mm 3mm rgba(60, 40, 20, .12); }
figcaption { margin-top: 2mm; font-size: 9pt; color: var(--muted); }
figcaption b { color: var(--brown); }

.cover { height: 297mm; display: flex; flex-direction: column; justify-content: space-between; padding: 26mm 22mm 20mm;
  background: linear-gradient(rgba(43, 26, 15, .55), rgba(43, 26, 15, .85)), url(brand/cosecha-cacao.jpg) center / cover; color: #fff; }
.cover .logo { width: 70mm; background: #fff; padding: 5mm 6mm; border-radius: 3mm; }
.cover .eyebrow { font: 600 10pt Barlow, sans-serif; letter-spacing: .2em; text-transform: uppercase; color: var(--orange); }
.cover h1 { color: #fff; font-size: 44pt; margin: 3mm 0 4mm; }
.cover p { font-size: 13pt; max-width: 130mm; margin: 0; color: #f3e9df; }
.cover .meta { font-size: 10pt; color: #e8dccf; border-top: 1px solid rgba(255,255,255,.35); padding-top: 4mm; }
.intro { break-before: page; }
.intro h2 { break-before: auto; }
.toc { list-style: none; padding: 0; margin: 4mm 0 0; }
.toc li { margin: 0; }
.toc-2 { font: 600 12pt "Barlow Condensed", sans-serif; color: var(--brown); margin-top: 4mm !important; padding-bottom: 1mm; border-bottom: 1px solid var(--line); }
.toc-3 { padding-left: 6mm; color: var(--muted); }
"""


def build_page(html: str, intro_note: str) -> str:
    today = date.today()
    stamp = f"{today.day} de {MONTHS[today.month - 1]} de {today.year}"
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>Manual de usuario · Bodega de mantenimiento</title><style>{CSS}</style></head><body>
<section class="cover">
  <img class="logo" src="brand/aroma-cacao-logo.png" alt="">
  <div>
    <div class="eyebrow">Manual de usuario</div>
    <h1>Bodega de mantenimiento</h1>
    <p>Las tareas de todos los días, paso a paso y según tu rol: operador, coordinador y solo lectura.</p>
  </div>
  <div class="meta">Aroma Cacao S.A. · Edición del {stamp}</div>
</section>
<section class="intro">
  <h2>Cómo usar este manual</h2>
  <p>Para el personal de la bodega de mantenimiento. No necesitas saber nada técnico: busca tu rol en el índice y sigue los pasos.</p>
  <blockquote>{intro_note}</blockquote>
  <h3>Contenido</h3>
  {table_of_contents(html)}
</section>
{html}
</body></html>"""


def main() -> None:
    text = SOURCE.read_text(encoding="utf-8")
    note = re.search(r"^> (.+)$", text, re.M).group(1)
    note_html = markdown.markdown(note)[3:-4]
    text = text.replace(f"> {note}\n", "", 1)
    html = to_html(text)
    page_html = build_page(html, note_html)

    # Se escribe junto a frontend/public para que la portada y las fuentes se encuentren;
    # las capturas se referencian desde docs/.
    # Las capturas van como JPEG: el PDF pesa varias veces menos y en papel se ven igual
    images = tempfile.TemporaryDirectory()
    for png in (DOCS / "manual" / "imagenes").glob("*.png"):
        Image.open(png).convert("RGB").save(Path(images.name) / f"{png.stem}.jpg", quality=85, optimize=True)
    page_html = re.sub(r'src="manual/imagenes/([^"]+)\.png"',
                       lambda m: f'src="{(Path(images.name) / (m.group(1) + ".jpg")).as_uri()}"', page_html)
    tmp = PUBLIC / "_manual.html"
    tmp.write_text(page_html, encoding="utf-8")
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page()
            page.goto(tmp.as_uri(), wait_until="networkidle")
            page.pdf(
                path=str(TARGET),
                format="A4",
                print_background=True,
                prefer_css_page_size=True,
                display_header_footer=True,
                header_template="<span></span>",
                footer_template=(
                    '<div style="width:100%;font:8pt Barlow,sans-serif;color:#8a7a6d;padding:0 17mm;'
                    'display:flex;justify-content:space-between">'
                    "<span>Manual de usuario · Bodega de mantenimiento</span>"
                    '<span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'
                ),
            )
            browser.close()
    finally:
        tmp.unlink(missing_ok=True)
        images.cleanup()
    print(f"Listo: {TARGET.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
