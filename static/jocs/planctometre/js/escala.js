// Planctometre: dels punts a la mida. Amb s punts ets a L = 10^(−s/20) m:
// cada 20 punts, un ordre de magnitud; 700 punts, 10⁻³⁵ m (la longitud de Planck és 1,6 × 10⁻³⁵ m).

export const MAX_PUNTS = 700;
export const PUNTS_PER_ORDRE = 20;

const SUPER = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const superindex = (n) => String(n).replace(/[-0-9]/g, (c) => SUPER[c]);

// 10^n m en text: «1 m», «10⁻¹⁵ m».
export function potencia(n) {
  return n === 0 ? '1 m' : `10${superindex(n)} m`;
}

export function mida(punts) {
  return 10 ** (-punts / PUNTS_PER_ORDRE);
}

// Amb una xifra significativa: «2 × 10⁻¹⁶ m».
export function formataMida(punts) {
  const e = -punts / PUNTS_PER_ORDRE;
  let exp = Math.floor(e + 1e-9);
  let xifra = Math.round(10 ** (e - exp));
  if (xifra >= 10) {
    xifra = 1;
    exp += 1;
  }
  if (xifra === 1) return potencia(exp);
  return exp === 0 ? `${xifra} m` : `${xifra} × 10${superindex(exp)} m`;
}

// Fites de l'escala: on són (en punts), l'etiqueta del regle i la frase quan les passes.
// Mides de referència: diàmetres aproximats.
export const FITES = [
  { punts: 33, etiqueta: 'moneda', frase: 'Ja ets més petit que una moneda d\'un euro.' },
  { punts: 60, etiqueta: 'gra de sorra', frase: 'Ja ets més petit que un gra de sorra.' },
  { punts: 83, etiqueta: 'cabell', frase: 'Ja ets més prim que un cabell.' },
  { punts: 102, etiqueta: 'glòbul vermell', regle: false, frase: 'Ja ets més petit que un glòbul vermell.' },
  { punts: 120, etiqueta: 'bacteri', frase: 'Ja ets més petit que un bacteri.' },
  { punts: 140, etiqueta: 'virus', frase: 'Ja ets més petit que un virus.' },
  { punts: 174, etiqueta: 'ADN', frase: 'Ja ets més prim que la doble hèlix de l\'ADN.' },
  { punts: 200, etiqueta: 'àtom', frase: 'Ja ets dins de l\'àtom.' },
  { punts: 232, etiqueta: 'λ de Compton', regle: false, frase: 'Ja ets més petit que la longitud d\'ona de Compton de l\'electró.' },
  { punts: 276, etiqueta: 'nucli d\'urani', regle: false, frase: 'Ja ets dins d\'un nucli d\'urani.' },
  { punts: 295, etiqueta: 'protó', frase: 'Ja ets dins del protó.' },
  { punts: 352, etiqueta: 'força feble', regle: false, frase: 'Ja ets més petit que l\'abast de la força feble.' },
  { punts: 380, etiqueta: 'límit de l\'LHC', frase: 'Ja ets on no ha mirat mai cap experiment.' },
  { punts: 640, etiqueta: 'gran unificació', frase: 'Ja ets a l\'escala de gran unificació, si n\'hi ha.' },
  { punts: 696, etiqueta: 'Planck', frase: 'Ets a la longitud de Planck. Més avall, la física que coneixem ja no serveix.' },
];

// Fites de l'espai, només per al regle (a sobre de l'1 m on comença el joc).
export const FITES_ESPAI = [
  { punts: -538, etiqueta: 'univers observable' },
  { punts: -420, etiqueta: 'Via Làctia' },
  { punts: -259, etiqueta: 'sistema solar' },
  { punts: -178, etiqueta: 'òrbita de la Lluna' },
  { punts: -142, etiqueta: 'la Terra' },
  { punts: -72, etiqueta: 'el campus' },
];

// L'última fita que has passat amb aquests punts (o null).
export function fitaPassada(punts) {
  let ultima = null;
  for (const f of FITES) if (punts >= f.punts) ultima = f;
  return ultima;
}

// Franja final segons els punts.
export const BANDES = [
  { des_de: 0, titol: 'Encara a escala humana', frase: 'encara a escala humana' },
  { des_de: 60, titol: 'Món microscòpic', frase: 'al món microscòpic' },
  { des_de: 120, titol: 'Món molecular', frase: 'al món de les molècules' },
  { des_de: 200, titol: 'Dins de l\'àtom', frase: 'dins de l\'àtom' },
  { des_de: 300, titol: 'Dins del protó', frase: 'dins del protó' },
  { des_de: 380, titol: 'On no ha mirat ningú', frase: 'on no ha mirat mai cap experiment' },
  { des_de: 700, titol: 'La longitud de Planck', frase: 'a la longitud de Planck' },
];

export function banda(punts) {
  let b = BANDES[0];
  for (const x of BANDES) if (punts >= x.des_de) b = x;
  return b;
}
