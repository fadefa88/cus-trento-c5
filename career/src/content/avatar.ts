// Protagonista inventato: mezzo busto composto da parti allineate sulle stesse
// coordinate (viewBox 200×230). Si salvano solo gli identificativi dei
// componenti; nessuna parte incide sulle capacità di gioco.
import type { Avatar, Role } from '../engine/types.ts';

export const AVATAR_OPTIONS = {
  pelle: ['#F6D7BE', '#EDBE98', '#D9A074', '#B97A50', '#8C5A3A', '#5E3B26'],
  pelleOmbra: ['#E4B999', '#D49F78', '#BC8257', '#9A603C', '#6F432A', '#43281A'],
  capelli: ['Rasata', 'Corti', 'Ciuffo', 'Ricci', 'Lunghi', 'Coda', 'Sfumati', 'Caschetto'],
  colore: ['#1E1B1A', '#4A3222', '#8A5A2B', '#C99A4B', '#B5462F', '#9AA0A6'],
  coloreNome: ['Neri', 'Castani', 'Castano chiaro', 'Biondi', 'Rossi', 'Grigi'],
  barba: ['Nessuna', 'Accennata', 'Piena', 'Baffi'],
  espressione: ['Sorriso', 'Concentrato', 'Ghigno', 'Sorpreso'],
  dettaglio: ['Nessuno', 'Fascetta', 'Cerotto', 'Occhiali', 'Asciugamano'],
} as const;

export const AVATAR_KEYS: Array<keyof Avatar> = ['pelle', 'capelli', 'colore', 'barba', 'espressione', 'dettaglio'];
export const AVATAR_COUNT: Record<keyof Avatar, number> = { pelle: 6, capelli: 8, colore: 6, barba: 4, espressione: 4, dettaglio: 5 };
export const AVATAR_LABEL: Record<keyof Avatar, string> = { pelle: 'Carnagione', capelli: 'Capelli', colore: 'Colore dei capelli', barba: 'Barba', espressione: 'Espressione', dettaglio: 'Dettaglio' };
export const DEFAULT_AVATAR: Avatar = { pelle: 1, capelli: 1, colore: 1, barba: 0, espressione: 0, dettaglio: 0 };

export function validAvatar(a: unknown): Avatar {
  const x = (a ?? {}) as Record<string, unknown>;
  const out = { ...DEFAULT_AVATAR };
  for (const k of AVATAR_KEYS) if (Number.isInteger(x[k]) && (x[k] as number) >= 0 && (x[k] as number) < AVATAR_COUNT[k]) out[k] = x[k] as number;
  return out;
}

export function randomAvatar(next: () => number): Avatar {
  const out = { ...DEFAULT_AVATAR };
  for (const k of AVATAR_KEYS) out[k] = Math.floor(next() * AVATAR_COUNT[k]);
  // La barba accennata o assente è più frequente; il dettaglio compare una volta su due.
  if (next() < 0.45) out.barba = 0;
  if (next() < 0.5) out.dettaglio = 0;
  return out;
}

const INK = '#191D24';
const KIT = { campo: { base: '#C8201F', ombra: '#9E1717', riga: '#FAF6ED' }, porta: { base: '#2E9A5B', ombra: '#1F7443', riga: '#FAF6ED' } };

function hairBack(style: number, c: string): string {
  // Dietro la testa: solo le acconciature che scendono sul collo.
  if (style === 4) return `<path d="M52 92c-6 40-4 70 6 92h84c10-22 12-52 6-92z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  if (style === 5) return `<path d="M138 70c22 4 30 26 20 48-4-14-12-22-24-26z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  if (style === 7) return `<path d="M50 96c-4 26-2 44 6 58h88c8-14 10-32 6-58z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  return '';
}

