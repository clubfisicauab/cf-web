// Planctometre: dates, número del dia i comprovació del calendari. Pur (sense DOM).
// Totes les dates són cadenes «AAAA-MM-DD» a l'hora de Barcelona.

import { llengua, tr } from './llengua.js';

export const ZONA = 'Europe/Madrid';
export const RONDES_PER_DIA = 7;
export const FINESTRA_REPETICIO = 14; // dies abans que una pregunta pugui tornar a sortir
export const NOVES_PER_DIA = 3; // de les que no han sortit mai; les altres quatre són repetides

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 86400000;

export function esData(d) {
  if (typeof d !== 'string' || !ISO.test(d)) return false;
  const t = Date.parse(`${d}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d;
}

// La data d'avui a Barcelona.
export function avui(ara = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ara);
}

export function sumaDies(d, n) {
  return new Date(Date.parse(`${d}T12:00:00Z`) + n * DIA_MS).toISOString().slice(0, 10);
}

export function diesEntre(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DIA_MS);
}

// El dia d'inici és el #1.
export function numeroDelDia(inici, d) {
  return diesEntre(inici, d) + 1;
}

// Segons que falten per a la mitjanit de Barcelona (els dies de canvi d'hora s'equivoca en una hora).
export function segonsFinsDema(ara = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(ara);
  const v = (tipus) => Number(parts.find((p) => p.type === tipus).value);
  return 86400 - (v('hour') * 3600 + v('minute') * 60 + v('second'));
}

export function formataCompte(segons) {
  const h = Math.floor(segons / 3600);
  const m = Math.floor((segons % 3600) / 60);
  if (h) return `${h} h ${m} min`;
  return m ? `${m} min` : tr('menys d\'un minut');
}

// «dijous, 10 de desembre»
export function dataLlarga(d) {
  return new Intl.DateTimeFormat(llengua(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(`${d}T12:00:00Z`));
}

// Comprova dades/calendari.json. idsExistents: les fitxes que hi ha a preguntes/.
// Torna errors (el joc no pot anar) i avisos (preguntes repetides massa aviat).
export function comprovaCalendari(cal, idsExistents, finestra = FINESTRA_REPETICIO) {
  const errors = [];
  const avisos = [];
  const existeix = new Set(idsExistents);
  if (!cal || typeof cal !== 'object') return { errors: ['el calendari no és un objecte JSON'], avisos };
  if (!esData(cal.inici)) errors.push(`«inici» ha de ser una data AAAA-MM-DD (ara és ${JSON.stringify(cal.inici)})`);
  if (!cal.dies || typeof cal.dies !== 'object' || Array.isArray(cal.dies)) {
    errors.push('falta «dies»: un objecte amb una data per clau i set preguntes per valor');
    return { errors, avisos };
  }
  const darrerUs = new Map();
  for (const d of Object.keys(cal.dies).sort()) {
    const ids = cal.dies[d];
    if (!esData(d)) { errors.push(`«${d}» no és una data AAAA-MM-DD`); continue; }
    if (esData(cal.inici) && d < cal.inici) errors.push(`${d} és abans de l'inici (${cal.inici})`);
    if (!Array.isArray(ids) || ids.length !== RONDES_PER_DIA) {
      errors.push(`${d}: hi ha d'haver ${RONDES_PER_DIA} preguntes`);
      continue;
    }
    const vistes = new Set();
    for (const id of ids) {
      if (!existeix.has(id)) errors.push(`${d}: no hi ha cap fitxa preguntes/${id}.md`);
      if (vistes.has(id)) errors.push(`${d}: «${id}» hi surt dues vegades`);
      vistes.add(id);
      const abans = darrerUs.get(id);
      if (abans && diesEntre(abans, d) < finestra) {
        avisos.push(`${d}: «${id}» ja va sortir el ${abans} (fa ${diesEntre(abans, d)} dies)`);
      }
      darrerUs.set(id, d);
    }
  }
  return { errors, avisos };
}

// Un número que sembla a l'atzar però sempre és el mateix per al mateix text (FNV-1a de 32 bits).
function sorteig(text) {
  let h = 0x811c9dc5;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}

const barreja = (ids, d) => ids.map((id) => [sorteig(`${d} ${id}`), id]).sort(([a], [b]) => a - b).map(([, id]) => id);

// «nom-bohr» i «nom-dirac» són de la mateixa família: s'assemblen massa per sortir el mateix dia.
const familia = (id) => id.split('-')[0];

// Proposa preguntes per a n dies nous a continuació de l'últim. Cada dia hi ha NOVES_PER_DIA fitxes que no
// han sortit mai i la resta surten, barrejades, de les que fa més temps que no es juguen. El dia comença per la
// pregunta amb més facilitat (la funció rep un id). Si no hi ha prou fitxes, primer afluixa aquestes regles
// i al final repeteix abans d'hora i avisa.
export function proposaDies(cal, idsExistents, n, facilitat = () => 0) {
  const dates = Object.keys(cal.dies).sort();
  let d = dates.length ? sumaDies(dates[dates.length - 1], 1) : cal.inici;
  const darrerUs = new Map();
  for (const x of dates) for (const id of cal.dies[x]) darrerUs.set(id, x);
  const nous = {};
  const avisos = [];
  for (let k = 0; k < n; k++) {
    if (idsExistents.length < RONDES_PER_DIA) {
      avisos.push(`no hi ha prou fitxes: en calen ${RONDES_PER_DIA} i n'hi ha ${idsExistents.length}`);
      break;
    }
    const noves = barreja(idsExistents.filter((id) => !darrerUs.has(id)), d);
    const velles = barreja(idsExistents.filter((id) => darrerUs.has(id)), d)
      .sort((a, b) => darrerUs.get(a).localeCompare(darrerUs.get(b)));
    const descansades = velles.filter((id) => diesEntre(darrerUs.get(id), d) >= FINESTRA_REPETICIO);
    const tria = [];
    const parents = (id) => tria.some((t) => familia(t) === familia(id));
    // Les que l'última vegada van sortir el mateix dia: com a molt dues, perquè els grups de set no tornin.
    const jaJuntes = (id) => darrerUs.has(id) && tria.filter((t) => darrerUs.get(t) === darrerUs.get(id)).length >= 2;
    const afegeix = (ids, fins, evita = () => false) => {
      for (const id of ids) if (tria.length < fins && !tria.includes(id) && !evita(id)) tria.push(id);
    };
    afegeix(noves, NOVES_PER_DIA, parents);
    afegeix(barreja(descansades.slice(0, 4 * RONDES_PER_DIA), d), RONDES_PER_DIA, (id) => parents(id) || jaJuntes(id));
    afegeix([...descansades, ...noves], RONDES_PER_DIA, parents);
    afegeix([...descansades, ...noves, ...velles], RONDES_PER_DIA);

    const [primera, ...resta] = barreja(tria, d).sort((a, b) => facilitat(b) - facilitat(a));
    nous[d] = [primera, ...barreja(resta, d)];
    for (const id of nous[d]) {
      const abans = darrerUs.get(id);
      if (abans && diesEntre(abans, d) < FINESTRA_REPETICIO) avisos.push(`${d}: «${id}» es repeteix al cap de ${diesEntre(abans, d)} dies`);
      darrerUs.set(id, d);
    }
    d = sumaDies(d, 1);
  }
  return { nous, avisos };
}
