// Modello della cartolina 1080×1920: tutti i testi che finiscono nel PNG,
// decisi qui senza browser. Il disegno (ui/card.ts) non aggiunge altro testo:
// così un test può verificare che non esca nessun dato personale inatteso.
import type { Avatar, GameState, Role } from './types.ts';
import { summary, type Esito } from './summary.ts';
import { RUOLI } from '../content/texts.ts';

export const DOMINIO = 'calcioa5.custrento.it/career';
export const NOTA_CARTOLINA = 'Scene e dialoghi di fantasia · stagione simulata';

export interface CardModel {
  esito: Esito;
  scena: 'festa' | 'sollievo' | 'silenzio';
  testata: string;
  stagione: string;
  avatar: Avatar | undefined;
  ruolo: Role;
  numero: string;
  chi: string;
  soprannome: string;
  verdetto: string;
  numeri: Array<[string, string]>;
  coppe: Array<{ sigla: 'CNU' | 'MEPO' | 'ESAMI'; testo: string; vinta: boolean }>;
  frase: string;
  invito: string;
  nota: string;
}

export function cardModel(s: GameState, showName: boolean): CardModel {
  const sum = summary(s);
  const p = s.profile;
  const st = s.stats;
  const esami = s.esami.superati.length;
  const numeri: Array<[string, string]> = p.ruolo === 'portiere'
    ? [['PRESENZE', String(st.presenze)], ['PARATE', String(st.parate)], ['INVIOLATE', String(st.porteInviolate)], ['ASSIST', String(st.assist)]]
    : [['PRESENZE', String(st.presenze)], ['GOL', String(st.gol)], ['ASSIST', String(st.assist)], ['ESAMI', `${esami}/4`]];
  const cnu = s.cnu.vinto ? 'vinti' : s.cnu.gare.length ? `fuori in ${s.cnu.gare[s.cnu.gare.length - 1].fase.toLowerCase()}` : 'non disputati';
  const coppe: CardModel['coppe'] = [
    { sigla: 'CNU', testo: `CNU ${cnu}`, vinta: s.cnu.vinto },
    { sigla: 'MEPO', testo: s.mepo.vinta ? 'Coppa Mepo vinta' : 'Coppa Mepo sfumata', vinta: s.mepo.vinta },
  ];
  if (p.ruolo === 'portiere') coppe.push({ sigla: 'ESAMI', testo: `Esami ${esami}/4`, vinta: esami === 4 });
  // La frase dell'esempio vale solo se entrambe le cose sono vere.
  const frase = sum.esito === 'retrocessione' && s.mepo.vinta ? 'La B è durata un anno. La Coppa Mepo resta per sempre.' : sum.nastro;
  return {
    esito: sum.esito,
    scena: sum.esito === 'trionfo' ? 'festa' : sum.esito === 'salvezza' ? 'sollievo' : 'silenzio',
    testata: 'CUS CAREER',
    stagione: `Stagione simulata ${s.season}`,
    avatar: p.avatar,
    ruolo: p.ruolo,
    numero: String(p.maglia),
    chi: showName ? `${p.nome} ${p.cognome} · ${RUOLI[p.ruolo]}` : `${RUOLI[p.ruolo]} · maglia n. ${p.maglia}`,
    soprannome: sum.nickname.nome,
    verdetto: `${sum.verdetto} · ${sum.pos}° posto · ${sum.punti} ${sum.punti === 1 ? 'punto' : 'punti'}`,
    numeri, coppe, frase,
    invito: `Gioca la tua stagione: ${DOMINIO}`,
    nota: NOTA_CARTOLINA,
  };
}

/** Tutto il testo che compare nel PNG, per i controlli. */
export function cardTexts(m: CardModel): string[] {
  return [m.testata, m.stagione, m.numero, m.chi, m.soprannome, m.verdetto, ...m.numeri.flat(), ...m.coppe.map(c => c.testo), m.frase, m.invito, m.nota];
}
