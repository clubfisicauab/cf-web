// Planctometre: codificació dels fitxers de cada dia a la web publicada.
// No és xifratge: només evita que les respostes es puguin llegir d'un cop d'ull
// o trobar amb el cercador de GitHub. Qui llegeixi aquest codi les pot descodificar.

// «planckton» és el primer nom del joc; es pot deixar així.
const clauDe = (data) => new TextEncoder().encode(`planckton:${data}`);

function barreja(bytes, clau) {
  return bytes.map((b, i) => b ^ clau[i % clau.length]);
}

export function codifica(text, data) {
  const bytes = barreja(new TextEncoder().encode(text), clauDe(data));
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

export function descodifica(text, data) {
  const s = atob(String(text).trim());
  const bytes = Uint8Array.from(s, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(barreja(bytes, clauDe(data)));
}
