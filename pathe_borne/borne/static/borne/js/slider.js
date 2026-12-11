/**
 * slider.js — Carrousel plein écran accessible, à défilement automatique.
 * - fondu enchaîné toutes les 6 s, en pause au survol / focus / bouton pause
 * - flèches, points de navigation, clavier (← →) et glissement tactile
 * - « surChangement(index) » permet à la page de mettre à jour la légende et le lien
 */
const INTERVALLE = 6000;

export function creerSlider(racine, nombre, surChangement = () => {}) {
  const slides = [...racine.querySelector('[data-slider-piste]').children];
  const points = racine.querySelector('[data-slider-points]');
  const boutonPause = racine.querySelector('[data-slider-pause]');
  const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let minuteur = null;
  let enPauseUtilisateur = mouvementReduit; // pas de défilement automatique si les animations sont réduites
  let survol = false;

  points.innerHTML = Array.from({ length: nombre }, (_, i) =>
    `<button type="button" class="hero__point" aria-label="Afficher le film ${i + 1} sur ${nombre}"></button>`).join('');
  const boutonsPoints = [...points.children];

  function afficher(nouvelIndex) {
    index = (nouvelIndex + nombre) % nombre;
    slides.forEach((slide, i) => {
      slide.classList.toggle('hero__slide--active', i === index);
      slide.setAttribute('aria-hidden', String(i !== index));
    });
    boutonsPoints.forEach((b, i) => b.setAttribute('aria-current', String(i === index)));
    surChangement(index);
  }

  function arreter() { window.clearInterval(minuteur); minuteur = null; }
  function demarrer() {
    arreter();
    if (!enPauseUtilisateur && !survol) minuteur = window.setInterval(() => afficher(index + 1), INTERVALLE);
  }
  function navigationManuelle(nouvelIndex) { afficher(nouvelIndex); demarrer(); }

  racine.querySelector('[data-slider-prec]').addEventListener('click', () => navigationManuelle(index - 1));
  racine.querySelector('[data-slider-suiv]').addEventListener('click', () => navigationManuelle(index + 1));
  boutonsPoints.forEach((b, i) => b.addEventListener('click', () => navigationManuelle(i)));

  function majBoutonPause() {
    boutonPause.setAttribute('aria-pressed', String(enPauseUtilisateur));
    boutonPause.querySelector('[aria-hidden]').textContent = enPauseUtilisateur ? '▶' : '❚❚';
    boutonPause.querySelector('.visuellement-cache').textContent = enPauseUtilisateur
      ? 'Relancer le défilement' : 'Mettre en pause le défilement';
  }
  boutonPause.addEventListener('click', () => { enPauseUtilisateur = !enPauseUtilisateur; majBoutonPause(); demarrer(); });
  majBoutonPause();

  const controles = racine.querySelector('.hero__controles');
  controles.addEventListener('mouseenter', () => { survol = true; arreter(); });
  controles.addEventListener('mouseleave', () => { survol = false; demarrer(); });
  controles.addEventListener('focusin', () => { survol = true; arreter(); });
  controles.addEventListener('focusout', (evt) => {
    if (!controles.contains(evt.relatedTarget)) { survol = false; demarrer(); }
  });
  racine.addEventListener('keydown', (evt) => {
    if (evt.target.closest('input, textarea')) return;
    if (evt.key === 'ArrowLeft') navigationManuelle(index - 1);
    if (evt.key === 'ArrowRight') navigationManuelle(index + 1);
  });

  // Glissement tactile (borne)
  let departX = null;
  racine.addEventListener('pointerdown', (evt) => { departX = evt.clientX; });
  racine.addEventListener('pointerup', (evt) => {
    if (departX === null) return;
    const delta = evt.clientX - departX;
    if (Math.abs(delta) > 60) navigationManuelle(index + (delta < 0 ? 1 : -1));
    departX = null;
  });

  afficher(0);
  demarrer();
}
