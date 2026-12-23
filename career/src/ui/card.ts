// Cartolina 1080×1920 disegnata su Canvas, tutta nel browser: una figurina da
// conservare, in tre composizioni coordinate (trionfo, salvezza, retrocessione).
// L'anteprima in pagina e il file scaricato escono da questo stesso disegno.
// I contenuti essenziali restano dentro margini di 72 px e lasciano liberi
// 240 px in alto e in basso (le zone coperte dall'interfaccia dei social).
import type { GameState } from '../engine/types.ts';
import { cardModel, type CardModel } from '../engine/cartolina.ts';
import { scena, sceneUrl } from '../content/scene.ts';
import { DEFAULT_AVATAR, avatarSvg } from '../content/avatar.ts';

export const CARD = { w: 1080, h: 1920, margin: 72, top: 240, bottom: 240 };

const INK = '#191D24';
const PAPER = '#FAF6ED';
const RED = '#B91C1C';
const PARQUET = '#D59A61';
const GOLD = '#F2BB45';
const PETROL = '#155D67';
const FONT = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';

/** Tre composizioni: cambiano fondo, campo della figurina, timbro e inclinazioni. */
const LOOK = {
  trionfo: { fondo: RED, testo: PAPER, campo: PAPER, raggi: 'rgba(250,246,237,.16)', timbro: PAPER, timbroTesto: RED, rot: -2.5, nastro: 2 },
  salvezza: { fondo: PAPER, testo: INK, campo: PARQUET, raggi: 'rgba(25,29,36,.06)', timbro: INK, timbroTesto: PAPER, rot: 2, nastro: -2 },
  retrocessione: { fondo: INK, testo: PAPER, campo: '#39404d', raggi: 'rgba(250,246,237,.07)', timbro: RED, timbroTesto: PAPER, rot: -4, nastro: 3 },
} as const;

/** Nessuna attesa blocca la cartolina: scaduto il tempo si usa il ripiego. */
function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(value => { clearTimeout(timer); resolve(value); }, () => { clearTimeout(timer); resolve(fallback); });
  });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return withTimeout(new Promise<HTMLImageElement | null>(resolve => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
    img.onerror = () => resolve(null);
    img.src = src;
  }), 2500, null);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const probe = line ? `${line} ${word}` : word;
    if (ctx.measureText(probe).width <= maxWidth || !line) line = probe;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}

/** Riduce il corpo finché il testo sta in maxLines righe. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, min: number, maxWidth: number, maxLines: number): { size: number; lines: string[] } {
  for (let s = size; s >= min; s -= 2) {
    ctx.font = `${weight} ${s}px ${FONT}`;
    const lines = wrap(ctx, text, maxWidth);
    if (lines.length <= maxLines && lines.every(l => ctx.measureText(l).width <= maxWidth)) return { size: s, lines };
  }
  ctx.font = `${weight} ${min}px ${FONT}`;
  return { size: min, lines: wrap(ctx, text, maxWidth).slice(0, maxLines) };
}

/** Grana di carta: puntini deterministici, uguali in anteprima e nel file. */
function grain(ctx: CanvasRenderingContext2D, w: number, h: number, chiaro: boolean): void {
  let seed = 20262027;
  const next = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  ctx.fillStyle = chiaro ? 'rgba(250,246,237,.05)' : 'rgba(25,29,36,.045)';
  for (let i = 0; i < 2600; i++) ctx.fillRect(next() * w, next() * h, 2 + next() * 2, 2);
}

function tapePath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  // Nastro da spogliatoio: lati corti strappati a zig-zag.
  const t = 12;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  for (let i = 0; i < h / t; i++) { ctx.lineTo(x + w + (i % 2 ? 0 : 9), y + Math.min(h, (i + 0.5) * t)); ctx.lineTo(x + w, y + Math.min(h, (i + 1) * t)); }
  ctx.lineTo(x, y + h);
  for (let i = Math.ceil(h / t); i > 0; i--) { ctx.lineTo(x - (i % 2 ? 9 : 0), y + Math.max(0, (i - 0.5) * t)); ctx.lineTo(x, y + Math.max(0, (i - 1) * t)); }
  ctx.closePath();
}

