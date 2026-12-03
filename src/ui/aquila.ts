// L'Aquila del CUS: mascotte parlante in SVG a parti separate, ridisegnata dal logo
// (testa bianca con contorno blu, sopracciglia a V, occhi dorati, becco a rombo, fascia "CUS TRENTO C5").
// Le ali non sono nel logo: sono aggiunte nello stesso stile.
// Un'unica istanza che si sposta tra schermata iniziale, partita e post-partita.
import { motion, easeOutBack, spring } from '../anim/motion';
import { aquila as A, fill } from '../data/testi';
import { mister } from '../data/roster';
import { audio } from '../audio';

const NS = 'http://www.w3.org/2000/svg';
const BLU = '#1a2f4b';
const ORO = '#f2a93b';

export type PosaAquila = 'idle' | 'copre' | 'tifo' | 'gioia' | 'solenne' | 'svenuta' | 'offesa' | 'starnuto' | 'volo';

const SVG = `
<svg viewBox="0 0 200 230" xmlns="${NS}" aria-hidden="true">
  <g class="aq-tutta">
    <g class="aq-ala aq-ala-sx">
      <path d="M66,146 C44,118 20,104 4,110 L16,121 L2,129 L18,135 L6,145 L24,148 L14,158 L34,158 L28,168 C46,168 60,160 70,154 Z" fill="${BLU}"/>
      <path d="M58,140 C42,124 26,116 14,116 M58,148 C42,138 28,134 18,136 M60,154 C46,150 34,150 24,152" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>
    </g>
    <g class="aq-ala aq-ala-dx" transform="translate(200,0) scale(-1,1)">
      <path d="M66,146 C44,118 20,104 4,110 L16,121 L2,129 L18,135 L6,145 L24,148 L14,158 L34,158 L28,168 C46,168 60,160 70,154 Z" fill="${BLU}"/>
      <path d="M58,140 C42,124 26,116 14,116 M58,148 C42,138 28,134 18,136 M60,154 C46,150 34,150 24,152" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>
    </g>
    <g class="aq-corpo">
      <path d="M56,140 L144,140 L152,186 L100,218 L48,186 Z" fill="${BLU}"/>
      <path d="M66,194 L134,194 L100,212 Z" fill="#fff"/>
      <rect x="30" y="160" width="140" height="26" rx="3" fill="${BLU}" stroke="#fff" stroke-width="2.5"/>
      <text x="100" y="178.5" text-anchor="middle" font-family="'Barlow Condensed', 'Arial Narrow', sans-serif" font-weight="600" font-size="17" letter-spacing=".6" fill="#fff">CUS TRENTO C5</text>
      <g class="aq-foglio" opacity="0">
        <rect x="70" y="150" width="60" height="44" rx="3" fill="#fff" stroke="${BLU}" stroke-width="2.5" transform="rotate(-4 100 172)"/>
        <path d="M78,162 H122 M78,170 H118 M78,178 H112" stroke="#a1a1aa" stroke-width="2.5" transform="rotate(-4 100 172)"/>
      </g>
    </g>
    <g class="aq-testa">
      <path d="M100,20 C128,20 148,28 156,44 L162,92 C164,114 158,132 148,148 L52,148 C42,132 36,114 38,92 L44,44 C52,28 72,20 100,20 Z" fill="${BLU}"/>
      <path d="M100,29 C123,29 139,35 147,48 L151,92 L158,114 L146,109 L142,130 L130,117 L120,140 L108,123 L100,142 L92,123 L80,140 L70,117 L58,130 L54,109 L42,114 L49,92 L53,48 C61,35 77,29 100,29 Z" fill="#fff"/>
      <g class="aq-occhio aq-occhio-sx">
        <ellipse cx="76" cy="83" rx="11" ry="9" fill="#d9a441" stroke="${BLU}" stroke-width="2"/>
        <circle class="aq-pupilla" cx="77" cy="84" r="4.6" fill="#0b1220"/>
        <rect class="aq-palpebra" x="63" y="72" width="26" height="22" fill="#fff"/>
        <path class="aq-x" d="M68,76 L84,90 M84,76 L68,90" stroke="${BLU}" stroke-width="3.5" stroke-linecap="round" opacity="0"/>
      </g>
      <g class="aq-occhio aq-occhio-dx">
        <ellipse cx="124" cy="83" rx="11" ry="9" fill="#d9a441" stroke="${BLU}" stroke-width="2"/>
        <circle class="aq-pupilla" cx="123" cy="84" r="4.6" fill="#0b1220"/>
        <rect class="aq-palpebra" x="111" y="72" width="26" height="22" fill="#fff"/>
        <path class="aq-x" d="M116,76 L132,90 M132,76 L116,90" stroke="${BLU}" stroke-width="3.5" stroke-linecap="round" opacity="0"/>
      </g>
      <path class="aq-sopracciglia" d="M56,62 L90,72 L100,82 L110,72 L144,62 L138,78 L114,82 L100,93 L86,82 L62,78 Z" fill="${BLU}"/>
      <g class="aq-lacrime" opacity="0">
        <path class="aq-lacrima" d="M70,96 C66,104 66,108 70,110 C74,108 74,104 70,96 Z" fill="#7dd3fc"/>
        <path class="aq-lacrima" d="M130,96 C126,104 126,108 130,110 C134,108 134,104 130,96 Z" fill="#7dd3fc"/>
      </g>
      <ellipse class="aq-bocca" cx="100" cy="104" rx="12" ry="7" fill="#3b0d0d"/>
      <path class="aq-becco-giu" d="M84,100 L100,104 L116,100 L100,130 Z" fill="#e0912a" stroke="${BLU}" stroke-width="2.5" stroke-linejoin="round"/>
      <path class="aq-becco-su" d="M100,76 L123,97 L100,106 L77,97 Z" fill="${ORO}" stroke="${BLU}" stroke-width="2.5" stroke-linejoin="round"/>
    </g>
    <g class="aq-mani" opacity="0">
      <path d="M40,150 C46,118 60,96 86,88 L92,96 L84,100 L90,106 L80,110 L84,116 L72,118 C62,126 56,138 54,150 Z" fill="${BLU}"/>
      <path d="M160,150 C154,118 140,96 114,88 L108,96 L116,100 L110,106 L120,110 L116,116 L128,118 C138,126 144,138 146,150 Z" fill="${BLU}"/>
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
    let testaR = this.guardaX * 9, testaY = rid ? 0 : Math.sin(t * 2.1) * 1.6;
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
          testaR = Math.sin(t * 6) * 8;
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
    set(this.q.tutta, `translate(${tuttaX.toFixed(1)} ${tuttaY.toFixed(1)}) rotate(${tuttaR.toFixed(1)} 100 200) translate(100 150) scale(${tuttaS}) translate(-100 -150)`);
    set(this.q['ala-sx'], `rotate(${alaSx.toFixed(1)} 66 150)`);
    set(this.q['ala-dx'], `translate(200,0) scale(-1,1) rotate(${alaDx.toFixed(1)} 66 150)`);
    set(this.q.corpo, `translate(100 218) scale(1 ${respiro.toFixed(3)}) translate(-100 -218)`);
    set(this.q.testa, `translate(0 ${testaY.toFixed(1)}) rotate(${testaR.toFixed(1)} 100 140)`);
    for (const lato of ['sx', 'dx'] as const) {
      const occ = this.q['occhio-' + lato];
      const pal = occ.querySelector('.aq-palpebra') as SVGGraphicsElement;
      const cy = 72;
      set(pal, `translate(0 ${cy}) scale(1 ${palpebra.toFixed(2)}) translate(0 ${-cy})`);
      const pup = occ.querySelector('.aq-pupilla') as SVGGraphicsElement;
      set(pup, `translate(${(this.guardaX * 3.5).toFixed(1)} 0)`);
    }
    set(this.q['becco-giu'], `translate(0 ${(apri * 9).toFixed(1)})`);
    this.q.bocca.setAttribute('opacity', apri > 0.05 ? '1' : '0');
    set(this.q.bocca, `translate(100 104) scale(1 ${(0.3 + apri).toFixed(2)}) translate(-100 -104)`);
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
