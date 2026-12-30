// Planctometre: normalització i comprovació de respostes.
// Pur (sense DOM): el fan servir el joc, els tests i les eines.

const GREGUES = {
  'α': 'alfa', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'ε': 'epsilon', 'ζ': 'zeta',
  'η': 'eta', 'θ': 'theta', 'κ': 'kappa', 'λ': 'lambda', 'μ': 'mu', 'µ': 'mu', 'ν': 'nu',
  'ξ': 'xi', 'π': 'pi', 'ρ': 'rho', 'σ': 'sigma', 'ς': 'sigma', 'τ': 'tau', 'υ': 'ipsilon',
  'φ': 'fi', 'χ': 'khi', 'ψ': 'psi', 'ω': 'omega', 'ħ': 'h barra',
};

// Articles en català, castellà i anglès.
const ARTICLES = ['el ', 'la ', 'els ', 'les ', 'un ', 'una ', "l'", 'los ', 'las ', 'lo ', 'unos ', 'unas ', 'the ', 'a ', 'an '];

// Forma «suau»: minúscules, sense accents ni signes, però amb espais i apòstrofs,
// per poder treure articles i prefixos per paraules senceres.
export function suau(text) {
  let s = String(text ?? '').toLowerCase();
  s = s.replace(/[’‘`´]/g, "'").replace(/l·l|l\.l|ŀl|l•l/g, 'll');
  s = Array.from(s, (c) => (GREGUES[c] ? ` ${GREGUES[c]} ` : c)).join('');
  s = s.normalize('NFKD').replace(/\p{M}/gu, '');
  s = s.replace(/[^a-z0-9']+/g, ' ').replace(/\s*'\s*/g, "'").replace(/\s+/g, ' ').trim();
  return s;
}

function treuArticles(s) {
  let canvi = true;
  while (canvi) {
    canvi = false;
    for (const a of ARTICLES) {
      if (s.startsWith(a) && s.length > a.length) {
        s = s.slice(a.length).trimStart();
        canvi = true;
      }
    }
  }
  return s;
}

// La forma que es compara, encara amb espais: sense articles, sense el prefix de la pregunta
// (en qualsevol dels tres idiomes), sense el sufix anglès («Doppler effect», «Ohm's law»)
// i sense un «de/del/dels/d'/of» inicial.
export function forma(text, prefixos = [], sufixos = []) {
  let s = treuArticles(suau(text));
  const ps = prefixos.map(suau).filter(Boolean).sort((a, b) => b.length - a.length);
  let treta = false;
  for (const p of ps) {
    const ambEspai = p.endsWith("'") ? p : `${p} `;
    if (s.startsWith(ambEspai) && s.length > ambEspai.length) {
      s = treuArticles(s.slice(ambEspai.length).trimStart());
      treta = true;
      break;
    }
  }
  if (!treta) {
    const ss = sufixos.map(suau).filter(Boolean)
      .flatMap((x) => [`'s ${x}`, `s' ${x}`, ` ${x}`])
      .sort((a, b) => b.length - a.length);
    for (const x of ss) {
      if (s.endsWith(x) && s.length > x.length) {
        s = s.slice(0, -x.length).trimEnd();
        break;
      }
    }
  }
  if (s.length > 2) s = s.replace(/'s$/, '');
  const sensePreposicio = s.replace(/^(?:dels |del |de |d'|of )/, '');
  if (sensePreposicio) s = treuArticles(sensePreposicio);
  return s;
}

const nomesLletres = (s) => s.replace(/[^a-z0-9]/g, '');

// La clau amb què es compara: la forma anterior, només amb lletres i xifres.
// «L'efecte Doppler», «doppler» i «Doppler effect» donen «doppler»; «làser de CO2» i «de CO2», «co2».
export function clau(text, prefixos = [], sufixos = []) {
  return nomesLletres(forma(text, prefixos, sufixos));
}

// Terminacions del castellà i de l'anglès que tenen una equivalent catalana regular.
// N'hi ha prou amb la primera que encaixi a cada paraula.
const TERMINACIONS = [
  [/meter$/, 'metre'], [/metro$/, 'metre'], [/scope$/, 'scopi'], [/scopio$/, 'scopi'],
  [/graph$/, 'graf'], [/grafo$/, 'graf'],
  [/ity$/, 'itat'], [/idad$/, 'itat'],
  [/ismo$/, 'isme'], [/ism$/, 'isme'],
  [/ical$/, 'ic'], [/ico$/, 'ic'],
  [/ance$/, 'ancia'], [/ence$/, 'encia'],
  [/tion$/, 'cio'], [/on$/, 'o'],
  [/ium$/, 'i'], [/io$/, 'i'], [/ino$/, 'i'],
  [/nte$/, 'nt'],
  [/ure$/, 'ura'], [/y$/, 'ia'],
];
const GRAFIES = [[/ph/g, 'f'], [/th/g, 't'], [/y/g, 'i'], [/cu(?=[ao])/g, 'qu']];

function terminacio(paraula) {
  for (const [re, nou] of TERMINACIONS) if (re.test(paraula) && paraula.length > 3) return paraula.replace(re, nou);
  return paraula;
}

// Les claus que podria voler dir algú que escriu en castellà o en anglès:
// «fotón», «photon» → fotó; «entropy» → entropia; «cuántico» → quàntic; «densidad» → densitat.
export function variants(s) {
  const termina = s.split(' ').map(terminacio).join(' ');
  const grafia = (x) => GRAFIES.reduce((acc, [re, nou]) => acc.replace(re, nou), x);
  const k = nomesLletres(s);
  return [...new Set([termina, grafia(s), grafia(termina)].map(nomesLletres))].filter((v) => v && v !== k);
}

// Distància de Damerau–Levenshtein (versió d'alineament òptim de cadenes).
export function distancia(a, b) {
  const n = a.length;
  const m = b.length;
  const d = Array.from({ length: n + 1 }, (_, i) => [i, ...new Array(m).fill(0)]);
  for (let j = 1; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[n][m];
}

// Quantes lletres es poden equivocar segons la llargada: les paraules curtes (muó, pió) han de ser exactes.
export function errorsPermesos(llargada) {
  if (llargada >= 9) return 2;
  if (llargada >= 5) return 1;
  return 0;
}

// Busca la resposta que l'usuari volia dir: primer per errors d'escriptura,
// després per tros (Klitzing → constant de von Klitzing) si només n'hi ha una que encaixi.
function suggereix(k, respostes) {
  let millor = null;
  for (const [kk, r] of respostes) {
    const lim = errorsPermesos(Math.min(k.length, kk.length));
    if (!lim || Math.abs(kk.length - k.length) > lim) continue;
    const d = distancia(k, kk);
    if (d <= lim && (!millor || d < millor.d)) millor = { d, resposta: r };
  }
  if (millor) return millor.resposta;
  if (k.length >= 5) {
    const candidates = new Set();
    for (const [kk, r] of respostes) {
      if (kk !== k && (kk.startsWith(k) || kk.endsWith(k))) candidates.add(r);
    }
    if (candidates.size === 1) return [...candidates][0];
  }
  return null;
}

function busca(k, index) {
  const { respostes, generiques, noValen } = index;
  if (noValen.has(k)) return { tipus: 'novalen', missatge: noValen.get(k).missatge, es: noValen.get(k).es };
  if (generiques.has(k)) return { tipus: 'generica' };
  if (respostes.has(k)) return { tipus: 'encert', resposta: respostes.get(k) };
  return null;
}

// Què passa amb el que ha escrit el jugador.
// tipus: buit · novalen · generica · encert · suggeriment · res
// Primer es busca tal com està escrit; després, les formes castellanes i angleses (variants);
// i al final, la més semblant, que s'ha de confirmar.
export function avalua(fitxa, text) {
  const s = forma(text, fitxa.prefixos, fitxa.sufixos);
  const k = nomesLletres(s);
  if (!k) return { tipus: 'buit' };
  const exacta = busca(k, fitxa.index);
  if (exacta) return exacta;
  const vs = variants(s);
  for (const v of vs) {
    const r = busca(v, fitxa.index);
    if (r) return r;
  }
  for (const v of [k, ...vs]) {
    const r = suggereix(v, fitxa.index.respostes);
    if (r) return { tipus: 'suggeriment', resposta: r };
  }
  return { tipus: 'res' };
}
