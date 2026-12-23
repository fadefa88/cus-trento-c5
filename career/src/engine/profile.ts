// Regole del profilo: pulizia dei campi e validazione, senza DOM.
import type { Avatar, Profile, Role, Skills } from './types.ts';
import { DEFAULT_AVATAR, randomAvatar, validAvatar } from '../content/avatar.ts';
import { PRESETS, SKILL_KEYS, SKILL_POINTS } from './params.ts';
import { CORSI } from '../content/courses.ts';
import { COGNOMI, NOMI } from '../content/texts.ts';

export const LIMITS = { nome: 20, cognome: 24, corso: 40, etaMin: 18, etaMax: 35, magliaMin: 1, magliaMax: 99 };
export const ROLES: Role[] = ['portiere', 'centrale', 'laterale', 'pivot'];

/** Toglie spazi superflui e normalizza gli apostrofi. */
export function cleanText(value: string): string {
  return value.replace(/[\u2018\u2019`´]/g, '\'').replace(/\s+/g, ' ').trim();
}

const NAME_RE = /^[\p{L}][\p{L}' -]*$/u;

export type ProfileErrors = Partial<Record<'nome' | 'cognome' | 'eta' | 'maglia' | 'corso' | 'ruolo' | 'skills', string>>;

export interface ProfileDraft { nome: string; cognome: string; eta: string; maglia: string; corso: string; ruolo: Role | ''; skills: Skills; avatar: Avatar }

export function skillsLeft(skills: Skills): number {
  return SKILL_KEYS.length + SKILL_POINTS - SKILL_KEYS.reduce((sum, k) => sum + skills[k], 0);
}

export function validateIdentity(d: ProfileDraft): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = (field: 'nome' | 'cognome', label: string) => {
    const v = cleanText(d[field]);
    if (!v) errors[field] = `Scrivi ${label}: va bene anche inventato.`;
    else if (v.length > LIMITS[field]) errors[field] = `Massimo ${LIMITS[field]} caratteri.`;
    else if (!NAME_RE.test(v)) errors[field] = 'Solo lettere, spazi, apostrofi e trattini.';
  };
  name('nome', 'un nome');
  name('cognome', 'un cognome');
  const eta = Number(d.eta);
  if (!/^\d+$/.test(d.eta.trim()) || eta < LIMITS.etaMin || eta > LIMITS.etaMax) errors.eta = `Età di gioco tra ${LIMITS.etaMin} e ${LIMITS.etaMax}.`;
  const maglia = Number(d.maglia);
  if (!/^\d+$/.test(d.maglia.trim()) || maglia < LIMITS.magliaMin || maglia > LIMITS.magliaMax) errors.maglia = 'Numero di maglia da 1 a 99.';
  const corso = cleanText(d.corso);
  if (!corso) errors.corso = 'Scrivi un corso di laurea, o scegline uno.';
  else if (corso.length > LIMITS.corso) errors.corso = `Massimo ${LIMITS.corso} caratteri.`;
  if (!ROLES.includes(d.ruolo as Role)) errors.ruolo = 'Scegli un ruolo.';
  return errors;
}

export function validateSkills(skills: Skills): ProfileErrors {
  if (SKILL_KEYS.some(k => !Number.isInteger(skills[k]) || skills[k] < 1 || skills[k] > 5)) return { skills: 'Ogni abilità va da 1 a 5.' };
  const left = skillsLeft(skills);
  if (left > 0) return { skills: `Hai ancora ${left} ${left === 1 ? 'punto' : 'punti'} da assegnare.` };
  if (left < 0) return { skills: 'Hai assegnato troppi punti.' };
  return {};
}

export function toProfile(d: ProfileDraft): Profile {
  return {
    nome: cleanText(d.nome), cognome: cleanText(d.cognome), eta: Number(d.eta), maglia: Number(d.maglia),
    corso: cleanText(d.corso), ruolo: d.ruolo as Role, skills: { ...d.skills }, avatar: validAvatar(d.avatar),
  };
}

export function emptyDraft(): ProfileDraft {
  return { nome: '', cognome: '', eta: '21', maglia: '', corso: '', ruolo: '', skills: { tecnica: 1, tiro: 1, difesa: 1, resistenza: 1, riflessi: 1 }, avatar: { ...DEFAULT_AVATAR } };
}

/** «Inventami un giocatore»: profilo completo e valido, poi modificabile. */
export function randomDraft(next: () => number): ProfileDraft {
  const pick = <T,>(list: T[]) => list[Math.floor(next() * list.length)];
  const ruolo = pick(ROLES);
  return {
    nome: pick(NOMI), cognome: pick(COGNOMI), eta: String(18 + Math.floor(next() * 12)), maglia: String(1 + Math.floor(next() * 99)),
    corso: pick(Object.keys(CORSI)), ruolo, skills: { ...PRESETS[ruolo] }, avatar: randomAvatar(next),
  };
}
