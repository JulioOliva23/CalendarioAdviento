# Genera frontend/public/mascot/*.webp a partir de AI-CONTEXT/piri.
# Uso (desde /frontend):  python3 scripts/build-mascot.py   (requiere Pillow)
# Todas las poses usan el MISMO recorte (unión de sus contenidos) para que Piri no
# cambie de tamaño ni de posición al pasar de una expresión a otra.
import glob, os, re, sys
from PIL import Image

src = sys.argv[1] if len(sys.argv) > 1 else '../AI-CONTEXT/piri'
dst = sys.argv[2] if len(sys.argv) > 2 else 'public/mascot'
SIZE, PAD, QUALITY = 320, 6, 84

files = sorted(glob.glob(os.path.join(src, '*.webp')))
images = {f: Image.open(f).convert('RGBA') for f in files}
boxes = [im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox() for im in images.values()]
union = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
side = max(union[2] - union[0], union[3] - union[1]) + PAD * 2
cx, cy = (union[0] + union[2]) // 2, (union[1] + union[3]) // 2
crop = (cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)
print('recorte común', crop)

for f, im in images.items():
    name = re.sub(r'^\d+_', '', os.path.basename(f)).replace('piri_', '')
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(im.crop(crop), (0, 0))
    out = canvas.resize((SIZE, SIZE), Image.LANCZOS)
    path = os.path.join(dst, name)
    out.save(path, 'WEBP', quality=QUALITY, method=6)
    print(f'{os.path.basename(f):24s} -> {name:18s} {os.path.getsize(path) // 1024} KB')
