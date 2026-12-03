// localStorage per record, achievement e preferenze. Sempre dentro try/catch:
// in navigazione privata o con storage pieno il gioco funziona lo stesso (in memoria).

export interface Salvataggio {
  versione: 1;
  muto: boolean;
  achievement: Record<string, string>; // id → data ISO di sblocco
  record: {
    miglioreDignita: number;
    golTotali: number;
    partiteGiocate: number;
    vittorie: number;
    miglioreRisultato: string | null; // es. "2-8"
  };
  caffeTotali: number;
  golPerGiocatore: Record<string, number>; // per il capocannoniere di tutte le partite
  avversarieAffrontate: string[];
  schivateViste: string[];
  quintetto: string[] | null;
}

const KEY = 'cus-trento-0-3:v1';

const base = (): Salvataggio => ({
  versione: 1,
  muto: false,
  achievement: {},
  record: { miglioreDignita: 0, golTotali: 0, partiteGiocate: 0, vittorie: 0, miglioreRisultato: null },
  caffeTotali: 0,
  golPerGiocatore: {},
  avversarieAffrontate: [],
  schivateViste: [],
  quintetto: null,
});

let cache: Salvataggio | null = null;

export function leggi(): Salvataggio {
  if (cache) return cache;
  let s = base();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.versione === 1) s = { ...s, ...d, record: { ...s.record, ...(d.record ?? {}) } };
    }
  } catch {
    // storage non disponibile o corrotto: si riparte (dallo 0-3)
  }
  cache = s;
  return s;
}

export function scrivi(fn: (s: Salvataggio) => void) {
  const s = leggi();
  fn(s);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // ignorato: resta in memoria
  }
}
