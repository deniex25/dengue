"""Convierte el PDF de la NTS N.° 211 en contenido.html, indice.json e img/ (páginas con tablas, flujogramas y anexos).
Uso: python convertir_norma.py <ruta-del-PDF>   (requiere pdfplumber, Pillow y pdftoppm)"""
import pdfplumber, re, html, json, subprocess, os, sys


P = sys.argv[1] if len(sys.argv) > 1 else 'NTS-211-MINSA-DGIESP-2024.pdf'
OUT = os.path.dirname(os.path.abspath(__file__))
IMG = OUT + '/img'
os.makedirs(IMG, exist_ok=True)

BODY = range(13, 74)          # cuerpo de la norma (págs. PDF)
TEXT_ANNEX = {85, 86, 87, 90, 91, 92}   # anexos que son texto corrido
REFS = range(123, 130)
FRONT = [3, 6]

ROMAN = r'(?:I|II|III|IV|V|VI|VII|VIII|IX)'
BUL = re.compile(r'^(?:y|¾|◘|◦|•|▪|-|–|o|Ø||)\s+')

def esc(s):
    return html.escape(s.replace('ﬁ','fi').replace('ﬂ','fl'), quote=False)

def upper_ratio(s):
    L = [c for c in s if c.isalpha()]
    return sum(c.isupper() for c in L) / len(L) if L else 0

def is_header(l, h):
    return l['top'] < 52 or l['top'] > h - 40

def good_tables(pg):
    out = []
    for t in pg.find_tables():
        x0, y0, x1, y1 = t.bbox
        if y0 < 52 or y1 > pg.height - 40 or (y1 - y0) < 25:
            continue
        out.append(t)
    return out

def lines_of(pg, y0, y1):
    reg = pg.crop((0, max(0, y0), pg.width, min(pg.height, y1)))
    return [l for l in reg.extract_text_lines() if not is_header(l, pg.height) and l['text'].strip()]

def paras(lines):
    """agrupa líneas en párrafos por espacio vertical y viñetas"""
    out, cur, prev = [], [], None
    for l in lines:
        t = l['text'].strip()
        if re.fullmatch(r'\d{1,3}', t):  # número de página suelto
            continue
        newp = prev is None or (l['top'] - prev['top']) > 15.5 or BUL.match(t) \
            or re.match(r'^(Tabla|TABLA|Gráfico|Figura)\s+N', t)
        if newp and cur:
            out.append(cur); cur = []
        cur.append(t); prev = l
    if cur:
        out.append(cur)
    return [' '.join(p) for p in out]

def cell(s):
    if s is None:
        return ''
    s = s.strip()
    parts = [p.strip() for p in s.split('\n') if p.strip()]
    res = []
    for p in parts:
        if BUL.match(p):
            res.append('<br>• ' + esc(BUL.sub('', p)))
        elif res:
            res[-1] += ' ' + esc(p)
        else:
            res.append(esc(p))
    return ''.join(res).lstrip('<br>') if res else ''

def table_html(t):
    rows = t.extract()
    rows = [r for r in rows if any((c or '').strip() for c in r)]
    if not rows:
        return ''
    h = ['<div class="ntw"><table class="nt">']
    for i, r in enumerate(rows):
        tag = 'th' if i == 0 else 'td'
        h.append('<tr>' + ''.join(f'<{tag}>{cell(c)}</{tag}>' for c in r if c is not None) + '</tr>')
    h.append('</table></div>')
    return ''.join(h)

toc = []
sec_id = [0]

