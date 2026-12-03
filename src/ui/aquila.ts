// L'Aquila del CUS: mascotte parlante in SVG a parti separate, ridisegnata dal logo
// (testa bianca con contorno blu, sopracciglia a V, occhi dorati, becco a rombo, fascia "CUS TRENTO C5").
// Le ali non sono nel logo: sono aggiunte nello stesso stile.
// Un'unica istanza che si sposta tra schermata iniziale, partita e post-partita.
import { motion, easeOutBack, spring } from '../anim/motion';
import { aquila as A, fill } from '../data/testi';
import { mister } from '../data/roster';
import { audio } from '../audio';

const NS = 'http://www.w3.org/2000/svg';
const BLU = '#1b2c4d';
const ORO = '#efb035';
const ORO_SCURO = '#c98a1f';

export type PosaAquila = 'idle' | 'copre' | 'tifo' | 'gioia' | 'solenne' | 'svenuta' | 'offesa' | 'starnuto' | 'volo';

// coordinate del logo originale (250×236): lo scudo è il corpo, la testa bianca è dentro lo scudo
const ALA = `<path d="M40,150 C16,126 -10,114 -30,120 L-16,131 L-34,139 L-14,145 L-28,155 L-6,157 L-18,168 L4,167 C18,170 32,165 42,158 Z" fill="${BLU}"/>
  <path d="M30,146 C14,132 -2,126 -14,126 M30,154 C14,146 0,144 -12,147 M32,160 C18,158 6,159 -4,161" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;

const SVG = `
<svg viewBox="-45 -14 340 262" xmlns="${NS}" aria-hidden="true">
  <g class="aq-tutta">
    <g class="aq-ala aq-ala-sx">${ALA}</g>
    <g class="aq-ala aq-ala-dx" transform="translate(249.2,0) scale(-1,1)">${ALA}</g>
    <g class="aq-corpo">
      <path d="M124.6,1 C166,1 190,9 196,24 L227,154 L22,154 L53,24 C59,9 83,1 124.6,1 Z" fill="${BLU}"/>
      <path d="M20,197 L229,197 L124.6,236 Z" fill="${BLU}"/>
      <path d="M66,197 L183,197 L124.6,224 Z" fill="#fff"/>
      <path d="M111,213 q6.8,-5 13.6,0 q6.8,-5 13.6,0" stroke="#9ca3af" stroke-width="1.3" fill="none"/>
      <rect x="0" y="151" width="249.2" height="47" fill="${BLU}"/>
      <text x="124.6" y="187.5" text-anchor="middle" textLength="232" lengthAdjust="spacingAndGlyphs" font-family="'Barlow Condensed', 'Arial Narrow', sans-serif" font-weight="600" font-size="36" fill="#fff" stroke="#fff" stroke-width="1.4" paint-order="stroke">CUS TRENTO C5</text>
    </g>
    <g class="aq-testa">
      <path class="aq-faccia" d="M66,25 C88,6 161,6 183,25 L201,77 L217,98 L199,104 L209,121 L189,124 L184,148 L160,129 L124.6,158 L89,129 L65,148 L60,124 L40,121 L50,104 L32,98 L48,77 L66,25 Z" fill="#fff"/>
      <path class="aq-maschera" d="M55,29 L114,45 L124.6,47 L135,45 L194,29 L192,40 L146,55 L124.6,58 L103,55 L57,40 Z" fill="${BLU}"/>
      <path class="aq-mento" d="M84,82 C98,70 112,60 124.6,55 C137,60 151,70 165,82 L124.6,136 Z" fill="${BLU}"/>
      <g class="aq-occhio aq-occhio-sx">
        <path d="M70,42 L110,54 C107,63 99,68 90,67 C80,66 73,58 70,42 Z" fill="${ORO}" stroke="${BLU}" stroke-width="3" stroke-linejoin="round"/>
        <circle class="aq-pupilla" cx="96" cy="57" r="3.2" fill="#0b1220"/>
        <path class="aq-palpebra" d="M70,42 L110,54 C107,63 99,68 90,67 C80,66 73,58 70,42 Z" fill="${BLU}"/>
        <path class="aq-x" d="M82,48 L98,62 M98,48 L82,62" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0"/>
      </g>
      <g class="aq-occhio aq-occhio-dx">
        <path d="M179.2,42 L139.2,54 C142.2,63 150.2,68 159.2,67 C169.2,66 176.2,58 179.2,42 Z" fill="${ORO}" stroke="${BLU}" stroke-width="3" stroke-linejoin="round"/>
        <circle class="aq-pupilla" cx="153.2" cy="57" r="3.2" fill="#0b1220"/>
        <path class="aq-palpebra" d="M179.2,42 L139.2,54 C142.2,63 150.2,68 159.2,67 C169.2,66 176.2,58 179.2,42 Z" fill="${BLU}"/>
        <path class="aq-x" d="M151,48 L167,62 M167,48 L151,62" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0"/>
      </g>
      <g class="aq-lacrime" opacity="0">
        <path class="aq-lacrima" d="M84,70 C80,78 80,82 84,84 C88,82 88,78 84,70 Z" fill="#7dd3fc"/>
        <path class="aq-lacrima" d="M165,70 C161,78 161,82 165,84 C169,82 169,78 165,70 Z" fill="#7dd3fc"/>
      </g>
      <ellipse class="aq-bocca" cx="124.6" cy="104" rx="15" ry="8" fill="#3b0d0d"/>
      <path class="aq-becco-giu" d="M101,96 C111,99 119,103 124.6,109 C130,103 138,99 148,96 L124.6,128 Z" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.5" stroke-linejoin="round"/>
      <g class="aq-becco-su">
        <path d="M124.6,55 C137,61 151,72 162,85 C150,90 136,96 124.6,108 C113,96 99,90 87,85 C98,72 112,61 124.6,55 Z" fill="${ORO}"/>
        <path d="M117,64 C113,72 113,80 117,88 M132,64 C136,72 136,80 132,88 M102,84 C110,86 117,92 121,100 M147,84 C139,86 132,92 128,100" stroke="${ORO_SCURO}" stroke-width="2" fill="none" stroke-linecap="round"/>
      </g>
    </g>
    <g class="aq-foglio" opacity="0">
      <rect x="92" y="168" width="66" height="48" rx="3" fill="#fff" stroke="${BLU}" stroke-width="2.5" transform="rotate(-5 125 192)"/>
      <path d="M100,180 H150 M100,189 H146 M100,198 H138" stroke="#a1a1aa" stroke-width="2.5" transform="rotate(-5 125 192)"/>
    </g>
    <g class="aq-mani" opacity="0">
      <path d="M24,150 C34,104 56,72 96,58 L104,66 L94,72 L102,80 L88,84 L96,92 L78,94 C62,106 52,128 48,150 Z" fill="${BLU}" stroke="#fff" stroke-width="2"/>
      <path d="M225.2,150 C215.2,104 193.2,72 153.2,58 L145.2,66 L155.2,72 L147.2,80 L161.2,84 L153.2,92 L171.2,94 C187.2,106 197.2,128 201.2,150 Z" fill="${BLU}" stroke="#fff" stroke-width="2"/>
    </g>
  </g>
