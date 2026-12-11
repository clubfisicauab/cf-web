// Planctometre: el registre de partides que es guarda al navegador i les estadístiques.
// Pur: el magatzem (localStorage) es passa de fora, així es pot provar amb Node.

// La clau es diu així pel primer nom del joc (Planckton). No la canviïs: els jugadors perdrien les partides.
export const CLAU = 'planckton.registre.v1';

// Una partida desada, per data:
// { numero, punts: [..], respostes: [nom o null, ..], acabada, enCurs: índex o null,
//   senseRellotge, arxiu: jugada un altre dia que no era el seu, jugadaEl: data }
export function registreBuit() {
  return { versio: 1, partides: {} };
}

export function llegeixRegistre(magatzem) {
  try {
    const r = JSON.parse(magatzem.getItem(CLAU));
    if (r && r.versio === 1 && r.partides && typeof r.partides === 'object') return r;
  } catch {
    // magatzem no disponible o dades trencades: es comença de zero
  }
  return registreBuit();
}

export function desaRegistre(magatzem, registre) {
  try {
    magatzem.setItem(CLAU, JSON.stringify(registre));
    return true;
  } catch {
    return false;
  }
}

export const totalDe = (p) => p.punts.reduce((a, b) => a + b, 0);

// Franges de l'histograma: de 100 en 100, i la darrera inclou el 700.
export const FRANGES = ['0–99', '100–199', '200–299', '300–399', '400–499', '500–599', '600–700'];
export const frangeDe = (total) => Math.min(FRANGES.length - 1, Math.floor(total / 100));

// Estadístiques de les partides del dia (les de l'arxiu no compten).
// dates: els dies del calendari; avui: la data d'avui.
export function estadistiques(registre, dates, avui) {
  const diaries = Object.values(registre.partides).filter((p) => p.acabada && !p.arxiu);
  const totals = diaries.map(totalDe);
  const histograma = FRANGES.map(() => 0);
  for (const t of totals) histograma[frangeDe(t)] += 1;

  // Ratxa: dies seguits del calendari jugats el mateix dia. Si avui encara no has jugat, no es trenca.
  let actual = 0;
  let millorRatxa = 0;
  for (const d of [...dates].filter((x) => x <= avui).sort()) {
    const p = registre.partides[d];
    if (p && p.acabada && !p.arxiu) {
      actual += 1;
      millorRatxa = Math.max(millorRatxa, actual);
    } else if (d !== avui) {
      actual = 0;
    }
  }

  return {
    jugades: diaries.length,
    mitjana: totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0,
    millor: totals.length ? Math.max(...totals) : 0,
    ratxa: actual,
    millorRatxa,
    histograma,
  };
}
