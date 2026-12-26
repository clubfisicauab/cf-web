// Carrusel de la portada: passa sol cada 6 segons, amb les fletxes, les barres o lliscant el dit.
// Cada foto es descarrega just abans que li toqui sortir.
document.addEventListener("DOMContentLoaded", function () {
  const carrusel = document.querySelector("[data-carrusel]");
  if (!carrusel) return;

  const fotos = Array.from(carrusel.querySelectorAll(".fotos img"));
  const barres = Array.from(carrusel.querySelectorAll(".barres button"));
  if (fotos.length < 2) return;

  const SEGONS = 6;
  const movimentReduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = 0;
  let demanada = 0;
  let compte = 0;

  function carrega(i) {
    fotos[i].loading = "eager";
    fotos[i].hidden = false;
    return fotos[i].decode().catch(() => {});
  }

  async function mostra(index) {
    const nova = (demanada = (index + fotos.length) % fotos.length);
    compte = 0;
    barres.forEach((b, i) => (i === nova ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    await carrega(nova);
    if (nova !== demanada) return; // mentre es descarregava n'han demanat una altra
    fotos[actual].classList.remove("activa");
    fotos[nova].getBoundingClientRect(); // perquè la foto nova també entri amb la transició
    fotos[nova].classList.add("activa");
    actual = nova;
    carrega((nova + 1) % fotos.length);
  }

  carrusel.querySelector(".anterior").addEventListener("click", () => mostra(demanada - 1));
  carrusel.querySelector(".seguent").addEventListener("click", () => mostra(demanada + 1));
  barres.forEach((b, i) => b.addEventListener("click", () => mostra(i)));

  // Lliscar amb el dit
  let iniciX = 0;
  carrusel.addEventListener("touchstart", (e) => { iniciX = e.touches[0].clientX; }, { passive: true });
  carrusel.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - iniciX;
    if (Math.abs(dx) > 50) mostra(demanada + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // La segona foto espera que la pàgina s'hagi carregat, per no treure pas a la primera
  if (document.readyState === "complete") carrega(1);
  else window.addEventListener("load", () => carrega(1));

  // No passa sola si el carrusel o la pestanya no es veuen, o si s'hi navega amb el teclat
  if (!movimentReduit) {
    setInterval(() => {
      if (document.hidden || carrusel.getBoundingClientRect().bottom <= 0 || carrusel.querySelector(":focus-visible")) return;
      if (++compte >= SEGONS) mostra(demanada + 1);
    }, 1000);
  }
});
