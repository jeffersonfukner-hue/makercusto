# Logo MakerCusto, versão compacta: todas as letras na altura x (k e t sem a haste), custo justo no retângulo.
# Variante "dentro": letras brancas no retângulo justo. Variante "vazado": letras recortadas do retângulo, cortando as bordas.
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

F = '/tmp/fontes/package/files/poppins-latin-%d-normal.woff2'
num = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')


def palavra(texto, peso, largura, x0, base):
    """Curvas do texto, escala uniforme para ocupar `largura`; devolve o caminho e a altura x já em escala."""
    f = TTFont(F % peso); gs = f.getGlyphSet(); cmap = f.getBestCmap(); hm = f['hmtx']
    xh = f['OS/2'].sxHeight
    x = 0; itens = []
    for ch in texto:
        g = cmap[ord(ch)]; itens.append((g, x)); x += hm[g][0]
    b = BoundsPen(gs)
    for g, gx in itens: gs[g].draw(TransformPen(b, (1, 0, 0, 1, gx, 0)))
    xmin, _, xmax, _ = b.bounds
    s = largura / (xmax - xmin)
    pen = SVGPathPen(gs, num)
    for g, gx in itens: gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x0 + (gx - xmin) * s, base)))
    palavra.ultimo = {'s': s, 'pos': [x0 + (gx - xmin) * s for _, gx in itens]}
    return pen.getCommands(), xh * s


def logo(main, texto, fundo, ident, vazado, W=300):
    linha, g1, g2 = 7, 9, 10
    _, xh_m = palavra('maker', 500, W, 0, 0)
    base_m = linha + g1 + xh_m
    m, _ = palavra('maker', 500, W, 0, base_m)
    box_y = base_m + g2
    # Poppins 700: redondas descem até -8 e sobem até 566 (altura x 558); o t sobe até 694, com a haste entre 89 e 260.
    if vazado:
        c, _ = palavra('custo', 700, W, 0, 0); k = palavra.ultimo['s']
        sobra_t = (694 - 566) * k
        topo = box_y + sobra_t                      # topo do retângulo (o ressalto do t fica acima)
        box_h = (566 + 8) * k
        base_c = topo + 566 * k
        c, _ = palavra('custo', 700, W, 0, base_c); u = palavra.ultimo
        tx = u['pos'][3]; folga = box_h * 0.09
        tab = (tx + 89 * k - folga, box_y, (260 - 89) * k + 2 * folga, sobra_t + 1)
        box_top = topo
    else:
        pad_x, pad_t, pad_b = 16, 7, 9
        c, _ = palavra('custo', 700, W - 2 * pad_x, pad_x, 0); k = palavra.ultimo['s']
        base_c = box_y + pad_t + 694 * k
        c, _ = palavra('custo', 700, W - 2 * pad_x, pad_x, base_c)
        box_h = pad_t + (694 + 8) * k + pad_b
        box_top = box_y
    box_end = (box_top + box_h)
    H = box_end
    cm, cc = f'cm{ident}', f'cc{ident}'
    defs = f'<clipPath id="{cm}"><rect x="-2" y="{num(base_m - xh_m)}" width="{W + 4}" height="{num(xh_m)}"/></clipPath>'
    if vazado:
        tabr = f'<rect x="{num(tab[0])}" y="{num(tab[1])}" width="{num(tab[2])}" height="{num(tab[3])}" fill="#fff"/>'
        defs += (f'<mask id="{cc}" maskUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{num(H)}">'
                 f'<rect x="0" y="{num(box_top)}" width="{W}" height="{num(box_h)}" fill="#fff"/>{tabr}<path d="{c}" fill="#000"/></mask>')
        corpo = (f'<g mask="url(#{cc})"><rect x="0" y="{num(box_top)}" width="{W}" height="{num(box_h)}" fill="{main}"/>'
                 f'<rect x="{num(tab[0])}" y="{num(tab[1])}" width="{num(tab[2])}" height="{num(tab[3])}" fill="{main}"/></g>')
    else:
        corpo = (f'<rect x="0" y="{num(box_y)}" width="{W}" height="{num(box_h)}" rx="5" fill="{main}"/>'
                 f'<path d="{c}" fill="#fff"/>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {num(H)}" role="img" aria-label="MakerCusto"><defs>{defs}</defs>'
           f'<rect width="{W}" height="{linha}" rx="{linha / 2}" fill="{main}"/>'
           f'<path d="{m}" fill="{texto}" clip-path="url(#{cm})"/>{corpo}</svg>')
    return svg, H


def icone(main, texto, ident, vazado, fundo=None, raio=0):
    W, x0 = 40, 12
    linha, g1, g2 = 3.4, 3.2, 3.6
    _, xh_m = palavra('m', 500, W * 0.62, 0, 0)
    top = 7
    base_m = top + linha + g1 + xh_m
    m, _ = palavra('m', 500, W * 0.62, x0 + W * 0.19, base_m)
    box_y = base_m + g2
    if vazado:
        c, _ = palavra('c', 700, W * 0.62, 0, 0); k = palavra.ultimo['s']
        box_h = (566 + 8) * k
        c, _ = palavra('c', 700, W * 0.62, x0 + W * 0.19, box_y + 566 * k)
    else:
        c, xh_c = palavra('c', 700, W * 0.42, 0, 0)
        pad = 4
        box_h = xh_c + 2 * pad
        c, _ = palavra('c', 700, W * 0.42, x0 + W * 0.29, box_y + pad + xh_c)
    # centraliza na vertical
    altura = box_y + box_h - top
    dy = (64 - altura) / 2 - top
    cm, cc = f'im{ident}', f'ic{ident}'
    defs = f'<clipPath id="{cm}"><rect x="0" y="{num(base_m - xh_m)}" width="64" height="{num(xh_m)}"/></clipPath>'
    bx = x0 + W * 0.19 if vazado else x0
    bw = W * 0.62 if vazado else W
    if vazado:
        defs += (f'<mask id="{cc}" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">'
                 f'<rect x="{num(bx)}" y="{num(box_y)}" width="{num(bw)}" height="{num(box_h)}" fill="#fff"/><path d="{c}" fill="#000"/></mask>')
        corpo = f'<rect x="{num(bx)}" y="{num(box_y)}" width="{num(bw)}" height="{num(box_h)}" fill="{main}" mask="url(#{cc})"/>'
    else:
        corpo = f'<rect x="{num(bx)}" y="{num(box_y)}" width="{num(bw)}" height="{num(box_h)}" rx="2.5" fill="{main}"/><path d="{c}" fill="#fff"/>'
    bg = f'<rect width="64" height="64" rx="{raio}" fill="{fundo}"/>' if fundo else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="MakerCusto"><defs>{defs}</defs>{bg}'
            f'<g transform="translate(0 {num(dy)})"><rect x="{num(x0 + W * 0.19)}" y="{top}" width="{num(W * 0.62)}" height="{linha}" rx="{linha / 2}" fill="{main}"/>'
            f'<path d="{m}" fill="{texto}" clip-path="url(#{cm})"/>{corpo}</g></svg>')


if __name__ == '__main__':
    for vaz in (False, True):
        s, H = logo('#2dd4a7', '#fff', '#14171b', 'x', vaz)
        print('vazado' if vaz else 'dentro', round(H, 1))
