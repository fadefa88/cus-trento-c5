import type { Giocatore } from '../data/roster';
import { divisa, mister, squadra } from '../data/roster';
import { achievements, errore, condivisione, footer, interfaccia as T, aquila as testiAquila } from '../data/testi';
import { aquila } from './aquila';
import { motion } from '../anim/motion';
import type { EsitoPartita } from '../sessione';
import { leggi, scrivi } from '../storage';
import { audio } from '../audio';
import { $, esc, mostra, toast, asset } from './dom';

const LOGO = () => asset('assets/cus/logo-grande.webp');

// ---------- achievement ----------
export function sblocca(id: string) {
  const s = leggi();
  if (s.achievement[id]) return false;
  const a = achievements.find((x) => x.id === id);
  if (!a) return false;
  scrivi((x) => (x.achievement[id] = new Date().toISOString()));
  toast(`<i class="fa-solid fa-trophy"></i> Achievement: <b>${esc(a.titolo)}</b>`);
  return true;
}

export function listaAchievement() {
  const s = leggi();
  const ul = $('#ach-lista');
  ul.innerHTML = achievements
    .map((a) => {
      const ok = !!s.achievement[a.id];
      const nascosto = a.segreto && !ok;
      const ico = ok ? 'fa-trophy' : nascosto ? 'fa-question' : 'fa-lock';
      return `<li class="${ok ? 'ok' : ''}"><span class="ico"><i class="fa-solid ${ico}"></i></span><div><b>${esc(nascosto ? '???' : a.titolo)}</b><span>${esc(nascosto ? T.achievementSegreto : a.descrizione)}</span></div></li>`;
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
  x.font = '600 13px "Barlow Condensed", sans-serif';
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
    h.className = 'news-meta q-gruppo';
    h.textContent = nome;
    lista.appendChild(h);
    for (const g of rosa.filter(f).sort((a, b) => a.numero - b.numero)) {
      const b = document.createElement('button');
      b.className = 'card player q-card';
      b.dataset.id = g.id;
      b.innerHTML = `<div class="player-top"><div class="player-photo" style="background-image:url('${LOGO()}')"></div><div class="avatar"><canvas></canvas></div><span class="q-check"><i class="fa-solid fa-check"></i></span></div>
        <div class="card-pad"><span class="badge">${esc(g.soprannome ? 'Soprannome' : g.ruoloSito)}</span>
        <div class="player-card-id"><span class="player-card-number">${esc(g.numero)}</span><h2 class="player-card-name"><span class="player-card-surname">${esc(g.cognome)}</span>${g.nome ? `<span class="player-card-given">${esc(g.nome)}</span>` : ''}</h2></div>
        <div class="click-hint">Tic: ${esc(g.tic.descrizione)}</div></div>`;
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
    <article class="card giornale">
      <div class="player-top match-top">
        <div class="testata"><b>${esc(T.testata)}</b><small>N. ${e.numero} · ${esc(T.edizione)}</small></div>
        <div class="risultato">
          <div class="squadra"><span class="avatar"><img src="${LOGO()}" alt="" /></span><b>CUS Trento</b></div>
          <span class="s">${e.gf}<i>-</i>${e.gs}</span>
          <div class="squadra">${e.divisa.logo ? `<span class="avatar avv"><img src="${asset(e.divisa.logo)}" alt="" /></span>` : `<span class="avatar avv" style="background:${e.divisa.maglia};color:${e.divisa.pantaloncini}"><i class="fa-solid fa-shield-halved"></i></span>`}<b>${esc(e.avversario)}</b></div>
        </div>
      </div>
      <div class="card-pad">
        <span class="timbro ${e.vinta ? 'vinta' : ''}">${esc(e.vinta ? testiAquila.timbri.vittoria : e.gf === e.gs ? testiAquila.timbri.pareggio : testiAquila.timbri.sconfitta)}</span>
        <span class="badge">Serie B · ${esc(squadra.campoCasa)}</span>
        <h2>${esc(e.titolo)}</h2>
        <p class="news-meta"><i class="fa-solid fa-futbol"></i> ${e.marcatori.length ? esc(T.marcatori + e.marcatori.join(', ')) : esc(T.marcatoriVuoto)}</p>
      </div>
    </article>
    <button class="btn btn-rosso btn-full" id="b-ancora"><i class="fa-solid fa-play"></i> ${esc(T.giocaAncora)}</button>
    <div class="riga-btn post-azioni"><button class="btn soft" id="b-cambia">${esc(T.cambiaQuintetto)}</button><button class="btn soft" id="b-menu">${esc(T.menu)}</button></div>
    <section class="card card-pad">
      <p class="kicker">Dignitometro</p>
      <div class="dignita"><div class="barra-d"><i style="width:0"></i></div><b>${e.dignita}</b></div>
      <div class="metrics metrics-4">
        <div class="metric"><b>${e.voci.passaggi}<em>/30</em></b><small>Passaggi</small></div>
        <div class="metric"><b>${e.voci.gol}<em>/30</em></b><small>Gol</small></div>
        <div class="metric"><b>${e.voci.passivo}<em>/25</em></b><small>Passivo</small></div>
        <div class="metric"><b>${e.voci.tiki}<em>/10</em></b><small>Tiki-taka</small></div>
      </div>
    </section>
    <section class="card card-pad">
      <p class="kicker">Le parole del mister</p>
      <div class="slot-aquila" id="slot-post"></div>
      <p class="scuse">“${esc(e.scusa)}”</p>
      <p class="firma">${esc(mister.completo)}<small>Allenatore Prima Squadra</small></p>
    </section>
    <section class="card card-pad">
      <p class="kicker">Pagelle</p>
      <ul class="pagelle">${e.pagelle
        .map((p) => `<li><span class="metric voto ${p.voto >= 6 ? 'alto' : ''}"><b>${voto(p.voto)}</b></span><div><div class="player-card-id"><span class="player-card-number">${esc(p.g.numero)}</span><span class="player-card-name"><span class="player-card-surname">${esc(p.g.display)}</span></span></div><p class="news-meta">${esc(p.g.tic.descrizione)}</p><p class="tw"><span class="tw-ombra">${esc(p.testo)}</span><span class="tw-testo" data-testo="${esc(p.testo)}"></span></p></div></li>`)
        .join('')}</ul>
    </section>
    <section class="card share-card">
      <div class="player-top">
        <span class="avatar"><img src="${LOGO()}" alt="CUS Trento C5" /></span>
        <p>${esc(testoShare)}</p>
        <small>${esc(condivisione.coda)}</small>
        ${capocannoniere ? `<small class="capo"><i class="fa-solid fa-futbol"></i> ${esc(T.capocannoniere)}: ${esc(capocannoniere)}</small>` : ''}
        <button class="btn ghost" id="b-share"><i class="fa-solid fa-share-nodes"></i> ${esc(T.condividi)}</button>
      </div>
    </section>
    ${nuovi.length ? `<section class="card card-pad"><p class="kicker">Achievement sbloccati</p><div class="badge-row">${nuovi.map((n) => `<span class="badge oro"><i class="fa-solid fa-trophy"></i> ${esc(n)}</span>`).join('')}</div></section>` : ''}
    <button class="btn btn-rosso btn-full" id="b-ancora2"><i class="fa-solid fa-play"></i> ${esc(T.giocaAncora)}</button>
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
  animaPost(e.scusa);
  requestAnimationFrame(() => requestAnimationFrame(() => (($('#post .barra-d i') as HTMLElement).style.width = e.dignita + '%')));
}

/**
 * Animazioni del post-partita: giornale che arriva roteando, timbro che cade,
 * pagelle scritte a macchina quando arrivano a schermo, Aquila che legge la scusa.
 * Un tocco qualsiasi salta le animazioni; i pulsanti funzionano subito.
 */
function animaPost(scusa: string) {
  const post = $('#post');
  const righe = [...post.querySelectorAll<HTMLElement>('.tw-testo')];
  const completa = () => {
    post.classList.add('salta');
    righe.forEach((r) => (r.textContent = r.dataset.testo ?? ''));
    fermato = true;
  };
  let fermato = false;
  post.classList.remove('salta');
  if (motion.ridotte) completa();
  else {
    audio.play('whoosh');
    setTimeout(() => !fermato && audio.play('timbro'), 1250);
    // click e non pointerdown: sul telefono lo scroll inizia con pointerdown e salterebbe tutto
    post.addEventListener('click', completa, { once: true });
  }
  // macchina da scrivere: parte quando le pagelle entrano a schermo
  const pagelle = post.querySelector('.pagelle');
  if (pagelle && !fermato) {
    const io = new IntersectionObserver((ent) => {
      if (!ent.some((x) => x.isIntersecting)) return;
      io.disconnect();
      let i = 0, c = 0;
      const passo = () => {
        if (fermato || !post.isConnected || i >= righe.length) return;
        const r = righe[i], tutto = r.dataset.testo ?? '';
        c += 2;
        r.textContent = tutto.slice(0, c);
        if (c % 6 === 0) audio.play('tasto');
        if (c >= tutto.length) {
          i++;
          c = 0;
        }
        setTimeout(passo, 28);
      };
      passo();
    }, { threshold: 0.2 });
    io.observe(pagelle);
  }
  aquila.monta($('#slot-post'), 'post');
  aquila.dopo(motion.ridotte ? 0 : 900, () => aquila.leggiScusa(scusa));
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
  const gr = x.createLinearGradient(0, 0, 1080, 1080);
  gr.addColorStop(0, '#09090b');
  gr.addColorStop(0.5, '#7f1d1d');
  gr.addColorStop(1, '#dc2626');
  x.fillStyle = gr;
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
  x.font = '600 84px "Barlow Condensed", sans-serif';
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
