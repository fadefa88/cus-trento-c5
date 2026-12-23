// Resoconto di fine stagione: verdetto, numeri, soprannome e frase.
// Tutto derivato dallo stato, senza estrazioni casuali.
import type { Compagno, GameState } from './types.ts';
import { giocatore } from './squadra.ts';
import { standings } from './league.ts';

export interface Nickname { id: string; nome: string; perche: string }

interface Facts {
  s: GameState;
  pos: number;
  punti: number;
  salvo: boolean;
  esami: number;
}

/**
 * Soprannomi in ordine di priorità: vince il primo la cui regola è vera.
 * L'ultimo non ha condizioni, quindi un soprannome esce sempre.
 */
const RULES: Array<{ id: string; nome: string; se: (f: Facts) => boolean; perche: (f: Facts) => string }> = [
  { id: 'scudetto', nome: 'Capitan Miracolo', se: f => f.pos === 1, perche: f => `Il CUS ha vinto il girone con ${f.punti} punti. Nessuno sa come, tu c’eri.` },
  { id: 'casacche', nome: 'Sua Maestà delle Casacche', se: f => f.s.mepo.decisivo, perche: () => 'Hai deciso la finale di Coppa Mepo, il trofeo che conta davvero.' },
  { id: 'spareggio', nome: 'Il Salvatore di Sanbàpolis', se: f => f.s.flags.includes('eroe_spareggio'), perche: () => 'Hai messo la firma sullo spareggio che ha salvato il CUS.' },
  { id: 'cnu', nome: 'Campione d’Italia (Universitario)', se: f => f.s.cnu.vinto && f.s.cnu.presenze > 0, perche: () => 'Hai vinto i CNU scendendo in campo con la selezione dell’ateneo.' },
  { id: 'secondo-palo', nome: 'Ministro del Secondo Palo', se: f => f.s.flags.includes('secondo_palo_riscatto'), perche: () => 'Dopo la sala video, sul secondo palo ci sei arrivato tu.' },
  { id: 'rettore', nome: 'Magnifico Rettore', se: f => f.esami >= 4, perche: () => 'Quattro esami su quattro in una stagione di Serie B.' },
  { id: 'saracinesca', nome: 'La Saracinesca di Povo', se: f => f.s.profile.ruolo === 'portiere' && (f.s.stats.porteInviolate >= 1 || f.s.stats.parate >= 8), perche: f => `${f.s.stats.parate} parate decisive e ${f.s.stats.porteInviolate} ${f.s.stats.porteInviolate === 1 ? 'porta inviolata' : 'porte inviolate'}.` },
  { id: 'bomber', nome: 'Capocannoniere della Mensa', se: f => f.s.stats.gol >= 8, perche: f => `${f.s.stats.gol} gol in campionato, tutti digeriti benissimo.` },
  { id: 'cameriere', nome: 'Il Cameriere', se: f => f.s.stats.assist >= 6, perche: f => `${f.s.stats.assist} assist serviti al tavolo.` },
  { id: 'pendolare', nome: 'Il Pendolare', se: f => f.s.stats.u23Passaggi >= 2, perche: f => `${f.s.stats.u23Passaggi} viaggi di andata e ritorno con l’Under 23.` },
  { id: 'cristallo', nome: 'L’Uomo di Cristallo', se: f => f.s.stats.infortuni >= 2, perche: f => `${f.s.stats.infortuni} infortuni: il fisioterapista ti dà del tu.` },
  { id: 'nottambulo', nome: 'Il Nottambulo', se: f => f.s.stats.serate >= 2, perche: f => `${f.s.stats.serate} serate «brevi» finite a un altro giorno.` },
  { id: 'cocco', nome: 'Il Cocco del Mepo', se: f => f.s.meters.fiducia >= 85, perche: f => `Fiducia finale del Mepo: ${f.s.meters.fiducia} su 100.` },
  { id: 'sorvegliato', nome: 'Il Sorvegliato Speciale', se: f => f.s.meters.fiducia <= 25, perche: f => `Fiducia finale del Mepo: ${f.s.meters.fiducia} su 100. Ti osserva ancora.` },
  { id: 'fuoricorso', nome: 'Il Fuoricorso', se: f => f.esami === 0, perche: () => 'Zero esami: il libretto è rimasto intonso come una maglia di riserva.' },
  { id: 'tribuna', nome: 'L’Abbonato in Tribuna', se: f => f.s.stats.presenze <= 3, perche: f => `${f.s.stats.presenze} presenze: la stagione l’hai vista benissimo.` },
  { id: 'ritardatario', nome: 'Il Quarto d’Ora Accademico', se: f => f.s.stats.ritardi >= 2, perche: f => `${f.s.stats.ritardi} ritardi, tutti giustificati. Da te.` },
  { id: 'studente-atleta', nome: 'Lo Studente-Atleta', se: () => true, perche: f => `${f.s.stats.presenze} presenze e ${f.esami} ${f.esami === 1 ? 'esame' : 'esami'}: hai tenuto insieme tutto, più o meno.` },
];

