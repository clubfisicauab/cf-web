// Planctometre: la baixada en petit, per al bàner de la portada de la web del club.
// Fa servir els mateixos dibuixos que el joc (escena.js): va d'un metre a la longitud de Planck,
// s'atura un moment i torna a començar. Amb «moviment reduït» es queda quiet al protó.
//
// Ús (des de la web):
//   import { animaBaixada } from '/jocs/planctometre/js/banner.js';
//   animaBaixada(canvas, { lectura: elementDeText, marcador: elementAmbVariableP });
// lectura: on s'escriu la mida («2 × 10⁻¹⁶ m»). marcador: rep la variable CSS --p, de 0 (1 m) a 1 (Planck).

import { dibuixaEscena } from './escena.js';
import { MAX_PUNTS, formataMida } from './escala.js';

const DURADA = 40000; // de 0 a 700 punts, en ms
const PAUSA = 3000; // aturat a la longitud de Planck abans de tornar a començar
const INICI = -12; // una mica per sobre de la persona, perquè es vegi sencera
const QUIET = 300; // on es queda amb moviment reduït: un protó

const suau = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

export function animaBaixada(canvas, { lectura = null, marcador = null } = {}) {
  const ctx = canvas.getContext('2d');
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;
  let visible = true;
  let t0 = null;
  let darrer = '';

  function mesura() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    w = r.width;
    h = r.height;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function punts(ara) {
    if (reduit) return QUIET;
    const x = Math.min(1, ((ara - t0) % (DURADA + PAUSA)) / DURADA);
    return INICI + (MAX_PUNTS - INICI) * suau(x);
  }

  function pinta(ara) {
    if (!w || !h) return;
    if (t0 === null) t0 = ara;
    const p = punts(ara);
    dibuixaEscena(ctx, w, h, p, reduit ? 0 : ara / 1000, { x: w * 0.44, y: h * 0.52 }, w - 70);
    const q = Math.max(0, Math.min(1, p / MAX_PUNTS));
    if (marcador) marcador.style.setProperty('--p', q.toFixed(4));
    if (lectura) {
      const text = formataMida(Math.max(0, p));
      if (text !== darrer) {
        lectura.textContent = text;
        darrer = text;
      }
    }
  }

  function bucle(ara) {
    if (visible) pinta(ara);
    requestAnimationFrame(bucle);
  }

  mesura();
  new ResizeObserver(() => {
    mesura();
    if (reduit) pinta(0);
  }).observe(canvas);
  if (reduit) {
    pinta(0);
    return;
  }
  // Fora de la pantalla no es dibuixa, per no gastar bateria.
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  requestAnimationFrame(bucle);
}
