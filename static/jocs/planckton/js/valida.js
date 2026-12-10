// Planckton: normalització i comprovació de respostes.
// Pur (sense DOM): el fan servir el joc, els tests i les eines.

const GREGUES = {
  'α': 'alfa', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'ε': 'epsilon', 'ζ': 'zeta',
  'η': 'eta', 'θ': 'theta', 'κ': 'kappa', 'λ': 'lambda', 'μ': 'mu', 'µ': 'mu', 'ν': 'nu',
  'ξ': 'xi', 'π': 'pi', 'ρ': 'rho', 'σ': 'sigma', 'ς': 'sigma', 'τ': 'tau', 'υ': 'ipsilon',
  'φ': 'fi', 'χ': 'khi', 'ψ': 'psi', 'ω': 'omega', 'ħ': 'h barra',
};

const ARTICLES = ['el ', 'la ', 'els ', 'les ', 'un ', 'una ', "l'"];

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

// La clau amb què es compara: sense articles, sense el prefix de la pregunta,
// sense un «de/del/dels/d'» inicial i només lletres i xifres.
// «L'efecte Doppler» i «doppler» donen «doppler»; «làser de CO2» i «de CO2», «co2».
export function clau(text, prefixos = []) {
  let s = treuArticles(suau(text));
  const ps = prefixos.map(suau).filter(Boolean).sort((a, b) => b.length - a.length);
  for (const p of ps) {
    const ambEspai = p.endsWith("'") ? p : `${p} `;
    if (s.startsWith(ambEspai) && s.length > ambEspai.length) {
      s = treuArticles(s.slice(ambEspai.length).trimStart());
      break;
    }
  }
  const sensePreposicio = s.replace(/^(?:dels |del |de |d')/, '');
  if (sensePreposicio) s = treuArticles(sensePreposicio);
  return s.replace(/[^a-z0-9]/g, '');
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

// Què passa amb el que ha escrit el jugador.
// tipus: buit · novalen · generica · encert · suggeriment · res
export function avalua(fitxa, text) {
  const k = clau(text, fitxa.prefixos);
  if (!k) return { tipus: 'buit' };
  const { respostes, generiques, noValen } = fitxa.index;
  if (noValen.has(k)) return { tipus: 'novalen', missatge: noValen.get(k) };
  if (generiques.has(k)) return { tipus: 'generica' };
  if (respostes.has(k)) return { tipus: 'encert', resposta: respostes.get(k) };
  const s = suggereix(k, respostes);
  if (s) return { tipus: 'suggeriment', resposta: s };
  return { tipus: 'res' };
}
