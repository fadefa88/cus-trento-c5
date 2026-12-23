"""CUS Career: illustrazioni originali generate in locale durante lo sviluppo (FLUX.2 klein 4B, Apache 2.0).
Di base solo testo -> immagine. Le scene con "rif" prendono come riferimento un ritratto a cartone già
prodotto da scripts/ritratti.py (oggi solo il mister): la foto vera non entra mai qui. Mai usato a runtime.
Uso: <python con torch e diffusers> career/scripts/illustra.py career/scripts/illustrazioni.json [chiave,chiave|tutte] [semi]
Scrive i PNG grezzi in career/lavoro/illustrazioni (fuori dal sito pubblico)."""
import json, os, sys, time
import torch
from PIL import Image
from diffusers import Flux2KleinPipeline

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'lavoro', 'illustrazioni')
os.makedirs(OUT, exist_ok=True)

def main():
    spec = json.load(open(sys.argv[1], encoding='utf-8'))
    wanted = sys.argv[2] if len(sys.argv) > 2 else 'tutte'
    seeds = [int(s) for s in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
    keys = list(spec['scene']) if wanted == 'tutte' else wanted.split(',')
    pipe = Flux2KleinPipeline.from_pretrained('black-forest-labs/FLUX.2-klein-4B', torch_dtype=torch.bfloat16)
    pipe.enable_model_cpu_offload()
    for key in keys:
        s = spec['scene'][key]
        w, h = s.get('size', spec['size'])
        prompt = s['prompt'] + ' ' + spec['stile']
        for seed in (seeds or s.get('semi', [0])):
            t = time.time()
            extra = {}
            if s.get('rif'):
                extra['image'] = Image.open(os.path.join(os.path.dirname(HERE), 'lavoro', 'ritratti', s['rif'])).convert('RGB')
            img = pipe(prompt=prompt + (' ' + spec['rif_testo'] if s.get('rif') else ''), width=w, height=h, num_inference_steps=4,
                       guidance_scale=1.0, generator=torch.Generator('cpu').manual_seed(seed), **extra).images[0]
            img.save(os.path.join(OUT, f'{key}_s{seed}.png'))
            print(key, seed, (w, h), round(time.time() - t, 1), 's', flush=True)

if __name__ == '__main__':
    main()