function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, fx = 0.5, fy = 0.5): void {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / scale, sh = h / scale;
  const sx = Math.max(0, Math.min(img.naturalWidth - sw, img.naturalWidth * fx - sw / 2));
  const sy = Math.max(0, Math.min(img.naturalHeight - sh, img.naturalHeight * fy - sh / 2));
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

export async function drawCard(canvas: HTMLCanvasElement, state: GameState, showName: boolean, current: () => boolean = () => true): Promise<CardModel | null> {
  const model = cardModel(state, showName);
  const look = LOOK[model.esito];
  canvas.dataset.stage = 'font e immagini';
  canvas.dataset.esito = model.esito;
  // Font, stemma, scena e avatar si aspettano insieme, al massimo 2,5 secondi:
  // ciò che tarda viene sostituito da un fondo pieno o dal font di sistema.
  const fonts = document.fonts?.load
    ? withTimeout(Promise.all([document.fonts.load(`800 90px ${FONT}`), document.fonts.load(`700 40px ${FONT}`), document.fonts.load(`600 40px ${FONT}`)]), 2500, null)
    : Promise.resolve(null);
  const scene = scena('verdict', model.scena);
  const avatar = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSvg(model.avatar ?? DEFAULT_AVATAR, { ruolo: model.ruolo }));
  const [logo, art, face] = await Promise.all([loadImage('/img/logo.webp'), loadImage(sceneUrl(scene, import.meta.env.BASE_URL)), loadImage(avatar), fonts]);
  // Una richiesta più recente ha già preso il posto di questa.
  if (!current()) return null;
  canvas.dataset.stage = 'disegno';
  canvas.width = CARD.w; canvas.height = CARD.h;
  const ctx = canvas.getContext('2d')!;
  const { w, h, margin: m } = CARD;
  const inner = w - m * 2;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';

  // Fondo e illustrazione del verdetto (in alto, dietro la figurina).
  ctx.fillStyle = look.fondo; ctx.fillRect(0, 0, w, h);
  const bandH = 640;

  // Raggi dietro la figurina: solenni nel trionfo, appena accennati altrove.
  ctx.save();
  ctx.translate(w / 2, 900);
  ctx.fillStyle = look.raggi;
  for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-70, -1100); ctx.lineTo(70, -1100); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  grain(ctx, w, h, model.esito !== 'salvezza');
  // I raggi non devono coprire l'illustrazione.
  if (art) cover(ctx, art, 0, 0, w, bandH, scene.fuoco[0] / 100, 0.42);
  else { ctx.fillStyle = PARQUET; ctx.fillRect(0, 0, w, bandH); }
  ctx.fillStyle = INK; ctx.fillRect(0, bandH, w, 10);

  // Testata: stemma e stagione simulata su una striscia di carta.
  ctx.save();
  ctx.translate(m - 20, CARD.top + 6);
  ctx.rotate(-0.012);
  ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.fillRect(0, 0, 640, 118); ctx.strokeRect(0, 0, 640, 118);
  let x = 22;
  if (logo) { const lw = 104; ctx.drawImage(logo, x, 59 - (lw * logo.naturalHeight / logo.naturalWidth) / 2, lw, lw * logo.naturalHeight / logo.naturalWidth); x += lw + 20; }
  ctx.textAlign = 'left'; ctx.fillStyle = INK;
  ctx.font = `800 66px ${FONT}`; ctx.fillText(model.testata, x, 64);
  ctx.font = `700 30px ${FONT}`; ctx.fillStyle = RED; ctx.fillText(model.stagione.toUpperCase(), x, 100);
  ctx.restore();

  // Soprannome: se va su due righe la figurina si stringe, così sotto resta lo spazio per numeri e frase.
  const nick = fit(ctx, model.soprannome.toUpperCase(), 800, 96, 56, inner - 70, 2);
  const k = nick.lines.length > 1 ? 0.84 : 1;

  // Figurina: cornice di carta, campo colorato, mezzo busto e numero.
  const fw = 500, fh = 580, fcx = w / 2, fcy = 510 + (fh * k) / 2;
  ctx.save();
  ctx.translate(fcx, fcy);
  ctx.rotate(look.rot * Math.PI / 180);
  ctx.scale(k, k);
  ctx.fillStyle = 'rgba(25,29,36,.35)'; ctx.fillRect(-fw / 2 + 14, -fh / 2 + 16, fw, fh);
  ctx.fillStyle = PAPER; ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
  ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.strokeRect(-fw / 2, -fh / 2, fw, fh);
  const pad = 26;
  ctx.fillStyle = look.campo; ctx.fillRect(-fw / 2 + pad, -fh / 2 + pad, fw - pad * 2, fh - pad * 2);
  ctx.save();
  ctx.beginPath(); ctx.rect(-fw / 2 + pad, -fh / 2 + pad, fw - pad * 2, fh - pad * 2); ctx.clip();
  // Righe diagonali nel campo, come nelle figurine.
  ctx.strokeStyle = 'rgba(25,29,36,.09)'; ctx.lineWidth = 26;
  for (let i = -6; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 90 - 300, 320); ctx.lineTo(i * 90 + 100, -320); ctx.stroke(); }
  if (face) ctx.drawImage(face, -230, -fh / 2 + pad + 14, 460, 529);
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(-fw / 2 + pad, -fh / 2 + pad, fw - pad * 2, fh - pad * 2);
  // Numero: disco in alto a destra.
  ctx.beginPath(); ctx.arc(fw / 2 - 40, -fh / 2 + 44, 70, 0, Math.PI * 2);
  ctx.fillStyle = model.ruolo === 'portiere' ? '#2E9A5B' : RED; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
  ctx.fillStyle = PAPER; ctx.textAlign = 'center'; ctx.font = `800 ${model.numero.length > 1 ? 82 : 96}px ${FONT}`;
  ctx.fillText(model.numero, fw / 2 - 40, -fh / 2 + 44 + 30);
  ctx.restore();

  // Chi sei: di base solo ruolo e numero.
  let y = fcy + (fh * k) / 2 + 56;
  ctx.textAlign = 'center'; ctx.fillStyle = look.testo;
  const chi = fit(ctx, model.chi.toUpperCase(), 700, 38, 24, inner, 1);
  ctx.font = `700 ${chi.size}px ${FONT}`; ctx.fillText(chi.lines[0], w / 2, y);

  // Soprannome sul nastro bianco da spogliatoio.
  const lineH = nick.size * 0.94;
  const th = nick.lines.length * lineH + 34;
  const tw = Math.min(inner + 30, Math.max(...nick.lines.map(l => { ctx.font = `800 ${nick.size}px ${FONT}`; return ctx.measureText(l).width; })) + 110);
  y += 24;
  ctx.save();
  ctx.translate(w / 2, y + th / 2);
  ctx.rotate(look.nastro * Math.PI / 180);
  ctx.fillStyle = 'rgba(25,29,36,.3)'; tapePath(ctx, -tw / 2 + 8, -th / 2 + 10, tw, th); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; tapePath(ctx, -tw / 2, -th / 2, tw, th); ctx.fill();
  ctx.strokeStyle = 'rgba(25,29,36,.25)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = INK; ctx.font = `800 ${nick.size}px ${FONT}`; ctx.textAlign = 'center';
  nick.lines.forEach((line, i) => ctx.fillText(line, 0, -th / 2 + 17 + lineH * (i + 0.82)));
  ctx.restore();
  y += th + 26;

  // Da qui in giù lo spazio è contato: tutto si distribuisce fino al margine sicuro.
  const end = h - CARD.bottom;
  const compact = end - y < 400;

  // Verdetto: timbro.
  const verdetto = fit(ctx, model.verdetto.toUpperCase(), 800, compact ? 42 : 48, 28, inner - 70, 1);
  ctx.font = `800 ${verdetto.size}px ${FONT}`;
  const vw = ctx.measureText(verdetto.lines[0]).width + 64;
  const vh = verdetto.size + 26;
  ctx.fillStyle = look.timbro; ctx.fillRect(w / 2 - vw / 2, y, vw, vh);
  ctx.fillStyle = look.timbroTesto; ctx.fillText(verdetto.lines[0], w / 2, y + vh - 20);
  y += vh + (compact ? 16 : 24);

  // Numeri personali.
  const ch = compact ? 106 : 124;
  const cw = inner / model.numeri.length;
  model.numeri.forEach(([label, value], i) => {
    const cx = m + cw * i + cw / 2;
    ctx.strokeStyle = look.testo; ctx.globalAlpha = 0.55; ctx.lineWidth = 3;
    if (i) { ctx.beginPath(); ctx.setLineDash([8, 8]); ctx.moveTo(m + cw * i, y + 8); ctx.lineTo(m + cw * i, y + ch - 8); ctx.stroke(); ctx.setLineDash([]); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = look.testo; ctx.font = `800 ${compact ? 68 : 80}px ${FONT}`; ctx.fillText(value, cx, y + (compact ? 62 : 72));
    ctx.font = `700 26px ${FONT}`; ctx.fillText(label, cx, y + ch - 10);
  });
  y += ch + (compact ? 14 : 22);

  // Università e coppe: etichette piene. L'oro è solo della Coppa Mepo vinta.
  ctx.font = `700 28px ${FONT}`;
  const chips = model.coppe.map(c => ({ ...c, label: c.testo.toUpperCase(), width: ctx.measureText(c.testo.toUpperCase()).width + 36 }));
  const total = chips.reduce((sum, c) => sum + c.width, 0) + (chips.length - 1) * 14;
  let cx = w / 2 - total / 2;
  for (const c of chips) {
    const oro = c.sigla === 'MEPO' && c.vinta;
    const petrolio = c.sigla === 'CNU';
    ctx.fillStyle = oro ? GOLD : petrolio ? PETROL : look.fondo;
    ctx.fillRect(cx, y, c.width, 46);
    ctx.strokeStyle = oro || petrolio ? INK : look.testo; ctx.lineWidth = 3; ctx.strokeRect(cx, y, c.width, 46);
    ctx.fillStyle = oro ? INK : petrolio ? PAPER : look.testo; ctx.textAlign = 'center';
    ctx.fillText(c.label, cx + c.width / 2, y + 33);
    cx += c.width + 14;
  }
  y += 46;

  // Frase legata agli eventi di questa carriera, poi l'invito.
  const invitoY = end - 6;
  const room = invitoY - 44 - y;
  const maxLines = room > 96 ? 2 : 1;
  const frase = fit(ctx, model.frase, 600, 40, 26, inner, maxLines);
  ctx.font = `600 ${frase.size}px ${FONT}`; ctx.fillStyle = look.testo; ctx.textAlign = 'center';
  const fh2 = frase.lines.length * frase.size * 1.12;
  let fy = y + Math.max(frase.size, (room - fh2) / 2 + frase.size * 0.9);
  for (const line of frase.lines) { ctx.fillText(line, w / 2, fy); fy += frase.size * 1.12; }
  const inv = fit(ctx, model.invito.toUpperCase(), 800, 34, 24, inner, 1);
  ctx.font = `800 ${inv.size}px ${FONT}`; ctx.fillStyle = model.esito === 'salvezza' ? RED : PAPER;
  ctx.fillText(inv.lines[0], w / 2, invitoY);
  // Sotto il margine sicuro: la dichiarazione resta nel file anche se un social la copre.
  ctx.font = `600 26px ${FONT}`; ctx.fillStyle = look.testo; ctx.globalAlpha = 0.8;
  ctx.fillText(model.nota.toUpperCase(), w / 2, end + 52);
  ctx.globalAlpha = 1;
  return model;
}

function dataUrlBlob(canvas: HTMLCanvasElement): Blob | null {
  try {
    const bytes = atob(canvas.toDataURL('image/png').split(',')[1]);
    const buffer = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) buffer[i] = bytes.charCodeAt(i);
    return new Blob([buffer], { type: 'image/png' });
  } catch {
    return null;
  }
}

export async function cardBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  canvas.dataset.stage = 'png';
  const blob = await withTimeout(new Promise<Blob | null>(resolve => {
    try { canvas.toBlob(b => resolve(b), 'image/png'); } catch { resolve(null); }
  }), 3000, null);
  return blob ?? dataUrlBlob(canvas);
}
