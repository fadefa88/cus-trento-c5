"""CUS Career: ritratti a cartone dei tesserati, generati in locale durante lo sviluppo (FLUX.2 klein 4B).
Ingresso: la foto ufficiale già pubblicata sul sito, solo per chi ha `foto` ammessa nella fotografia della
rosa (maggiore età accertata, permesso non revocato) e `ritratto` non spento. La foto non lascia il computer.
Un solo testo di stile per tutti: nessuna descrizione scritta della persona. Mai usato a runtime.
Uso: <python con torch e diffusers> career/scripts/ritratti.py [chiave,chiave|tutti] [semi]
Scrive i PNG grezzi in career/lavoro/ritratti (fuori dal sito pubblico)."""
import json, os, sys, time
import torch
from PIL import Image
from diffusers import Flux2KleinPipeline

HERE = os.path.dirname(os.path.abspath(__file__))
CAREER = os.path.dirname(HERE)
REPO = os.path.dirname(CAREER)
OUT = os.path.join(CAREER, 'lavoro', 'ritratti')
os.makedirs(OUT, exist_ok=True)

STILE = ('Redraw the person in the photo as a flat editorial sports cartoon illustration, head and shoulders, facing the viewer, '
         'friendly neutral expression. Keep the same face shape, hairstyle, hair colour and facial hair so the person stays recognisable. '
         'Bold slightly irregular anthracite outlines, simple readable shapes, flat colours with crisp two-tone shadows, no gradients, '
         'no photographic texture. {veste} Plain flat warm tan background. No text, no numbers, no logos, no badge.')
VESTE = {
    'giocatore': 'Wearing a plain red futsal jersey with a white V collar.',
    'portiere': 'Wearing a plain green goalkeeper jersey with a white V collar.',
    'staff': 'Wearing a plain red zip tracksuit jacket.',
}

def persone():
    rosa = json.load(open(os.path.join(CAREER, 'src', 'data', 'rosa-2026-27.json'), encoding='utf-8'))
    out = []
    for p in rosa['giocatori']:
        if p.get('foto') and p.get('permessi', {}).get('ritratto', True):
            out.append((p['chiave'], p['foto']['src'], 'portiere' if p['ruolo'] == 'portiere' else 'giocatore'))
    for s in rosa.get('staff', []):
        if s.get('foto') and s.get('ritratto', True):
            out.append((s['chiave'], s['foto']['src'], 'staff'))
    return out

def main():
    wanted = sys.argv[1] if len(sys.argv) > 1 else 'tutti'
    seeds = [int(s) for s in sys.argv[2].split(',')] if len(sys.argv) > 2 else [0]
    lista = [p for p in persone() if wanted == 'tutti' or p[0] in wanted.split(',')]
    pipe = Flux2KleinPipeline.from_pretrained('black-forest-labs/FLUX.2-klein-4B', torch_dtype=torch.bfloat16)
    pipe.enable_model_cpu_offload()
    for chiave, src, tipo in lista:
        foto = Image.open(os.path.join(REPO, src.lstrip('/'))).convert('RGB')
        # Quadrato sulla parte alta della foto: testa e spalle.
        w, h = foto.size
        foto = foto.crop((0, 0, w, w)).resize((768, 768), Image.LANCZOS)
        for seed in seeds:
            t = time.time()
            img = pipe(image=foto, prompt=STILE.format(veste=VESTE[tipo]), width=768, height=768, num_inference_steps=4,
                       guidance_scale=1.0, generator=torch.Generator('cpu').manual_seed(seed)).images[0]
            img.save(os.path.join(OUT, f'{chiave}_s{seed}.png'))
            print(chiave, seed, round(time.time() - t, 1), 's', flush=True)

if __name__ == '__main__':
    main()
