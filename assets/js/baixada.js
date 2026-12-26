// Franja del joc a la portada: la baixada de l'univers a la longitud de Planck, a velocitat constant.
// Els dibuixos són els del joc (escena.js i escala.js, a la carpeta que diu data-dibuixos).
const llenc = document.querySelector("canvas[data-dibuixos]");
const [{ dibuixaEscena }, { potencia, fitaPassada }] = await Promise.all(
  ["escena.js", "escala.js"].map((f) => import(new URL(llenc.dataset.dibuixos + f, location.href))),
);

const seccio = llenc.closest("section");
const ctx = llenc.getContext("2d");
const mida = seccio.querySelector(".mida");
const frase = seccio.querySelector(".frase");
const pou = seccio.querySelector(".pou");
const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Les alçades són punts del joc: 0 és un metre i cada 20 punts, 10 vegades més petit
const DALT = -520;
const BAIX = 700;
const PUNTS_PER_SEGON = 16;
const SEGONS_BAIXANT = (BAIX - DALT) / PUNTS_PER_SEGON;
const SEGONS_PUJANT = 18;
const CICLE = SEGONS_BAIXANT + SEGONS_PUJANT;

const PARADES = [[DALT, "univers"], [-259, "sistema solar"], [-142, "la Terra"], [0, "tu"], [120, "bacteri"], [200, "àtom"], [295, "protó"], [BAIX, "Planck"]];
const ESPAI = [
  [-538, "de l'univers observable", "que l'univers observable"],
  [-420, "de la Via Làctia", "que la Via Làctia"],
  [-259, "del sistema solar", "que el sistema solar"],
  [-178, "de l'òrbita de la Lluna", "que l'òrbita de la Lluna"],
  [-142, "de la Terra", "que la Terra"],
  [-72, "del campus", "que el campus"],
];

const suau = (x) => x * x * x * (x * (6 * x - 15) + 10);

// Velocitat constant, amb una arrencada i una frenada suaus que duren la fracció «a» del camí
function cami(x, a) {
  const v = 1 / (1 - a);
  if (x < a) return (v * x * x) / (2 * a);
  if (x > 1 - a) return 1 - (v * (1 - x) ** 2) / (2 * a);
  return v * (x - a / 2);
}

// On s'és quan han passat t segons del cicle, i a quin segon es passa per una alçada
const lloc = (t) => (t < SEGONS_BAIXANT
  ? DALT + (BAIX - DALT) * cami(t / SEGONS_BAIXANT, 0.03)
  : BAIX + (DALT - BAIX) * cami((t - SEGONS_BAIXANT) / SEGONS_PUJANT, 0.18));

function quan(punts) {
  let a = 0;
  let b = SEGONS_BAIXANT;
  for (let k = 0; k < 40; k++) {
    const c = (a + b) / 2;
    if (lloc(c) < punts) a = c;
    else b = c;
  }
  return a;
}

function textDe(punts) {
  const fita = fitaPassada(punts);
  if (fita) return fita.frase;
  if (punts > -14) return "Aquí comença el joc: un metre. Cada resposta et fa baixar.";
  const e = ESPAI.findLast((x) => punts >= x[0] - 12) || ESPAI[0];
  return punts < e[0] + 20 ? `Ets a la mida ${e[1]}.` : `Ja ets més petit ${e[2]}.`;
}

let w = 0;
let h = 0;
let rellotge = quan(quiet ? 0 : -300);
let salt = null; // quan es toca una parada: { de, a, t, durada }
let esVeu = false;
let fotograma = 0;
let abans = 0;

const botons = PARADES.map(([punts, nom]) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = nom;
  b.style.setProperty("--k", (punts - DALT) / (BAIX - DALT));
  b.setAttribute("aria-label", `Ves a la mida: ${nom}`);
  b.addEventListener("click", () => {
    const de = lloc(rellotge);
    salt = { de, a: punts, t: 0, durada: 1 + Math.abs(de - punts) / 260 };
    rellotge = quan(punts);
    demana();
  });
  pou.append(b);
  return [punts, b];
});

function mesura() {
  const r = llenc.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  w = r.width;
  h = r.height;
  llenc.width = Math.max(1, Math.round(w * dpr));
  llenc.height = Math.max(1, Math.round(h * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function escriu(element, text) {
  if (element.textContent === text) return false;
  element.textContent = text;
  return true;
}

function pinta(ara) {
  fotograma = 0;
  const dt = Math.min(0.1, (ara - abans) / 1000);
  abans = ara;
  if (!w) return;

  let punts;
  if (salt) {
    salt.t += dt / salt.durada;
    punts = salt.de + (salt.a - salt.de) * suau(quiet ? 1 : Math.min(1, salt.t));
    if (quiet || salt.t >= 1) salt = null;
  } else {
    if (!quiet) rellotge = (rellotge + dt) % CICLE;
    punts = lloc(rellotge);
  }

  const gran = w > 720;
  const centre = gran ? { x: w * 0.69, y: h * 0.5 } : { x: w * 0.47, y: h * 0.66 };
  const limit = gran ? w - Math.max(32, (w - 1200) / 2) - 144 : 0; // les etiquetes no arriben al regle
  const [esquerra, baix] = gran ? [w * 0.52, h - 150] : [Infinity, -100]; // al mòbil les etiquetes no hi caben: van a fora
  dibuixaEscena(ctx, w, h, punts, quiet ? 0 : ara / 1000, centre, limit, esquerra, baix);
  pou.style.setProperty("--p", (punts - DALT) / (BAIX - DALT));
  escriu(mida, potencia(Math.round(-punts / 20)));
  const nova = escriu(frase, rellotge > SEGONS_BAIXANT + 0.6 ? "I cap amunt un altre cop." : textDe(punts));
  if (nova && !quiet) frase.animate({ opacity: [0, 1] }, { duration: 400, easing: "ease-out" });
  for (const [p, b] of botons) b.classList.toggle("ara", Math.abs(p - punts) < 10);

  if (esVeu && (!quiet || salt)) demana(false);
}

function demana(deNou = true) {
  if (fotograma) return;
  if (deNou) abans = performance.now();
  fotograma = requestAnimationFrame(pinta);
}

// Fora de la pantalla no es dibuixa, per no gastar bateria
new IntersectionObserver(([e]) => {
  esVeu = e.isIntersecting;
  if (esVeu) demana();
}).observe(seccio);
// En canviar la mida el llenç queda en blanc: es torna a dibuixar de seguida, perquè no faci pampallugues
new ResizeObserver(() => {
  mesura();
  cancelAnimationFrame(fotograma);
  pinta(performance.now());
}).observe(seccio);
