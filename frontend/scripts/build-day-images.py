import sys
# Genera frontend/public/days/<día>.png (fondo transparente) a partir de AI-CONTEXT/imagenesCal.
# Uso (desde /frontend):  python3 scripts/build-day-images.py   (requiere Pillow)
from PIL import Image, ImageDraw, ImageFilter
from collections import deque
src, dst = (sys.argv[1:3] + ["../AI-CONTEXT/imagenesCal", "public/days"][len(sys.argv[1:3]):])
# día -> archivo original en AI-CONTEXT/imagenesCal, ordenado según la narración de cada pasaje
MAP = {
    1: 1,    # Anunciación (Lc 1:26-29) -> María
    2: 8,    # "No temas" (Lc 1:30) -> ángel
    3: 2,    # Llamarás su nombre Jesús -> calcetín
    4: 14,   # Su reino no tendrá fin -> esfera
    5: 3,    # La sierva del Señor -> rosario
    6: 11,   # Decreto de César Augusto -> libro
    7: 17,   # Todos viajan a su ciudad -> copos de nieve
    8: 7,    # José y María suben a Belén -> burrito
    9: 4,    # Se cumple el tiempo -> vela
    10: 15,  # Lo acuesta en un pesebre -> pesebre
    11: 18,  # Pastores con sus rebaños -> oveja
    12: 19,  # La gloria del Señor los rodea -> alas con aureola
    13: 6,   # Buenas nuevas de gran gozo -> campanas
    14: 20,  # Os ha nacido un Salvador -> cruz
    15: 13,  # La señal -> cáliz y pan
    16: 12,  # Gloria a Dios y paz en la tierra -> paloma
    17: 9,   # Hallan a María, José y el niño -> sagrada familia
    18: 24,  # Difunden la noticia -> campanas con lazo
    19: 21,  # Vuelven glorificando a Dios -> iglesia
    20: 22,  # Llegan los sabios de oriente -> regalos
    21: 10,  # Vuelven a ver la estrella -> estrella
    22: 16,  # Oro, incienso y mirra -> Reyes Magos
    23: 25,  # Un niño nos es nacido (Is 9:6) -> Jesús con el cordero
    24: 23,  # De tal manera amó Dios al mundo (Jn 3:16) -> corazón con cruz
    25: 26,  # Ventana final "¡Feliz Navidad!" -> árbol
}
def process(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    im = im.crop((3, 3, w - 3, h - 3))  # quita líneas finas del borde
    w, h = im.size
    px = im.load()
    corners = [px[2, 2], px[w-3, 2], px[2, h-3], px[w-3, h-3]]
    bg = tuple(sorted(c[i] for c in corners)[1] for i in range(3))
    dark = sum(bg) < 200
    TOL = 70 if dark else 14
    def close(c): return sum(abs(c[i]-bg[i]) for i in range(3)) <= TOL
    mask = Image.new('L', (w, h), 255); m = mask.load()
    seen = [[False]*h for _ in range(w)]
    q = deque()
    for x in range(w):
        for y in (0, h-1): q.append((x, y))
    for y in range(h):
        for x in (0, w-1): q.append((x, y))
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[x][y]: continue
        seen[x][y] = True
        if not close(px[x, y]): continue
        m[x, y] = 0
        q.extend(((x+1, y), (x-1, y), (x, y+1), (x, y-1)))
    if dark:
        for sx in range(w):
            for sy in range(h):
                if seen[sx][sy] or not close(px[sx, sy]): continue
                comp=[]; q=deque([(sx,sy)])
                while q:
                    x,y=q.popleft()
                    if x<0 or y<0 or x>=w or y>=h or seen[x][y]: continue
                    seen[x][y]=True
                    if not close(px[x,y]): continue
                    comp.append((x,y)); q.extend(((x+1,y),(x-1,y),(x,y+1),(x,y-1)))
                if len(comp) > 60:
                    for x,y in comp: m[x,y]=0
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = im.convert('RGBA'); out.putalpha(mask)
    bbox = mask.point(lambda v: 255 if v > 20 else 0).getbbox()
    if bbox:
        out = out.crop(bbox)
    # lienzo cuadrado con margen
    side = max(out.size) + 8
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(out, ((side - out.width)//2, (side - out.height)//2))
    return canvas, bg
for day, f in MAP.items():
    img, bg = process(f"{src}/{f}.jpeg")
    img.save(f"{dst}/{day}.png", optimize=True)
    print(day, f"<- {f}.jpeg bg={bg} size={img.size}")
