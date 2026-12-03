// Simulazione headless: un "bot" gioca molte partite per controllare durata e bilanciamento.
// Uso: npm run sim
import { Partita } from '../src/game/match';
import { costruisciRosa } from '../src/data/roster';
import { makeRng } from '../src/game/rng';

const N = Number(process.env.N ?? 300);
/** LENTO=1: giocatore lento e distratto (reazioni 0.8-1.5 s, guarda le linee solo metà delle volte) */
const LENTO = process.env.LENTO === '1';
const rosa = costruisciRosa(makeRng(1));
const q = ['safi-saif-edine', 'tesser-alvise', 'davide-filippi', 'mattia-vaia', 'damiano-loperfido'].map((id) => rosa.find((g) => g.id === id)!);

let vinte = 0, pari = 0, rimonte = 0, golFatti = 0, golSubiti = 0, durataReale = 0, maxDur = 0, passaggi = 0, imprevisti = 0, stordite = 0;
const schivate = new Set<string>();
const distrib: Record<string, number> = {};
let errori = 0;
let rubate = 0;
const motivi: Record<string, number> = {};
const dbg: Record<string, number> = {};

for (let i = 0; i < N; i++) {
  const livello = i % 5;
  const rng = makeRng(1000 + i);
  const m = new Partita({ avversario: 'Test', livello, durata: 90, quintetto: q, rng, coloreAvv: '#888' });
  const bot = makeRng(9000 + i);
  let t = 0;
  let pensiero = 0;
  try {
    while (m.fase !== 'finita' && t < 400) {
      const dt = 1 / 60;
      t += dt;
      m.update(dt);
      for (const e of m.eventi) if (e.tipo === 'achievement' && e.id === 'rubata') rubate++;
      for (const e of m.eventi) if (e.tipo === 'cronaca' && e.stile === 'male') {
        const key = /Pressing|secondo di troppo|rubata/.test(e.testo) ? 'rubata' : /ntercett|regalo|trova un avversario/.test(e.testo) ? 'intercetto' : /Tiro|calcia|Conclusione|Para|Respinta|porta nascosta/.test(e.testo) ? 'tiro' : 'contropiede/altro';
        motivi[key] = (motivi[key] ?? 0) + 1;
        if (process.env.DBG) { const k2 = e.testo.slice(0, 22); dbg[k2] = (dbg[k2] ?? 0) + 1; }
      }
      m.eventi.length = 0;
      // calcio d'inizio avversario: il bot prova a rubare la palla mentre se la passano
      if (m.pallaRubabile && m.scena?.tipo === 'possesso_avv' && m.scena.a) {
        pensiero -= dt;
        if (pensiero <= 0) {
          pensiero = LENTO ? bot.range(0.8, 1.5) : bot.range(0.25, 0.6);
          if (bot.chance(LENTO ? 0.5 : 0.85)) m.rubaPalla(m.palla.x, m.palla.y);
        }
        continue;
      }
      if (m.fase !== 'gioco' || !m.palla.owner || m.palla.volo) continue;
      pensiero -= dt;
      if (pensiero > 0) continue;
      pensiero = LENTO ? bot.range(0.8, 1.5) : bot.range(0.25, 0.6); // tempo di reazione umano
      const p = m.palla.owner;
      if (m.porta.stordita > 0 || (p.y < 12 && bot.chance(0.25))) {
        const dx = m.porta.s.x - p.x + bot.range(-1.2, 1.2), dy = -p.y;
        const l = Math.hypot(dx, dy);
        m.swipe((dx / l) * 6, (dy / l) * 6);
        continue;
      }
      // bot "umano medio": guarda le linee di passaggio, ma non sempre
      const compagni = m.attivi('cus').filter((o) => o !== p);
      const buoni = compagni.filter((o) => !m.lineaCoperta(o)).sort((a, b) => a.y - b.y);
      const scelto = buoni.length && bot.chance(LENTO ? 0.5 : 0.75) ? buoni[bot.int(0, Math.min(1, buoni.length - 1))] : bot.pick(compagni);
      if (scelto) m.tocco(scelto.x, scelto.y);
    }
  } catch (e) {
    errori++;
    console.error(e);
  }
  const { cus, avv } = m.punteggio;
  if (cus > avv) vinte++;
  if (m.stat.pareggio) pari++;
  if (cus >= 4 && cus > avv) rimonte++;
  golFatti += cus;
  golSubiti += avv;
  durataReale += t;
  maxDur = Math.max(maxDur, t);
  passaggi += m.stat.passaggiRiusciti;
  imprevisti += m.stat.imprevisti;
  stordite += m.stat.stordite;
  m.stat.schivateViste.forEach((s) => schivate.add(s));
  const k = `${cus}-${avv}`;
  distrib[k] = (distrib[k] ?? 0) + 1;
}

const f = (x: number) => (x / N).toFixed(2);
console.log(`partite: ${N}  errori: ${errori}`);
console.log(`durata reale media ${f(durataReale)}s (max ${maxDur.toFixed(1)}s)`);
console.log(`gol fatti/partita ${f(golFatti)}  subiti/partita ${f(golSubiti)} (incluso lo 0-3)`);
console.log(`passaggi riusciti ${f(passaggi)}  imprevisti ${f(imprevisti)}  porta stordita ${f(stordite)}  palle rubate ${f(rubate)}`);
console.log(`vittorie ${vinte} (${((vinte / N) * 100).toFixed(1)}%)  pareggi raggiunti ${pari}  rimonte da 4+ gol ${rimonte}`);
console.log(`schivate viste: ${[...schivate].sort().join(', ')} (${schivate.size})`);
console.log('risultati più frequenti:', Object.entries(distrib).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k}×${v}`).join('  '));
console.log('motivi (per partita):', Object.entries(motivi).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join('  '));
if (process.env.DBG) console.log(Object.entries(dbg).sort((a, b) => b[1] - a[1]).slice(0, 25));
if (errori) process.exit(1);