function hairFront(style: number, c: string): string {
  const s = `fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  switch (style) {
    case 0: return `<path d="M58 84c4-26 22-40 42-40s38 14 42 40c-10-14-24-20-42-20s-32 6-42 20z" fill="${c}" opacity=".28"/>`;
    case 1: return `<path d="M54 92c-4-34 16-56 46-56s50 22 46 56c-6-16-14-24-24-27-14 5-38 5-50 0-8 4-14 12-18 27z" ${s}/>`;
    case 2: return `<path d="M54 94c-6-34 12-58 44-60 14-8 34-2 40 10 10 8 12 28 8 50-6-18-12-26-22-30-20 8-40 6-52-2-8 6-14 16-18 32z" ${s}/>`;
    case 3: return `<path d="M50 96c-10-10-8-26 2-32-2-14 10-24 22-22 6-10 22-12 30-4 12-6 26 0 28 12 12 2 18 16 12 26 6 8 4 18-2 22-2-14-8-24-18-28-16 6-42 6-56 0-8 4-14 14-18 26z" ${s}/>`;
    case 4: return `<path d="M52 104c-8-40 14-68 48-68s56 28 48 68c-4-20-10-32-22-38-14 6-38 6-52 0-12 6-18 18-22 38z" ${s}/>`;
    case 5: return `<path d="M54 92c-4-34 16-54 46-54s50 20 46 54c-4-16-12-26-24-30-14 4-36 4-48 0-10 4-16 14-20 30z" ${s}/><circle cx="100" cy="34" r="12" ${s}/>`;
    case 6: return `<path d="M62 70c4-22 20-34 38-34s34 12 38 34c-10-8-22-12-38-12s-28 4-38 12z" ${s}/><path d="M56 92c0-10 2-18 6-24 0 8 0 16 2 24zm88 0c0-10-2-18-6-24 0 8 0 16-2 24z" fill="${c}" opacity=".45"/>`;
    default: return `<path d="M50 112c-8-44 12-76 50-76s58 32 50 76c-2-22-8-36-20-44-18 8-42 8-60 0-12 8-18 22-20 44z" ${s}/>`;
  }
}

function beard(style: number, c: string): string {
  if (style === 1) return `<path d="M62 118c4 30 20 44 38 44s34-14 38-44c-6 14-18 24-38 24s-32-10-38-24z" fill="${c}" opacity=".3"/>`;
  if (style === 2) return `<path d="M58 112c2 38 20 56 42 56s40-18 42-56c-6 12-12 18-20 20-6-6-38-6-44 0-8-2-14-8-20-20z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  if (style === 3) return `<path d="M80 134c8-8 32-8 40 0-10 4-30 4-40 0z" fill="${c}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  return '';
}

