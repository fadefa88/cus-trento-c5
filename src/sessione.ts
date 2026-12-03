// Partite singole contro un'avversaria a caso della Serie B: testi post-partita, Dignitometro, condivisione.
import type { Partita } from './game/match';
import type { Giocatore } from './data/roster';
import { avversarieSerieB, mister, squadra, type Avversaria } from './data/roster';
import { titoli, scuse, scuseVittoria, scusePareggio, pagelle, condivisione, fill } from './data/testi';
import { Deck, type Rng } from './game/rng';

/** colori neutri e generici per le avversarie (nessun riferimento a divise reali) */
export const COLORI_AVV = ['#64748b', '#78716c', '#475569', '#71717a', '#57534e'];

export interface Pagella {
  g: Giocatore;
  voto: number;
  testo: string;
}

export interface EsitoPartita {
  numero: number; // partita n. della sessione
  avversario: string;
  gf: number;
  gs: number;
  vinta: boolean;
  pareggio: boolean;
  dignita: number;
  voci: { passaggi: number; gol: number; passivo: number; tiki: number };
  titolo: string;
  scusa: string;
  pagelle: Pagella[];
  marcatori: string[]; // display
  precedente: string | null;
  passaggi: number;
}

export function dignitometro(m: Partita) {
  const s = m.stat;
  const passaggi = Math.min(30, Math.round(s.passaggiRiusciti * 0.75));
  const gol = Math.min(30, m.punteggio.cus * 12);
  const passivo = Math.max(0, 25 - s.subiti * 3);
  const tiki = Math.min(10, s.stordite * 4);
  const bonus = m.punteggio.cus > m.punteggio.avv ? 5 : 0;
  return { totale: Math.max(0, Math.min(100, passaggi + gol + passivo + tiki + bonus)), voci: { passaggi, gol, passivo, tiki } };
}

export class Sessione {
  partite = 0;
  private ultima: string | null = null;
  private deckTitoli = new Map<string, Deck<string>>();
  private deckScuse: Deck<string>;
  constructor(public rng: Rng, public rosa: Giocatore[]) {
    this.deckScuse = new Deck(scuse, 12);
  }

  /** un'avversaria a caso della Serie B (mai la stessa due volte di fila) */
  scegliAvversaria(): Avversaria {
    const pool = avversarieSerieB.filter((a) => a.nome !== this.ultima);
    const a = this.rng.pick(pool.length ? pool : avversarieSerieB);
    this.ultima = a.nome;
    return a;
  }

  coloreAvversaria() {
    return this.rng.pick(COLORI_AVV);
  }

  private titolo(cat: keyof typeof titoli) {
    if (!this.deckTitoli.has(cat)) this.deckTitoli.set(cat, new Deck(titoli[cat], Math.max(1, titoli[cat].length - 2)));
    return this.deckTitoli.get(cat)!.draw(this.rng);
  }

  /** registra la partita e genera i testi del dopo partita */
  chiudiPartita(m: Partita, quintetto: Giocatore[], av: Avversaria): EsitoPartita {
    const gf = m.punteggio.cus, gs = m.punteggio.avv;
    const vinta = gf > gs;
    const d = dignitometro(m);
    const nomeMarcatori = m.stat.marcatori.map((id) => this.rosa.find((g) => g.id === id)!.display);
    const contaMarc = nomeMarcatori.reduce<Record<string, number>>((a, n) => ((a[n] = (a[n] ?? 0) + 1), a), {});
    const marcatore = Object.entries(contaMarc).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
    const migliore = quintetto.slice(1).reduce((a, b) => ((m.stat.perGiocatore[a.id].passaggi >= m.stat.perGiocatore[b.id].passaggi) ? a : b));

    let cat: keyof typeof titoli;
    const pari = gf === gs;
    if (vinta) cat = 'vittoria';
    else if (pari) cat = 'pareggioFinale';
    else if (m.stat.pareggio && this.rng.chance(0.6)) cat = 'pareggio';
    else if (gf > 0 && this.rng.chance(0.5)) cat = 'conGol';
    else if (gf === 0 && this.rng.chance(0.4)) cat = 'senzaGol';
    else cat = gs - gf >= 6 ? 'sconfittaLarga' : 'sconfitta';

    const vars = {
      gf, gs, avversario: av.nome, marcatore, mister: mister.completo, giocatore: migliore.display,
      campo: squadra.campoCasa, passaggi: m.stat.passaggiRiusciti, dignita: d.totale,
    };
    const titolo = fill(this.titolo(cat), vars);
    const scusa = vinta ? this.rng.pick(scuseVittoria) : pari ? this.rng.pick(scusePareggio) : this.deckScuse.draw(this.rng);

    const pag = this.pagelle(m, quintetto);
    const prec = av.precedenti[av.precedenti.length - 1];
    const esito: EsitoPartita = {
      numero: ++this.partite,
      avversario: av.nome,
      gf, gs, vinta,
      pareggio: m.stat.pareggio,
      dignita: d.totale,
      voci: d.voci,
      titolo,
      scusa,
      pagelle: pag,
      marcatori: nomeMarcatori,
      precedente: prec ? `${prec.casa} – ${prec.trasferta} ${prec.risultato} (${prec.competizione}, ${formatData(prec.data)})` : null,
      passaggi: m.stat.passaggiRiusciti,
    };
    return esito;
  }

  private pagelle(m: Partita, q: Giocatore[]): Pagella[] {
    const usati = new Set<string>();
    const scegli = (fascia: string) => {
      const pool = pagelle[fascia].filter((t) => !usati.has(t));
      const t = this.rng.pick(pool.length ? pool : pagelle[fascia]);
      usati.add(t);
      return t;
    };
    return q.map((g, i) => {
      const st = m.stat.perGiocatore[g.id];
      let voto: number;
      let testo: string;
      if (i === 0) {
        voto = Math.max(4, Math.min(7, 6.5 - m.stat.subiti * 0.3));
        voto = Math.round(voto * 2) / 2;
        testo = scegli('portiere');
      } else {
        voto = 5.5 + Math.min(1, st.passaggi * 0.06) - st.persi * 0.5 + st.gol * 1.25 - st.imprevisti * 0.25;
        voto = Math.max(4, Math.min(8.5, Math.round(voto * 2) / 2));
        const fascia = st.gol >= 2 ? '8' : st.gol === 1 ? '7' : voto <= 4.5 ? '4' : voto <= 5 ? '5' : voto <= 5.5 ? '5.5' : voto <= 6 ? '6' : '6.5';
        if (st.gol === 1) voto = Math.max(voto, 7);
        if (st.gol >= 2) voto = Math.max(voto, 8);
        testo = scegli(fascia);
      }
      return { g, voto, testo };
    });
  }

  /** testo da condividere per questa partita */
  testoCondivisione(e: EsitoPartita) {
    const k = e.vinta ? 'vittoria' : e.gf === e.gs ? 'pareggio' : 'sconfitta';
    return fill(condivisione[k], { gf: e.gf, gs: e.gs, dignita: e.dignita });
  }
}

function formatData(iso: string) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
