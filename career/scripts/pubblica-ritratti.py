"""CUS Career: pubblica i ritratti a cartone scelti (career/lavoro/ritratti) in career/public/volti.
Solo per chi nella fotografia della rosa ha `permessi.ritratto` acceso (staff: `ritratto`): spegnere il
permesso e rilanciare questo script cancella il file. Nomi dei file opachi, mai lo slug; nessun metadato.
Uso: python career/scripts/pubblica-ritratti.py   (serve Pillow). Seme per persona: ritratti-scelte.json."""
import hashlib, json, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
CAREER = os.path.dirname(HERE)
RAW = os.path.join(CAREER, 'lavoro', 'ritratti')
OUT = os.path.join(CAREER, 'public', 'volti')
os.makedirs(OUT, exist_ok=True)
rosa = json.load(open(os.path.join(CAREER, 'src', 'data', 'rosa-2026-27.json'), encoding='utf-8'))
scelte_path = os.path.join(HERE, 'ritratti-scelte.json')
scelte = json.load(open(scelte_path, encoding='utf-8')) if os.path.exists(scelte_path) else {}
ammessi = [p['chiave'] for p in rosa['giocatori'] if p.get('permessi', {}).get('ritratto')] + [s['chiave'] for s in rosa.get('staff', []) if s.get('ritratto')]
manifest, tenuti = {}, set()
for chiave in ammessi:
    seme = scelte.get(chiave, 0)
    raw = os.path.join(RAW, f'{chiave}_s{seme}.png')
    if not os.path.exists(raw):
        print('manca il grezzo di', chiave, '- lancia scripts/ritratti.py')
        continue
    nome = 'v-' + hashlib.sha256(('cus-career-ritratto:' + chiave).encode()).hexdigest()[:10] + '.webp'
    img = Image.open(raw).convert('RGB').resize((320, 320), Image.LANCZOS)
    img.save(os.path.join(OUT, nome), 'WEBP', quality=78, method=6)
    manifest[chiave] = {'file': nome, 'w': 320, 'h': 320}
    tenuti.add(nome)
for f in os.listdir(OUT):
    if f not in tenuti:
        os.remove(os.path.join(OUT, f))
json.dump(manifest, open(os.path.join(CAREER, 'src', 'data', 'ritratti.json'), 'w', encoding='utf-8'), indent=1, sort_keys=True)
print(len(manifest), 'ritratti,', sum(os.path.getsize(os.path.join(OUT, f)) for f in tenuti) // 1024, 'KB in tutto')
