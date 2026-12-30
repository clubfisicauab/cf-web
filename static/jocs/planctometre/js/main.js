// Planctometre: interfície. Les regles i les dades són als altres mòduls (sense DOM).
//
// D'on surten les preguntes:
// - a la carpeta del joc (codi font): dades/calendari.json i preguntes/*.md;
// - a la web publicada (<html data-font="publicada">): dies/index.json i un fitxer codificat per dia.
// Paràmetres per provar, només amb el codi font: ?prova, ?fitxes=a,b, ?data=AAAA-MM-DD,
// ?servidor=URL (servidor de resultats) i ?demo (gràfica amb jugadors inventats).
// A tot arreu: ?temps=40 i ?debug.

import { llegeixFitxa, perNivells } from './fitxa.js';
import { avalua } from './valida.js';
import { MAX_PUNTS, PUNTS_PER_ORDRE, FITES, FITES_ESPAI, formataMida, fitaPassada, banda, potencia } from './escala.js';
import { NIVELLS, TEMPS_PER_DEFECTE, etiquetaNivell, novaPartida, registra, puntsTotals, rondaActual, acabada } from './joc.js';
import { textResultat } from './comparteix.js';
import { avui, esData, sumaDies, numeroDelDia, segonsFinsDema, formataCompte, dataLlarga } from './calendari.js';
import { llegeixRegistre, desaRegistre, estadistiques, totalDe, FRANGES, frangeDe } from './registre.js';
import { descodifica } from './codifica.js';
import { dibuixaEscena, barraEscala, PUNTS_ESPAI } from './escena.js';
import { URL_SERVIDOR } from './config.js';
import { llengua, posaLlengua, triaLlengua, desaLlengua, tr, enunciatDe, fetDe, nomDe } from './llengua.js';
import { crearServidor, identificador, normalitza, agrega, percentil, densitat, percentatgeResposta, simulaJugadors } from './servidor.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const TEMPS = Math.max(5, Number(params.get('temps')) || TEMPS_PER_DEFECTE);
const movimentReduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esCodiFont = document.documentElement.dataset.font !== 'publicada';

// Si el navegador no deixa desar (mode privat d'alguns navegadors), es juga igual però no es recorda res.
const magatzem = (() => {
  try {
    localStorage.setItem('planckton.prova', '1');
    localStorage.removeItem('planckton.prova');
    return localStorage;
  } catch {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
  }
})();
posaLlengua(triaLlengua(params, magatzem));
let registre = llegeixRegistre(magatzem);
const desa = () => desaRegistre(magatzem, registre);

const servidor = crearServidor((esCodiFont && params.get('servidor')) || URL_SERVIDOR);
const demo = esCodiFont && params.has('demo');

let font = null; // { tipus: 'publicada' | 'codi', inici, dates, dies? }
let AVUI = avui();
let mode = 'dia'; // 'dia' · 'arxiu' · 'prova' · 'cap' (avui no hi ha partida)
let modeInicial = 'dia';
let fitxes = [];
let fitxesInicials = [];
let dataPartida = null;
let desada = null; // l'entrada del registre de la partida que es juga
let etiquetaProva = '(prova)';
let enviament = null;

let partida = null;
let senseRellotge = false;
let rellotge = null;
let tokenRonda = 0;
let resolta = false;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ambCursiva = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
// El regle va de l'univers observable (dalt) a la longitud de Planck (baix).
const REGLE_DALT = -540;
const pct = (p) => `${((p - REGLE_DALT) / (MAX_PUNTS - REGLE_DALT)) * 100}%`;
const alt = (dp) => `${(dp / (MAX_PUNTS - REGLE_DALT)) * 100}%`;
const decimal = (x) => x.toLocaleString(llengua(), { maximumFractionDigits: 2 });

// ---------- Fons ----------

const canvas = $('#fons');
const ctx = canvas.getContext('2d');
let puntsVisibles = PUNTS_ESPAI;
let animacio = null; // { des, fins, t0, durada, enAcabar }
let centreX = null;
let baixantSol = false; // la baixada d'abans de la primera pregunta: sense text a sobre del dibuix

// La mida es pren del llenç mateix: innerWidth pot enganyar al mòbil mentre es carrega la lletra del títol.
let amplada = innerWidth;
let alcada = innerHeight;
function mesuraCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  amplada = canvas.clientWidth || innerWidth;
  alcada = canvas.clientHeight || innerHeight;
  canvas.width = Math.round(amplada * dpr);
  canvas.height = Math.round(alcada * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  darrerP = null;
  calDibuixar = true;
}

const ampleRegle = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--regle-w')) || 0;

// On ha d'anar el centre del zoom: a la dreta de la columna de text si hi ha lloc.
function centreObjectiu() {
  const util = amplada - ampleRegle();
  if (amplada > 1080 && !baixantSol) return Math.max(util * 0.66, 680 + (util - 680) / 2);
  return util / 2;
}

const fitesRegle = []; // { el, punts }

