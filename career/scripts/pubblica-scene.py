"""CUS Career: porta le illustrazioni scelte da career/lavoro/illustrazioni a career/public/scene in WebP.
Uso: python career/scripts/pubblica-scene.py   (serve Pillow). Le scelte stanno in scene-scelte.json: chiave -> seme."""
import json, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(os.path.dirname(HERE), 'lavoro', 'illustrazioni')
OUT = os.path.join(os.path.dirname(HERE), 'public', 'scene')
os.makedirs(OUT, exist_ok=True)
picks = json.load(open(os.path.join(HERE, 'scene-scelte.json'), encoding='utf-8'))
report = {}
for key, seed in picks.items():
    img = Image.open(os.path.join(RAW, f'{key}_s{seed}.png')).convert('RGB')
    size = (720, 1029) if img.height > img.width else (960, 600)
    img = img.resize(size, Image.LANCZOS)
    path = os.path.join(OUT, f'{key}.webp')
    img.save(path, 'WEBP', quality=72, method=6)
    report[key] = {'w': size[0], 'h': size[1], 'peso': os.path.getsize(path), 'seme': seed}
json.dump(report, open(os.path.join(HERE, 'scene-pubblicate.json'), 'w', encoding='utf-8'), indent=1)
print(len(report), 'scene,', sum(r['peso'] for r in report.values()) // 1024, 'KB in tutto; la più pesante', max(r['peso'] for r in report.values()) // 1024, 'KB')
