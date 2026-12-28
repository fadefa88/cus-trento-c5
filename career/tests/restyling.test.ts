// Restyling: intestazione, sezioni in basso, tabellone «Finale», voto e battuta del mister.
import { describe, expect, it } from 'vitest';
import type { CusGame, GameState } from '../src/engine/types.ts';
import { playSeason } from '../src/engine/bot.ts';
import { avanzamento, voto, votoTesto } from '../src/engine/view.ts';
import { COMMENTI_MEPO, commentoMepo } from '../src/content/texts.ts';
import { SNAPSHOT } from '../src/data/snapshot.ts';
import { esitoView, gameView, playerPanel } from '../src/ui/views.ts';
import { profilo } from './stati.ts';

const CASI = [['laterale', 'veloce'], ['portiere', 'media'], ['pivot', 'intensa'], ['centrale', 'veloce']] as const;

/** Ogni passo di alcune stagioni giocate dal bot, con seed fissi. */
function passi(visita: (s: GameState) => void): void {
  CASI.forEach(([ruolo, mode], i) => {
    for (const strategia of ['casuale', 'equilibrata'] as const) playSeason(profilo(ruolo), mode, `restyling-${i}`, SNAPSHOT, strategia, s => { if (s.pending && s.pending.kind !== 'finale') visita(s); });
  });
}

const gara = (extra: Partial<CusGame>): CusGame => ({ round: 3, matchId: 'x', posto: 'campo', goals: [], gol: 0, assist: 0, parate: 0, errore: false, nota: '', ...extra });
const reti = (noi: number, loro: number) => [...Array.from({ length: noi }, (_, i) => ({ min: i + 1, noi: true })), ...Array.from({ length: loro }, (_, i) => ({ min: 20 + i, noi: false }))];

describe('voto in pagella', () => {
  it('nasce solo dai fatti della gara: chi non entra non ha voto', () => {
    for (const posto of ['panchina', 'tribuna', 'u23', 'infortunato', 'squalificato', 'malato'] as const) expect(voto(gara({ posto }), 'laterale')).toBeNull();
    expect(voto(gara({ goals: reti(2, 2) }), 'laterale')).toBe(6);
    expect(voto(gara({ goals: reti(3, 1), gol: 1, assist: 1 }), 'pivot')).toBe(8);
    expect(voto(gara({ goals: reti(1, 4), errore: true }), 'centrale')).toBe(4.5);
    expect(voto(gara({ goals: reti(2, 0), parate: 4 }), 'portiere')).toBe(8.5);
    expect(voto(gara({ goals: reti(9, 0), gol: 7 }), 'pivot')).toBe(10);
    expect(votoTesto(7.5)).toBe('7,5');
    expect(votoTesto(6)).toBe('6');
  });

  it('su stagioni intere resta fra 4 e 10, a mezzi voti, uguale a ogni lettura', () => {
    let viste = 0;
    passi(s => {
      for (const g of s.cusGames) {
        const v = voto(g, s.profile.ruolo);
        if (g.posto !== 'campo') { expect(v).toBeNull(); continue; }
        viste++;
        expect(v).toBeGreaterThanOrEqual(4);
        expect(v).toBeLessThanOrEqual(10);
        expect(Number.isInteger(v! * 2)).toBe(true);
        expect(voto(JSON.parse(JSON.stringify(g)), s.profile.ruolo)).toBe(v);
      }
    });
    expect(viste).toBeGreaterThan(100);
  });
});

describe('battuta del mister', () => {
  it('dipende da voto e giornata, mai dal caso, e ogni fascia ha la sua', () => {
    const fasce: Array<[number | null, boolean, keyof typeof COMMENTI_MEPO]> = [[9, false, 'top'], [8, false, 'top'], [7.5, false, 'bene'], [6, false, 'sufficiente'], [5.5, false, 'male'], [null, true, 'panchina'], [null, false, 'fuori']];
    for (const [v, panchina, fascia] of fasce) {
      for (let r = 1; r <= 23; r++) {
        const testo = commentoMepo(v, panchina, r);
        expect(COMMENTI_MEPO[fascia]).toContain(testo);
        expect(commentoMepo(v, panchina, r)).toBe(testo);
      }
    }
    for (const lista of Object.values(COMMENTI_MEPO)) for (const t of lista) { expect(t.length).toBeLessThanOrEqual(70); expect(t).not.toMatch(/\{\w+\}/); }
  });
});

