// Planctometre: el fons. Un viatge d'escales com a «Powers of Ten», amb dibuixos de línia.
// Cada capa és un objecte d'una mida coneguda. Es dibuixa al centre de la pantalla a la mida que li
// toca segons la profunditat, i apareix i desapareix per transparència: quan una capa omple la
// pantalla, la següent ja és visible a dins seu.
//
// Profunditat p (punts): a p = 0 la pantalla fa uns 5,5 m d'amplada; cada 20 punts, 10 vegades menys.
// La portada és a PUNTS_ESPAI, amb la Terra sencera.

import { PUNTS_PER_ORDRE, superindex } from './escala.js';
import { tr } from './llengua.js';

export const PUNTS_ESPAI = -529;
const VISTA = 5.5;

const TINTA = '241,236,223';
const GROC = '234,179,8';
const BLAU = '95,139,204';

export const midaVista = (p) => VISTA * 10 ** (-p / PUNTS_PER_ORDRE);

// ---------- Longituds amb prefixos del SI ----------

const PREFIXOS = [
  [1e3, 'km'], [1, 'm'], [1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm'], [1e-12, 'pm'],
  [1e-15, 'fm'], [1e-18, 'am'], [1e-21, 'zm'], [1e-24, 'ym'], [1e-27, 'rm'], [1e-30, 'qm'],
];

function arrodoneix(x) {
  if (x >= 100) {
    const pas = 10 ** (Math.floor(Math.log10(x)) - 2); // tres xifres significatives
    return String(Math.round(x / pas) * pas).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }
  if (x >= 10) return String(Math.round(x));
  return String(Math.round(x * 10) / 10).replace('.', ',');
}

const ANY_LLUM = 9.461e15;
const UA = 1.496e11;

// 7,5 × 10⁻⁶ → «7,5 µm». A l'espai, UA i anys llum. Per sota dels quectòmetres, potències de 10.
export function formataLongitud(m) {
  if (m >= 0.05 * ANY_LLUM) {
    const a = m / ANY_LLUM;
    if (a >= 1e9) return tr('{n} mil milions d\'anys llum', { n: arrodoneix(a / 1e9) });
    if (a >= 1e6) return tr('{n} milions d\'anys llum', { n: arrodoneix(a / 1e6) });
    return a < 1.5 ? tr('{n} any llum', { n: arrodoneix(a) }) : tr('{n} anys llum', { n: arrodoneix(a) });
  }
  if (m >= 1e11) return `${arrodoneix(m / UA)} UA`;
  for (const [f, u] of PREFIXOS) {
    if (m >= f * 0.999) return `${arrodoneix(m / f)} ${u}`;
  }
  const e = Math.floor(Math.log10(m));
  const x = Math.round(m / 10 ** e);
  return x === 1 ? `10${superindex(e)} m` : `${x} × 10${superindex(e)} m`;
}

// Amplada de referència: la que correspon a midaVista(p).
export const ampladaReferencia = (w, h) => Math.min(w, h * 1.1);

// Barra d'escala: la longitud rodona (1, 2 o 5 × 10ⁿ) que fa entre 70 i 175 píxels.
export function barraEscala(p, w, h) {
  const mPerPx = midaVista(p) / ampladaReferencia(w, h);
  const objectiu = mPerPx * 120;
  const e = Math.floor(Math.log10(objectiu));
  let millor = 10 ** e;
  for (const k of [1, 2, 5]) if (k * 10 ** e <= objectiu * 1.45) millor = k * 10 ** e;
  return { px: millor / mPerPx, text: formataLongitud(millor) };
}

// ---------- Utilitats de dibuix ----------

function generador(llavor) {
  let h = llavor >>> 0;
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const suau = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function cercle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
}

function oval(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

// ---------- Les capes, de la més gran a la més petita ----------
// mida: metres; dibuixa(ctx, P, t): P és la mida en píxels, centrat a (0, 0).

const ESTRELLES = (() => {
  const a = generador(7);
  return Array.from({ length: 170 }, () => ({ x: a(), y: a(), r: a() < 0.1 ? 1.4 : 0.8, fase: a() * 6.28 }));
})();

const BLOCS_CAMPUS = (() => {
  const a = generador(11);
  const blocs = [];
  for (let i = -4; i <= 4; i++) {
    for (let j = -3; j <= 3; j++) {
      if (a() < 0.35) continue;
      blocs.push({ x: i / 9 + (a() - 0.5) * 0.03, y: j / 7 + (a() - 0.5) * 0.03, w: 0.05 + a() * 0.06, h: 0.04 + a() * 0.07 });
    }
  }
  return blocs;
})();

const NUVOL_ELECTRO = (() => {
  const a = generador(23);
  return Array.from({ length: 520 }, () => {
    // densitat de l'orbital 1s: r amb distribució r² e^(−2r)
    let r;
    do { r = a() * 4; } while (a() > r * r * Math.exp(-2 * r) / 0.55);
    return { r, th: a() * Math.PI * 2 };
  });
})();

const NUCLEONS = (() => {
  const a = generador(5);
  const n = [];
  const pas = 0.105;
  for (let x = -0.5; x <= 0.5; x += pas) {
    for (let y = -0.5; y <= 0.5; y += pas * 0.87) {
      const xx = x + ((Math.round(y / (pas * 0.87)) % 2) ? pas / 2 : 0);
      if (xx * xx + y * y < 0.2) n.push({ x: xx, y, p: a() < 0.39 });
    }
  }
  return n;
})();

const ESCUMA = (() => {
  const a = generador(31);
  return Array.from({ length: 70 }, () => ({ x: a() - 0.5, y: a() - 0.5, r: 0.02 + a() * 0.09, v: 0.6 + a() * 1.8, f: a() * 6.28 }));
})();

const XARXA = (() => {
  const a = generador(61);
  const nodes = Array.from({ length: 90 }, () => {
    const r = Math.sqrt(a());
    const th = a() * Math.PI * 2;
    return { x: r * Math.cos(th), y: r * Math.sin(th), m: 0.8 + a() * 2 };
  });
  const arestes = [];
  nodes.forEach((n, i) => {
    const d = nodes.map((o, j) => [j, (o.x - n.x) ** 2 + (o.y - n.y) ** 2]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]);
    for (const [j] of d.slice(0, 2)) arestes.push([i, j]);
  });
  return { nodes, arestes };
})();

const PUNTS_ALEATORIS = (llavor, n) => {
  const a = generador(llavor);
  return Array.from({ length: n }, () => ({ x: a() * 2 - 1, y: a() * 2 - 1, r: a() }));
};
const ESTRELLES_VEINES = PUNTS_ALEATORIS(71, 80);
const COMETES = PUNTS_ALEATORIS(73, 400);
const FLUX = PUNTS_ALEATORIS(79, 46);
const NANES = PUNTS_ALEATORIS(83, 24);

// El Sol, marcat en groc al centre de la pantalla (on som).
function soc(ctx, mida = 3) {
  ctx.fillStyle = `rgba(${GROC},1)`;
  ctx.fillRect(-mida, -mida, mida * 2, mida * 2);
}

function galaxia(ctx, x, y, R, inclinacio, gir, braços = 2, alfa = 0.6) {
  ctx.strokeStyle = `rgba(${TINTA},${alfa})`;
  ctx.lineWidth = 1;
  oval(ctx, x, y, R * 0.18, R * 0.18 * inclinacio, gir);
  ctx.stroke();
  for (let b = 0; b < braços; b++) {
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const th = (i / 60) * Math.PI * 1.6 + (b * 2 * Math.PI) / braços;
      const r = R * 0.15 * Math.exp(0.33 * th);
      const px = r * Math.cos(th);
      const py = r * Math.sin(th) * inclinacio;
      const xx = x + px * Math.cos(gir) - py * Math.sin(gir);
      const yy = y + px * Math.sin(gir) + py * Math.cos(gir);
      if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
    }
    ctx.stroke();
  }
}