</svg>`;

interface Battuta { testo: string; tenuta?: number; poi?: () => void }

class Aquila {
  readonly box: HTMLDivElement;
  private corpoEl: HTMLDivElement;
  private fumetto: HTMLDivElement;
  private q: Record<string, SVGGraphicsElement> = {};
  private raf = 0;
  private t = 0;
  private last = 0;
  // stato
  private posa: PosaAquila = 'idle';
  private posaT = 0;
  private posaDur = 0;
  private guardaX = 0;
  private guardaTarget = 0;
  private prossimoBattito = 2;
  private becco = 0;
  private coda: Battuta[] = [];
  private battuta: (Battuta & { mostrati: number; fine: number }) | null = null;
  private tocchi = 0;
  private toccoT = 0;
  private voloDentro = -1;
  private apertura = 0;
  private timer: number[] = [];
  onEasterEgg: (() => void) | null = null;

  constructor() {
    this.box = document.createElement('div');
    this.box.className = 'aquila-box';
    this.corpoEl = document.createElement('div');
    this.corpoEl.className = 'aquila';
    this.corpoEl.innerHTML = SVG;
    this.corpoEl.setAttribute('role', 'button');
    this.corpoEl.setAttribute('aria-label', "L'Aquila del CUS: toccala");
    this.fumetto = document.createElement('div');
    this.fumetto.className = 'aquila-fumetto';
    this.fumetto.setAttribute('aria-live', 'polite');
    this.box.append(this.corpoEl, this.fumetto);
    const sel = (c: string) => this.corpoEl.querySelector(c) as SVGGraphicsElement;
    for (const k of ['tutta', 'ala-sx', 'ala-dx', 'corpo', 'testa', 'occhio-sx', 'occhio-dx', 'sopracciglia', 'lacrime', 'bocca', 'becco-giu', 'becco-su', 'mani', 'foglio'])
      this.q[k] = sel('.aq-' + k);
    this.corpoEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.tocca();
    });
    document.addEventListener('visibilitychange', () => !document.hidden && this.avvia());
  }

  /** mette l'Aquila in uno slot (schermata iniziale, partita, post) */
  monta(slot: HTMLElement, variante: 'titolo' | 'gioco' | 'post') {
    this.box.dataset.v = variante;
    if (this.box.parentElement !== slot) slot.appendChild(this.box);
    // le battute programmate per la schermata precedente non devono arrivare qui
    this.timer.forEach(clearTimeout);
    this.timer = [];
    this.guardaTarget = 0;
    this.voloDentro = -1;
    this.coda = [];
    this.battuta = null;
    this.fumetto.classList.remove('on');
    this.setPosa('idle');
    this.avvia();
  }

  /** esegue fn dopo ms, ma solo se l'Aquila nel frattempo non ha cambiato schermata */
  dopo(ms: number, fn: () => void) {
    this.timer.push(window.setTimeout(fn, ms));
  }

  /** entra in scena in volo (schermata iniziale) */
  vola() {
    if (motion.ridotte) return;
    this.voloDentro = 0;
  }

  /** gira la testa: -1 sinistra, 1 destra */
  guarda(x: number) {
    this.guardaTarget = Math.max(-1, Math.min(1, x));
  }

  setPosa(p: PosaAquila, durata = 0) {
    this.posa = p;
    this.posaT = 0;
    this.posaDur = durata;
    const piange = p === 'gioia';
    this.q.lacrime.setAttribute('opacity', piange ? '1' : '0');
    this.q.mani.setAttribute('opacity', p === 'copre' ? '1' : '0');
    this.q.foglio.setAttribute('opacity', p === 'solenne' ? '1' : '0');
    this.corpoEl.querySelectorAll('.aq-x').forEach((x) => x.setAttribute('opacity', p === 'svenuta' ? '1' : '0'));
    this.corpoEl.querySelectorAll('.aq-pupilla').forEach((x) => x.setAttribute('opacity', p === 'svenuta' ? '0' : '1'));
    if (p === 'gioia' || p === 'starnuto') this.piume(p === 'gioia' ? 7 : 5);
  }

  get parla() {
    return !!this.battuta || this.coda.length > 0;
  }

  /** dice una battuta (sostituisce quella in corso se `subito`) */
  dici(testo: string, op: { subito?: boolean; tenuta?: number; poi?: () => void } = {}) {
    if (!testo) return;
    const b = { testo, tenuta: op.tenuta, poi: op.poi };
    if (op.subito) {
      this.coda = [b];
      this.battuta = null;
    } else this.coda.push(b);
    this.avvia();
  }

  /** come dici, ma solo se in quel momento sta zitta (per gli eventi frequenti) */
  forse(testo: string) {
    if (!this.parla) this.dici(testo);
  }

  // ---------- reazioni ----------
  presentati() {
    this.dici(pick(A.presentazione));
  }
  fischio() {
    this.setPosa('tifo', 1.2);
    this.dici(pick(A.fischio), { subito: true });
  }
  golSubito() {
    this.setPosa('copre', 2.4);
    this.forse(pick(A.golSubito));
  }
  tiki() {
    this.setPosa('tifo', 2.2);
    this.dici(pick(A.tiki), { subito: true });
  }
  golCus() {
    this.setPosa('gioia', 3);
    this.dici(pick(A.golCus), { subito: true });
  }
  imprevisto(giocatore: string) {
    if (!giocatore) return;
    this.forse(fill(pick(A.imprevisto), { giocatore }));
  }
  /** legge la scusa del mister con aria solenne */
  leggiScusa(scusa: string) {
    this.setPosa('solenne');
    this.dici(fill(pick(A.fine), { mister: mister.completo }), { tenuta: 0.6 });
    this.dici(`“${scusa}”`, { tenuta: 3.5, poi: () => this.setPosa('idle') });
  }

  private tocca() {
    audio.sblocca();
    this.tocchi++;
    if (this.tocchi >= 10) {
      this.tocchi = 0;
      this.setPosa('volo', 2.2);
      this.dici(pick(A.easterEgg), { subito: true, tenuta: 2.5 });
      audio.play('gol_noi');
      this.onEasterEgg?.();
      return;
    }
    if (this.toccoT > 0 && this.posa !== 'idle') return;
    const r = ['starnuto', 'offesa', 'svenuta'] as const;
    const scelta = r[Math.floor(Math.random() * r.length)];
    this.setPosa(scelta, scelta === 'svenuta' ? 2.4 : scelta === 'offesa' ? 1.8 : 0.9);
    this.toccoT = 0.6;
    this.dici(pick(A.tocco[scelta]), { subito: true, tenuta: 1.2 });
  }

  private piume(n: number) {
    if (motion.ridotte) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'aq-piuma';
      p.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}px`);
      p.style.setProperty('--r', `${(Math.random() - 0.5) * 540}deg`);
      p.style.animationDelay = `${i * 0.07}s`;
      p.style.left = `${35 + Math.random() * 30}%`;
      this.corpoEl.appendChild(p);
      p.addEventListener('animationend', () => p.remove());
    }
  }

  // ---------- loop ----------
  private avvia() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  private visibile() {
    return this.box.isConnected && !document.hidden && this.box.getClientRects().length > 0;
  }

  private frame(now: number) {
    this.raf = 0;
    if (!this.visibile()) return; // fuori schermo: il loop si ferma (riparte con monta/dici)
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.posaT += dt;
    this.toccoT = Math.max(0, this.toccoT - dt);
    if (this.posaDur > 0 && this.posaT >= this.posaDur) this.setPosa('idle');
    this.parlato(dt);
    this.disegna(dt);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  /** macchina da scrivere + voce + becco */
  private parlato(dt: number) {
    if (!this.battuta && this.coda.length) {
      const b = this.coda.shift()!;
      this.battuta = { ...b, mostrati: motion.ridotte ? b.testo.length : 0, fine: 0 };
      this.fumetto.textContent = motion.ridotte ? b.testo : '';
      this.fumetto.classList.add('on');
    }
    const b = this.battuta;
    if (!b) return;
    if (b.mostrati < b.testo.length) {
      const prima = Math.floor(b.mostrati);
      b.mostrati = Math.min(b.testo.length, b.mostrati + dt * 34);
      const ora = Math.floor(b.mostrati);
      if (ora > prima) {
        this.fumetto.textContent = b.testo.slice(0, ora);
        // un verso ogni due lettere, come nei giochi con gli animaletti parlanti
        for (let i = prima; i < ora; i++) {
          const c = b.testo[i];
          if (/[a-zàèéìòù0-9]/i.test(c) && i % 2 === 0) {
            audio.voce(c);
            this.becco = 1;
          }
        }
      }
      return;
    }
    b.fine += dt;
    if (b.fine > (b.tenuta ?? 1.4 + b.testo.length * 0.03)) {
      this.battuta = null;
      b.poi?.();
      if (!this.coda.length) this.fumetto.classList.remove('on');
    }
  }

  private disegna(dt: number) {
    const rid = motion.ridotte;
    const t = this.t;
    const p = this.posa;
    const k = this.posaT;
    // testa verso la palla (morbida)
    this.guardaX += (this.guardaTarget - this.guardaX) * Math.min(1, dt * 6);
    // battito di ciglia
    this.prossimoBattito -= dt;
    let palpebra = 0;
    if (this.prossimoBattito < 0) {
      palpebra = 1;
      if (this.prossimoBattito < -0.12) this.prossimoBattito = 2 + Math.random() * 3;
    }
    if (p === 'offesa') palpebra = 1;
    if (p === 'solenne') palpebra = 0.45;
    if (p === 'svenuta') palpebra = 0;
    // becco che si apre con le lettere
    this.becco = Math.max(0, this.becco - dt * 9);
    const apri = p === 'gioia' || p === 'tifo' ? Math.max(this.becco, 0.6 + Math.sin(t * 12) * 0.3) : p === 'starnuto' && k < 0.4 ? 1 : this.becco;

    let tuttaY = 0, tuttaR = 0, tuttaS = 1, tuttaX = 0;
    let testaR = this.guardaX * 4, testaY = rid ? 0 : Math.sin(t * 2.1) * 1.6;
    let alaSx = rid ? 0 : Math.sin(t * 1.6) * 4, alaDx = alaSx;
    const respiro = rid ? 1 : 1 + Math.sin(t * 2.1) * 0.015;

    switch (p) {
      case 'tifo':
        if (!rid) {
          tuttaY = -Math.abs(Math.sin(t * 9)) * 14;
          alaSx = alaDx = -20 + Math.sin(t * 22) * 30;
        }
        break;
      case 'gioia':
        if (!rid) {
          // la ola da sola: un'ala dopo l'altra
          alaSx = -40 + Math.sin(t * 6) * 40;
          alaDx = -40 + Math.sin(t * 6 - 1.6) * 40;
          tuttaY = -Math.abs(Math.sin(t * 6)) * 8;
          testaR = Math.sin(t * 6) * 3;
        }
        break;
      case 'copre':
        testaY += 4;
        if (!rid) tuttaX = Math.sin(t * 40) * 1.2;
        break;
      case 'solenne':
        testaY += 3;
        testaR = 0;
        alaSx = alaDx = 8;
        break;
      case 'svenuta':
        tuttaR = rid ? 90 : spring(k, 1.4, 0.35) * 88;
        tuttaY = rid ? 40 : spring(k, 1.4, 0.35) * 40;
        if (k > this.posaDur - 0.5) {
          const r = (this.posaDur - k) / 0.5;
          tuttaR *= r;
          tuttaY *= r;
        }
        break;
      case 'offesa':
        testaR = -22;
        alaSx = alaDx = 12;
        break;
      case 'starnuto':
        if (k < 0.25) testaY -= 6;
        else if (k < 0.45) {
          testaY += 6;
          tuttaS = 1.08;
        }
        break;
      case 'volo':
        if (!rid) {
          const a = (k / this.posaDur) * Math.PI * 2;
          tuttaX = Math.sin(a) * 60;
          tuttaY = -Math.sin(a * 2) * 25 - Math.sin(a / 2) * 30;
          tuttaR = Math.sin(a) * 15;
          alaSx = alaDx = -30 + Math.sin(t * 26) * 40;
        }
        break;
    }
    // entrata in volo
    if (this.voloDentro >= 0) {
      const v = Math.min(1, this.voloDentro / 1.1);
      const e = easeOutBack(v);
      tuttaX += (1 - e) * -260;
      tuttaY += (1 - e) * -180;
      tuttaR += (1 - e) * -25;
      alaSx = alaDx = -30 + Math.sin(t * 26) * 40 * (1 - v);
      this.voloDentro += dt;
      if (v >= 1) this.voloDentro = -1;
    }

    const set = (el: SVGGraphicsElement, tr: string) => el.setAttribute('transform', tr);
    set(this.q.tutta, `translate(${tuttaX.toFixed(1)} ${tuttaY.toFixed(1)}) rotate(${tuttaR.toFixed(1)} 125 230) translate(125 150) scale(${tuttaS}) translate(-125 -150)`);
    // le ali (non sono nel logo) stanno nascoste dietro lo scudo e si aprono solo quando serve
    const aperte = ['tifo', 'gioia', 'volo', 'svenuta'].includes(p) || this.voloDentro >= 0 ? 1 : 0;
    this.apertura += (aperte - this.apertura) * Math.min(1, dt * 8);
    const sc = (0.25 + 0.75 * this.apertura).toFixed(3);
    set(this.q['ala-sx'], `rotate(${alaSx.toFixed(1)} 40 155) translate(40 155) scale(${sc}) translate(-40 -155)`);
    set(this.q['ala-dx'], `translate(249.2,0) scale(-1,1) rotate(${alaDx.toFixed(1)} 40 155) translate(40 155) scale(${sc}) translate(-40 -155)`);
    set(this.q.corpo, `translate(125 236) scale(1 ${respiro.toFixed(3)}) translate(-125 -236)`);
    set(this.q.testa, `translate(${(this.guardaX * 4).toFixed(1)} ${testaY.toFixed(1)}) rotate(${testaR.toFixed(1)} 125 150)`);
    for (const lato of ['sx', 'dx'] as const) {
      const occ = this.q['occhio-' + lato];
      const pal = occ.querySelector('.aq-palpebra') as SVGGraphicsElement;
      const cy = 43;
      set(pal, `translate(0 ${cy}) scale(1 ${palpebra.toFixed(2)}) translate(0 ${-cy})`);
      const pup = occ.querySelector('.aq-pupilla') as SVGGraphicsElement;
      set(pup, `translate(${(this.guardaX * 3.5).toFixed(1)} 0)`);
    }
    set(this.q['becco-giu'], `translate(0 ${(apri * 11).toFixed(1)})`);
    this.q.bocca.setAttribute('opacity', apri > 0.05 ? '1' : '0');
    set(this.q.bocca, `translate(125 104) scale(1 ${(0.3 + apri).toFixed(2)}) translate(-125 -104)`);
    if (p === 'gioia' && !rid) {
      this.q.lacrime.querySelectorAll('.aq-lacrima').forEach((l, i) => {
        const y = ((t * 40 + i * 13) % 26);
        l.setAttribute('transform', `translate(0 ${y.toFixed(1)})`);
      });
    }
  }
}

function pick<T>(a: readonly T[]): T {
  return a[Math.floor(Math.random() * a.length)];
}

export const aquila = new Aquila();