DEMOTE=[0]
def classify(p):
    """devuelve html de un párrafo; agrega títulos al índice"""
    s = re.sub(r'\s+', ' ', p).strip()
    s = s.replace('Nº', 'N.°').replace('ﬁ','fi').replace('ﬂ','fl')
    s = re.sub(r'([a-záéíóúñ\)])(\d{2,3})(?=[:.,;\s]|$)', r'\1', s)
    def head(level, text):
        level=min(6,level+DEMOTE[0])
        if DEMOTE[0]: return f'<h{level}>{esc(text)}</h{level}>'
        sec_id[0] += 1
        i = f'n{sec_id[0]}'
        toc.append((level, text, i))
        return f'<h{level} id="{i}">{esc(text)}</h{level}>'
    if re.match(rf'^\d?\s?{ROMAN}\.\s+[A-ZÁÉÍÓÚÑ]', s) and upper_ratio(s) > .8 and len(s) < 90:
        return head(2, re.sub(r'^\d\s', '', s))
    if re.match(r'^\d+\.\d+\s+\S', s) and len(s) < 110 and ':' not in s[:60] and not s.endswith('.'):
        return head(3, s)
    if re.match(r'^\d+\.\d+\.\d+\s+\S', s) and upper_ratio(s) > .8 and len(s) < 140:
        return head(4, s)
    if re.match(r'^[A-Za-z]\)\s+\S', s) and upper_ratio(s) > .8 and len(s) < 140:
        return head(5 if s[0].islower() else 6, s)
    m = re.match(r'^(\d+\.\d+\.\d+)\s+([^:]{3,70}):\s*(.*)$', s)
    if m:
        return f'<p><b>{esc(m.group(1))} {esc(m.group(2))}:</b> {esc(m.group(3))}</p>'
    if re.match(r'^(Tabla|TABLA)\s+N', s):
        return f'<p class="cap">{esc(s)}</p>'
    if s.startswith('Fuente'):
        return f'<p class="src">{esc(s)}</p>'
    if BUL.match(s):
        mk = s.split()[0]
        body = BUL.sub('', s)
        if mk in ('¾', '◘') and len(body) < 90 and not body.endswith('.'):
            return f'<p class="sub">{esc(body)}</p>'
        cls = 'b2' if mk in ('-', '–', '◦', 'o') else 'b1'
        return f'<p class="{cls}">{esc(body)}</p>'
    return f'<p>{esc(s)}</p>'

def render_page_img(n, w=1100):
    f = f'{IMG}/p{n:03d}.jpg'
    if not os.path.exists(f):
        subprocess.run(['pdftoppm', '-f', str(n), '-l', str(n), '-jpeg', '-jpegopt', 'quality=50',
                        '-scale-to-x', str(w), '-scale-to-y', '-1', '-singlefile', P, f[:-4]], check=True)
        ROT = {89: -90, 108: -90, 112: -90, 113: -90}
        if n in ROT:
            from PIL import Image
            Image.open(f).rotate(ROT[n], expand=True).save(f, quality=50)
    return os.path.basename(f)