const CAPES_ESPAI = [
  {
    nom: 'L\'univers observable',
    nota: 'en som al centre: és tot el que la llum ha tingut temps d\'arribar-nos',
    mida: 8.8e26,
    dibuixa(ctx, P) {
      const R = P / 2;
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${TINTA},0.22)`;
      ctx.beginPath();
      for (const [i, j] of XARXA.arestes) {
        ctx.moveTo(XARXA.nodes[i].x * R, XARXA.nodes[i].y * R);
        ctx.lineTo(XARXA.nodes[j].x * R, XARXA.nodes[j].y * R);
      }
      ctx.stroke();
      ctx.fillStyle = `rgba(${TINTA},0.75)`;
      for (const n of XARXA.nodes) ctx.fillRect(n.x * R - n.m / 2, n.y * R - n.m / 2, n.m, n.m);
      ctx.strokeStyle = `rgba(${TINTA},0.45)`;
      ctx.setLineDash([3, 6]);
      cercle(ctx, 0, 0, R);
      ctx.stroke();
      ctx.setLineDash([]);
      soc(ctx, 2.5);
    },
  },
  {
    nom: 'El supercúmul de Laniakea',
    nota: 'les galàxies llisquen cap al Gran Atractor',
    mida: 4.9e24,
    dibuixa(ctx, P) {
      const R = P / 2;
      const ax = -0.28 * R;
      const ay = 0.12 * R;
      ctx.lineWidth = 1;
      for (const f of FLUX) {
        const x = f.x * R;
        const y = f.y * R;
        ctx.strokeStyle = `rgba(${TINTA},0.3)`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo((x + ax) / 2 + f.r * R * 0.15, (y + ay) / 2, ax + (x - ax) * 0.15, ay + (y - ay) * 0.15);
        ctx.stroke();
        ctx.fillStyle = `rgba(${TINTA},0.7)`;
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      soc(ctx, 2.5);
    },
  },
  {
    nom: 'El Grup Local',
    nota: 'Andròmeda és a 2,5 milions d\'anys llum',
    mida: 9.5e22,
    dibuixa(ctx, P) {
      galaxia(ctx, 0, 0, P * 0.05, 0.6, 0.3, 2, 0.8);
      galaxia(ctx, P * 0.21, -P * 0.14, P * 0.11, 0.35, -0.6, 2, 0.8);
      galaxia(ctx, P * 0.27, -P * 0.03, P * 0.03, 0.7, 1, 2, 0.5);
      ctx.fillStyle = `rgba(${TINTA},0.6)`;
      for (const n of NANES) ctx.fillRect(n.x * P * 0.45, n.y * P * 0.4, 1.5, 1.5);
      soc(ctx, 2);
    },
  },
  {
    nom: 'La Via Làctia',
    nota: 'el Sol és a uns 26 000 anys llum del centre',
    mida: 9.5e20,
    dibuixa(ctx, P) {
      const cx = -0.26 * P;
      galaxia(ctx, cx, 0, P * 0.5, 0.92, 0.2, 4, 0.55);
      ctx.strokeStyle = `rgba(${TINTA},0.7)`;
      oval(ctx, cx, 0, P * 0.06, P * 0.04, 0.2);
      ctx.stroke();
      soc(ctx);
    },
  },
  {
    nom: 'El braç d\'Orió',
    nota: 'el Sol és en un braç petit de la galàxia',
    mida: 9.5e19,
    dibuixa(ctx, P) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${TINTA},0.4)`;
      for (const d of [-0.16, 0.16]) {
        ctx.beginPath();
        ctx.moveTo(-P * 0.8, d * P + P * 0.12);
        ctx.quadraticCurveTo(0, d * P - P * 0.06, P * 0.8, d * P + P * 0.1);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(${TINTA},0.65)`;
      for (const s of ESTRELLES_VEINES) ctx.fillRect(s.x * P * 0.75, s.y * P * 0.14, 1.4, 1.4);
      soc(ctx);
    },
  },
  {
    nom: 'Les estrelles veïnes',
    nota: 'la més propera, Pròxima del Centaure, és a 4,2 anys llum',
    mida: 5.7e17,
    dibuixa(ctx, P) {
      const R = P / 2;
      ctx.fillStyle = `rgba(${TINTA},0.8)`;
      for (const s of ESTRELLES_VEINES) if (s.x * s.x + s.y * s.y < 1) ctx.fillRect(s.x * R, s.y * R, 1 + s.r * 1.8, 1 + s.r * 1.8);
      ctx.strokeStyle = `rgba(${TINTA},0.35)`;
      ctx.setLineDash([2, 5]);
      cercle(ctx, 0, 0, R * (4.2 / 30));
      ctx.stroke();
      cercle(ctx, 0, 0, R);
      ctx.stroke();
      ctx.setLineDash([]);
      soc(ctx);
    },
  },
  {
    nom: 'El núvol d\'Oort',
    nota: 'd\'aquí venen molts cometes',
    mida: 3e16,
    dibuixa(ctx, P) {
      const R = P / 2;
      ctx.fillStyle = `rgba(${TINTA},0.5)`;
      for (const c of COMETES) {
        const r = R * (0.45 + 0.55 * c.r);
        const th = c.x * Math.PI;
        ctx.fillRect(Math.cos(th) * r, Math.sin(th) * r, 1.2, 1.2);
      }
      soc(ctx);
    },
  },
  {
    nom: 'L\'òrbita de Sedna',
    nota: 'un any de Sedna dura uns 11 000 anys',
    mida: 1.5e14,
    dibuixa(ctx, P) {
      const a = P / 2;
      const c = a * 0.85;
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${TINTA},0.6)`;
      oval(ctx, c, 0, a, a * Math.sqrt(1 - 0.85 ** 2));
      ctx.stroke();
      ctx.strokeStyle = `rgba(${TINTA},0.35)`;
      cercle(ctx, 0, 0, a * (30 / 506));
      ctx.stroke();
      soc(ctx);
    },
  },
  {
    nom: 'El sistema solar',
    nota: 'la llum del Sol triga unes 4 hores a arribar a Neptú',
    mida: 9e12,
    dibuixa(ctx, P, t) {
      const ua = P / 60.2;
      const sx = -ua;
      ctx.lineWidth = 1;
      [5.2, 9.5, 19.2, 30.1].forEach((r, k) => {
        ctx.strokeStyle = `rgba(${TINTA},0.45)`;
        cercle(ctx, sx, 0, r * ua);
        ctx.stroke();
        const ang = t * 0.02 / Math.sqrt(r) + k * 1.7;
        ctx.fillStyle = `rgba(${TINTA},0.9)`;
        ctx.fillRect(sx + Math.cos(ang) * r * ua - 2, Math.sin(ang) * r * ua - 2, 4, 4);
      });
      ctx.fillStyle = `rgba(${GROC},1)`;
      ctx.fillRect(sx - 2, -2, 4, 4);
    },
  },
  {
    nom: 'Els planetes interiors',
    nota: 'la llum del Sol triga 8 minuts a arribar a la Terra',
    mida: 4.6e11,
    dibuixa(ctx, P, t) {
      const ua = P / 3.05;
      const sx = -ua;
      ctx.lineWidth = 1;
      for (const r of [0.39, 0.72, 1, 1.52]) {
        ctx.strokeStyle = `rgba(${TINTA},${r === 1 ? 0.7 : 0.35})`;
        cercle(ctx, sx, 0, r * ua);
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(${GROC},1)`;
      cercle(ctx, sx, 0, Math.max(3, ua * 0.05));
      ctx.stroke();
      ctx.fillStyle = `rgba(${BLAU},1)`;
      ctx.fillRect(-2.5, -2.5, 5, 5);
    },
  },
  {
    nom: 'La Terra i la Lluna',
    nota: 'el telescopi James Webb és a 1,5 milions de km, al punt L2',
    mida: 3e9,
    dibuixa(ctx, P, t) {
      const R = P / 2;
      const rl = R * (3.84e8 / 1.5e9);
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${TINTA},0.5)`;
      cercle(ctx, 0, 0, rl);
      ctx.stroke();
      const ang = t * 0.15;
      ctx.fillStyle = `rgba(${TINTA},0.9)`;
      ctx.fillRect(Math.cos(ang) * rl - 2, Math.sin(ang) * rl - 2, 4, 4);
      ctx.strokeStyle = `rgba(${GROC},0.9)`;
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(R, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(${GROC},1)`;
      ctx.fillRect(R - 2.5, -2.5, 5, 5);
      ctx.fillStyle = `rgba(${BLAU},1)`;
      ctx.fillRect(-2, -2, 4, 4);
    },
  },
];

const CAPES = [
  ...CAPES_ESPAI,
  {
    nom: 'La Terra',
    mida: 1.27e7,
    dibuixa(ctx, P, t) {
      const R = P / 2;
      const incl = 0.38;
      ctx.fillStyle = 'rgba(4,6,14,0.9)';
      cercle(ctx, 0, 0, R);
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},0.85)`;
      cercle(ctx, 0, 0, R);
      ctx.stroke();
      ctx.save();
      cercle(ctx, 0, 0, R);
      ctx.clip();
      ctx.strokeStyle = `rgba(${TINTA},0.28)`;
      for (const lat of [-60, -30, 0, 30, 60]) {
        const f = (lat * Math.PI) / 180;
        oval(ctx, 0, -R * Math.sin(f) * Math.cos(incl), R * Math.cos(f), R * Math.cos(f) * Math.sin(incl));
        ctx.stroke();
      }
      for (let k = 0; k < 6; k++) {
        const a = t * 0.06 + (k * Math.PI) / 6;
        oval(ctx, 0, 0, Math.abs(R * Math.cos(a)), R);
        ctx.stroke();
      }
      // Bellaterra, 41,5° N, 2,1° E
      const lat = (41.5 * Math.PI) / 180;
      const lon = t * 0.06 + 0.4;
      if (Math.cos(lon) > 0.15) {
        const x = R * Math.cos(lat) * Math.sin(lon);
        const y = -R * (Math.sin(lat) * Math.cos(incl) - Math.cos(lat) * Math.cos(lon) * Math.sin(incl));
        ctx.fillStyle = `rgba(${GROC},1)`;
        ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
      }
      ctx.restore();
    },
  },
  {
    nom: 'Catalunya',
    mida: 3e5,
    dibuixa(ctx, P, t) {
      const R = P / 2;
      ctx.lineWidth = 1;
      for (let k = 1; k <= 7; k++) {
        const r0 = R * (1.1 - k * 0.13);
        ctx.strokeStyle = `rgba(${TINTA},${0.12 + k * 0.05})`;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const th = (i / 72) * Math.PI * 2;
          const r = r0 * (1 + 0.13 * Math.sin(3 * th + k) + 0.07 * Math.sin(7 * th + 2 * k) + 0.04 * Math.sin(11 * th));
          const x = r * Math.cos(th) - R * 0.05 * k * 0.3;
          const y = r * Math.sin(th) * 0.8;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    },
  },
  {
    nom: 'El campus de la UAB',
    mida: 4e3,
    dibuixa(ctx, P) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${TINTA},0.25)`;
      ctx.beginPath();
      ctx.moveTo(-P * 0.6, P * 0.08);
      ctx.bezierCurveTo(-P * 0.2, P * 0.02, P * 0.2, P * 0.18, P * 0.6, P * 0.1);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${TINTA},0.6)`;
      for (const b of BLOCS_CAMPUS) ctx.strokeRect(b.x * P, b.y * P, b.w * P, b.h * P);
      ctx.fillStyle = `rgba(${GROC},0.9)`;
      ctx.fillRect(-P * 0.03, -P * 0.03, P * 0.06, P * 0.06);
    },
  },
  {
    nom: 'La Facultat de Ciències',
    mida: 2.2e2,
    dibuixa(ctx, P) {
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},0.8)`;
      ctx.strokeRect(-P / 2, -P * 0.3, P, P * 0.6);
      ctx.strokeStyle = `rgba(${TINTA},0.45)`;
      ctx.strokeRect(-P * 0.34, -P * 0.16, P * 0.68, P * 0.32);
      ctx.beginPath();
      for (const x of [-0.25, -0.08, 0.08, 0.25]) {
        ctx.moveTo(x * P, -P * 0.3);
        ctx.lineTo(x * P, -P * 0.16);
        ctx.moveTo(x * P, P * 0.16);
        ctx.lineTo(x * P, P * 0.3);
      }
      ctx.stroke();
      ctx.fillStyle = `rgba(${GROC},0.9)`;
      ctx.fillRect(-P * 0.025, -P * 0.025, P * 0.05, P * 0.05);
    },
  },
  {
    nom: 'Una aula',
    mida: 3e1,
    dibuixa(ctx, P) {
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = `rgba(${TINTA},0.75)`;
      ctx.strokeRect(-P / 2, -P * 0.36, P, P * 0.72);
      ctx.strokeStyle = `rgba(${GROC},0.8)`;
      ctx.beginPath();
      ctx.moveTo(-P * 0.3, -P * 0.33);
      ctx.lineTo(P * 0.3, -P * 0.33);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${TINTA},0.4)`;
      for (let fila = 0; fila < 4; fila++) {
        for (let col = -3; col <= 2; col++) {
          ctx.strokeRect(col * P * 0.13 + P * 0.015, -P * 0.17 + fila * P * 0.13, P * 0.1, P * 0.05);
        }
      }
    },
  },
  {
    nom: 'Tu',
    etiqueta: '',
    mida: 1.75,
    // L'home de Vitruvi com un model de segments articulats: el quadrat i el cercle de Leonardo,
    // dues postures superposades, el centre de masses i les cotes. L'origen és el melic.
    dibuixa(ctx, P, t) {
      const h = P;
      const linia = (pts) => {
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * h, y * h) : ctx.moveTo(x * h, y * h)));
        ctx.stroke();
      };
      const articulacio = (x, y) => {
        cercle(ctx, x * h, y * h, Math.max(1.6, h * 0.009));
        ctx.stroke();
      };
      // Postura: [espatlla, colze, canell, mà] i [maluc, genoll, turmell, punta del peu], costat dret.
      const posturaA = { bras: [[0.115, -0.325], [0.3, -0.33], [0.465, -0.335], [0.5, -0.335]], cama: [[0.055, 0.02], [0.05, 0.25], [0.04, 0.47], [0.085, 0.5]] };
      const posturaB = { bras: [[0.115, -0.325], [0.3, -0.408], [0.44, -0.475], [0.47, -0.49]], cama: [[0.055, 0.02], [0.145, 0.235], [0.235, 0.44], [0.285, 0.47]] };
      const dibuixaPostura = (post) => {
        for (const s of [-1, 1]) {
          const m = (pts) => pts.map(([x, y]) => [s * x, y]);
          linia(m(post.bras));
          linia(m(post.cama));
          for (const [x, y] of [...m(post.bras).slice(1, 3), ...m(post.cama).slice(1, 3)]) articulacio(x, y);
        }
      };

      ctx.save();
      ctx.translate(0, 0.1 * h);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Quadrat i cercle de Leonardo, i els eixos que passen pel melic.
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${TINTA},0.32)`;
      ctx.strokeRect(-0.5 * h, -0.5 * h, h, h);
      cercle(ctx, 0, -0.1 * h, 0.61 * h);
      ctx.stroke();
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = `rgba(${TINTA},0.2)`;
      linia([[0, -0.66], [0, 0.56]]);
      linia([[-0.66, -0.1], [0.66, -0.1]]);
      ctx.setLineDash([]);

      // Segona postura, més fluixa, que respira.
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},${0.3 + 0.12 * Math.sin(t * 0.9)})`;
      dibuixaPostura(posturaB);

      // Postura principal: cap, tors i segments.
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(${TINTA},0.92)`;
      cercle(ctx, 0, -0.432 * h, 0.062 * h);
      ctx.stroke();
      linia([[0, -0.37], [0, -0.345]]);
      linia([[-0.115, -0.325], [0, -0.345], [0.115, -0.325]]);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.115 * h, -0.325 * h);
        ctx.quadraticCurveTo(s * 0.068 * h, -0.19 * h, s * 0.072 * h, -0.09 * h);
        ctx.quadraticCurveTo(s * 0.092 * h, -0.02 * h, s * 0.082 * h, 0.03 * h);
        ctx.stroke();
      }
      linia([[-0.082, 0.03], [0, 0.06], [0.082, 0.03]]);
      dibuixaPostura(posturaA);
      for (const s of [-1, 1]) articulacio(s * 0.115, -0.325);

      // Centre de masses: un 56 % de l'alçada des dels peus.
      const cm = 0.5 - 0.56;
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = `rgba(${GROC},1)`;
      cercle(ctx, 0, cm * h, Math.max(3, h * 0.018));
      ctx.stroke();
      linia([[-0.03, cm], [0.03, cm]]);
      linia([[0, cm - 0.03], [0, cm + 0.03]]);

      // Cotes i angle, només si el dibuix és prou gran per llegir-les.
      if (P > 200) {
        const mida = Math.max(9, Math.min(12, P * 0.022));
        ctx.font = `500 ${mida}px "IBM Plex Mono", ui-monospace, monospace`;
        ctx.fillStyle = `rgba(${TINTA},0.7)`;
        ctx.strokeStyle = `rgba(${TINTA},0.5)`;
        ctx.lineWidth = 1;
        // alçada
        linia([[0.7, -0.5], [0.7, 0.5]]);
        linia([[0.67, -0.5], [0.73, -0.5]]);
        linia([[0.67, 0.5], [0.73, 0.5]]);
        ctx.save();
        ctx.translate(0.7 * h - 7, 0);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(tr('alçada'), 0, 0);
        ctx.restore();
        ctx.textBaseline = 'middle';
        // envergadura
        linia([[-0.5, 0.63], [0.5, 0.63]]);
        linia([[-0.5, 0.6], [-0.5, 0.66]]);
        linia([[0.5, 0.6], [0.5, 0.66]]);
        ctx.textAlign = 'center';
        ctx.fillText(tr('envergadura ≈ alçada'), 0, 0.68 * h);
        // angle entre les dues postures del braç
        ctx.beginPath();
        ctx.arc(0.115 * h, -0.325 * h, 0.13 * h, -0.435, -0.03);
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillText('25°', 0.26 * h, -0.37 * h);
        ctx.fillStyle = `rgba(${GROC},0.95)`;
        ctx.fillText('CM', 0.035 * h, (cm + 0.035) * h);
      }
      ctx.restore();
    },
  },
  {
    nom: 'Una moneda d\'un euro',
    mida: 2.325e-2,
    dibuixa(ctx, P) {
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},0.85)`;
      cercle(ctx, 0, 0, P / 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${GROC},0.7)`;
      cercle(ctx, 0, 0, P * 0.34);
      ctx.stroke();
      ctx.fillStyle = `rgba(${TINTA},0.85)`;
      ctx.font = `700 ${Math.min(220, Math.max(6, P * 0.36))}px "Big Shoulders Display", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1', 0, P * 0.02);
      ctx.textAlign = 'left';
    },
  },
  {
    nom: 'Un gra de sorra',
    mida: 1e-3,
    dibuixa(ctx, P) {
      const R = P / 2;
      const v = [[1, 0.1], [0.7, 0.75], [0.05, 0.95], [-0.6, 0.7], [-0.95, 0.05], [-0.7, -0.65], [-0.1, -0.9], [0.6, -0.7]];
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},0.85)`;
      ctx.beginPath();
      v.forEach(([x, y], i) => (i ? ctx.lineTo(x * R, y * R) : ctx.moveTo(x * R, y * R)));
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = `rgba(${TINTA},0.3)`;
      ctx.beginPath();
      for (const i of [0, 2, 5, 7]) {
        ctx.moveTo(v[i][0] * R, v[i][1] * R);
        ctx.lineTo(-0.1 * R, 0.05 * R);
      }
      ctx.stroke();
    },
  },
  {
    nom: 'Un cabell',
    mida: 8e-5,
    dibuixa(ctx, P) {
      const r = P / 2;
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},0.85)`;
      ctx.beginPath();
      ctx.moveTo(-P * 3, -r);
      ctx.lineTo(P * 3, -r);
      ctx.moveTo(-P * 3, r);
      ctx.lineTo(P * 3, r);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${TINTA},0.3)`;
      ctx.beginPath();
      for (let x = -P * 3; x < P * 3; x += P * 0.45) {
        ctx.moveTo(x, -r);
        ctx.quadraticCurveTo(x + P * 0.3, 0, x, r);
      }
      ctx.stroke();
    },
  },
  {
    nom: 'Un glòbul vermell',
    mida: 7.5e-6,
    dibuixa(ctx, P) {
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},0.85)`;
      oval(ctx, 0, 0, P / 2, P * 0.42, -0.3);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${TINTA},0.35)`;
      oval(ctx, P * 0.02, 0, P * 0.22, P * 0.16, -0.3);
      ctx.stroke();
    },
  },
  {
    nom: 'Un bacteri',
    mida: 2e-6,
    dibuixa(ctx, P, t) {
      ctx.save();
      ctx.rotate(-0.35);
      const L = P;
      const w = P * 0.36;
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},0.85)`;
      ctx.beginPath();
      ctx.moveTo(-L / 2 + w / 2, -w / 2);
      ctx.lineTo(L / 2 - w / 2, -w / 2);
      ctx.arc(L / 2 - w / 2, 0, w / 2, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(-L / 2 + w / 2, w / 2);
      ctx.arc(-L / 2 + w / 2, 0, w / 2, Math.PI / 2, (3 * Math.PI) / 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${TINTA},0.4)`;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const x = L / 2 + (i / 60) * L * 0.9;
        const y = Math.sin(i / 5 - t * 3) * w * 0.25;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    },
  },
  {
    nom: 'Un virus',
    mida: 1.2e-7,
    dibuixa(ctx, P) {
      const r = P * 0.33;
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},0.85)`;
      cercle(ctx, 0, 0, r);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${TINTA},0.6)`;
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a) * r * 1.38, Math.sin(a) * r * 1.38);
        ctx.stroke();
        cercle(ctx, Math.cos(a) * r * 1.45, Math.sin(a) * r * 1.45, r * 0.07);
        ctx.stroke();
      }
    },
  },
  {
    nom: 'La doble hèlix de l\'ADN',
    mida: 2e-8,
    dibuixa(ctx, P, t) {
      const A = P * 0.05;
      const lambda = P * 0.17;
      ctx.lineWidth = 1.2;
      for (const fase of [0, Math.PI]) {
        ctx.strokeStyle = `rgba(${fase ? BLAU : TINTA},0.85)`;
        ctx.beginPath();
        for (let x = -P * 1.5; x <= P * 1.5; x += P / 200) {
          const y = A * Math.sin((2 * Math.PI * x) / lambda + fase + t * 0.6);
          if (x === -P * 1.5) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(${TINTA},0.3)`;
      ctx.beginPath();
      for (let x = -P * 1.5; x <= P * 1.5; x += lambda / 10) {
        const y = A * Math.sin((2 * Math.PI * x) / lambda + t * 0.6);
        ctx.moveTo(x, y);
        ctx.lineTo(x, -y);
      }
      ctx.stroke();
    },
  },
  {
    nom: 'Una molècula d\'aigua',
    mida: 3e-10,
    dibuixa(ctx, P) {
      const rO = P * 0.24;
      const rH = P * 0.15;
      const d = P * 0.33;
      const a = (104.5 / 2) * (Math.PI / 180);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${TINTA},0.85)`;
      cercle(ctx, 0, -P * 0.06, rO);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${BLAU},0.9)`;
      for (const s of [-1, 1]) {
        cercle(ctx, s * d * Math.sin(a), -P * 0.06 + d * Math.cos(a), rH);
        ctx.stroke();
      }
    },
  },
  {
    nom: 'Un àtom d\'hidrogen',
    mida: 1.06e-10,
    dibuixa(ctx, P, t) {
      const a0 = P * 0.18;
      ctx.fillStyle = `rgba(${TINTA},0.55)`;
      for (const [i, e] of NUVOL_ELECTRO.entries()) {
        const th = e.th + t * 0.04 * ((i % 3) - 1);
        ctx.fillRect(Math.cos(th) * e.r * a0, Math.sin(th) * e.r * a0, 1.3, 1.3);
      }
      ctx.strokeStyle = `rgba(${TINTA},0.25)`;
      ctx.setLineDash([2, 4]);
      cercle(ctx, 0, 0, a0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(${GROC},1)`;
      ctx.fillRect(-1, -1, 2, 2);
    },
  },
  {
    nom: 'Dins de l\'àtom',
    etiqueta: '10⁻¹² m',
    nota: 'gairebé tot és buit; el nucli encara és cent vegades més petit',
    mida: 1e-12,
    rang: [214, 268],
    dibuixa(ctx, P, t) {
      const a = generador(41);
      ctx.fillStyle = `rgba(${TINTA},0.4)`;
      for (let k = 0; k < 26; k++) {
        const x = (a() - 0.5) * P * 2.4 + Math.sin(t * 0.3 + k) * P * 0.01;
        const y = (a() - 0.5) * P * 2.4;
        ctx.fillRect(x, y, 1.3, 1.3);
      }
      ctx.fillStyle = `rgba(${GROC},1)`;
      cercle(ctx, 0, 0, Math.max(1.2, P * 0.0075));
      ctx.fill();
    },
  },
  {
    nom: 'Un nucli d\'urani',
    mida: 1.5e-14,
    dibuixa(ctx, P, t) {
      const r = P * 0.05;
      ctx.lineWidth = 1;
      for (const [i, n] of NUCLEONS.entries()) {
        const x = (n.x + Math.sin(t * 2 + i) * 0.004) * P;
        const y = (n.y + Math.cos(t * 1.7 + i) * 0.004) * P;
        cercle(ctx, x, y, r);
        ctx.strokeStyle = n.p ? `rgba(${GROC},0.9)` : `rgba(${TINTA},0.75)`;
        ctx.stroke();
        if (n.p) ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    },
  },
  {
    nom: 'Un protó',
    mida: 1.7e-15,
    dibuixa(ctx, P, t) {
      const R = P / 2;
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = `rgba(${TINTA},0.45)`;
      ctx.setLineDash([4, 5]);
      cercle(ctx, 0, 0, R);
      ctx.stroke();
      ctx.setLineDash([]);
      const q = [0, 1, 2].map((k) => {
        const a = (k * 2 * Math.PI) / 3 + t * 0.3 + Math.sin(t * 1.3 + k) * 0.25;
        const d = R * (0.45 + 0.08 * Math.sin(t * 1.9 + k * 2));
        return [Math.cos(a) * d, Math.sin(a) * d];
      });
      ctx.strokeStyle = `rgba(${TINTA},0.55)`;
      for (let k = 0; k < 3; k++) {
        const [x1, y1] = q[k];
        const [x2, y2] = q[(k + 1) % 3];
        const L = Math.hypot(x2 - x1, y2 - y1);
        const nx = -(y2 - y1) / L;
        const ny = (x2 - x1) / L;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const s = i / 80;
          const w = Math.sin(s * Math.PI * 14 + t * 4) * R * 0.04;
          const x = x1 + (x2 - x1) * s + nx * w;
          const y = y1 + (y2 - y1) * s + ny * w;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      const colors = [GROC, TINTA, BLAU];
      ctx.lineWidth = 1.5;
      q.forEach(([x, y], k) => {
        cercle(ctx, x, y, R * 0.075);
        ctx.strokeStyle = `rgba(${colors[k]},1)`;
        ctx.stroke();
        ctx.fillStyle = `rgba(${colors[k]},1)`;
        ctx.fillRect(x - 2, y - 2, 4, 4);
      });
    },
  },
  {
    nom: 'El mar de gluons',
    etiqueta: '10⁻¹⁷ m',
    nota: 'parells de quarks i antiquarks que apareixen i desapareixen',
    mida: 1e-17,
    rang: [306, 366],
    dibuixa(ctx, P, t) {
      const a = generador(53);
      ctx.lineWidth = 1;
      for (let k = 0; k < 34; k++) {
        const x = (a() - 0.5) * P * 1.6;
        const y = (a() - 0.5) * P * 1.6;
        const ang = a() * Math.PI;
        const L = P * (0.05 + a() * 0.12);
        const viu = 0.5 + 0.5 * Math.sin(t * (1 + a() * 2) + k);
        ctx.strokeStyle = `rgba(${TINTA},${0.1 + 0.45 * viu})`;
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) {
          const s = i / 20 - 0.5;
          const w = Math.sin(i * 1.6 + t * 3) * L * 0.08;
          const xx = x + Math.cos(ang) * s * L - Math.sin(ang) * w;
          const yy = y + Math.sin(ang) * s * L + Math.cos(ang) * w;
          if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
        }
        ctx.stroke();
        if (k % 4 === 0) {
          ctx.fillStyle = `rgba(${k % 8 ? BLAU : GROC},${viu})`;
          ctx.fillRect(x - Math.cos(ang) * L * 0.5 - 1.5, y - Math.sin(ang) * L * 0.5 - 1.5, 3, 3);
          ctx.fillRect(x + Math.cos(ang) * L * 0.5 - 1.5, y + Math.sin(ang) * L * 0.5 - 1.5, 3, 3);
        }
      }
    },
  },
  {
    nom: 'Un quark',
    etiqueta: 'mida < 10⁻¹⁹ m',
    nota: 'si té mida, és més petita que el que pot veure l\'LHC',
    mida: 8e-19,
    dibuixa(ctx, P, t) {
      ctx.fillStyle = `rgba(${GROC},1)`;
      ctx.fillRect(-1.5, -1.5, 3, 3);
      ctx.lineWidth = 1;
      for (let k = 1; k <= 4; k++) {
        ctx.strokeStyle = `rgba(${TINTA},${0.3 - k * 0.06})`;
        ctx.setLineDash([2, 6]);
        cercle(ctx, 0, 0, (P / 2) * (k / 4) * (1 + 0.05 * Math.sin(t + k)));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    },
  },
  {
    nom: 'Aquí no ha mirat ningú',
    etiqueta: '10⁻¹⁹ – 10⁻³² m',
    nota: 'cap experiment no arriba tan avall',
    mida: 1e-25,
    rang: [372, 628],
    dibuixa(ctx, P, t) {
      // Cada punt s'encén i s'apaga a poc a poc, i torna a sortir en un altre lloc.
      for (let k = 0; k < 40; k++) {
        const vida = t * 0.45 + k * 0.618;
        const a = generador(k * 7919 + Math.floor(vida));
        ctx.fillStyle = `rgba(${TINTA},${0.5 * Math.sin((vida % 1) * Math.PI)})`;
        ctx.fillRect((a() - 0.5) * P * 2, (a() - 0.5) * P * 2, 1.2, 1.2);
      }
    },
  },
  {
    nom: 'Gran unificació?',
    etiqueta: '≈ 10⁻³² m',
    nota: 'les tres forces del model estàndard podrien ser una de sola',
    mida: 1e-32,
    rang: [612, 682],
    dibuixa(ctx, P, t) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${TINTA},0.22)`;
      const s = P * 0.12;
      for (let i = -6; i <= 6; i++) {
        for (let j = -6; j <= 6; j++) {
          const x = i * s * 1.5;
          const y = (j + (i % 2) / 2) * s * 1.732;
          if (x * x + y * y > P * P * 0.4) continue;
          ctx.beginPath();
          for (let k = 0; k <= 6; k++) {
            const ang = (k * Math.PI) / 3 + t * 0.05;
            const xx = x + s * Math.cos(ang);
            const yy = y + s * Math.sin(ang);
            if (k) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
          }
          ctx.stroke();
        }
      }
    },
  },
  {
    nom: 'Longitud de Planck',
    etiqueta: '1,6 × 10⁻³⁵ m',
    nota: 'la física que coneixem ja no hi serveix',
    mida: 1.6e-35,
    rang: [668, 740],
    dibuixa(ctx, P, t) {
      ctx.lineWidth = 1.1;
      for (const b of ESCUMA) {
        const viu = 0.5 + 0.5 * Math.sin(t * b.v + b.f);
        ctx.strokeStyle = `rgba(${TINTA},${0.15 + 0.6 * viu})`;
        cercle(ctx, b.x * P * 2.2, b.y * P * 2.2, b.r * P * (0.6 + 0.6 * viu));
        ctx.stroke();
      }
    },
  },
];

