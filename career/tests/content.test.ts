import { describe, expect, it } from 'vitest';
import type { GameState, Outcome, Role } from '../src/engine/types.ts';
import { EVENTS, EVENT_LIST, ROUTINE_ID } from '../src/content/events.ts';
import { MATCH_ACTIONS, MATCH_ACTION_LIST } from '../src/content/actions.ts';
import { PLACEHOLDERS, placeholdersIn, CONV_MOTIVI, MEPO_SPAREGGI } from '../src/content/texts.ts';
import { CORSI, materiePer } from '../src/content/courses.ts';
import { AGENDA, MODES, PRESETS, SKILL_KEYS, SKILL_POINTS } from '../src/engine/params.ts';
import { roundPlan, blockEnds } from '../src/engine/plan.ts';
import { countWords } from '../src/engine/view.ts';
import { NICKNAME_IDS, nickname, summary } from '../src/engine/summary.ts';
import { playSeason } from '../src/engine/bot.ts';
import { SNAPSHOT } from '../src/data/snapshot.ts';
import { testProfile } from './seeds.ts';

const ROLES: Role[] = ['portiere', 'centrale', 'laterale', 'pivot'];
const outcomesOf = (card: (typeof EVENT_LIST)[number]): Outcome[] => [...(card.auto ?? []), ...(card.scelte ?? []).flatMap(c => c.esiti)];
const textsOf = (card: (typeof EVENT_LIST)[number]): string[] => [card.titolo, card.testo, card.testoPortiere ?? '', ...(card.scelte ?? []).flatMap(c => [c.label, c.labelPortiere ?? '', c.rischio]), ...outcomesOf(card).map(o => o.testo)];

