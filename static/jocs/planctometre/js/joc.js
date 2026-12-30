// Planctometre: nivells de raresa i regles de la partida. Pur (sense DOM).

import { tr } from './llengua.js';

export const RONDES = 7;
export const TEMPS_PER_DEFECTE = 25;

// Els nivells es diuen com la significació d'un senyal en física de partícules:
// 3σ és evidència i 5σ, descobriment. 0 = has passat o s'ha acabat el temps.
// El 15 («Fals positiu») només sortirà quan hi hagi respostes de jugadors: ara no es fa servir.
export const NIVELLS = {
  0: { nom: 'Sense senyal', sigma: '', frase: 'No ha arribat res al detector.' },
  10: { nom: 'Soroll de fons', sigma: '1σ', frase: 'És la resposta que diu tothom.' },
  15: { nom: 'Fals positiu', sigma: '', frase: 'Semblava rara, però l\'ha dita molta gent.' },
  30: { nom: 'Fluctuació', sigma: '2σ', frase: 'Destaca una mica. Encara podria ser casualitat.' },
  60: { nom: 'Evidència', sigma: '3σ', frase: 'Poca gent hi pensa.' },
  85: { nom: 'Anomalia', sigma: '4σ', frase: 'Gairebé ningú no hi pensa.' },
  100: { nom: 'Descobriment', sigma: '5σ', frase: 'És la resposta del dia.' },
};

export const etiquetaNivell = (punts) => {
  const n = NIVELLS[punts] ?? NIVELLS[0];
  return n.sigma ? `${tr(n.nom)} · ${n.sigma}` : tr(n.nom);
};

export function novaPartida(fitxes) {
  return { fitxes: fitxes.slice(0, RONDES), jugades: [] };
}

// jugada: { fitxa, resposta (o null), text, punts }
export function registra(partida, jugada) {
  partida.jugades.push(jugada);
  return partida;
}

export const puntsTotals = (partida) => partida.jugades.reduce((s, j) => s + j.punts, 0);
export const rondaActual = (partida) => partida.jugades.length;
export const acabada = (partida) => partida.jugades.length >= partida.fitxes.length;
