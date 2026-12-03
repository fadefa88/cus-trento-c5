import './style.css';
import { costruisciRosa } from './data/roster';
import { config } from './data/config';
import { footer } from './data/testi';
import { makeRng } from './game/rng';
import { SchermataGioco } from './ui/gioco';
import { $, mostra, asset } from './ui/dom';

const rng = makeRng();
const rosa = costruisciRosa(rng);
const logo = new Image();
logo.src = asset('assets/cus/logo.webp');

document.querySelectorAll('.footer').forEach((f) => (f.textContent = footer));

const gioco = new SchermataGioco(logo);

$('#b-gioca').addEventListener('click', () => {
  const quintetto = config.quintettoIniziale.map((id) => rosa.find((g) => g.id === id)!);
  mostra('s-partita');
  gioco.avvia(
    { avversario: config.stagione[0], livello: 0, durata: config.durataPartita, quintetto, rng, coloreAvv: '#64748b' },
    { onFine: () => mostra('s-titolo') },
  );
});

// solo in sviluppo: accesso per i test dal browser
if (import.meta.env.DEV) (window as unknown as { __cus: unknown }).__cus = { gioco, rosa };