// Visibilitat d'una capa segons la seva mida en píxels (P) i la de la pantalla (W).
function visibilitat(P, W) {
  return suau(0.025, 0.11, P / W) * (1 - suau(1.5, 4.5, P / W));
}

// Les capes visibles a la profunditat p, amb la seva mida en píxels i la transparència.
export function capesVisibles(p, w, h) {
  const W = ampladaReferencia(w, h);
  const V = midaVista(p);
  const llista = [];
  for (const capa of CAPES) {
    // Les capes amb «rang» no tenen una mida que es pugui dibuixar: surten per profunditat.
    const P = capa.rang ? W * 0.8 : (capa.mida / V) * W;
    const alfa = capa.rang
      ? suau(capa.rang[0], capa.rang[0] + 14, p) * (1 - suau(capa.rang[1] - 14, capa.rang[1], p))
      : visibilitat(P, W);
    if (alfa >= 0.01) llista.push({ capa, P, alfa });
  }
  return llista;
}

// Color de fons: negre a l'espai, el blau del club a escala humana, cada cop més fosc avall.
const TRAM_FONS = [[-560, [2, 3, 8]], [-136, [4, 5, 11]], [-35, [4, 5, 11]], [0, [11, 21, 56]], [300, [8, 15, 40]], [420, [5, 7, 18]], [700, [2, 2, 6]]];

