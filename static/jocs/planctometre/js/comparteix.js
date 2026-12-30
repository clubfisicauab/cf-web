// Planctometre: el text que es copia per compartir el resultat.

import { MAX_PUNTS, formataMida, banda } from './escala.js';
import { llengua, tr } from './llengua.js';

export const ADRECA = 'clubdefisicauab.cat/jocs/planctometre';

// etiqueta: «#12», «#12 (arxiu)», «(prova)»…
export function textResultat({ etiqueta, punts }) {
  const total = punts.reduce((a, b) => a + b, 0);
  return [
    `Planctometre ${etiqueta} · ${total}/${MAX_PUNTS}`,
    `${formataMida(total)}, ${tr(banda(total).frase)}`,
    llengua() === 'ca' ? ADRECA : `${ADRECA}/?lang=${llengua()}`,
  ].join('\n');
}
