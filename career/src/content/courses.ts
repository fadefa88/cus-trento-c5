// Corsi di laurea suggeriti e i quattro esami della stagione.
// Le materie sono plausibili ma di fantasia: non descrivono piani di studio reali.

export const CORSI: Record<string, string[]> = {
  'Ingegneria Informatica': ['Analisi 1', 'Algoritmi', 'Basi di dati', 'Reti'],
  'Giurisprudenza': ['Diritto privato', 'Diritto costituzionale', 'Diritto penale', 'Procedura civile'],
  'Economia e Management': ['Microeconomia', 'Statistica', 'Contabilità', 'Marketing'],
  'Fisica': ['Analisi 1', 'Meccanica', 'Elettromagnetismo', 'Laboratorio di fisica'],
  'Matematica': ['Algebra lineare', 'Analisi 1', 'Geometria', 'Probabilità'],
  'Sociologia': ['Metodologia della ricerca', 'Statistica sociale', 'Sociologia generale', 'Politiche pubbliche'],
  'Lettere': ['Letteratura italiana', 'Linguistica', 'Storia medievale', 'Latino'],
  'Scienze Cognitive': ['Psicologia generale', 'Neuroscienze', 'Statistica', 'Informatica di base'],
  'Viticoltura ed Enologia': ['Chimica', 'Botanica', 'Enologia', 'Analisi sensoriale'],
  'Ingegneria Civile': ['Analisi 1', 'Scienza delle costruzioni', 'Idraulica', 'Topografia'],
  'Studi Internazionali': ['Storia contemporanea', 'Diritto internazionale', 'Economia politica', 'Relazioni internazionali'],
  'Scienze Motorie': ['Anatomia', 'Fisiologia', 'Teoria dell’allenamento', 'Biomeccanica'],
};

const GENERICHE = ['L’esame del primo anno', 'Statistica (c’è sempre)', 'Il laboratorio obbligatorio', 'L’esame che passano tutti'];

export function normalizzaCorso(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Quattro materie: quelle del corso suggerito, o nomi generici per il testo libero. */
export function materiePer(corso: string): string[] {
  const key = normalizzaCorso(corso);
  const found = Object.keys(CORSI).find(name => normalizzaCorso(name) === key);
  return [...(found ? CORSI[found] : GENERICHE)];
}