function colorFons(p) {
  for (let i = 1; i < TRAM_FONS.length; i++) {
    const [p1, c1] = TRAM_FONS[i];
    const [p0, c0] = TRAM_FONS[i - 1];
    if (p <= p1) {
      const x = Math.max(0, Math.min(1, (p - p0) / (p1 - p0)));
      return c0.map((v, k) => Math.round(v + (c1[k] - v) * x));
    }
  }
  return TRAM_FONS[TRAM_FONS.length - 1][1];
}

// Dibuixa el fons sencer, amb les etiquetes de les capes que es veuen bé.
// centre: on va el centre del zoom (per defecte, el de la pantalla).
// limit, limitEsquerra i limitBaix: fins on pot arribar l'etiqueta (per no tapar el regle ni el text).
// Amb limitBaix negatiu no se'n posa cap.
export function dibuixaEscena(ctx, w, h, p, t, centre = { x: w / 2, y: h / 2 }, limit = w, limitEsquerra = 8, limitBaix = h - 70) {
  const [r, g, b] = colorFons(p);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, w, h);
  const W = ampladaReferencia(w, h);
  const cx = centre.x;
  const cy = centre.y;

  const estrelles = 1 - suau(-60, -15, p);
  if (estrelles > 0.01) {
    for (const e of ESTRELLES) {
      ctx.fillStyle = `rgba(${TINTA},${estrelles * (0.35 + 0.3 * Math.sin(t * 0.8 + e.fase))})`;
      ctx.fillRect(e.x * w, e.y * h, e.r, e.r);
    }
  }

  const etiquetes = [];
  let davant = 0; // com es veu encara l'etiqueta de les capes més grans
  ctx.save();
  ctx.translate(cx, cy);
  for (const { capa, P, alfa } of capesVisibles(p, w, h)) {
    ctx.globalAlpha = alfa;
    capa.dibuixa(ctx, P, t);
    const propi = alfa * suau(0.12, 0.22, P / W) * (1 - suau(0.95, 1.4, P / W));
    const pes = propi * (1 - suau(0, 0.5, davant)); // la nova no surt fins que l'anterior ja gairebé no es veu
    if (pes >= 0.01) etiquetes.push({ capa, P, pes });
    davant = Math.max(davant, propi);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Retícula del microscopi.
  ctx.strokeStyle = `rgba(${TINTA},0.22)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.moveTo(cx + dx * 14 + 0.5, cy + dy * 14 + 0.5);
    ctx.lineTo(cx + dx * 30 + 0.5, cy + dy * 30 + 0.5);
  }
  ctx.stroke();

  if (limitBaix <= 0) return;
  ctx.lineJoin = 'round';
  for (const e of etiquetes) dibuixaEtiqueta(ctx, e, `rgb(${r},${g},${b})`, W, cx, cy, limit, limitEsquerra, limitBaix);
}

// Parteix un text en línies que no passin de «max» píxels.
function enLinies(ctx, text, max) {
  const linies = [];
  for (const mot of text.split(' ')) {
    const junt = linies.length ? `${linies.at(-1)} ${mot}` : mot;
    if (linies.length && ctx.measureText(junt).width <= max) linies[linies.length - 1] = junt;
    else linies.push(mot);
  }
  return linies;
}

// Etiqueta d'una capa, amb línia de crida: a la dreta i amunt; si no hi cap, a l'esquerra; si tampoc, centrada a sota.
// El costat es tria per l'espai que hi ha, i no pel zoom, perquè no canviï de lloc mentre es baixa.
// Les lletres porten una vora del color del fons, que tapa les línies del dibuix.
function dibuixaEtiqueta(ctx, { capa, P, pes }, fons, W, cx, cy, limit, limitEsquerra, limitBaix) {
  const titol = capa.etiqueta === '' ? tr(capa.nom) : `${tr(capa.nom)} · ${capa.etiqueta ? tr(capa.etiqueta) : formataLongitud(capa.mida)}`;
  ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
  const ampleTitol = ctx.measureText(titol).width;
  ctx.font = '400 12px "IBM Plex Mono", ui-monospace, monospace';
  const notes = capa.nota ? enLinies(ctx, tr(capa.nota), limit - 16) : [];
  const ample = Math.max(ampleTitol, ...notes.map((l) => ctx.measureText(l).width));
  const espaiDreta = limit - cx - 54 - ample;
  const espaiEsquerra = cx - limitEsquerra - 54 - ample;
  const minim = W * 0.1;
  ctx.globalAlpha = pes;
  ctx.textBaseline = 'middle';
  let xt;
  let yt;
  if (espaiDreta >= minim || espaiEsquerra >= minim) {
    const s = espaiDreta >= minim ? 1 : -1;
    const d = Math.min(P * 0.36, W * 0.36);
    const x0 = cx + s * Math.min(d, s > 0 ? espaiDreta : espaiEsquerra);
    const y0 = cy - d;
    const x1 = x0 + s * 34;
    yt = Math.max(70, y0 - 34);
    ctx.strokeStyle = `rgba(${TINTA},0.6)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, yt);
    ctx.lineTo(x1 + s * 14, yt);
    ctx.stroke();
    ctx.textAlign = s > 0 ? 'left' : 'right';
    xt = x1 + s * 20;
  } else {
    ctx.textAlign = 'center';
    xt = Math.min(Math.max(cx, 8 + ample / 2), limit - ample / 2);
    yt = Math.min(cy + Math.min(P * 0.62, W * 0.5) + 18, limitBaix);
  }
  ctx.strokeStyle = fons;
  ctx.lineWidth = 6;
  ctx.fillStyle = `rgba(${TINTA},0.65)`;
  notes.forEach((linia, k) => {
    ctx.strokeText(linia, xt, yt + 18 + k * 16);
    ctx.fillText(linia, xt, yt + 18 + k * 16);
  });
  ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
  ctx.strokeText(titol, xt, yt);
  ctx.fillStyle = `rgba(${TINTA},0.95)`;
  ctx.fillText(titol, xt, yt);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}