describe('catalogo delle situazioni', () => {
  it('almeno 60 situazioni distinte, 45 interattive, in tutte le categorie', () => {
    expect(new Set(EVENT_LIST.map(c => c.id)).size).toBe(EVENT_LIST.length);
    expect(new Set(EVENT_LIST.map(c => c.testo)).size).toBe(EVENT_LIST.length);
    expect(EVENT_LIST.length).toBeGreaterThanOrEqual(60);
    expect(EVENT_LIST.filter(c => c.scelte).length).toBeGreaterThanOrEqual(45);
    const cats = new Set(EVENT_LIST.map(c => c.cat));
    for (const cat of ['allenamento', 'universita', 'trasferta', 'serata', 'infortuni', 'social', 'u23', 'derby', 'cnu', 'mepo', 'spogliatoio']) expect(cats.has(cat as never), cat).toBe(true);
  });

  it('ogni situazione ha un esito: 2–3 risposte con rischio, probabilità che sommano a 1', () => {
    for (const card of EVENT_LIST) {
      expect(Boolean(card.scelte) !== Boolean(card.auto), `${card.id}: o scelte o esito automatico`).toBe(true);
      const groups = card.scelte ? card.scelte.map(c => c.esiti) : [card.auto!];
      if (card.scelte) { expect(card.scelte.length, card.id).toBeGreaterThanOrEqual(2); expect(card.scelte.length, card.id).toBeLessThanOrEqual(3); }
      for (const c of card.scelte ?? []) { expect(c.rischio.trim().length, card.id).toBeGreaterThan(2); expect(c.label.trim().length, card.id).toBeGreaterThan(2); expect(countWords(c.label), `${card.id}: risposta breve`).toBeLessThanOrEqual(9); }
      for (const esiti of groups) {
        expect(esiti.length, card.id).toBeGreaterThan(0);
        expect(esiti.reduce((t, o) => t + o.p, 0), `${card.id}: somma delle probabilità`).toBeCloseTo(1, 5);
        for (const o of esiti) { expect(o.p).toBeGreaterThan(0); expect(o.testo.trim().length, card.id).toBeGreaterThan(10); }
      }
    }
  });

  it('testi brevi, in seconda persona, senza segnaposto sconosciuti', () => {
    for (const card of EVENT_LIST) {
      expect(countWords(card.testo), `${card.id}: scena di 2–4 righe`).toBeLessThanOrEqual(48);
      for (const text of textsOf(card)) {
        for (const ph of placeholdersIn(text)) expect(PLACEHOLDERS as readonly string[], `${card.id}: {${ph}}`).toContain(ph);
        expect(text, card.id).not.toMatch(/\bTODO\b|lorem|undefined/i);
      }
    }
    for (const a of MATCH_ACTION_LIST) for (const text of [a.testo, a.testoPortiere ?? '', ...a.scelte.flatMap(c => [c.ok.testo, c.ko.testo])]) {
      for (const ph of placeholdersIn(text)) expect(PLACEHOLDERS as readonly string[], `${a.id}: {${ph}}`).toContain(ph);
    }
  });

  it('richiami, scene fisse e storie puntano a situazioni che esistono', () => {
    for (const card of EVENT_LIST) for (const o of outcomesOf(card)) {
      if (o.fx.seguito) { expect(EVENTS[o.fx.seguito.id], `${card.id} → ${o.fx.seguito.id}`).toBeDefined(); expect(o.fx.seguito.dopo).toBeGreaterThan(0); }
    }
    for (const id of ['apertura', 'sala_video', 'derby_orale', 'derby_ritorno', 'cnu_qualificazione', 'cnu_semifinale', 'cnu_finale', 'cnu_da_casa', 'mepo_ultimo_gol', 'mepo_prova2', 'mepo_finale', 'mepo_arbitro', 'ricevimento', ROUTINE_ID]) expect(EVENTS[id], id).toBeDefined();
    const stories = new Map<string, number>();
    for (const card of EVENT_LIST) if (card.storia) stories.set(card.storia, (stories.get(card.storia) ?? 0) + 1);
    stories.set('secondo-palo', (stories.get('secondo-palo') ?? 0) + (MATCH_ACTIONS.secondo_palo ? 1 : 0));
    const multi = [...stories.entries()].filter(([, n]) => n >= 2 && n <= 3);
    expect(multi.length, 'mini storie in 2–3 episodi').toBeGreaterThanOrEqual(6);
  });

  it('le sei scene chiave del mandato ci sono, con i loro numeri', () => {
    const video = EVENTS.sala_video;
    expect(video.testo).toMatch(/secondo palo/i);
    const fx = video.scelte!.flatMap(c => c.esiti.map(o => o.fx));
    expect(fx.some(f => f.fiducia === 10)).toBe(true);
    expect(fx.some(f => f.fiducia === -15)).toBe(true);
    expect(video.scelte!.some(c => c.esiti.some(o => Math.abs(o.p - 0.4) < 1e-9 && o.fx.u23))).toBe(true);
    expect(MATCH_ACTIONS.secondo_palo.soloRichiamo).toBe(true);
    // La sala video è il lunedì dopo Villorba; il secondo palo torna due giornate dopo.
    expect(AGENDA.video).toBe(2);
    expect(AGENDA.ritorno).toBe(12);
    expect(EVENTS.derby_orale.cat).toBe('derby');
    expect(AGENDA.appelli).toContain(AGENDA.appelloDerby);
    expect(EVENTS.serata_breve).toBeDefined();
    expect(EVENTS.social_capolavoro).toBeDefined();
    expect(EVENT_LIST.filter(c => c.cat === 'u23').length).toBeGreaterThanOrEqual(2);
    expect(EVENTS.mepo_ultimo_gol.testo).toMatch(/6–1/);
    expect(EVENTS.mepo_ultimo_gol.testo).toMatch(/ultimo gol vince/);
    expect(MEPO_SPAREGGI.join(' ')).toMatch(/Il VAR è il telefono del mister\. Ha il 3% di batteria\./);
    // Chi è il Mepo lo dice il primo messaggio della stagione.
    expect(EVENTS.apertura.chat![0].da).toBe('Mepo · il mister');
  });

  it('azioni di partita: ogni ruolo ne ha, ognuna con due esiti per risposta', () => {
    for (const ruolo of ROLES) {
      const mine = MATCH_ACTION_LIST.filter(a => !a.soloRichiamo && (a.ruoli === 'tutti' || a.ruoli.includes(ruolo)));
      expect(mine.length, ruolo).toBeGreaterThanOrEqual(5);
      expect(MATCH_ACTION_LIST.some(a => a.ruoli !== 'tutti' && a.ruoli.length === 1 && a.ruoli[0] === ruolo), `azione solo da ${ruolo}`).toBe(true);
    }
    for (const a of MATCH_ACTION_LIST) {
      expect(a.minuto).toBeGreaterThan(0); expect(a.minuto).toBeLessThan(40);
      expect(a.scelte.length).toBeGreaterThanOrEqual(2); expect(a.scelte.length).toBeLessThanOrEqual(3);
      for (const c of a.scelte) { expect(c.base).toBeGreaterThan(0); expect(c.base).toBeLessThan(1); expect(SKILL_KEYS).toContain(c.abil); expect(c.ok.testo.length).toBeGreaterThan(10); expect(c.ko.testo.length).toBeGreaterThan(10); }
    }
  });

  it('piano della stagione: ogni modalità chiude alla 22ª e ha almeno una decisione per coppa', () => {
    expect(MODES.veloce.blocchi).toEqual([4, 4, 3, 4, 4, 3]);
    expect(MODES.media.blocchi).toHaveLength(11);
    expect(MODES.intensa.blocchi).toHaveLength(22);
    for (const mode of ['veloce', 'media', 'intensa'] as const) {
      expect(MODES[mode].blocchi.reduce((a, b) => a + b, 0)).toBe(22);
      expect(blockEnds(mode).at(-1)).toBe(22);
      const slots = Array.from({ length: 22 }, (_, i) => roundPlan(mode, i + 1).pre).flat();
      expect(slots.some(s => s.t === 'cnu' && s.scena), `${mode}: scena CNU`).toBe(true);
      expect(slots.some(s => s.t === 'mepo' && s.scena), `${mode}: scena Coppa Mepo`).toBe(true);
      expect(slots.filter(s => s.t === 'mepo')).toHaveLength(3);
      expect(slots.filter(s => s.t === 'cnu')).toHaveLength(3);
    }
    expect(AGENDA.appelli).toHaveLength(4);
    expect(AGENDA.cnu).toHaveLength(3);
    expect(AGENDA.mepo).toHaveLength(3);
  });

  it('corsi, abilità e motivi di esclusione sono completi', () => {
    for (const [corso, materie] of Object.entries(CORSI)) { expect(materie, corso).toHaveLength(4); expect(new Set(materie).size).toBe(4); }
    expect(materiePer('Un corso che non esiste')).toHaveLength(4);
    expect(materiePer('  fisica ')).toEqual(materiePer('Fisica'));
    for (const ruolo of ROLES) expect(SKILL_KEYS.reduce((t, k) => t + PRESETS[ruolo][k], 0)).toBe(SKILL_KEYS.length + SKILL_POINTS);
    for (const list of Object.values(CONV_MOTIVI)) expect(list.length).toBeGreaterThanOrEqual(2);
  });
});

