import type { Giocatore } from '../data/roster';
import { divisa, mister } from '../data/roster';
import { achievements, errore, condivisione, footer, interfaccia as T } from '../data/testi';
import type { EsitoPartita } from '../sessione';
import { leggi, scrivi } from '../storage';
import { audio } from '../audio';
import { $, esc, mostra, toast, asset } from './dom';

const LOGO = () => asset('assets/cus/logo.webp');

// ---------- achievement ----------
export function sblocca(id: string) {
  const s = leggi();
  if (s.achievement[id]) return false;
  const a = achievements.find((x) => x.id === id);
  if (!a) return false;
  scrivi((x) => (x.achievement[id] = new Date().toISOString()));
  toast(`🏆 Achievement: <b>${esc(a.titolo)}</b>`);
  return true;
}

export function listaAchievement() {
  const s = leggi();
  const ul = $('#ach-lista');
  ul.innerHTML = achievements
    .map((a) => {
      const ok = !!s.achievement[a.id];
      const nascosto = a.segreto && !ok;
      return `<li class="${ok ? 'ok' : ''}"><span class="ico">${ok ? '🏆' : nascosto ? '❔' : '🔒'}</span><div><b>${esc(nascosto ? '???' : a.titolo)}</b><span>${esc(nascosto ? T.achievementSegreto : a.descrizione)}</span></div></li>`;
    })
    .join('');
}

// ---------- omino per le card ----------
export function disegnaOmino(c: HTMLCanvasElement, g: Giocatore) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = 40 * dpr;
  c.height = 48 * dpr;
  const x = c.getContext('2d')!;
  x.scale(dpr, dpr);
  const gk = g.ruolo === 'portiere';
  const maglia = gk ? divisa.portiere.maglia : divisa.maglia;
  const pant = gk ? divisa.portiere.pantaloncini : divisa.pantaloncini;
  // pixel/flat: testa, maglia col numero, pantaloncini, calzettoni
  x.fillStyle = '#d4a276';
  x.beginPath();
  x.arc(20, 9, 7, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = maglia;
  x.beginPath();
  x.roundRect(8, 16, 24, 17, 5);
  x.fill();
  x.fillRect(4, 18, 5, 10);
  x.fillRect(31, 18, 5, 10);
  x.fillStyle = pant;
  x.fillRect(11, 32, 18, 6);
  x.strokeStyle = 'rgba(0,0,0,0.12)';
  x.strokeRect(11, 32, 18, 6);
  x.fillStyle = gk ? divisa.portiere.calzettoni : divisa.calzettoni;
  x.fillRect(12, 38, 6, 8);
  x.fillRect(22, 38, 6, 8);
  x.fillStyle = '#fff';
  x.font = '800 13px "Barlow Condensed", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(String(g.numero), 20, 25);
}

