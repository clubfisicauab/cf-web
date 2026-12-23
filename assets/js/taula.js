// La taula de la fira (secció Projectes de la portada): es poden moure les peces, tirar els daus,
// agafar cartes i estirar la maqueta de Lorentz. Tot es mesura en centèsimes de l'amplada de la
// taula (cqw), i així queda igual a qualsevol pantalla.
document.addEventListener("DOMContentLoaded", () => {
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const suau = x => x * x * x * (x * (6 * x - 15) + 10);
  const sec = $('.taula'), IMG = sec.dataset.imatges, camp = $('.taula-dins', sec), tauler = $('.tauler', camp), endreca = $('.endreca', sec);
  const notaJoc = $('.nota-joc', camp), notaMaq = $('.nota-maq', camp), textJoc = notaJoc.textContent, textMaq = notaMaq.textContent;
  const espera = ms => new Promise(r => setTimeout(r, quiet ? 0 : ms)), atzar = (a, b) => a + Math.random() * (b - a);
  const est = new Map(); let z = 50;

  /* On és cada peça: X, Y, W i R surten del full d'estil; dx, dy, dr i s són el que s'ha mogut */
  const llegeix = p => { const c = getComputedStyle(p), v = n => parseFloat(c.getPropertyValue(n)) || 0; Object.assign(est.get(p), { X: v('--X'), Y: v('--Y'), W: v('--W'), R: v('--R') }); };
  const nova = (p, extra) => { est.set(p, { dx: 0, dy: 0, dr: 0, s: 1, cas: null, ...extra }); llegeix(p); agafable(p); };
  const pinta = p => { const e = est.get(p); for (const k of ['dx', 'dy', 'dr', 's']) p.style.setProperty('--' + k, e[k]); };
  const mogut = () => { endreca.hidden = false; };
  const vola = (p, ms = 600) => { p.classList.add('vola'); clearTimeout(p.fiVol); p.fiVol = setTimeout(() => p.classList.remove('vola'), ms + 50); };

  /* Les 32 caselles i el detector, seguint l'espiral del tauler */
  const COL = [152, 311, 470, 629, 789, 948].map(n => n / 1100 - .5);
  const CASELLES = [];
  const tram = (f, c, df, dc, n) => { for (let k = 0; k < n; k++) CASELLES.push([COL[c + dc * k], COL[f + df * k]]); };
  tram(0, 0, 0, 1, 6); tram(1, 5, 1, 0, 5); tram(5, 4, 0, -1, 5); tram(4, 0, -1, 0, 4); tram(1, 1, 0, 1, 4); tram(2, 4, 1, 0, 3); tram(4, 3, 0, -1, 3); tram(3, 1, -1, 0, 2);
  CASELLES.push([0, -.015]);
  const DETECTOR = 32, PREGUNTA = [2, 5, 7, 10, 18, 21, 26], CARTA = [8, 22], TEMPESTA = [12, 14, 17, 20, 23, 25], XOC = [4, 9, 13, 16, 24, 28];
  const alTauler = (k) => { const t = est.get(tauler), a = (t.R + t.dr) * Math.PI / 180, [x, y] = CASELLES[k]; return [t.X + t.W / 2 + t.dx + t.W * (x * Math.cos(a) - y * Math.sin(a)), t.Y + t.W / 2 + t.dy + t.W * (x * Math.sin(a) + y * Math.cos(a))]; };
  const seu = p => { const e = est.get(p); if (e.cas === null) return; const [x, y] = alTauler(e.cas); e.dx = x - e.X - e.W / 2; e.dy = y - e.Y - e.W / 2; pinta(p); };

  /* Agafar i deixar anar */
  function agafable(p) {
    let ini = null;
    p.addEventListener('pointerdown', ev => {
      const e = est.get(p); e.mogut = false;
      if (ev.button || ev.target.closest('a,.estira') || (ev.pointerType === 'touch' && p.matches('.gran')) || (p === michi && tirant)) return;
      ini = { x: ev.clientX, y: ev.clientY, dx: e.dx, dy: e.dy, u: camp.clientWidth / 100, h: p.offsetHeight, m: camp.getBoundingClientRect().left };
      p.style.zIndex = ++z; p.classList.remove('vola'); p.classList.add('agafada'); p.setPointerCapture(ev.pointerId);
      if (p === tauler) fitxes.forEach(f => { if (est.get(f).cas !== null) f.style.zIndex = ++z; });
    });
    p.addEventListener('pointermove', ev => {
      if (!ini) return; const e = est.get(p), { u } = ini;
      if (!e.mogut && Math.hypot(ev.clientX - ini.x, ev.clientY - ini.y) < 5) return;
      e.mogut = true; e.cas = null; mogut();
      const cx = e.X + e.W / 2, cy = e.Y + ini.h / u / 2, marge = Math.min(ini.m, 90) / u;   /* el centre no surt mai de la taula */
      e.dx = Math.max(-marge, Math.min(100 + marge, cx + ini.dx + (ev.clientX - ini.x) / u)) - cx;
      e.dy = Math.max(-4, Math.min(camp.clientHeight / u + 4, cy + ini.dy + (ev.clientY - ini.y) / u)) - cy;
      pinta(p); if (p === tauler) fitxes.forEach(seu);
    });
    const deixa = () => {
      if (!ini) return; ini = null; p.classList.remove('agafada');
      const e = est.get(p); if (!e.mogut || !fitxes.includes(p)) return;
      const x = e.X + e.W / 2 + e.dx, y = e.Y + e.W / 2 + e.dy, d = CASELLES.map((_, k) => { const [a, b] = alTauler(k); return Math.hypot(a - x, b - y); }), k = d.indexOf(Math.min(...d));
      if (d[k] < est.get(tauler).W * (k === DETECTOR ? .13 : .085)) { e.cas = k; vola(p, 200); seu(p); }
    };
    p.addEventListener('pointerup', deixa); p.addEventListener('pointercancel', deixa);
    p.ondragstart = () => false;
  }
  const clic = (p, fes) => p.addEventListener('click', () => { const e = est.get(p); if (e.mogut) { e.mogut = false; return; } fes(); });

  const fitxes = $$('.fitxa', camp), michi = $('[data-michi]', camp); let tirant = false;
  $$('.peca', camp).forEach(p => nova(p));
  const cas0 = f => f.dataset.casella === undefined ? null : +f.dataset.casella;
  const colloca = () => { for (const p of est.keys()) llegeix(p); fitxes.forEach(seu); };
  fitxes.forEach(f => { est.get(f).cas = cas0(f); }); fitxes.forEach(seu);
  matchMedia('(max-width:720px)').addEventListener('change', colloca);

  /* Daus: un cub de debò, que rodola fins a la cara que toca */
  const daus = $$('.dau', camp), CARA = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
  const gira = (d, n, voltes = 0) => { const c = d.firstElementChild, a = CARA[n], v = d.gir || [0, 0]; d.gir = v.map((g, k) => a[k] + 360 * (Math.round((g - a[k]) / 360) + voltes * (k ? 1 : -1))); c.style.transform = `translateZ(calc(var(--W)*-.5cqw)) rotateX(-9deg) rotateY(11deg) rotateX(${d.gir[0]}deg) rotateY(${d.gir[1]}deg)`; };
  gira(daus[0], 5); gira(daus[1], 3);
  const salta = (p, alt, ms) => { if (!quiet) p.animate([{ translate: '0 0' }, { translate: `0 ${-alt}cqw`, easing: 'ease-in' }, { translate: '0 0' }], { duration: ms, easing: 'ease-out' }); };
  async function camina(fins) {
    const e = est.get(michi), pas = Math.sign(fins - e.cas);
    while (e.cas !== fins) { e.cas += pas; vola(michi, 190); seu(michi); salta(michi, 1.6, 190); await espera(215); }
  }
  const km = k => (15 * (DETECTOR - k) / DETECTOR).toFixed(1).replace('.', ',');
  async function tira() {
    if (tirant) return; tirant = true; mogut();
    const n = daus.map(() => 1 + Math.floor(Math.random() * 6)), e = est.get(michi);
    daus.forEach((d, k) => { gira(d, n[k], 2); salta(d, 5 + k, 620 + 90 * k); est.get(d).dr = atzar(-24, 24); vola(d, 800); pinta(d); });
    if (e.cas === null || e.cas === DETECTOR) { e.cas = 0; vola(michi); michi.style.zIndex = ++z; seu(michi); }
    await espera(950);
    notaJoc.textContent = `Un ${n[0]} i un ${n[1]}: ${n[0] + n[1]} caselles avall.`;
    michi.style.zIndex = ++z; await camina(Math.min(DETECTOR, e.cas + n[0] + n[1]));
    let diu = '';
    if (e.cas === 30) { await espera(350); await camina(26); diu = ' La muntanya et fa recular quatre caselles.'; }
    const k = e.cas;
    if (k === DETECTOR) notaJoc.textContent = 'El Michi ha arribat al detector! Torna a tirar i neix un altre muó.';
    else {
      const pre = PREGUNTA.includes(k), car = CARTA.includes(k);
      diu += pre ? ' Toca pregunta: obre la carta.' : car ? " Et toca una carta d'esdeveniment." : TEMPESTA.includes(k) ? " Una tempesta et dona 2 d'energia." : XOC.includes(k) ? " Un xoc amb l'aire et treu 2 d'energia." : k === 11 ? ' Frenada de cop: perds la meitat de l\'energia.' : '';
      notaJoc.textContent = `El Michi és a ${km(k)} km de terra.${diu}`;
      if (pre) await agafaCarta('fmd'[Math.floor(Math.random() * 3)]); else if (car) await agafaCarta('e');
    }
    tirant = false;
  }
  daus.forEach(d => clic(d, tira));

  /* Cartes: cada pila en té unes quantes de les de debò */
  const CARTES = {
    f: ['Què va més ràpid, la llum o el so?', "A l'eclipsi del passat agost, què teníem davant: el Sol o la Lluna?", 'Què és un forat negre?'],
    m: ['Què allibera més energia: la fusió o la fissió nuclear?', 'Quina és la força fonamental que actua entre els electrons?', "L'univers s'expandeix o es contrau?"],
    d: ['A velocitats relativistes, el temps es dilata o es contrau?', "Digues el nom de l'antipartícula d'un electró.", "Digues el nom d'un bosó."],
    e: ['Partícula Oh-My-God', "Vens d'un kaó", 'Només els muons continuen', "L'estratosfera s'escalfa", 'Baixa la pressió', 'Tempesta solar', 'Arribes inclinat', 'Xoc amb un nucli', 'Radiació de frenada'],
  };
  const seguent = { f: 0, m: 0, d: 0, e: 1 }, obertes = $$('.carta', camp), LLOC = obertes[0].getAttribute('style'), inicial = obertes[0];
  const piles = Object.fromEntries($$('[data-pila]', camp).map(p => [p.dataset.pila, p]));
  async function agafaCarta(t) {
    const pila = piles[t], n = seguent[t]++ % CARTES[t].length, src = `${IMG}cartes/${t}${n + 1}.webp`, i = new Image(); i.src = src; await i.decode().catch(() => {});
    const c = document.createElement('button'); c.type = 'button'; c.className = 'peca carta tapada'; c.setAttribute('style', LLOC);
    c.innerHTML = `<span class="cares"><img src="${src}" width="696" height="990" alt="" draggable="false"><img src="${IMG}cartes/r${t}.webp" width="696" height="990" alt="" draggable="false"></span>`;
    c.dataset.tipus = t; c.dataset.titol = CARTES[t][n]; camp.append(c); nova(c); llegible(c); mogut();
    const e = est.get(c), q = est.get(pila); Object.assign(e, { dx: q.X + q.W / 2 + q.dx - e.X - e.W / 2, dy: q.Y + q.W * .71 + q.dy - e.Y - e.W * .71, dr: q.R - e.R, s: q.W / e.W }); pinta(c); c.style.zIndex = ++z;
    c.getBoundingClientRect(); vola(c, 650); c.classList.remove('tapada');
    Object.assign(e, { dx: atzar(-1.2, 1.2), dy: atzar(-.8, 1.6), dr: atzar(-7, 11), s: 1 }); pinta(c);
    obertes.push(c); if (obertes.length > 5) treu(obertes.splice(1, 1)[0]);   /* la primera és la que hi ha sempre */
    await espera(650);
  }
  const treu = c => { est.delete(c); if (quiet) return c.remove(); c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).onfinish = () => c.remove(); };
  for (const t in piles) clic(piles[t], () => agafaCarta(t));

  /* Llegir una carta: s'aixeca de la taula, i en tocar-la gira cap per avall, que és on hi ha la resposta */
  const dl = $('.lectura'), gran = $('.carta-gran', dl), ajuda = $('p', dl); let origen = null, volta = 0;
  const desDe = c => { const a = c.getBoundingClientRect(), b = gran.getBoundingClientRect(), e = est.get(c); return `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${c.offsetWidth / b.width}) rotate(${e.R + e.dr}deg)`; };
  function llegible(c) { c.setAttribute('aria-label', `Llegeix la carta: ${c.dataset.titol}`); clic(c, () => {
    origen = c; volta = 0; gran.style.rotate = '0deg'; const im = $('img', gran); im.src = $('img', c).src; im.alt = c.dataset.titol;
    const es = c.dataset.tipus !== 'e'; ajuda.hidden = !es; gran.setAttribute('aria-label', es ? 'Gira la carta per llegir la resposta' : 'Torna la carta a la taula');
    dl.showModal(); c.style.visibility = 'hidden'; if (!quiet) gran.animate([{ transform: desDe(c) }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }); }
  const torna = async () => {
    if (!origen) return; const c = origen; origen = null;
    if (!quiet) { gran.style.rotate = volta + 'deg'; await gran.animate([{ transform: 'none' }, { transform: `rotate(${-(volta % 360)}deg) ${desDe(c)}` }], { duration: 300, easing: 'ease-in' }).finished.catch(() => {}); }
    c.style.visibility = ''; dl.close();
  };
  gran.onclick = () => { if (origen?.dataset.tipus === 'e') return torna(); volta += 180; gran.style.rotate = volta + 'deg'; };
  $('[data-torna]', dl).onclick = torna;
  dl.onclick = e => { if (e.target === dl) torna(); };
  dl.oncancel = e => { e.preventDefault(); torna(); };
  llegible(inicial);

  /* ---- Maqueta de Lorentz ----
     La base és el model 3D de debò; les guies cauen on hi ha les ranures. Són paral·leles a la llum:
     u = t - x, v = t + x. Quan algú es mou a velocitat β, u es multiplica per e^η i v per e^-η (tanh η = β),
     i cada junta segueix la seva hipèrbola uv = constant. */
  const maq = $('.lorentz', camp), el = $('svg', maq), G = [.172, .3295, .487], MAX = Math.atanh(.5), A = 102 / Math.SQRT2;
  const svg = (nom, atr, pare) => { const e = document.createElementNS('http://www.w3.org/2000/svg', nom); for (const k in atr) e.setAttribute(k, atr[k]); pare.append(e); return e; };
  const pt = (u, v) => [80 + A * (v - u), 80 - A * (u + v - 1)];
  const U = (i, eta) => i === 'a' ? 0 : i === 'z' ? 1 : G[i] * Math.exp(eta), V = (j, eta) => U(j, -eta);
  const ombra = svg('g', { class: 'ombres' }, el), linies = svg('g', {}, el), juntes = svg('g', {}, el);
  const guies = [0, 1, 2].flatMap(k => [[k, null], [null, k]]).map(([i, j]) => ({ i, j, e: [svg('line', { class: 'ombra' }, ombra), svg('line', { class: 'spaghetti' }, linies), svg('line', { class: 'estira' }, linies)] }));
  const punts = []; for (const i of [0, 1, 2]) for (const p of [[i, 'a'], [i, 'z'], ['a', i], ['z', i], [i, 0], [i, 1], [i, 2]]) punts.push(p);
  const js = punts.map(([i, j]) => ({ i, j, e: svg('image', { href: `${IMG}lorentz-junta.webp`, width: 19, height: 19, x: -9.5, y: -9.5, class: 'estira' }, juntes) }));
  let eta = 0, demo = 0;
  function mou(n) {
    eta = Math.max(-MAX, Math.min(MAX, n));
    for (const g of guies) { const a = g.i === null ? pt(0, V(g.j, eta)) : pt(U(g.i, eta), 0), b = g.i === null ? pt(1, V(g.j, eta)) : pt(U(g.i, eta), 1); for (const l of g.e) { l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); } }
    for (const q of js) q.e.setAttribute('transform', `translate(${pt(U(q.i, eta), V(q.j, eta)).map(x => x.toFixed(2))})`);
    const b = Math.tanh(eta), t = Math.abs(b).toFixed(2).replace('.', ','), quietud = t === '0,00';
    el.setAttribute('aria-valuenow', b.toFixed(2)); el.setAttribute('aria-valuetext', quietud ? 'quiet' : `${t} c cap a ${b > 0 ? 'la dreta' : "l'esquerra"}`);
    if (!demo) notaMaq.textContent = quietud ? textMaq : `Així ho veu algú que va a ${t} c cap a ${b > 0 ? 'la dreta' : "l'esquerra"}.`;
  }
  const num = x => typeof x === 'number';
  const etaDe = (g, ev) => {
    const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(el.getScreenCTM().inverse()), d = (q.x - 80) / A, s = 1 - (q.y - 80) / A, u = (s - d) / 2, v = (s + d) / 2;
    const lluny = n => (num(g.i) ? (U(g.i, n) - u) ** 2 : 0) + (num(g.j) ? (V(g.j, n) - v) ** 2 : 0);   /* el punt de la hipèrbola més a prop del cursor */
    let millor = 0, pas = MAX / 12; for (let n = -MAX; n <= MAX; n += pas) if (lluny(n) < lluny(millor)) millor = n;
    for (; pas > 1e-4; pas /= 2) for (const n of [millor - pas, millor + pas]) if (lluny(n) < lluny(millor)) millor = n;
    return millor;
  };
  for (const g of [...guies.map(g => ({ i: g.i, j: g.j, e: g.e[2] })), ...js]) {
    let des = null;
    g.e.addEventListener('pointerdown', ev => { if (ev.button) return; demo = 0; des = eta - etaDe(g, ev); g.e.setPointerCapture(ev.pointerId); el.classList.add('estirant'); });
    g.e.addEventListener('pointermove', ev => { if (des !== null) { mou(des + etaDe(g, ev)); mogut(); } });
    const prou = () => { des = null; el.classList.remove('estirant'); }; g.e.addEventListener('pointerup', prou); g.e.addEventListener('pointercancel', prou);
  }
  el.addEventListener('keydown', ev => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key]; if (!d) return; ev.preventDefault(); demo = 0; mou(eta + d * .05); mogut(); });
  /* Porta la maqueta fins a «fi» o la fa anar i tornar un cop */
  function anima(f, ms) { const meu = demo = performance.now(); const pas = t => { if (demo !== meu) return; const x = Math.min(1, Math.max(0, (t - meu) / ms)); if (x === 1) demo = 0; mou(f(x)); if (x < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); }
  mou(0);

  endreca.onclick = () => {
    if (tirant) return; endreca.hidden = true; notaJoc.textContent = textJoc;
    obertes.splice(0).forEach(c => { if (c !== inicial) treu(c); }); obertes.push(inicial);
    for (const [p, e] of est) { Object.assign(e, { dx: 0, dy: 0, dr: 0, s: 1, cas: fitxes.includes(p) ? cas0(p) : null }); vola(p); p.style.zIndex = ''; pinta(p); }
    fitxes.forEach(seu); const de = eta; if (quiet) mou(0); else anima(x => de * (1 - suau(x)), 600);
  };

  /* La primera vegada que es veu, algú para la taula */
  if (!quiet) {
    const ps = $$('.peca', camp); ps.forEach(p => { p.style.opacity = 0; });
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      ps.forEach((p, k) => { p.style.opacity = ''; p.animate([{ opacity: 0, translate: '0 -2.4cqw', scale: 1.08 }, { opacity: 1, translate: '0 0', scale: 1 }], { duration: 380, delay: k * 45, fill: 'backwards', easing: 'cubic-bezier(.3,0,.3,1)' }); });
      setTimeout(() => { if (!demo && !eta) anima(x => .38 * Math.sin(2 * Math.PI * suau(x)), 3600); }, ps.length * 45 + 500);
    }, { rootMargin: '0px 0px -30% 0px' }).observe(camp);
  }
});