// Els punts i la mida de la barra pugen i baixen amb el dibuix.
function posaProfunditat(p) {
  const q = Math.max(REGLE_DALT, Math.min(MAX_PUNTS, p));
  const aProp = (15 / (alcada - 118)) * (MAX_PUNTS - REGLE_DALT); // els noms a menys de 15 px els taparia el marcador
  $('#marcador').style.setProperty('--p', (q - REGLE_DALT) / (MAX_PUNTS - REGLE_DALT));
  for (const { el, punts } of fitesRegle) {
    el.classList.toggle('passada', q >= punts);
    el.classList.toggle('tapada', Math.abs(q - punts) < aProp);
  }
  $('#b-mida').textContent = formataMida(p);
  $('#b-punts').textContent = Math.max(0, Math.round(p));
}

// Velocitat constant, amb una arrencada i una frenada suaus que duren la fracció ARRENCADA del camí.
// És el mateix moviment que la baixada de la portada de la web: cada objecte es veu la mateixa estona.
const ARRENCADA = 0.3;
function cami(x) {
  const v = 1 / (1 - ARRENCADA);
  if (x < ARRENCADA) return (v * x * x) / (2 * ARRENCADA);
  if (x > 1 - ARRENCADA) return 1 - (v * (1 - x) ** 2) / (2 * ARRENCADA);
  return v * (x - ARRENCADA / 2);
}

const FOTOGRAMA_QUIET = 1000 / 30; // quan no es baixa, amb 30 imatges per segon n'hi ha prou
let darrerP = null;
let darrerDibuix = 0;
let calDibuixar = true;
function bucle(ara) {
  requestAnimationFrame(bucle);
  const objectiu = centreObjectiu();
  if (centreX === null || movimentReduit) centreX = objectiu;
  const seguit = animacio || Math.abs(objectiu - centreX) > 0.5;
  if (!seguit && !calDibuixar && (movimentReduit || ara - darrerDibuix < FOTOGRAMA_QUIET - 2)) return;
  calDibuixar = false;
  const dt = Math.min(100, ara - darrerDibuix);
  if (animacio) {
    const { des, fins, t0, durada } = animacio;
    const t = Math.max(0, Math.min(1, (ara - t0) / durada));
    puntsVisibles = des + (fins - des) * cami(t);
    if (t >= 1) {
      const fi = animacio.enAcabar;
      animacio = null;
      if (fi) fi();
    }
  }
  centreX += (objectiu - centreX) * (1 - Math.exp(-dt / 260));
  dibuixa(ara);
}

function dibuixa(ara) {
  darrerDibuix = ara;
  // Fins on poden arribar les etiquetes. Amb la pantalla estreta el text tapa el dibuix, i no se'n posa cap.
  const limit = amplada - ampleRegle() - 16;
  const baix = alcada - 92;
  const args = baixantSol ? [8, baix] : amplada > 1080 ? [Math.min(96, amplada * 0.06) + 624, baix] : [Infinity, -100];
  dibuixaEscena(ctx, amplada, alcada, puntsVisibles, movimentReduit ? 0 : ara / 1000, { x: centreX, y: alcada * 0.52 }, limit, ...args);
  if (puntsVisibles !== darrerP) {
    darrerP = puntsVisibles;
    posaProfunditat(puntsVisibles);
    const b = barraEscala(puntsVisibles, amplada, alcada);
    $('#barreta').style.width = `${b.px}px`;
    $('#barra-text').textContent = b.text;
  }
}

// Baixa (o puja) fins a «fins» punts. Torna una promesa que es resol en acabar.
// Prou a poc a poc perquè es vegi cada capa: 100 punts (cinc ordres de magnitud) són uns 5 segons.
function baixa(fins, durada) {
  if (animacio?.enAcabar) animacio.enAcabar();
  return new Promise((resol) => {
    const d = movimentReduit ? 0 : (durada ?? Math.min(5600, 1000 + Math.abs(fins - puntsVisibles) * 42));
    if (!d || fins === puntsVisibles) {
      animacio = null;
      puntsVisibles = fins;
      calDibuixar = true;
      resol();
      return;
    }
    animacio = { des: puntsVisibles, fins, t0: performance.now(), durada: d, enAcabar: resol };
  });
}

// Acaba l'animació de cop (per saltar-se la baixada inicial).
function saltaAnimacio() {
  if (!animacio) return;
  puntsVisibles = animacio.fins;
  calDibuixar = true;
  const fi = animacio.enAcabar;
  animacio = null;
  if (fi) fi();
}

// ---------- Regle d'escala ----------

function construeixRegle() {
  const pista = $('#regle-pista');
  const frag = document.createDocumentFragment();
  for (let p = REGLE_DALT; p <= MAX_PUNTS; p += PUNTS_PER_ORDRE) {
    const tic = document.createElement('span');
    tic.className = p === 0 ? 'tic major zero' : p % 100 === 0 ? 'tic major' : 'tic';
    tic.style.top = pct(p);
    frag.append(tic);
    if (p % 100 === 0) {
      const etq = document.createElement('span');
      etq.className = 'etq-major';
      etq.textContent = potencia(-p / PUNTS_PER_ORDRE);
      etq.style.top = pct(p);
      frag.append(etq);
    }
  }
  for (const fita of [...FITES_ESPAI, ...FITES.filter((f) => f.regle !== false)]) {
    const el = document.createElement('span');
    el.className = 'fita-regle';
    el.textContent = tr(fita.etiqueta);
    el.style.top = pct(fita.punts);
    fitesRegle.push({ el, punts: fita.punts });
    frag.append(el);
  }
  pista.append(frag);
  const desert = pista.querySelector('.desert');
  desert.style.top = pct(380);
  desert.style.height = alt(640 - 380);
  const espai = document.createElement('div');
  espai.className = 'espai';
  espai.style.height = pct(0);
  pista.append(espai);
}

