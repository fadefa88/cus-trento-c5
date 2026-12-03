export const $ = (sel: string) => document.querySelector(sel) as HTMLElement;

export function mostra(id: string) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('attiva', s.id === id));
  const s = document.getElementById(id);
  if (s?.classList.contains('scroll')) s.scrollTop = 0;
}

/** escape per inserire testi in innerHTML */
export function esc(s: string | number): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

let toastTimer = 0;
export function toast(html: string, ms = 2600) {
  const t = $('#toast');
  t.innerHTML = html;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('on'), ms);
}

export const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;
