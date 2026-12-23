// Grafica vettoriale originale: maglia (fronte e retro), miniatura tattica,
// stemmi con ripiego tipografico e segni delle competizioni (riconoscibili
// anche in bianco e nero, perché cambiano forma e non solo colore).
import type { CompCode } from '../engine/view.ts';

export const INK = '#191D24';
export const PAPER = '#FAF6ED';
export const RED = '#B91C1C';
export const KIT = {
  campo: { base: '#C8201F', ombra: '#9E1717', riga: PAPER },
  porta: { base: '#2E9A5B', ombra: '#1F7443', riga: PAPER },
};

export function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!));
}

/** Corpo del cognome: i nomi lunghi si stringono dentro le spalle. */
export function jerseyFit(cognome: string): { size: number; length: number } {
  // Barlow Condensed maiuscolo occupa circa mezzo corpo per lettera: 116 unità utili.
  const n = Math.max(1, cognome.trim().length);
  return { size: Math.max(8, Math.min(24, Math.floor(232 / n))), length: 0 };
}

export interface JerseyOpts { lato?: 'fronte' | 'retro'; portiere?: boolean; tu?: boolean; id?: string; cls?: string; muta?: boolean }

/**
 * La maglia del gioco, sempre la stessa: retro con cognome e numero, fronte
 * con stemma e numero piccolo. Il portiere veste di verde. Testo già sanificato.
 */
export function jersey(numero: string, cognome: string, opts: JerseyOpts = {}): string {
  const kit = opts.portiere ? KIT.porta : KIT.campo;
  const fronte = opts.lato === 'fronte';
  const name = esc(cognome.toUpperCase());
  const fitName = jerseyFit(cognome);
  const label = opts.muta ? 'aria-hidden="true"' : `role="img" aria-label="Maglia ${opts.portiere ? 'da portiere ' : ''}numero ${esc(numero) || 'da scegliere'}${cognome ? ' di ' + esc(cognome) : ''}, ${fronte ? 'davanti' : 'retro'}"`;
  const collo = fronte
    ? `<path d="M78 14c6 14 22 22 42 22s36-8 42-22l-12-4-30 34-30-34Z" fill="${kit.riga}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M92 14l28 30 28-30" fill="${kit.ombra}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    : `<path d="M78 14c6 14 22 22 42 22s36-8 42-22l-12-4c-6 9-17 14-30 14S96 19 90 10Z" fill="${kit.riga}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  const corpo = fronte
    ? `<image href="/img/logo.webp" x="140" y="62" width="40" height="29" preserveAspectRatio="xMidYMid meet"/>
  <text x="80" y="92" text-anchor="middle" class="cc-jersey-num cc-jersey-num-s" data-jersey="numero">${esc(numero)}</text>
  <path d="M56 150h128" stroke="${kit.riga}" stroke-width="5" opacity=".9"/><path d="M56 160h128" stroke="${kit.ombra}" stroke-width="5"/>`
    : `<text x="120" y="92" text-anchor="middle" class="cc-jersey-name" font-size="${fitName.size}" data-jersey="cognome">${name}</text>
  <text x="120" y="196" text-anchor="middle" class="cc-jersey-num" data-jersey="numero">${esc(numero)}</text>`;
  return `<svg class="cc-jersey ${opts.cls ?? ''}" viewBox="0 0 240 260" ${label} ${opts.id ? `id="${opts.id}"` : ''}>
  <path d="M78 14 40 26 6 62l28 34 22-14v160h128V82l22 14 28-34-34-36-38-12c-6 14-22 22-42 22S84 28 78 14Z" fill="${kit.base}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M150 34c10-3 22-10 24-18l26 10 34 36-28 34-22-14v160h-34z" fill="${kit.ombra}" opacity=".55"/>
  ${collo}
  <path d="M6 62l28 34M234 62l-28 34" stroke="${kit.riga}" stroke-width="6" stroke-linecap="round"/>
  ${corpo}
  ${opts.tu ? `<g transform="rotate(-8 196 226)"><rect x="162" y="212" width="68" height="30" fill="${PAPER}" stroke="${INK}" stroke-width="3"/><text x="196" y="234" text-anchor="middle" class="cc-jersey-tu">TU</text></g>` : ''}
</svg>`;
}

/** Stemma locale con ripiego tipografico: se l'immagine manca resta la sigla. */
export function crest(src: string | undefined, sigla: string, size = 40): string {
  const s = esc(sigla.slice(0, 3).toUpperCase());
  return `<span class="cc-crest" style="--cc-crest:${size}px" aria-hidden="true"><b>${s}</b>${src ? `<img src="${esc(src)}" alt="" width="${size}" height="${size}" decoding="async" data-fallback/>` : ''}</span>`;
}

export function tape(text: string, cls = ''): string {
  return `<span class="cc-tape ${cls}">${esc(text)}</span>`;
}

export interface TacticOpts { tu: string; compagno: string; esito?: 'ok' | 'ko' | null; ferma?: boolean; titolo?: string }

/**
 * Miniatura tattica: metà campo con la porta a destra. Lo stesso schema torna
 * in partita, in sala video (con l'esito vero) e al ritorno a ruoli invertiti.
 */
