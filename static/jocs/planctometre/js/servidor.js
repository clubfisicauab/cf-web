// Planctometre: resultats de tothom, per a la gràfica del final i el «ho ha dit el X %».
// Opcional: sense servidor configurat (js/config.js), el joc va igual.
//
// El servidor (servidor/apps-script.gs, o tools/servidor-prova.mjs en local) rep un resultat per
// jugador i dia, i retorna: { data, jugadors, totals: { "350": 4, … }, respostes: [ { nom: vegades }, … ×7 ] }.

export const PUNTS_VALIDS = [0, 10, 15, 30, 60, 85, 100];
const ES_DATA = /^\d{4}-\d{2}-\d{2}$/;
const ES_ID = /^[A-Za-z0-9-]{8,40}$/;

// Un identificador aleatori per navegador, perquè el servidor no compti dues vegades la mateixa partida.
// No diu res de qui juga.
export function identificador(magatzem) {
  // Ve del primer nom del joc (Planckton). Si canviés, cada jugador comptaria com un de nou.
  const CLAU = 'planckton.id';
  let id = null;
  try {
    id = magatzem.getItem(CLAU);
  } catch {
    // sense magatzem: un identificador nou cada vegada
  }
  if (!id || !ES_ID.test(id)) {
    id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    try {
      magatzem.setItem(CLAU, id);
    } catch {
      // no es pot desar
    }
  }
  return id;
}

export function resultatValid(r) {
  return Boolean(r)
    && ES_DATA.test(r.data ?? '')
    && ES_ID.test(r.id ?? '')
    && Array.isArray(r.punts) && r.punts.length === 7 && r.punts.every((p) => PUNTS_VALIDS.includes(p))
    && (r.respostes === undefined || (Array.isArray(r.respostes) && r.respostes.length <= 7));
}

export function crearServidor(url) {
  if (!url) return null;
  const amb = (params) => `${url}${url.includes('?') ? '&' : '?'}${params}`;
  return {
    async envia(resultat) {
      // text/plain perquè el navegador no faci una consulta prèvia (CORS) que Apps Script no sap respondre.
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(resultat) });
      if (!r.ok) throw new Error(`el servidor ha respost ${r.status}`);
      return r.json();
    },
    async estadistiques(data) {
      const r = await fetch(amb(`data=${encodeURIComponent(data)}`), { cache: 'no-cache' });
      if (!r.ok) throw new Error(`el servidor ha respost ${r.status}`);
      return normalitza(await r.json());
    },
  };
}

// Totes les funcions de sota són pures.

export function normalitza(d) {
  const totals = new Map();
  for (const [t, n] of Object.entries(d?.totals ?? {})) {
    if (Number.isFinite(Number(t)) && n > 0) totals.set(Number(t), Number(n));
  }
  const respostes = Array.from({ length: 7 }, (_, i) => new Map(Object.entries(d?.respostes?.[i] ?? {}).map(([k, v]) => [k, Number(v)])));
  const jugadors = Number(d?.jugadors) || [...totals.values()].reduce((a, b) => a + b, 0);
  return { jugadors, totals, respostes };
}

// Agrega una llista de resultats com ho fa el servidor.
export function agrega(data, resultats) {
  const totals = {};
  const respostes = Array.from({ length: 7 }, () => ({}));
  let jugadors = 0;
  for (const r of resultats) {
    if (r.data !== data) continue;
    jugadors += 1;
    const t = r.punts.reduce((a, b) => a + b, 0);
    totals[t] = (totals[t] ?? 0) + 1;
    (r.respostes ?? []).forEach((nom, i) => {
      if (nom && i < 7) respostes[i][nom] = (respostes[i][nom] ?? 0) + 1;
    });
  }
  return { data, jugadors, totals, respostes };
}

// Fracció de jugadors que han fet menys punts (els empats compten mig). Null si no hi ha ningú.
export function percentil(estad, total) {
  if (!estad?.jugadors) return null;
  let menys = 0;
  let iguals = 0;
  for (const [t, n] of estad.totals) {
    if (t < total) menys += n;
    else if (t === total) iguals += n;
  }
  return (menys + iguals / 2) / estad.jugadors;
}

// Corba de densitat suavitzada (nucli gaussià), normalitzada a màxim 1.
export function densitat(estad, { min = 0, max = 700, pas = 5, amplada = 22 } = {}) {
  const punts = [];
  for (let x = min; x <= max; x += pas) {
    let y = 0;
    for (const [t, n] of estad.totals) y += n * Math.exp(-((x - t) ** 2) / (2 * amplada ** 2));
    punts.push({ x, y });
  }
  const maxim = Math.max(...punts.map((p) => p.y), 1e-12);
  return punts.map((p) => ({ x: p.x, y: p.y / maxim }));
}

export function percentatgeResposta(estad, ronda, nom) {
  if (!estad?.jugadors || !nom) return null;
  return Math.round((100 * (estad.respostes[ronda]?.get(nom) ?? 0)) / estad.jugadors);
}

// Jugadors inventats, per provar la gràfica sense servidor (?demo) i per a tools/servidor-prova.mjs.
// Cada resposta surt amb una probabilitat que depèn del seu nivell.
const PES_NIVELL = { 0: 0.06, 10: 0.42, 30: 0.27, 60: 0.15, 85: 0.07, 100: 0.03 };

function generador(llavor) {
  let h = 2166136261;
  for (const c of String(llavor)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulaJugadors(n, fitxes, data) {
  const aleatori = generador(`${data}:${n}`);
  const tria = (llista) => llista[Math.floor(aleatori() * llista.length)];
  const resultats = [];
  for (let k = 0; k < n; k++) {
    const habilitat = 0.6 + aleatori() * 0.8; // uns jugadors en saben més que d'altres
    const punts = [];
    const respostes = [];
    for (const f of fitxes) {
      let x = aleatori() * Object.values(PES_NIVELL).reduce((a, b) => a + b, 0);
      let nivell = 0;
      for (const [p, pes] of Object.entries(PES_NIVELL)) {
        const ajust = Number(p) >= 60 ? pes * habilitat : pes;
        if (x < ajust) { nivell = Number(p); break; }
        x -= ajust;
      }
      const candidates = f.respostes.filter((r) => r.punts === nivell);
      const r = nivell && candidates.length ? tria(candidates) : null;
      punts.push(r ? r.punts : 0);
      respostes.push(r ? r.nom : null);
    }
    resultats.push({ data, id: `simulat-${data}-${k}`, punts, respostes });
  }
  return resultats;
}