describe('soprannomi e racconto finale', () => {
  const base = playSeason(testProfile('laterale'), 'veloce', 'nick', SNAPSHOT, 'equilibrata');
  const variant = (patch: (s: GameState) => void): GameState => { const s: GameState = JSON.parse(JSON.stringify(base)); s.flags = []; s.mepo.decisivo = false; s.cnu.vinto = false; s.esami.superati = ['a']; s.stats = { ...s.stats, gol: 0, assist: 0, u23Passaggi: 0, infortuni: 0, serate: 0, ritardi: 0, presenze: 12, parate: 0, porteInviolate: 0 }; s.meters.fiducia = 50; patch(s); return s; };

  it('almeno 12 soprannomi, con un ripiego che esce sempre', () => {
    expect(NICKNAME_IDS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(NICKNAME_IDS).size).toBe(NICKNAME_IDS.length);
    expect(NICKNAME_IDS.at(-1)).toBe('studente-atleta');
    expect(nickname(variant(() => undefined)).id).toBe('studente-atleta');
  });

  it('la priorità è fissa: vince la prima regola vera', () => {
    expect(nickname(variant(s => { s.mepo.decisivo = true; s.esami.superati = ['a', 'b', 'c', 'd']; s.stats.gol = 20; })).id).toBe('casacche');
    expect(nickname(variant(s => { s.esami.superati = ['a', 'b', 'c', 'd']; s.stats.gol = 20; })).id).toBe('rettore');
    expect(nickname(variant(s => { s.stats.gol = 20; s.stats.assist = 20; })).id).toBe('bomber');
    expect(nickname(variant(s => { s.stats.assist = 20; s.stats.infortuni = 5; })).id).toBe('cameriere');
    expect(nickname(variant(s => { s.stats.infortuni = 5; s.stats.serate = 5; })).id).toBe('cristallo');
    expect(nickname(variant(s => { s.esami.superati = []; s.stats.presenze = 0; })).id).toBe('fuoricorso');
    expect(nickname(variant(s => { s.stats.presenze = 0; s.stats.ritardi = 9; })).id).toBe('tribuna');
    expect(nickname(variant(s => { s.flags = ['secondo_palo_riscatto']; s.cnu.vinto = true; s.cnu.presenze = 2; })).id).toBe('cnu');
    const twice = variant(s => { s.stats.serate = 3; });
    expect(nickname(twice)).toEqual(nickname(JSON.parse(JSON.stringify(twice))));
  });

  it('ogni soprannome spiega perché e la frase usa due episodi di questa carriera', () => {
    for (const ruolo of ROLES) for (let i = 0; i < 12; i++) {
      const end = playSeason(testProfile(ruolo), i % 2 ? 'media' : 'veloce', `nick-${i}`, SNAPSHOT, i % 3 ? 'equilibrata' : 'spericolata');
      const sum = summary(end);
      expect(NICKNAME_IDS).toContain(sum.nickname.id);
      expect(sum.nickname.perche.length).toBeGreaterThan(15);
      expect(sum.frase).toMatch(/^La stagione in cui .+ e .+\.$/);
      expect(end.memi.length).toBeGreaterThanOrEqual(2);
      const used = new Set(end.memi.filter(m => sum.frase.includes(m.x)).map(m => m.x));
      expect(used.size, sum.frase).toBe(2);
      expect(sum.frase).not.toContain(end.profile.cognome);
      expect(['Campione del girone', 'Salvo', 'Salvo allo spareggio', 'Retrocesso', 'Retrocesso allo spareggio']).toContain(sum.verdetto);
      expect(JSON.stringify(sum)).not.toMatch(/undefined|NaN|\{\w+\}/);
    }
  });
});

describe('raggiungibilità', () => {
  it('in 360 stagioni ogni situazione e ogni azione di partita esce almeno una volta', () => {
    const seen = new Set<string>();
    const nicks = new Set<string>();
    let n = 0;
    for (const mode of ['media', 'intensa'] as const) for (const strategy of ['casuale', 'equilibrata', 'spericolata'] as const) for (const ruolo of ROLES) for (let i = 0; i < 15; i++) {
      const end = playSeason(testProfile(ruolo), mode, `giro-${i}`, SNAPSHOT, strategy);
      for (const id of Object.keys(end.usati)) seen.add(id);
      for (const h of end.storico) seen.add(h.id.split(':').at(-1)!);
      nicks.add(nickname(end).id);
      n++;
    }
    expect(n).toBe(360);
    expect(EVENT_LIST.map(c => c.id).filter(id => !seen.has(id)), 'situazioni mai uscite').toEqual([]);
    expect(MATCH_ACTION_LIST.map(a => a.id).filter(id => !seen.has(id)), 'azioni mai uscite').toEqual([]);
    expect(nicks.size).toBeGreaterThanOrEqual(10);
  });
});