parts = []
with pdfplumber.open(P) as pdf:
    # --- resolución
    parts.append('<details class="rm"><summary>Resolución Ministerial N.° 175-2024/MINSA (aprobación)</summary>')
    for n in FRONT:
        pg = pdf.pages[n - 1]
        for p in paras(lines_of(pg, 0, pg.height)):
            parts.append(f'<p>{esc(p)}</p>')
    parts.append('</details>')

    # --- cuerpo
    pend = ''
    for n in BODY:
        pg = pdf.pages[n - 1]
        parts.append(f'<span class="pg" data-p="{n}"></span>')
        tabs = sorted(good_tables(pg), key=lambda t: t.bbox[1])
        y = 0
        segs = []
        for t in tabs:
            segs.append(('txt', y, t.bbox[1]))
            segs.append(('tab', t))
            y = t.bbox[3]
        segs.append(('txt', y, pg.height))
        for sg in segs:
            if sg[0] == 'txt':
                ps = paras(lines_of(pg, sg[1], sg[2]))
                for p in ps:
                    if pend:
                        st = p.strip()
                        if not BUL.match(st) and not re.match(r'^(\d+\.\d|[A-Za-z]\)|Tabla)', st) and st[:1].islower():
                            p = pend + ' ' + p
                        else:
                            parts.append(classify(pend))
                        pend = ''
                    pend = p
            else:
                if pend:
                    parts.append(classify(pend)); pend = ''
                th = table_html(sg[1])
                if th:
                    img = render_page_img(n)
                    parts.append(th)
                    parts.append(f'<button class="orig" data-img="{img}">Ver tabla en la página original (p. {n})</button>')
        if pend and re.search(r'[.:;]$', pend):
            parts.append(classify(pend)); pend = ''
    if pend:
        parts.append(classify(pend))

    # --- anexos
    sec_id[0] += 1
    toc.append((2, 'VIII. ANEXOS', f'n{sec_id[0]}'))
    parts.append(f'<h2 id="n{sec_id[0]}">VIII. ANEXOS</h2>')
    for n in range(75, 123):
        pg = pdf.pages[n - 1]
        t = pg.extract_text() or ''
        m = re.search(r'ANEXO N\.° ?(\d+)\s+(.*)', t)
        if m:
            # título completo (puede seguir en la línea siguiente)
            ls = [x.strip() for x in t.split('\n')]
            k = next(i for i, x in enumerate(ls) if re.search(r'ANEXO N\.° ?\d+', x))
            title = re.sub(r'.*?(ANEXO N\.° ?\d+)', r'\1', ls[k])
            if k + 1 < len(ls) and upper_ratio(ls[k + 1]) > .85 and len(ls[k + 1]) > 3 and not re.fullmatch(r'\d+', ls[k + 1]):
                title += ' ' + ls[k + 1]
            title = re.sub(r'\s+\d{2,3}$', '', title).strip()
            title = re.split(r' TABLA N| SIGNOS Y SINTOMAS', title)[0]
            FIX={'03':'CRITERIOS PARA LA OBTENCIÓN, CONSERVACIÓN Y TRANSPORTE DE MUESTRAS PARA DIAGNÓSTICO DE LABORATORIO DE DENGUE',
                 '04':'FICHA DE INVESTIGACIÓN CLÍNICO-EPIDEMIOLÓGICA PARA LA VIGILANCIA DE DENGUE, CHIKUNGUNYA, ZIKA, FIEBRE AMARILLA Y OTRAS',
                 '05':'FICHA DE VIGILANCIA COMUNITARIA DE ENFERMEDADES METAXÉNICAS Y PLAN DEL COMITÉ DE VIGILANCIA COMUNAL PARA EL CONTROL DEL DENGUE EN LA LOCALIDAD',
                 '26':'HOJA DIARIA DE MONITOREO CLÍNICO DE PACIENTES CON DENGUE CON SIGNOS DE ALARMA (GRUPO B2) O DENGUE GRAVE (GRUPO C)',
                 '30':'FLUJOGRAMA DE MANEJO DE DENGUE CON SIGNOS DE ALARMA (DCSA) EN LA PERSONA ADULTA MAYOR O COMORBILIDAD – GRUPO B2',
                 '32':'FORMATO DE NOTIFICACIÓN DE SOSPECHA DE REACCIONES ADVERSAS A MEDICAMENTOS PARA PROFESIONALES DE LA SALUD'}
            if m.group(1).zfill(2) in FIX: title='ANEXO N.° '+m.group(1).zfill(2)+' '+FIX[m.group(1).zfill(2)]
            sec_id[0] += 1
            toc.append((3, title, f'n{sec_id[0]}'))
            parts.append(f'<h3 id="n{sec_id[0]}" class="anx">{esc(title)}</h3>')
        parts.append(f'<span class="pg" data-p="{n}"></span>')
        if n in TEXT_ANNEX:
            DEMOTE[0]=2
            for p in paras(lines_of(pg, 0, pg.height)):
                if re.match(r'^ANEXO N', p):
                    continue
                parts.append(classify(p))
            DEMOTE[0]=0
        else:
            img = render_page_img(n, 1240)
            if n == 103:
                sec_id[0] += 1
                toc.append((3, 'ANEXO N.° 19 RÉGIMEN DE MANTENIMIENTO DE LÍQUIDOS POR HORA', f'n{sec_id[0]}'))
                parts.append(f'<h3 id="n{sec_id[0]}" class="anx">ANEXO N.° 19 RÉGIMEN DE MANTENIMIENTO DE LÍQUIDOS POR HORA</h3><p class="small">Está en la misma página que el Anexo N.° 18 (parte inferior).</p>')
            from PIL import Image as _I
            _w,_h=_I.open(f'{IMG}/{img}').size
            parts.append(f'<figure class="pimg"><img loading="lazy" width="{_w}" height="{_h}" src="norma/{img}" alt="Página {n} de la norma"><figcaption>Página original {n}. Toque la imagen para ampliarla.</figcaption></figure>')

    # --- referencias
    sec_id[0] += 1
    toc.append((2, 'IX. REFERENCIAS BIBLIOGRÁFICAS', f'n{sec_id[0]}'))
    parts.append(f'<h2 id="n{sec_id[0]}">IX. REFERENCIAS BIBLIOGRÁFICAS</h2><details><summary>Ver las referencias</summary><ol class="refs">')
    allt = []
    for n in REFS:
        pg = pdf.pages[n - 1]
        allt += [l['text'].strip() for l in lines_of(pg, 0, pg.height)]
    refs, cur = [], ''
    for l in allt:
        if re.match(r'^(9\s+)?IX\.', l) or re.fullmatch(r'\d{1,3}', l):
            continue
        if re.match(r'^\d{1,3}\.\s', l):
            if cur: refs.append(cur)
            cur = re.sub(r'^\d{1,3}\.\s', '', l)
        else:
            cur += ' ' + l
    if cur: refs.append(cur)
    parts += [f'<li>{esc(r)}</li>' for r in refs]
    parts.append('</ol></details>')

# limpiar tabla de contenido: quitar títulos 5 (literales) del índice para que sea manejable
body = '\n'.join(parts)
json.dump(toc, open(OUT + '/indice.json', 'w'), ensure_ascii=False)
open(OUT + '/contenido.html', 'w').write(body)
print(len(body), 'chars;', len(toc), 'toc;', len(os.listdir(IMG)), 'imgs')
