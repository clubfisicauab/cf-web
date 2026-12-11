// Planctometre: el text que es copia per compartir el resultat.

import { MAX_PUNTS, formataMida, banda } from './escala.js';

export const ADRECA = 'clubdefisicauab.cat/jocs/planctometre';

// etiqueta: «#12», «#12 (arxiu)», «(prova)»…
export function textResultat({ etiqueta, punts }) {
  const total = punts.reduce((a, b) => a + b, 0);
  return [
    `Planctometre ${etiqueta} · ${total}/${MAX_PUNTS}`,
    `${formataMida(total)}, ${banda(total).frase}`,
    ADRECA,
  ].join('\n');
}