// ---------- quintetto ----------
export function schermataQuintetto(rosa: Giocatore[], iniziale: string[], onOk: (q: Giocatore[]) => void) {
  const sel = new Set(iniziale.filter((id) => rosa.some((g) => g.id === id)));
  const lista = $('#q-lista');
  const gruppi: [string, (g: Giocatore) => boolean][] = [
    ['Portieri', (g) => g.ruolo === 'portiere'],
    ['Centrali', (g) => g.ruolo === 'centrale'],
    ['Laterali e universali', (g) => g.ruolo === 'laterale' || g.ruolo === 'universale'],
    ['Pivot', (g) => g.ruolo === 'pivot'],
  ];
  lista.innerHTML = '';
  for (const [nome, f] of gruppi) {
    const h = document.createElement('p');
    h.className = 'kicker q-gruppo';
    h.textContent = nome;
    lista.appendChild(h);
    for (const g of rosa.filter(f).sort((a, b) => a.numero - b.numero)) {
      const b = document.createElement('button');
      b.className = 'q-card';
      b.dataset.id = g.id;
      b.innerHTML = `<canvas></canvas><div><div class="n">${esc(g.numero)} ${esc(g.display)}</div><div class="r">${esc(g.soprannome ? 'Soprannome' : g.nomeSito)} · ${esc(g.ruoloSito)}</div><div class="t">Tic: ${esc(g.tic.descrizione)}</div></div>`;
      disegnaOmino(b.querySelector('canvas')!, g);
      b.addEventListener('click', () => {
        audio.sblocca();
        if (sel.has(g.id)) sel.delete(g.id);
        else {
          if (g.ruolo === 'portiere') {
            for (const id of [...sel]) if (rosa.find((x) => x.id === id)!.ruolo === 'portiere') sel.delete(id);
          } else if (movimento().length >= 4) {
            toast(T.max4);
            return;
          }
          sel.add(g.id);
        }
        aggiorna();
      });
      lista.appendChild(b);
    }
  }
  const movimento = () => [...sel].filter((id) => rosa.find((x) => x.id === id)!.ruolo !== 'portiere');
  const portiere = () => [...sel].find((id) => rosa.find((x) => x.id === id)!.ruolo === 'portiere');
  const ok = $('#b-conferma') as HTMLButtonElement;
  const aggiorna = () => {
    lista.querySelectorAll<HTMLElement>('.q-card').forEach((c) => c.classList.toggle('sel', sel.has(c.dataset.id!)));
    const mv = movimento().length, gk = portiere() ? 1 : 0;
    $('#q-stato').textContent = `Portiere ${gk}/1 · Movimento ${mv}/4`;
    ok.disabled = !(mv === 4 && gk === 1);
  };
  ok.onclick = () => {
    const q = [portiere()!, ...movimento()].map((id) => rosa.find((x) => x.id === id)!);
    scrivi((s) => (s.quintetto = q.map((g) => g.id)));
    onOk(q);
  };
  aggiorna();
  mostra('s-quintetto');
}

// ---------- errore (vittoria) ----------
export function schermataErrore(onOk: () => void) {
  $('#err-titolo').textContent = errore.titolo;
  $('#err-codice').textContent = errore.codice;
  $('#err-righe').innerHTML = errore.righe.map((r) => `<li>${esc(r)}</li>`).join('');
  const b = $('#b-errore');
  b.textContent = errore.bottone;
  b.onclick = onOk;
  audio.play('errore');
  mostra('s-errore');
}

// ---------- post partita ----------
export interface AzioniPost {
  ancora: () => void;
  cambiaQuintetto: () => void;
  menu: () => void;
}

export function schermataPost(e: EsitoPartita, nuovi: string[], testoShare: string, capocannoniere: string | null, az: AzioniPost) {
  const voto = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));
  $('#post').innerHTML = `
    <article class="giornale">
      <div class="testata"><b>${esc(T.testata)}</b><small>N. ${e.numero} · ${esc(T.edizione)}</small></div>
      <h2>${esc(e.titolo)}</h2>
      <div class="risultato"><img src="${LOGO()}" alt="" /> CUS Trento <span class="s">${e.gf}-${e.gs}</span> ${esc(e.avversario)}</div>
      <div class="marcatori">${e.marcatori.length ? esc(T.marcatori + e.marcatori.join(', ')) : esc(T.marcatoriVuoto)}</div>
      ${e.precedente ? `<div class="marcatori">📎 ${esc(T.precedente)}: ${esc(e.precedente)}</div>` : ''}
    </article>
    <button class="btn btn-rosso btn-full" id="b-ancora">${esc(T.giocaAncora)}</button>
    <div class="riga-btn post-azioni"><button class="btn btn-ghost" id="b-cambia">${esc(T.cambiaQuintetto)}</button><button class="btn btn-ghost" id="b-menu">${esc(T.menu)}</button></div>
    <section class="card">
      <p class="kicker">Dignitometro</p>
      <div class="dignita"><div class="barra-d"><i style="width:0"></i></div><b>${e.dignita}</b></div>
      <p class="dignita-voci">Passaggi ${e.voci.passaggi}/30 · Gol ${e.voci.gol}/30 · Passivo contenuto ${e.voci.passivo}/25 · Tiki-taka ${e.voci.tiki}/10</p>
    </section>
    <section class="card">
      <p class="kicker">Le parole del mister</p>
      <p class="scuse">“${esc(e.scusa)}”</p>
      <p class="firma">${esc(mister.completo)}<small>Allenatore Prima Squadra</small></p>
    </section>
    <section class="card">
      <p class="kicker">Pagelle</p>
      <ul class="pagelle">${e.pagelle
        .map((p) => `<li><span class="voto ${p.voto >= 6 ? 'alto' : ''}">${voto(p.voto)}</span><div><span class="chi">${esc(p.g.numero)} ${esc(p.g.display)} <small>· ${esc(p.g.tic.descrizione)}</small></span><p>${esc(p.testo)}</p></div></li>`)
        .join('')}</ul>
    </section>
    <section class="share-card">
      <img src="${LOGO()}" alt="CUS Trento C5" />
      <p>${esc(testoShare)}</p>
      <small>${esc(condivisione.coda)}</small>
      ${capocannoniere ? `<small class="capo">${esc(T.capocannoniere)}: ${esc(capocannoniere)}</small>` : ''}
      <button class="btn" id="b-share">${esc(T.condividi)}</button>
    </section>
    ${nuovi.length ? `<section class="card"><p class="kicker">Achievement sbloccati</p><div class="nuovi-ach">${nuovi.map((n) => `<span class="badge">🏆 ${esc(n)}</span>`).join('')}</div></section>` : ''}
    <button class="btn btn-rosso btn-full" id="b-ancora2">${esc(T.giocaAncora)}</button>
    <p class="footer">${esc(footer)}</p>`;
  $('#b-ancora').onclick = az.ancora;
  $('#b-ancora2').onclick = az.ancora;
  $('#b-cambia').onclick = az.cambiaQuintetto;
  $('#b-menu').onclick = az.menu;
  // l'immagine si prepara subito: al tocco su Condividi deve essere già pronta,
  // altrimenti sui telefoni l'attesa fa perdere il gesto dell'utente
  immaginePronta = null;
  immagineCondivisione(testoShare).catch(() => null);
  $('#b-share').onclick = () => condividi(testoShare);
  mostra('s-post');
  requestAnimationFrame(() => requestAnimationFrame(() => (($('#post .barra-d i') as HTMLElement).style.width = e.dignita + '%')));
}