describe('schermata di gioco', () => {
  it('un solo titolo, intestazione con avanzamento, quattro sezioni in basso una volta sola', () => {
    let prima = -1;
    let schermate = 0;
    passi(s => {
      if (s.decisioni === 0) prima = -1; // stagione nuova
      const html = gameView(s, {}, null, { conEsito: false });
      schermate++;
      expect(html.match(/<h1[ >]/g)).toHaveLength(1);
      expect(html).toContain('role="progressbar"');
      expect(html).toContain(`aria-valuenow="${avanzamento(s)}"`);
      for (const act of ['player', 'table', 'diary', 'album', 'info']) expect(html.split(`data-act="${act}"`), act).toHaveLength(2);
      expect(html).not.toMatch(/cc-side|cc-mini|cc-track/);
      expect(html).not.toMatch(/undefined|NaN/);
      if (s.pending!.kind !== 'resoconto') expect((html.match(/class="cc-choice"/g) ?? []).length).toBeLessThanOrEqual(3);
      const pct = avanzamento(s);
      expect(pct).toBeGreaterThanOrEqual(Math.max(0, prima));
      expect(pct).toBeLessThanOrEqual(100);
      prima = pct;
    });
    expect(schermate).toBeGreaterThan(200);
  });

  it('resoconto: tabellone «Finale», numeri in grande e battuta dichiarata di fantasia', () => {
    let conNumeri = 0, senza = 0;
    passi(s => {
      const p = s.pending!;
      if (p.kind !== 'resoconto') return;
      const html = gameView(s, {}, null, { conEsito: false });
      const gare = s.cusGames.filter(g => g.round >= p.from && g.round <= p.to);
      if (html.includes('cc-reveal') || !gare.length) return;
      expect(html).toContain('cc-board');
      expect(html).toContain('<b>Finale</b>');
      expect(html).toMatch(/Il commento del Mepo <em>di fantasia<\/em>/);
      const inCampo = gare.filter(g => g.posto === 'campo');
      // La battuta commenta il voto scritto nei numeri (media del blocco), non un'altra gara.
      const voti = inCampo.map(g => voto(g, s.profile.ruolo)!);
      const media = voti.length ? Math.round((voti.reduce((x, y) => x + y, 0) / voti.length) * 2) / 2 : null;
      const ultima = gare[gare.length - 1];
      expect(html).toContain(`«${commentoMepo(media, ultima.posto === 'panchina', ultima.round)}»`);
      if (media !== null) expect(html).toContain(`<dd>${votoTesto(media)}</dd>`);
      // Sotto il tabellone il punteggio della gara mostrata non viene ripetuto.
      const riga = s.diario.slice(s.feedFrom).find(e => e.k === 'partita' && e.m === ultima.matchId);
      if (riga && s.mode !== 'veloce') expect(html).not.toContain(`<p>${riga.x.split(' · ')[0]} · `);
      if (inCampo.length) { conNumeri++; expect(html).toContain('cc-tiles'); expect(html).toMatch(/<dt>Voto( medio)?<\/dt><dd>\d{1,2}(,5)?<\/dd>/); if (gare.length > 1) expect(html).toContain(`<dd>${inCampo.length}/${gare.length}</dd>`); }
      else { senza++; expect(html).not.toContain('cc-tiles'); }
    });
    expect(conNumeri).toBeGreaterThan(20);
    expect(senza).toBeGreaterThan(0);
  });

  it('esito e scheda «Giocatore»: stessi indicatori dello stato, niente testo rotto', () => {
    passi(s => {
      if (s.round % 5 !== 1) return;
      const scheda = playerPanel(s);
      for (const k of ['fiducia', 'energia', 'studio', 'morale'] as const) expect(scheda).toContain(`aria-valuenow="${s.meters[k]}"`);
      expect(scheda).toContain(`${s.esami.superati.length}/4`);
      expect(scheda).toContain(s.profile.ruolo === 'portiere' ? '<dt>Parate</dt>' : '<dt>Gol</dt>');
      expect(scheda).not.toMatch(/undefined|NaN/);
      const esito = esitoView(s, {}, null);
      expect(esito.match(/<h1[ >]/g)).toHaveLength(1);
      expect(esito).toContain('data-act="esito-ok"');
    });
  });
});