export const NICKNAME_IDS = RULES.map(r => r.id);

export interface Summary {
  pos: number;
  punti: number;
  salvo: boolean;
  campione: boolean;
  verdetto: string;
  nickname: Nickname;
  frase: string;
  campionato: Array<[string, string]>;
  extra: Array<[string, string]>;
  /** Composizione della figurina e della schermata finale. */
  esito: Esito;
  /** Frase del nastro: solo fatti contati in questa carriera. */
  nastro: string;
}

export type Esito = 'trionfo' | 'salvezza' | 'retrocessione';

const NUMERI = ['Zero', 'Un', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci'];
const conta = (n: number, uno: string, tanti: string, femminile = false) => `${n === 1 && femminile ? 'Una' : NUMERI[n] ?? String(n)} ${n === 1 ? uno : tanti}`;

/** Fuori dal gioco un compagno si nomina solo se l'uso social è permesso. */
function nominabile(s: GameState, c: Compagno): boolean {
  return giocatore(s, c.chiave)?.social !== false;
}

/**
 * Frase del nastro. Ogni parte è verificata sullo stato: gli assist sono quelli
 * contati nei tabellini simulati, «dopo il video» vale solo se il primo assist
 * è arrivato in una giornata successiva alla sala video. Chi non può essere
 * nominato sulla cartolina non compare: la frase passa al compagno successivo
 * o resta senza nomi.
 */
export function nastro(s: GameState): string {
  const dopoVideo = (c: Compagno) => (s.arco.video !== null && c.primoAssist !== null && c.primoAssist > s.arco.video ? ' Il primo dopo quella mezz’ora di video.' : '');
  const perAssist = [...s.compagni].sort((a, b) => b.assistA - a.assistA);
  const nome = (c: Compagno) => giocatore(s, c.chiave)!.breve;
  const a = perAssist.find(c => c.assistA > 0 && nominabile(s, c));
  if (a) return `${conta(a.assistA, 'assist', 'assist')} a ${nome(a)}.${dopoVideo(a)}`;
  const daLui = [...s.compagni].sort((x, y) => y.assistDa - x.assistDa).find(c => c.assistDa > 0 && nominabile(s, c));
  if (daLui) return `${conta(daLui.assistDa, 'gol', 'gol')} su assist di ${nome(daLui)}.`;
  const anonimo = perAssist.find(c => c.assistA > 0);
  if (anonimo) return `${conta(anonimo.assistA, 'assist', 'assist')} per un compagno di reparto.${dopoVideo(anonimo)}`;
  const st = s.stats;
  if (s.profile.ruolo === 'portiere' && st.parate > 0) return `${conta(st.parate, 'parata decisiva', 'parate decisive', true)}, guanti ancora caldi.`;
  if (st.presenze === 0) return 'Zero presenze. La stagione, però, l’hai vista tutta.';
  if (st.gol > 0) return `${conta(st.gol, 'gol', 'gol')} in ${st.presenze} ${st.presenze === 1 ? 'presenza' : 'presenze'}.`;
  return `${conta(st.presenze, 'presenza', 'presenze', true)}, ${s.esami.superati.length} ${s.esami.superati.length === 1 ? 'esame' : 'esami'} sul libretto.`;
}

function facts(s: GameState): Facts {
  const row = standings(s.matches, s.teams.map(t => t.id)).find(r => r.id === 'cus')!;
  const salvo = row.pos <= 9 || ((row.pos === 10 || row.pos === 11) && s.playout?.vincente === 'cus');
  return { s, pos: row.pos, punti: row.pt, salvo, esami: s.esami.superati.length };
}

export function nickname(s: GameState): Nickname {
  const f = facts(s);
  const rule = RULES.find(r => r.se(f))!;
  return { id: rule.id, nome: rule.nome, perche: rule.perche(f) };
}

/** Frase costruita su due episodi davvero accaduti in questa carriera. */
export function phrase(s: GameState): string {
  const seen = new Set<string>();
  const top = [...s.memi]
    .sort((a, b) => b.peso - a.peso || b.r - a.r)
    .filter(m => (seen.has(m.x) ? false : (seen.add(m.x), true)))
    .slice(0, 2)
    .sort((a, b) => a.r - b.r);
  const f = facts(s);
  const parts = top.map(m => m.x);
  if (parts.length < 2) parts.push(`hai chiuso con ${s.stats.presenze} presenze`);
  if (parts.length < 2) parts.push(`il libretto si è fermato a ${f.esami} su 4`);
  return `La stagione in cui ${parts[0]} e ${parts[1]}.`;
}

export function summary(s: GameState): Summary {
  const f = facts(s);
  const verdetto = f.pos === 1 ? 'Campione del girone' : f.pos <= 9 ? 'Salvo' : f.pos === 12 ? 'Retrocesso' : f.salvo ? 'Salvo allo spareggio' : 'Retrocesso allo spareggio';
  const st = s.stats;
  const campionato: Array<[string, string]> = [['Presenze', String(st.presenze)], ['Gol', String(st.gol)], ['Assist', String(st.assist)]];
  if (s.profile.ruolo === 'portiere') campionato.push(['Porte inviolate', String(st.porteInviolate)], ['Parate decisive', String(st.parate)]);
  const cnu = s.cnu.vinto ? 'Vinti' : s.cnu.gare.length ? `Fuori in ${s.cnu.gare[s.cnu.gare.length - 1].fase.toLowerCase()}` : 'Non disputati';
  const mepo = s.mepo.vinta ? 'Vinta' : s.mepo.finale?.presente || (s.mepo.finale && !s.mepo.finale.avversaria.includes(' – ')) ? 'Persa in finale' : 'Fuori dalla finale';
  const extra: Array<[string, string]> = [
    ['CNU', `${cnu} · ${s.cnu.presenze} pres., ${s.cnu.gol} gol`],
    ['Coppa Mepo', `${mepo} · ${s.mepo.gol} gol`],
    ['Esami superati', `${f.esami} su 4`],
    ['Presenze Under 23', String(st.u23Presenze)],
    ['Infortuni', String(st.infortuni)],
    ['Fiducia del Mepo', `${s.meters.fiducia} su 100`],
  ];
  const esito: Esito = f.pos === 1 ? 'trionfo' : f.salvo ? 'salvezza' : 'retrocessione';
  return { pos: f.pos, punti: f.punti, salvo: f.salvo, campione: f.pos === 1, verdetto, nickname: nickname(s), frase: phrase(s), campionato, extra, esito, nastro: nastro(s) };
}