let immaginePronta: File | null = null;

async function condividi(testo: string) {
  const url = location.href.split('#')[0];
  const completo = `${testo}\n${condivisione.coda}\n${url}`;
  try {
    if (navigator.share) {
      const file = immaginePronta;
      const data: ShareData = { title: 'CUS Trento – Si riparte dallo 0-3', text: `${testo}\n${condivisione.coda}`, url };
      if (file && navigator.canShare?.({ files: [file] })) data.files = [file];
      await navigator.share(data);
      return;
    }
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(completo);
    toast(T.copiato);
  } catch {
    // ultimo tentativo: textarea temporanea
    const ta = document.createElement('textarea');
    ta.value = completo;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast(T.copiato);
    } catch {
      toast(esc(completo), 6000);
    }
    ta.remove();
  }
}

/** card PNG con il logo, per le app che accettano immagini */
export async function immagineCondivisione(testo: string): Promise<File> {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1080;
  const x = c.getContext('2d')!;
  x.fillStyle = '#b91c1c';
  x.fillRect(0, 0, 1080, 1080);
  x.fillStyle = '#fff';
  x.beginPath();
  x.roundRect(390, 120, 300, 230, 40);
  x.fill();
  const img = new Image();
  img.src = LOGO();
  await img.decode();
  x.drawImage(img, 430, 150, 220, (220 * img.naturalHeight) / img.naturalWidth);
  x.textAlign = 'center';
  x.font = '800 84px "Barlow Condensed", sans-serif';
  const parole = testo.toUpperCase().split(' ');
  const righe: string[] = [];
  let r = '';
  for (const p of parole) {
    const t = r ? r + ' ' + p : p;
    if (x.measureText(t).width > 920 && r) {
      righe.push(r);
      r = p;
    } else r = t;
  }
  righe.push(r);
  righe.forEach((l, i) => x.fillText(l, 540, 480 + i * 92));
  x.font = '600 40px "Barlow Condensed", sans-serif';
  x.fillText('CUS TRENTO C5 · SI RIPARTE DALLO 0-3', 540, 990);
  const blob: Blob = await new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko()), 'image/png'));
  immaginePronta = new File([blob], 'cus-trento-0-3.png', { type: 'image/png' });
  return immaginePronta;
}
