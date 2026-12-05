"""Aday bileşenleri 8x büyütülmüş kaynak / sınıflandırma çiftleri olarak tek bir paftada gösterir.

Kullanım:
  node tools/build-data.mjs                      # build/*.bin ve build/siniflanmis.ppm üretir
  node tools/review-sheet.mjs 11 build/aday-11.json
  python tools/inceleme-paftasi.py build/aday-11.json 0,1,2,3 build/pafta-11.png
"""
import json
import sys
from PIL import Image, ImageDraw

items = json.load(open(sys.argv[1], encoding='utf8'))
idx = [int(v) for v in sys.argv[2].split(',')]
out = sys.argv[3]
src = Image.open('build/kaynak.ppm').convert('RGB')
cls = Image.open('build/siniflanmis.ppm')
T, Z, COLS = 20, 8, 6
rows = (len(idx) + COLS - 1) // COLS
sheet = Image.new('RGB', (COLS * (T * Z * 2 + 12), rows * (T * Z + 20)), (255, 255, 255))
draw = ImageDraw.Draw(sheet)
for k, i in enumerate(idx):
    it = items[i]
    box = (it['x'] - T // 2, it['y'] - T // 2, it['x'] + T // 2, it['y'] + T // 2)
    X = (k % COLS) * (T * Z * 2 + 12)
    Y = (k // COLS) * (T * Z + 20)
    sheet.paste(src.crop(box).resize((T * Z, T * Z), Image.NEAREST), (X, Y + 16))
    sheet.paste(cls.crop(box).resize((T * Z, T * Z), Image.NEAREST), (X + T * Z + 2, Y + 16))
    draw.text((X, Y + 2), f"{i} c{it['cls']} {it['yer'][:22]}", fill=(0, 0, 0))
sheet.save(out)
print(out)