// ---------- D'on surten les preguntes ----------

async function carregaFont() {
  if (!esCodiFont) {
    const r = await fetch('dies/index.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('no trobo dies/index.json');
    const idx = await r.json();
    return { tipus: 'publicada', inici: idx.inici, dates: [...idx.dates].sort() };
  }
  const r = await fetch('dades/calendari.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('no trobo dades/calendari.json');
  const cal = await r.json();
  return { tipus: 'codi', inici: cal.inici, dates: Object.keys(cal.dies).sort(), dies: cal.dies };
}

async function llegeixFitxaMd(id) {
  try {
    const r = await fetch(`preguntes/${encodeURIComponent(id)}.md`, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`no trobo preguntes/${id}.md`);
    const es = llengua() === 'es' ? await fetch(`preguntes/es/${encodeURIComponent(id)}.md`, { cache: 'no-cache' }) : null;
    return llegeixFitxa(await r.text(), id, es?.ok ? await es.text() : '');
  } catch (e) {
    return { id, errors: [e.message] };
  }
}

async function fitxesDelDia(d) {
  if (font.tipus === 'publicada') {
    const r = await fetch(`dies/${d}.txt`);
    if (!r.ok) throw new Error(`no trobo les preguntes del ${d}`);
    const dia = JSON.parse(descodifica(await r.text(), d));
    return dia.fitxes.map((f) => llegeixFitxa(f.text, f.id, f.es));
  }
  return Promise.all(font.dies[d].map(llegeixFitxaMd));
}

// Avisa dels errors de les fitxes i torna les que es poden jugar.
function jugables(llegides) {
  const ambErrors = llegides.filter((f) => f.errors.length);
  const caixa = $('#p-errors');
  if (ambErrors.length) {
    caixa.innerHTML = `<b>Hi ha coses a revisar a les fitxes:</b><ul>${ambErrors
      .flatMap((f) => f.errors.map((e) => `<li><b>${esc(f.id)}</b>: ${esc(e)}</li>`))
      .join('')}</ul>`;
    caixa.hidden = false;
    console.warn('Planctometre: errors a les fitxes', ambErrors);
  }
  return llegides.filter((f) => f.index && f.enunciat && f.diaria);
}

const diesPassats = () => (font ? font.dates.filter((d) => d < AVUI).reverse() : []);

function textPropera() {
  if (!font) return '';
  if (font.dates.includes(sumaDies(AVUI, 1))) return tr('La propera, d\'aquí a {temps}.', { temps: formataCompte(segonsFinsDema()) });
  const seguent = font.dates.find((d) => d > AVUI);
  return seguent ? tr('La propera serà el {dia}.', { dia: dataLlarga(seguent) }) : '';
}

// ---------- Portada i arxiu ----------

function amaga(...ids) {
  for (const id of ids) $(id).hidden = true;
}

function pintaPortada() {
  amaga('#ronda', '#resum', '#arxiu', '#b-ronda-c');
  document.body.classList.remove('en-resum');
  $('#portada').hidden = false;
  const boto = $('#p-comenca');
  const estat = $('#p-estat');
  const etqRellotge = $('#p-relax-etq');
  estat.hidden = true;
  etqRellotge.hidden = false;
  boto.disabled = !fitxes.length;

  if (mode === 'prova') {
    $('#p-dia').textContent = tr('Partida de prova');
    boto.textContent = fitxes.length ? tr('Comença la baixada') : tr('No hi ha cap pregunta jugable');
  } else if (mode === 'dia') {
    $('#p-dia').textContent = `#${numeroDelDia(font.inici, AVUI)} · ${dataLlarga(AVUI)}`;
    const p = registre.partides[AVUI];
    if (p && p.acabada) {
      boto.textContent = tr('Mira el resultat d\'avui');
      etqRellotge.hidden = true;
      estat.textContent = `${tr('Avui ja has baixat fins a {mida} ({punts} punts).', { mida: formataMida(totalDe(p)), punts: totalDe(p) })} ${textPropera()}`.trim();
      estat.hidden = false;
    } else if (p) {
      boto.textContent = tr('Continua la baixada');
      etqRellotge.hidden = true;
      estat.textContent = tr('Avui ja has respost {n} de les {total} preguntes. Pots continuar on ho havies deixat.', { n: p.punts.length, total: fitxes.length });
      estat.hidden = false;
    } else {
      boto.textContent = tr('Comença la baixada');
    }
  } else {
    $('#p-dia').textContent = dataLlarga(AVUI);
    boto.disabled = true;
    boto.textContent = tr('Avui no hi ha partida');
    etqRellotge.hidden = true;
    const passats = diesPassats().length ? tr('Mentrestant, pots jugar els dies passats.') : '';
    estat.textContent = `${tr('Avui no hi ha Planctometre.')} ${textPropera()} ${passats}`.replace(/\s+/g, ' ').trim();
    estat.hidden = false;
  }

  $('#p-arxiu').hidden = !diesPassats().length;
  const s = font ? estadistiques(registre, font.dates, AVUI) : { jugades: 0 };
  $('#p-stats').textContent = s.jugades ? tr('Ratxa {ratxa} · millor {millor} · mitjana {mitjana}', s) : '';
}

function pintaArxiu() {
  amaga('#portada', '#ronda', '#resum');
  $('#arxiu').hidden = false;
  $('#a-dies').innerHTML = diesPassats()
    .map((d) => {
      const p = registre.partides[d];
      const estat = p && p.acabada ? tr('{n} punts', { n: totalDe(p) }) : p ? tr('a mitges') : tr('per jugar');
      return `<li><button type="button" data-data="${esc(d)}"><span class="num">#${numeroDelDia(font.inici, d)}</span><span>${esc(dataLlarga(d))}</span><span class="estat${p && p.acabada ? ' fet' : ''}">${estat}</span></button></li>`;
    })
    .join('');
  window.scrollTo({ top: 0 });
  $('#a-torna').focus();
}

async function obreDiaArxiu(d) {
  try {
    fitxes = jugables(await fitxesDelDia(d));
  } catch (e) {
    console.error(e);
    return;
  }
  mode = 'arxiu';
  dataPartida = d;
  iniciaPartida();
}

function tornaAInici() {
  aturaRellotge();
  tokenRonda += 1;
  partida = null;
  mode = modeInicial;
  fitxes = fitxesInicials;
  dataPartida = mode === 'dia' ? AVUI : null;
  baixa(PUNTS_ESPAI, 2600);
  pintaPortada();
  window.scrollTo({ top: 0 });
  $('#p-comenca').focus();
}

// ---------- Partida ----------

function actualitzaBarra() {
  if (!partida) return;
  const n = partida.fitxes.length;
  const jugades = rondaActual(partida);
  $('#b-ronda').textContent = `${resolta ? jugades : Math.min(jugades + 1, n)}/${n}`;
}

function avis(text, tipus = '') {
  const el = $('#r-avis');
  el.textContent = text;
  el.className = `avis ${tipus}`.trim();
}

function sacseja() {
  const form = $('#r-form');
  form.classList.remove('sacseja');
  void form.offsetWidth;
  form.classList.add('sacseja');
}

function pintaRellotge(queda) {
  const q = Math.max(0, queda);
  $('#r-segons').textContent = `${Math.ceil(q)} s`;
  $('#r-pista').style.transform = `scaleX(${q / TEMPS})`;
  $('#r-rellotge').classList.toggle('urgent', q <= 5);
}

function aturaRellotge() {
  clearInterval(rellotge);
  rellotge = null;
}

function arrencaRellotge() {
  const inici = performance.now();
  rellotge = setInterval(() => {
    const queda = TEMPS - (performance.now() - inici) / 1000;
    pintaRellotge(queda);
    if (queda <= 0) resol(null, 'temps');
  }, 100);
}

const trobaResposta = (f, nom) => (nom == null || !f ? null : f.respostes.find((r) => r.nom === nom) ?? null);

// Comença (o reprèn) la partida de mode/dataPartida amb les fitxes carregades.
// Si ja estava acabada, en mostra el resum. Una pregunta deixada a mitges compta com a 0.
async function iniciaPartida() {
  if (!fitxes.length) return;
  partida = novaPartida(fitxes);
  let represa = false;
  if (mode === 'prova') {
    senseRellotge = $('#p-relax').checked;
    desada = null;
  } else {
    let d = registre.partides[dataPartida];
    if (!d) {
      d = {
        numero: numeroDelDia(font.inici, dataPartida),
        punts: [],
        respostes: [],
        acabada: false,
        enCurs: null,
        senseRellotge: $('#p-relax').checked,
        arxiu: dataPartida !== AVUI,
        jugadaEl: AVUI,
      };
      registre.partides[dataPartida] = d;
    }
    senseRellotge = d.senseRellotge;
    d.punts.slice(0, fitxes.length).forEach((pt, i) => {
      registra(partida, { fitxa: fitxes[i], resposta: trobaResposta(fitxes[i], d.respostes[i]), punts: pt });
    });
    if (d.enCurs !== null && d.enCurs === d.punts.length && !acabada(partida)) {
      registra(partida, { fitxa: fitxes[d.enCurs], resposta: null, punts: 0 });
      d.punts.push(0);
      d.respostes.push(null);
      represa = true;
    }
    d.enCurs = null;
    if (acabada(partida)) d.acabada = true;
    desada = d;
    desa();
    if (d.acabada) enviaSiCal();
  }
  amaga('#portada', '#arxiu', '#resum');
  const fins = puntsTotals(partida);
  if (acabada(partida)) {
    baixa(fins, 1800);
    mostraResum();
    return;
  }
  // La baixada des de l'espai fins on toca abans de la primera pregunta.
  $('#b-ronda-c').hidden = false;
  actualitzaBarra();
  const token = ++tokenRonda;
  const salta = (ev) => {
    if (ev.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta'].includes(ev.key)) return;
    saltaAnimacio();
  };
  $('#salta').hidden = false;
  baixantSol = true;
  document.body.classList.add('baixant');
  document.addEventListener('keydown', salta);
  document.addEventListener('pointerdown', salta);
  await baixa(fins, 9000 + fins * 20);
  document.removeEventListener('keydown', salta);
  document.removeEventListener('pointerdown', salta);
  baixantSol = false;
  document.body.classList.remove('baixant');
  $('#salta').hidden = true;
  if (token !== tokenRonda) return;
  $('#ronda').hidden = false;
  comencaRonda();
  if (represa) avis(tr('La pregunta que havies deixat a mitges compta com a 0.'), 'alerta');
}

function comencaRonda() {
  const i = rondaActual(partida);
  const f = partida.fitxes[i];
  tokenRonda += 1;
  resolta = false;
  if (desada) {
    desada.enCurs = i;
    desa();
  }
  $('#r-num').textContent = tr('Pregunta {i} de {n}', { i: i + 1, n: partida.fitxes.length });
  $('#r-enunciat').textContent = enunciatDe(f);
  $('#r-form').hidden = false;
  $('.ronda-peu').hidden = false;
  $('#r-revelacio').hidden = true;
  $('#r-rellotge').hidden = senseRellotge;
  const input = $('#r-input');
  input.value = '';
  input.disabled = false;
  avis('');
  pintaRellotge(TEMPS);
  actualitzaBarra();
  const ronda = $('#ronda');
  ronda.classList.remove('entra');
  void ronda.offsetWidth;
  ronda.classList.add('entra');
  window.scrollTo({ top: 0 });
  input.focus();
  if (!senseRellotge) {
    const token = tokenRonda;
    setTimeout(() => {
      if (token === tokenRonda && !resolta) arrencaRellotge();
    }, 700);
  }
}

function envia(ev) {
  ev.preventDefault();
  if (resolta || !partida) return;
  const input = $('#r-input');
  const text = input.value.trim();
  if (!text) return;
  const f = partida.fitxes[rondaActual(partida)];
  const r = avalua(f, text);
  if (r.tipus === 'encert') {
    resol(r.resposta);
    return;
  }
  if (r.tipus === 'suggeriment') {
    input.value = nomDe(r.resposta);
    avis(tr('Vols dir «{nom}»? Torna a enviar per confirmar-ho o corregeix-ho.', { nom: nomDe(r.resposta) }), 'suggeriment');
    input.focus();
    return;
  }
  sacseja();
  if (r.tipus === 'novalen') avis((llengua() === 'es' && r.es) || r.missatge, 'alerta');
  else if (r.tipus === 'generica') avis(tr('Massa general. Quin, concretament?'), 'alerta');
  else avis(tr('«{text}» no és a la llista. Prova\'n una altra.', { text }), 'alerta');
  input.select();
}

function resol(resposta, motiu = '') {
  if (resolta || !partida) return;
  resolta = true;
  aturaRellotge();
  const abans = puntsTotals(partida);
  const punts = resposta ? resposta.punts : 0;
  registra(partida, { fitxa: partida.fitxes[rondaActual(partida)], resposta, punts });
  const despres = abans + punts;
  if (desada) {
    desada.punts.push(punts);
    desada.respostes.push(resposta ? resposta.nom : null);
    desada.enCurs = null;
    if (acabada(partida)) desada.acabada = true;
    desa();
    if (desada.acabada) enviaSiCal();
  }

  $('#r-input').disabled = true;
  $('#r-form').hidden = true;
  $('.ronda-peu').hidden = true;
  const n = NIVELLS[punts];
  const rv = $('#r-revelacio');
  rv.style.setProperty('--c', `var(--n${punts})`);
  $('#rv-nivell').textContent = tr(n.nom);
  $('#rv-sigma').textContent = n.sigma;
  $('#rv-dita').textContent = resposta ? `«${nomDe(resposta)}»` : (motiu === 'temps' ? tr('S\'ha acabat el temps.') : tr('Has passat.'));
  $('#rv-guany').textContent = punts
    ? tr('+{punts} punts · baixes {ordres} ordres de magnitud', { punts, ordres: decimal(punts / PUNTS_PER_ORDRE) })
    : tr('0 punts · et quedes on eres');
  $('#rv-frase').textContent = tr(n.frase);
  const fitaNova = fitaPassada(despres);
  const novaFita = fitaNova && fitaNova !== fitaPassada(abans);
  $('#rv-fita').textContent = `${novaFita ? `${tr(fitaNova.frase)} ` : ''}${tr('Ara ets a {mida}.', { mida: formataMida(despres).replaceAll(' ', '\u00a0') })}`;
  $('#rv-seguent').textContent = acabada(partida) ? tr('Mira el resultat') : tr('Baixa');
  rv.hidden = false;
  $('#rv-seguent').focus();
  actualitzaBarra();
  baixa(despres);
}

function seguent() {
  if (acabada(partida)) mostraResum();
  else comencaRonda();
}

// ---------- Resultats de tothom ----------

function enviaSiCal() {
  if (!servidor || !desada || desada.arxiu || desada.enviada || mode !== 'dia') return;
  const resultat = {
    data: dataPartida,
    id: identificador(magatzem),
    punts: desada.punts,
    respostes: desada.respostes,
    senseRellotge: desada.senseRellotge,
  };
  const d = desada;
  enviament = servidor.envia(resultat)
    .then(() => {
      d.enviada = true;
      desa();
    })
    .catch((e) => console.warn('Planctometre: no s\'ha pogut enviar el resultat', e));
}

async function estadistiquesDelDia() {
  if (mode === 'prova') return null;
  if (demo) {
    const meu = { data: dataPartida, id: 'jo-mateix', punts: partida.jugades.map((j) => j.punts), respostes: partida.jugades.map((j) => j.resposta?.nom ?? null) };
    return normalitza(agrega(dataPartida, [...simulaJugadors(140, partida.fitxes, dataPartida), meu]));
  }
  if (!servidor) return null;
  try {
    await enviament;
    return await servidor.estadistiques(dataPartida);
  } catch (e) {
    console.warn('Planctometre: no s\'han pogut llegir els resultats de tothom', e);
    return null;
  }
}

// Gràfica dels jugadors del dia: la corba de punts, plena fins on has arribat tu i clara a partir d'aquí.
function svgDistribucio(estad, total) {
  const W = 600;
  const H = 200;
  const m = { e: 2, d: 2, a: 20, b: 32 };
  const x = (v) => m.e + (v / MAX_PUNTS) * (W - m.e - m.d);
  const y = (u) => H - m.b - u * (H - m.a - m.b);
  const corba = densitat(estad);
  const contorn = corba.map((p, i) => `${i ? 'L' : 'M'}${x(p.x).toFixed(1)} ${y(p.y).toFixed(1)}`).join(' ');
  const area = `${contorn} L${x(MAX_PUNTS)} ${y(0)} L${x(0)} ${y(0)} Z`;
  const t = Math.min(MAX_PUNTS, total);
  const alcada = corba.reduce((millor, p) => (Math.abs(p.x - t) < Math.abs(millor.x - t) ? p : millor), corba[0]).y;
  const xt = x(t);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr('Corba de punts dels jugadors, amb la teva posició')}">
    <defs>
      <clipPath id="dist-sota"><rect x="0" y="0" width="${xt}" height="${H}"/></clipPath>
      <clipPath id="dist-sobre"><rect x="${xt}" y="0" width="${W - xt}" height="${H}"/></clipPath>
    </defs>
    <path d="${area}" fill="rgba(241,236,223,0.24)" clip-path="url(#dist-sobre)"/>
    <path d="${area}" fill="var(--tinta)" clip-path="url(#dist-sota)"/>
    <line x1="${x(0)}" x2="${x(MAX_PUNTS)}" y1="${y(0)}" y2="${y(0)}" stroke="var(--tinta)" stroke-width="2"/>
    <line x1="${xt}" x2="${xt}" y1="${Math.max(2, y(alcada) - 18)}" y2="${y(0)}" stroke="var(--groc)" stroke-width="4"/>
    <text x="${x(0)}" y="${H - 6}" fill="var(--tinta)" font-size="15" font-weight="600">0</text>
    <text x="${x(MAX_PUNTS)}" y="${H - 6}" fill="var(--tinta)" font-size="15" font-weight="600" text-anchor="end">700</text>
  </svg>`;
}

// Gràfica de tiges: els punts de cada pregunta, amb les línies dels nivells.
// Cada tija porta els punts escrits a sobre, perquè no calgui distingir els colors (daltonisme).
function svgRondes(jugades) {
  const W = 600;
  const H = 200;
  const m = { e: 34, d: 8, a: 22, b: 26 };
  const n = jugades.length;
  const x = (i) => m.e + ((i + 0.5) / n) * (W - m.e - m.d);
  const y = (v) => H - m.b - (v / 100) * (H - m.a - m.b);
  const guies = [[10, '1σ'], [30, '2σ'], [60, '3σ'], [85, '4σ'], [100, '5σ']]
    .map(([v, s]) => `<line x1="${m.e}" x2="${W - m.d}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linia)"/><text x="${m.e - 8}" y="${y(v) + 4}" fill="var(--suau)" font-size="11" text-anchor="end">${s}</text>`)
    .join('');
  const tiges = jugades
    .map((j, i) => `<g class="tija" style="--i:${i}"><rect class="pal" x="${x(i) - 1.5}" y="${y(j.punts)}" width="3" height="${y(0) - y(j.punts)}" fill="var(--n${j.punts})"/>`
      + `<g class="cap"><rect x="${x(i) - 5}" y="${y(j.punts) - 5}" width="10" height="10" fill="var(--n${j.punts})"/>`
      + `<text x="${x(i)}" y="${y(j.punts) - 10}" fill="var(--tinta)" font-size="12" font-weight="600" text-anchor="middle">${j.punts}</text></g></g>`
      + `<text x="${x(i)}" y="${H - 6}" fill="var(--suau)" font-size="11" text-anchor="middle">${i + 1}</text>`)
    .join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr('Punts de cada pregunta')}">
    ${guies}
    <line x1="${m.e}" x2="${W - m.d}" y1="${y(0)}" y2="${y(0)}" stroke="var(--linia-forta)"/>
    ${tiges}
  </svg>`;
}

async function mostraDistribucio() {
  const caixa = $('#s-distribucio');
  caixa.hidden = true;
  const estad = await estadistiquesDelDia();
  if (!estad || !partida) return;
  const total = puntsTotals(partida);
  const pc = percentil(estad, total);
  const esAvui = dataPartida === AVUI;
  const titol = `<h3 class="titol-grafica">${esAvui ? tr('Els jugadors d\'avui') : tr('Els jugadors d\'aquell dia')}</h3>`;
  const valors = { pc: `<b>${Math.round(pc * 100)} %</b>`, n: estad.jugadors };
  if (estad.jugadors < 3) {
    caixa.innerHTML = `${titol}<p class="lectura">${tr('Encara hi ha jugat molt poca gent ({n}).', { n: estad.jugadors })}</p>`;
  } else {
    caixa.innerHTML = `${titol}${svgDistribucio(estad, total)}
      <p class="lectura">${esAvui ? tr('Has baixat més avall que el {pc} dels {n} jugadors d\'avui.', valors) : tr('Has baixat més avall que el {pc} dels {n} jugadors d\'aquell dia.', valors)}</p>
      ${demo ? `<p class="nota">${tr('Els altres jugadors són inventats (mode de demostració).')}</p>` : ''}`;
  }
  caixa.hidden = false;
  $('#s-rondes').innerHTML = partida.jugades.map((j, i) => htmlRonda(j, i, estad)).join('');
}

// ---------- Resum ----------

function etiquetaPartida() {
  let e = mode === 'prova' ? tr(etiquetaProva) : `#${desada.numero}${desada.arxiu ? ` ${tr('(arxiu)')}` : ''}`;
  if (senseRellotge) e += `, ${tr('sense rellotge')}`;
  return e;
}

function htmlRonda(j, i, estad = null) {
  const f = j.fitxa;
  const marca = (r) => (j.resposta === r ? `<mark>${esc(nomDe(r))}</mark>` : esc(nomDe(r)));
  const quants = estad && j.resposta ? percentatgeResposta(estad, i, j.resposta.nom) : null;
  const teva = j.resposta
    ? `${tr('Has dit «{nom}»', { nom: esc(nomDe(j.resposta)) })}${quants !== null ? ` · ${tr('ho ha dit el {pc} % de la gent', { pc: quants })}` : ''}`
    : tr('Sense resposta');
  const grups = perNivells(f)
    .map((g) => `<div class="grup n${g.punts}"><h4>${esc(etiquetaNivell(g.punts))} · ${g.punts}</h4><p>${g.respostes.map(marca).join(' · ')}</p></div>`)
    .join('');
  return `<details class="n${j.punts}">
    <summary><span class="num">${i + 1}</span><span class="cos"><span class="enun">${esc(enunciatDe(f))}</span><span class="teva">${teva}</span></span><span class="pts">${j.punts}</span></summary>
    <div class="detall">
      <div class="diaria"><p class="etq">${tr('La resposta del dia')} · 100</p><p class="nom">${marca(f.diaria)}</p><p class="fet">${ambCursiva(fetDe(f))}</p></div>
      ${grups}
    </div>
  </details>`;
}

function htmlStats(s, frangeTeva) {
  const max = Math.max(1, ...s.histograma);
  const xifres = [[tr('Partides'), s.jugades], [tr('Ratxa'), s.ratxa], [tr('Millor ratxa'), s.millorRatxa], [tr('Mitjana'), s.mitjana], [tr('Millor'), s.millor]]
    .map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`)
    .join('');
  const files = FRANGES
    .map((nom, i) => `<div class="fila${i === frangeTeva ? ' teva' : ''}"><span>${nom}</span><span class="barra-h" style="--w:${(s.histograma[i] / max) * 100}%"></span><span>${s.histograma[i]}</span></div>`)
    .join('');
  return `<h3 class="seccio-titol">${tr('Les teves partides')}</h3>
    <dl class="xifres">${xifres}</dl>
    <div class="histograma">${files}</div>
    <p class="nota">${tr('Només compten les partides jugades el seu dia. Es guarden en aquest navegador.')}</p>`;
}

function mostraResum() {
  document.body.classList.add('en-resum');
  amaga('#ronda', '#b-ronda-c');
  $('#resum').hidden = false;
  const punts = partida.jugades.map((j) => j.punts);
  const total = puntsTotals(partida);
  if (mode === 'prova') $('#s-eyebrow').textContent = `${tr('Partida de prova')}${senseRellotge ? ` · ${tr('sense rellotge')}` : ''}`;
  else $('#s-eyebrow').textContent = `Planctometre #${desada.numero} · ${dataLlarga(dataPartida)}${desada.arxiu ? ` · ${tr('arxiu')}` : ''}`;
  $('#s-mida').textContent = formataMida(total);
  $('#s-banda').textContent = tr(banda(total).titol);
  $('#s-total').textContent = total;
  $('#s-grafic').innerHTML = svgRondes(partida.jugades);
  $('#s-text').textContent = textResultat({ etiqueta: etiquetaPartida(), punts });
  $('#s-copia').textContent = tr('Copia el resultat');
  $('#s-torna').textContent = mode === 'prova' ? tr('Torna a jugar') : tr('Torna a l\'inici');
  $('#s-arxiu').hidden = mode === 'prova' || !diesPassats().length;

  const propera = mode === 'dia' ? textPropera() : '';
  $('#s-propera').textContent = propera;
  $('#s-propera').hidden = !propera;

  const caixaStats = $('#s-stats');
  if (mode === 'prova') {
    caixaStats.hidden = true;
  } else {
    const s = estadistiques(registre, font.dates, AVUI);
    caixaStats.innerHTML = htmlStats(s, desada.arxiu ? -1 : frangeDe(total));
    caixaStats.hidden = false;
  }
  $('#s-rondes').innerHTML = partida.jugades.map((j, i) => htmlRonda(j, i)).join('');
  mostraDistribucio();
  window.scrollTo({ top: 0 });
  $('#s-copia').focus();
}

async function copia() {
  const text = $('#s-text').textContent;
  const boto = $('#s-copia');
  try {
    await navigator.clipboard.writeText(text);
    boto.textContent = tr('Copiat');
  } catch {
    // Sense permís per copiar: ensenyem el text i el deixem seleccionat.
    $('#s-text').hidden = false;
    const sel = getSelection();
    const rang = document.createRange();
    rang.selectNodeContents($('#s-text'));
    sel.removeAllRanges();
    sel.addRange(rang);
    boto.textContent = tr('Selecciona-ho i copia-ho');
  }
}

// ---------- Inici ----------

async function inicia() {
  font = await carregaFont();
  if (esCodiFont && esData(params.get('data'))) AVUI = params.get('data');

  if (esCodiFont && (params.has('fitxes') || params.has('prova'))) {
    mode = 'prova';
    let ids;
    if (params.get('fitxes')) {
      ids = params.get('fitxes').split(',').map((s) => s.trim()).filter(Boolean);
      etiquetaProva = '(proves)';
    } else {
      ids = (await (await fetch('dades/partida-prova.json', { cache: 'no-cache' })).json()).preguntes;
    }
    fitxes = jugables(await Promise.all(ids.map(llegeixFitxaMd)));
  } else if (font.dates.includes(AVUI)) {
    mode = 'dia';
    dataPartida = AVUI;
    fitxes = jugables(await fitxesDelDia(AVUI));
  } else {
    mode = 'cap';
    fitxes = [];
  }
  modeInicial = mode;
  fitxesInicials = fitxes;
  pintaPortada();
}

// Els textos fixos de la pàgina: es busquen al diccionari tal com estan escrits a index.html.
function tradueixPagina() {
  if (llengua() === 'ca') return;
  document.documentElement.lang = llengua();
  const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (textos.nextNode()) {
    const node = textos.currentNode;
    const net = node.data.trim();
    if (net) node.data = node.data.replace(net, () => tr(net));
  }
  for (const atribut of ['placeholder', 'aria-label']) {
    for (const el of document.querySelectorAll(`[${atribut}]`)) el.setAttribute(atribut, tr(el.getAttribute(atribut)));
  }
  const descripcio = $('meta[name="description"]');
  descripcio.content = tr(descripcio.content);
}

// Canviar de llengua torna a carregar la pàgina; per això el botó només és a la portada, on no hi ha cap pregunta a mitges.
function construeixBotoLlengua() {
  for (const b of document.querySelectorAll('#p-llengua button')) {
    b.setAttribute('aria-pressed', String(b.lang === llengua()));
    b.addEventListener('click', () => {
      if (b.lang === llengua()) return;
      desaLlengua(magatzem, b.lang);
      const adreca = new URL(location.href);
      adreca.searchParams.delete('lang');
      if (magatzem !== window.localStorage) adreca.searchParams.set('lang', b.lang);
      if (adreca.href === location.href) location.reload();
      else location.replace(adreca);
    });
  }
}

tradueixPagina();
construeixBotoLlengua();
$('#p-temps').textContent = TEMPS;
$('#p-comenca').addEventListener('click', iniciaPartida);
$('#p-arxiu').addEventListener('click', pintaArxiu);
$('#a-torna').addEventListener('click', tornaAInici);
$('#a-dies').addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-data]');
  if (b) obreDiaArxiu(b.dataset.data);
});
$('#r-form').addEventListener('submit', envia);
$('#r-passa').addEventListener('click', () => resol(null, 'passa'));
$('#rv-seguent').addEventListener('click', seguent);
$('#s-copia').addEventListener('click', copia);
$('#s-torna').addEventListener('click', tornaAInici);
$('#s-arxiu').addEventListener('click', () => {
  tornaAInici();
  pintaArxiu();
});
// En canviar la mida el llenç queda en blanc: es torna a dibuixar de seguida, perquè no faci pampallugues.
new ResizeObserver(() => {
  mesuraCanvas();
  centreX ??= centreObjectiu();
  dibuixa(performance.now());
}).observe(canvas);

construeixRegle();
mesuraCanvas();
requestAnimationFrame(bucle);
document.fonts?.ready.then(() => { calDibuixar = true; }); // les etiquetes, amb la lletra bona
inicia().catch((e) => {
  console.error(e);
  const boto = $('#p-comenca');
  boto.disabled = true;
  boto.textContent = tr('No s\'han pogut carregar les preguntes');
  const caixa = $('#p-errors');
  caixa.innerHTML = `<b>No s'han pogut carregar les preguntes</b> (${esc(e.message)}). El joc s'ha d'obrir des d'un servidor, no amb doble clic. Ho explica el README.`;
  caixa.hidden = false;
});

if (params.has('debug')) {
  window.planctometre = {
    get partida() { return partida; },
    get fitxes() { return fitxes; },
    get registre() { return registre; },
    oblida() { registre = { versio: 1, partides: {} }; desa(); },
    baixa,
  };
}
