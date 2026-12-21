// Planctometre: respostes en castellà i en anglès. Pur (sense DOM).
//
// Les fitxes s'escriuen en català. Perquè qui ho prefereixi pugui respondre en castellà o en anglès:
// - els prefixos de cada fitxa es tradueixen sols amb el diccionari de sota: «efecte» també accepta
//   «efecto Doppler» (prefix) i «Doppler effect» o «Ohm's law» (en anglès, darrere: sufix);
// - les paraules que només canvien la terminació (fotón, photon → fotó; entropy → entropia)
//   les prova valida.js quan no troba la resposta tal com està escrita;
// - la resta (top quark, dark matter, Moon…) s'escriu a la fitxa com un àlies més.

import { suau } from './valida.js';

// Clau: el prefix català en forma suau i sense la preposició del final («llei de» → «llei»).
// es: s'afegeixen als prefixos. en: valen davant («conservation of energy») i darrere («Doppler effect»).
const DICCIONARI = {
  particula: { es: ['particula'], en: ['particle'] },
  magnitud: { es: ['magnitud'], en: ['quantity', 'magnitude'] },
  fenomen: { es: ['fenomeno'], en: ['phenomenon'] },
  element: { es: ['elemento'], en: ['element'] },
  aparell: { es: ['aparato', 'dispositivo'], en: ['device', 'apparatus'] },
  vector: { es: ['vector'], en: ['vector'] },
  unitat: { es: ['unidad'], en: ['unit'] },
  teorema: { es: ['teorema'], en: ['theorem'] },
  'telescopi espacial': { es: ['telescopio espacial'], en: ['space telescope'] },
  telescopi: { es: ['telescopio'], en: ['telescope'] },
  sonda: { es: ['sonda'], en: ['probe'] },
  missio: { es: ['mision'], en: ['mission'] },
  observatori: { es: ['observatorio'], en: ['observatory'] },
  simetria: { es: ['simetria'], en: ['symmetry'] },
  invariancia: { es: ['invariancia'], en: ['invariance'] },
  quasiparticula: { es: ['cuasiparticula', 'quasiparticula'], en: ['quasiparticle', 'quasi particle'] },
  propietat: { es: ['propiedad'], en: ['property'] },
  problema: { es: ['problema'], en: ['problem'] },
  principi: { es: ['principio'], en: ['principle'] },
  paradoxa: { es: ['paradoja'], en: ['paradox'] },
  ona: { es: ['onda'], en: ['wave'] },
  ones: { es: ['ondas'], en: ['waves'] },
  onada: { es: ['ola'], en: ['wave'] },
  nuvol: { es: ['nube'], en: ['cloud'] },
  nuvols: { es: ['nubes'], en: ['clouds'] },
  'nombre quantic': { es: ['numero cuantico'], en: ['quantum number'] },
  nombre: { es: ['numero'], en: ['number'] },
  numero: { es: ['numero'], en: ['number'] },
  constant: { es: ['constante'], en: ['constant'] },
  model: { es: ['modelo'], en: ['model'] },
  'model atomic': { es: ['modelo atomico'], en: ['atomic model'] },
  microscopi: { es: ['microscopio'], en: ['microscope'] },
  microscopia: { es: ['microscopia'], en: ['microscopy'] },
  magnetisme: { es: ['magnetismo'], en: ['magnetism'] },
  lluna: { es: ['luna'], en: ['moon'] },
  satellit: { es: ['satelite'], en: ['satellite'] },
  llei: { es: ['ley'], en: ['law'] },
  lleis: { es: ['leyes'], en: ['laws'] },
  lent: { es: ['lente'], en: ['lens'] },
  lents: { es: ['lentes'], en: ['lenses'] },
  mirall: { es: ['espejo'], en: ['mirror'] },
  miralls: { es: ['espejos'], en: ['mirrors'] },
  laser: { es: ['laser'], en: ['laser'] },
  instrument: { es: ['instrumento'], en: ['instrument'] },
  hadro: { es: ['hadron'], en: ['hadron'] },
  gas: { es: ['gas'], en: ['gas'] },
  forca: { es: ['fuerza'], en: ['force'] },
  interaccio: { es: ['interaccion'], en: ['interaction'] },
  experiment: { es: ['experimento'], en: ['experiment'] },
  'experiment mental': { es: ['experimento mental'], en: ['thought experiment', 'gedankenexperiment'] },
  detector: { es: ['detector'], en: ['detector'] },
  cambra: { es: ['camara'], en: ['chamber'] },
  comptador: { es: ['contador'], en: ['counter'] },
  estrella: { es: ['estrella'], en: ['star'] },
  estrelles: { es: ['estrellas'], en: ['stars'] },
  estat: { es: ['estado'], en: ['state'] },
  fase: { es: ['fase'], en: ['phase'] },
  escala: { es: ['escala'], en: ['scale'] },
  graus: { es: ['grados'], en: ['degrees'] },
  grau: { es: ['grado'], en: ['degree'] },
  equacio: { es: ['ecuacion'], en: ['equation'] },
  equacions: { es: ['ecuaciones'], en: ['equations'] },
  energia: { es: ['energia'], en: ['energy'] },
  efecte: { es: ['efecto'], en: ['effect'] },
  desintegracio: { es: ['desintegracion', 'decaimiento'], en: ['decay'] },
  emissio: { es: ['emision'], en: ['emission'] },
  radiacio: { es: ['radiacion'], en: ['radiation'] },
  constellacio: { es: ['constelacion'], en: ['constellation'] },
  conservacio: { es: ['conservacion'], en: ['conservation'] },
  cicle: { es: ['ciclo'], en: ['cycle'] },
  motor: { es: ['motor'], en: ['engine'] },
  accelerador: { es: ['acelerador'], en: ['accelerator'] },
  collisionador: { es: ['colisionador'], en: ['collider'] },
  inestabilitat: { es: ['inestabilidad'], en: ['instability'] },
  grup: { es: ['grupo'], en: ['group'] },
  metrica: { es: ['metrica'], en: ['metric'] },
  solucio: { es: ['solucion'], en: ['solution'] },
  espaitemps: { es: ['espaciotiempo', 'espacio tiempo'], en: ['spacetime', 'space time'] },
  tensor: { es: ['tensor'], en: ['tensor'] },
  varietat: { es: ['variedad'], en: ['manifold'] },
  funcio: { es: ['funcion'], en: ['function'] },
  funcions: { es: ['funciones'], en: ['functions'] },
  polinomi: { es: ['polinomio'], en: ['polynomial'] },
  polinomis: { es: ['polinomios'], en: ['polynomials'] },
  matriu: { es: ['matriz'], en: ['matrix'] },
  matrius: { es: ['matrices'], en: ['matrices'] },
  porta: { es: ['puerta'], en: ['gate'] },
  dispersio: { es: ['dispersion', 'scattering'], en: ['scattering'] },
  difusio: { es: ['difusion'], en: ['scattering'] },
  proces: { es: ['proceso'], en: ['process'] },
  espai: { es: ['espacio'], en: ['space'] },
  univers: { es: ['universo'], en: ['universe'] },
  operador: { es: ['operador'], en: ['operator'] },
  flux: { es: ['flujo'], en: ['flow'] },
  integral: { es: ['integral'], en: ['integral'] },
  integrals: { es: ['integrales'], en: ['integrals'] },
  vortex: { es: ['vortice'], en: ['vortex'] },
  vortexs: { es: ['vortices'], en: ['vortices'] },
  'carrer de vortexs': { es: ['calle de vortices'], en: ['vortex street'] },
  cascada: { es: ['cascada'], en: ['cascade'] },
  'capa limit': { es: ['capa limite'], en: ['boundary layer'] },
  espiral: { es: ['espiral'], en: ['spiral'] },
  desplacament: { es: ['desplazamiento', 'corrimiento'], en: ['shift'] },
  superficie: { es: ['superficie'], en: ['surface'] },
  transformacio: { es: ['transformacion'], en: ['transformation'] },
  pseudotensor: { es: ['pseudotensor'], en: ['pseudotensor'] },
  galaxia: { es: ['galaxia'], en: ['galaxy'] },
  nebulosa: { es: ['nebulosa'], en: ['nebula'] },
  cumul: { es: ['cumulo'], en: ['cluster'] },
  objecte: { es: ['objeto'], en: ['object'] },
  interpretacio: { es: ['interpretacion'], en: ['interpretation'] },
  teoria: { es: ['teoria'], en: ['theory'] },
  mecanica: { es: ['mecanica'], en: ['mechanics'] },
  allotrop: { es: ['alotropo'], en: ['allotrope'] },
  carboni: { es: ['carbono'], en: ['carbon'] },
};

const PREPOSICIO_FINAL = / (?:de les|de la|dels|del|de|d')$/;

function nucli(prefix) {
  return suau(prefix).replace(PREPOSICIO_FINAL, '').trim();
}

// A partir dels prefixos de la fitxa (en català), els prefixos de tots tres idiomes i els sufixos anglesos.
export function ampliaPrefixos(prefixos) {
  const pre = [...prefixos];
  const suf = [];
  for (const p of prefixos) {
    const t = DICCIONARI[nucli(p)];
    if (!t) continue;
    pre.push(...t.es, ...t.en);
    suf.push(...t.en);
  }
  const unics = (xs) => [...new Set(xs.map((x) => suau(x)).filter(Boolean))];
  return { prefixos: unics(pre), sufixos: unics(suf) };
}

// Per a tests i eines: els prefixos catalans que no tenen traducció al diccionari.
export function senseTraduccio(prefixos) {
  return prefixos.filter((p) => !DICCIONARI[nucli(p)]);
}
