// Planctometre: lector de les fitxes de pregunta (preguntes/*.md).
// El format està explicat a DISSENY.md («Com s'escriu una pregunta») i a preguntes/_plantilla.md.
// Pur (sense DOM): el fan servir el joc, els tests i les eines.

import { clau, suau } from './valida.js';
import { ampliaPrefixos } from './idiomes.js';

export const NIVELLS_ESCRITS = [10, 30, 60, 85, 100];

function seccio(titol) {
  const t = suau(titol);
  if (t === 'no valen') return 'novalen';
  const n = Number(t);
  return NIVELLS_ESCRITS.includes(n) ? n : null;
}

function llista(valor) {
  return valor.split(',').map((x) => x.trim()).filter(Boolean);
}

// textEs: la traducció (preguntes/es/<id>.md), si n'hi ha.
export function llegeixFitxa(text, id = '', textEs = '') {
  const f = {
    id,
    enunciat: '',
    prefixos: [], // els escrits a la fitxa i les traduccions (idiomes.js)
    sufixos: [], // en anglès, darrere de la resposta: «Doppler effect»
    generiques: [],
    respostes: [],
    diaria: null,
    noValen: [],
    errors: [],
  };
  let actual; // undefined abans del primer ##
  const linies = String(text).replace(/\r/g, '').split('\n');

  linies.forEach((brut, i) => {
    const l = brut.trim();
    const on = `línia ${i + 1}`;
    if (!l || l.startsWith('%')) return;

    if (!f.enunciat && /^#\s/.test(l)) {
      f.enunciat = l.replace(/^#\s+/, '');
      return;
    }

    const h = l.match(/^##\s+(.+)$/);
    if (h) {
      actual = seccio(h[1]);
      if (actual === null) f.errors.push(`${on}: no conec la secció «${h[1]}» (han de ser 10, 30, 60, 85, 100 o No valen)`);
      return;
    }

    if (actual === undefined) {
      const m = l.match(/^([^:]+):(.*)$/);
      const nom = m ? suau(m[1]) : '';
      if (nom === 'prefixos') f.prefixos = llista(m[2]);
      else if (nom === 'generiques') f.generiques = llista(m[2]);
      else f.errors.push(`${on}: no sé què és «${l}» (abans del primer ## només hi van prefixos: i genèriques:)`);
      return;
    }
    if (actual === null) return; // secció dolenta: ja s'ha avisat

    if (actual === 'novalen') {
      const [textos, ...resta] = l.split(/→|->/);
      const missatge = resta.join('→').trim();
      if (!missatge) f.errors.push(`${on}: a «No valen» cal un missatge després de la fletxa (→)`);
      f.noValen.push({ textos: llista(textos), missatge });
      return;
    }

    if (l.startsWith('>')) {
      if (actual !== 100 || !f.diaria) {
        f.errors.push(`${on}: el «Sabies que…» (>) només va sota la resposta de 100`);
      } else {
        f.diaria.fet = `${f.diaria.fet} ${l.replace(/^>\s?/, '')}`.trim();
      }
      return;
    }

    const noms = l.split('|').map((x) => x.trim()).filter(Boolean);
    const resposta = { nom: noms[0], alies: noms, punts: actual, fet: '' };
    if (actual === 100) {
      if (f.diaria) f.errors.push(`${on}: a 100 hi ha d'haver una sola resposta`);
      else f.diaria = resposta;
    }
    f.respostes.push(resposta);
  });

  if (!f.enunciat) f.errors.push('falta l\'enunciat (# Digues …)');
  if (!f.diaria) f.errors.push('falta la resposta del dia (## 100)');
  else if (!f.diaria.fet) f.errors.push('la resposta del dia no té «Sabies que…» (línia amb >)');
  Object.assign(f, ampliaPrefixos(f.prefixos));
  if (textEs) afegeixCastella(f, textEs);
  indexa(f);
  return f;
}

// La traducció al castellà. Les respostes i els «No valen» s'aparellen pel text català; el que no hi surt
// es veu igual en les dues llengües. El nom castellà passa a ser un àlies més: el que el joc ensenya, també val.
//   # Di …
//   > Sabías que…
//   ## Respostes
//   nom català → nombre castellano
//   ## No valen
//   primer text → mensaje
function afegeixCastella(f, text) {
  f.es = { enunciat: '', fet: '' };
  let seccioEs = null;
  text.replace(/\r/g, '').split('\n').forEach((brut, i) => {
    const l = brut.trim();
    const on = `es, línia ${i + 1}`;
    if (!l || l.startsWith('%')) return;
    if (l.startsWith('# ')) { f.es.enunciat = l.slice(2).trim(); return; }
    if (l.startsWith('>')) { f.es.fet = `${f.es.fet} ${l.replace(/^>\s?/, '')}`.trim(); return; }
    if (l.startsWith('## ')) {
      seccioEs = suau(l.slice(3));
      if (!['respostes', 'no valen'].includes(seccioEs)) f.errors.push(`${on}: no conec la secció «${l.slice(3)}» (han de ser Respostes o No valen)`);
      return;
    }
    const tall = l.indexOf(' → ');
    if (tall < 0 || !seccioEs) { f.errors.push(`${on}: no entenc «${l}» (ha de ser català → castellà)`); return; }
    const ca = l.slice(0, tall).trim();
    const es = l.slice(tall + 3).trim();
    if (seccioEs === 'respostes') {
      const r = f.respostes.find((x) => x.nom === ca);
      if (!r) f.errors.push(`${on}: la fitxa no té cap resposta «${ca}»`);
      else { r.es = es; r.alies.push(es); }
    } else {
      const nv = f.noValen.find((x) => x.textos[0] === ca);
      if (!nv) f.errors.push(`${on}: la fitxa no té cap «${ca}» a No valen`);
      else nv.es = es;
    }
  });
  if (!f.es.enunciat) f.errors.push('es: falta l\'enunciat (# Di …)');
  if (!f.es.fet) f.errors.push('es: falta el «Sabías que…» (>)');
  for (const nv of f.noValen) if (!nv.es) f.errors.push(`es: falta el missatge de «${nv.textos[0]}» (No valen)`);
}

// Taules per comprovar respostes de pressa, i avís de claus repetides.
function indexa(f) {
  const respostes = new Map();
  const generiques = new Set();
  const noValen = new Map();
  const quiLaTe = new Map();

  const apunta = (k, qui, text) => {
    if (!k) {
      f.errors.push(`«${text}» queda buida després de treure articles i prefixos`);
      return false;
    }
    const abans = quiLaTe.get(k);
    if (abans && abans !== qui) f.errors.push(`«${text}» es confon amb ${abans}`);
    else quiLaTe.set(k, qui);
    return !abans || abans === qui;
  };

  for (const r of f.respostes) {
    for (const a of r.alies) {
      const k = clau(a, f.prefixos, f.sufixos);
      if (apunta(k, `la resposta «${r.nom}»`, a)) respostes.set(k, r);
    }
  }
  for (const g of f.generiques) {
    const k = clau(g, f.prefixos, f.sufixos);
    if (apunta(k, `la genèrica «${g}»`, g)) generiques.add(k);
  }
  for (const nv of f.noValen) {
    for (const t of nv.textos) {
      const k = clau(t, f.prefixos, f.sufixos);
      // Dins d'una mateixa línia es pot repetir la clau (Júpiter, Jupiter): el missatge és el mateix.
      if (apunta(k, `«${nv.textos[0]}» de No valen`, t)) noValen.set(k, nv);
    }
  }
  f.index = { respostes, generiques, noValen };
}

// Respostes agrupades per nivell, de més rara a menys (per a la llista del final).
export function perNivells(f) {
  return [85, 60, 30, 10]
    .map((punts) => ({ punts, respostes: f.respostes.filter((r) => r.punts === punts) }))
    .filter((g) => g.respostes.length);
}