function face(expr: number): string {
  const eye = (x: number, wide: boolean) => `<ellipse cx="${x}" cy="106" rx="${wide ? 5 : 4.2}" ry="${wide ? 6 : 4.6}" fill="${INK}"/><circle cx="${x + 1.4}" cy="104.4" r="1.3" fill="#fff"/>`;
  const brow = (x: number, tilt: number) => `<path d="M${x - 9} ${95 + tilt}q9-5 18 ${-tilt * 2}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
  const nose = `<path d="M100 108c-3 8-5 12-3 15 2 2 5 2 7 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`;
  if (expr === 1) return `${brow(82, 2)}${brow(118, -2).replace('q9-5 18', 'q9-5 18')}${eye(82, false)}${eye(118, false)}${nose}<path d="M88 142h24" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
  if (expr === 2) return `${brow(82, 0)}<path d="M109 91q9-6 18 0" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>${eye(82, false)}${eye(118, false)}${nose}<path d="M86 140q16 10 30-4" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
  if (expr === 3) return `<path d="M73 90q9-7 18-2M109 88q9-5 18 2" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>${eye(82, true)}${eye(118, true)}${nose}<ellipse cx="100" cy="143" rx="6" ry="7" fill="${INK}"/>`;
  return `${brow(82, 0)}<path d="M109 95q9-5 18 0" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>${eye(82, false)}${eye(118, false)}${nose}<path d="M84 137q16 14 32 0z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
}

function detail(kind: number, kit: { base: string }): string {
  if (kind === 1) return `<path d="M54 80q46-18 92 0l-1 12q-45-16-90 0z" fill="#FAF6ED" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  if (kind === 2) return `<rect x="88" y="112" width="24" height="8" rx="3" fill="#FAF6ED" stroke="${INK}" stroke-width="2.4" transform="rotate(-6 100 116)"/>`;
  if (kind === 3) return `<g fill="none" stroke="${INK}" stroke-width="3.2"><rect x="68" y="96" width="26" height="20" rx="8"/><rect x="106" y="96" width="26" height="20" rx="8"/><path d="M94 104h12M68 102l-12-4M132 102l12-4"/></g>`;
  if (kind === 4) return `<path d="M34 196c10-22 30-30 44-32l8 12c-16 4-28 14-34 34zm132 0c-10-22-30-30-44-32l-8 12c16 4 28 14 34 34z" fill="#FAF6ED" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  void kit;
  return '';
}

export interface AvatarOpts { ruolo?: Role; numero?: number | string; size?: number; title?: string; cls?: string }

/** Mezzo busto del protagonista. Le parti condividono le coordinate: orecchie sotto i capelli, collo sotto la testa. */
export function avatarSvg(a: Avatar, opts: AvatarOpts = {}): string {
  const v = validAvatar(a);
  const skin = AVATAR_OPTIONS.pelle[v.pelle];
  const shade = AVATAR_OPTIONS.pelleOmbra[v.pelle];
  const hair = AVATAR_OPTIONS.colore[v.colore];
  const kit = opts.ruolo === 'portiere' ? KIT.porta : KIT.campo;
  const numero = opts.numero !== undefined && opts.numero !== '' ? `<text x="134" y="214" text-anchor="middle" font-family="'Barlow Condensed','Arial Narrow',sans-serif" font-weight="700" font-size="24" fill="${kit.riga}">${String(opts.numero).replace(/[^0-9]/g, '').slice(0, 2)}</text>` : '';
  const aria = opts.title ? `role="img" aria-label="${opts.title.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" ${opts.size ? `width="${opts.size}" height="${Math.round(opts.size * 1.15)}"` : ''} class="${opts.cls ?? 'cc-avatar'}" ${aria}>
${hairBack(v.capelli, hair)}
<path d="M16 232c2-36 24-54 56-60h56c32 6 54 24 56 60z" fill="${kit.base}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M128 172c32 6 54 24 56 60h-40c2-24-4-44-16-60z" fill="${kit.ombra}"/>
<path d="M30 196l22-12M40 206l18-10M170 196l-22-12M160 206l-18-10" stroke="${kit.riga}" stroke-width="4" stroke-linecap="round"/>
<path d="M84 150h32v26l-16 18-16-18z" fill="${skin}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M100 150h16v26l-16 18z" fill="${shade}"/>
<path d="M72 172l28 30 28-30 8 4-36 40-36-40z" fill="${kit.riga}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
${numero}
<ellipse cx="52" cy="112" rx="9" ry="13" fill="${skin}" stroke="${INK}" stroke-width="3"/>
<ellipse cx="148" cy="112" rx="9" ry="13" fill="${shade}" stroke="${INK}" stroke-width="3"/>
<path d="M56 100c0-36 18-56 44-56s44 20 44 56c0 38-20 64-44 64s-44-26-44-64z" fill="${skin}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M118 48c16 8 26 26 26 52 0 38-20 64-44 64 18-8 28-30 28-62 0-22-4-40-10-54z" fill="${shade}"/>
${beard(v.barba, hair)}
${face(v.espressione)}
${hairFront(v.capelli, hair)}
${detail(v.dettaglio, kit)}
</svg>`;
}