export function tactic(schema: string, o: TacticOpts): string {
  const porta = schema === 'diagonale_porta' || schema === 'ritorno_porta';
  const inverso = schema === 'ritorno';
  // Coordinate comuni: chi imposta dalla fascia bassa, chi arriva sul secondo palo.
  const passa = { x: 62, y: 104 };
  const palo = { x: 168, y: 38 };
  const parte = { x: 118, y: 22 };
  // Il nome sta dove non esce dalla lavagna e non finisce sotto il nastro della scena.
  const dot = (p: { x: number; y: number }, nome: string, io: boolean, dove: 'giu' | 'destra' | 'sinistra' = 'giu') => {
    const t = dove === 'giu' ? { x: p.x, y: p.y + 24, a: 'middle' } : dove === 'destra' ? { x: p.x + 17, y: p.y + 13, a: 'start' } : { x: p.x - 17, y: p.y + 5, a: 'end' };
    return `<g><circle cx="${p.x}" cy="${p.y}" r="8" class="cc-tac-noi"/>${io ? `<circle cx="${p.x}" cy="${p.y}" r="12.5" class="cc-tac-tu"/>` : ''}<text x="${t.x}" y="${t.y}" text-anchor="${t.a}" class="cc-tac-nome">${esc(nome)}</text></g>`;
  };
  const x = (px: number, py: number) => `<path d="m${px - 5} ${py - 5} 10 10m0-10-10 10" class="cc-tac-loro"/>`;
  let figure: string;
  let desc: string;
  if (porta) {
    // Controcampo: il diagonale è degli avversari, tu sei in porta e il centrale copre.
    figure = `${x(passa.x, passa.y)}${x(palo.x - 4, palo.y)}${x(104, 60)}
    ${dot({ x: 184, y: 65 }, o.tu, true)}${dot({ x: 146, y: 66 }, o.compagno, false)}
    <path d="M${passa.x + 8} ${passa.y - 5} L${palo.x - 14} ${palo.y + 6}" class="cc-tac-pass" pathLength="1"/>`;
    desc = `Gli avversari cercano il diagonale sul secondo palo: ${o.tu} è in porta, ${o.compagno} copre al centro.`;
  } else {
    const chiPassa = inverso ? o.tu : o.compagno;
    const chiArriva = inverso ? o.compagno : o.tu;
    figure = `${x(96, 84)}${x(140, 58)}${x(186, 65)}
    ${dot(passa, chiPassa, inverso, 'destra')}${dot(parte, chiArriva, !inverso, 'sinistra')}
    <path d="M${parte.x + 8} ${parte.y + 3} Q150 22 ${palo.x - 4} ${palo.y - 4}" class="cc-tac-run"/>
    <path d="M${passa.x + 9} ${passa.y - 5} L${palo.x - 8} ${palo.y + 8}" class="cc-tac-pass" pathLength="1"/>
    <circle cx="${palo.x}" cy="${palo.y}" r="10" class="cc-tac-meta"/>`;
    desc = `${chiPassa} serve il diagonale, ${chiArriva} arriva sul secondo palo.`;
  }
  const segno = o.esito === 'ok' ? `<g class="cc-tac-esito ok"><path d="m150 100 10 10 20-24"/></g>` : o.esito === 'ko' ? `<g class="cc-tac-esito ko"><path d="m152 88 22 22m0-22-22 22"/></g>` : '';
  const esitoTxt = o.esito === 'ok' ? ' Esito: riuscita.' : o.esito === 'ko' ? ' Esito: non riuscita.' : '';
  return `<svg class="cc-tactic${o.ferma ? ' is-still' : ''}" viewBox="0 0 200 130" role="img" aria-label="${esc((o.titolo ? o.titolo + '. ' : '') + desc + esitoTxt)}">
  <rect x="2" y="2" width="196" height="126" class="cc-tac-campo"/>
  <path d="M198 30a36 36 0 0 0 0 70" class="cc-tac-linea"/><path d="M198 52h6v26h-6" class="cc-tac-linea"/><circle cx="150" cy="65" r="1.8" class="cc-tac-punto"/>
  <path d="M2 30a36 36 0 0 0 0 70" class="cc-tac-linea" transform="translate(-40 0)" opacity="0"/>
  ${figure}${segno}
</svg>`;
}

const MARKS: Record<CompCode, { shape: string; letter: string; name: string }> = {
  B: { shape: '<circle cx="16" cy="16" r="13"/>', letter: 'B', name: 'Serie B' },
  CNU: { shape: '<rect x="3" y="3" width="26" height="26"/>', letter: 'U', name: 'CNU, Campionati Nazionali Universitari' },
  MEPO: { shape: '<path d="M4 4h24c0 14-4 22-12 22S4 18 4 4Z"/><path d="M12 26h8v3h-8z"/>', letter: 'M', name: 'Coppa Mepo' },
  U23: { shape: '<path d="M16 3 30 28H2Z"/>', letter: '23', name: 'Under 23' },
  UNI: { shape: '<path d="M16 2 30 16 16 30 2 16Z"/>', letter: 'E', name: 'Università' },
  SPAREGGIO: { shape: '<path d="M16 2 20 12 30 12 22 19 25 30 16 23 7 30 10 19 2 12 12 12Z"/>', letter: 'S', name: 'Spareggio salvezza' },
};

export function compMark(code: CompCode): string {
  const m = MARKS[code];
  return `<svg class="cc-mark cc-mark-${code.toLowerCase()}" viewBox="0 0 32 32" role="img" aria-label="${esc(m.name)}"><g class="cc-mark-shape">${m.shape}</g><text x="16" y="${code === 'U23' ? 24 : code === 'MEPO' ? 17 : 21}" text-anchor="middle" font-size="${m.letter.length > 1 ? 10 : 13}">${m.letter}</text></svg>`;
}
