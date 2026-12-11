/**
 * films.js — Choix de la séance : filtres (genre, 4K, langue), recherche en temps réel,
 * (genre, salle 4K ou non, langue), pop-up bande-annonce YouTube au clic sur l'affiche, halo au survol des horaires,
 * et bouton « retour en haut » (défilement doux).
 */
import { chargerFilms } from './donnees.js';
import {
  cheminStatique, echapper, equilibrerTarifs, formatDuree, lireEtat, modifierEtat, urlPage,
} from './etat.js';
import { naviguer } from './commun.js';

const liste = document.querySelector('[data-liste-films]');
const formulaire = document.querySelector('[data-filtres]');
const boutonReset = document.querySelector('[data-reset]');
const resultats = document.querySelector('[data-resultats]');
let films = [];

/** Minuscules, sans accents, pour une recherche tolérante. */
const normaliser = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function criteres() {
  return {
    recherche: normaliser(formulaire.recherche.value).trim(),
    genre: formulaire.genre.value,
    langue: formulaire.langue.value,
    salle: formulaire.salle.value,
  };
}

function seanceCorrespond(s, c) {
  if (c.langue && s.langue !== c.langue) return false;
  if (c.salle === '4k' && !s.format_4k) return false;
  if (c.salle === 'standard' && s.format_4k) return false;
  return true;
}

/* ---------- Rendu ---------- */

function libelleFormat(s) {
  if (s.format_4dx) return '4DX';
  if (s.imax) return 'IMAX';
  if (s.format_4k) return '4K';
  return '';
}

function rendreSeance(film, s, choisie) {
  const format = libelleFormat(s);
  const description = `Séance de ${s.heure}, ${s.langue}${format ? `, ${format}` : ''}, salle ${s.salle}, fin prévue à ${s.fin}${s.pmr ? ', accessible PMR' : ''}`;
  return `<li>
    <button type="button" class="horaire ${choisie ? 'horaire--choisi' : ''}" data-film="${film.id}" data-seance="${s.id}" aria-label="${description}">
      ${format ? `<span class="horaire__format">${format}</span>` : ''}
      <span class="horaire__ligne">
        <span><span class="horaire__heure">${s.heure}</span><span class="horaire__langue">${s.langue}</span></span>
        ${s.pmr ? `<img class="horaire__pmr" src="${cheminStatique('img/pictos/handicap-blanc.png')}" alt="">` : ''}
      </span>
    </button>
  </li>`;
}

function rendreFilm(film, seances, idSeanceChoisie) {
  const titre = echapper(film.titre);
  const badges = [
    film.nouveau ? '<span class="badge badge--nouveau">Nouveau</span>' : '',
    film.frisson ? '<span class="badge badge--frisson">Frisson</span>' : '',
  ].join('');
  return `
    <article class="film" id="film-${film.id}" aria-labelledby="titre-${film.id}">
      <div class="film__entete">
        <button type="button" class="film__affiche" data-bande-annonce="${film.id}" aria-label="Voir la bande-annonce de ${titre}">
          <img src="${cheminStatique(film.affiche)}" alt="Affiche du film ${titre}" width="68" height="90" loading="lazy">
          <span class="film__lecture" aria-hidden="true"><span>▶</span></span>
        </button>
        <div class="film__infos">
          ${badges ? `<div class="film__badges">${badges}</div>` : ''}
          <h2 class="film__titre" id="titre-${film.id}">${titre}</h2>
          <p class="film__meta">
            <span>${film.genres.map(echapper).join(', ')}</span>
            <span>(${formatDuree(film.duree)})</span>
            ${film.age ? `<span class="pastille" title="Déconseillé aux moins de ${film.age} ans">-${film.age}<span class="visuellement-cache"> ans</span></span>` : ''}
            ${film.avertissement ? '<span class="pastille pastille--alerte" title="Avertissement : des scènes peuvent heurter la sensibilité des spectateurs">!<span class="visuellement-cache">Avertissement : scènes pouvant heurter la sensibilité</span></span>' : ''}
          </p>
        </div>
      </div>
      <ul class="seances">${seances.map((s) => rendreSeance(film, s, s.id === idSeanceChoisie)).join('')}</ul>
    </article>`;
}

function appliquerFiltres() {
  const c = criteres();
  const idChoisi = lireEtat().seance?.id;
  const visibles = films
    .filter((f) => !c.genre || f.genres.includes(c.genre))
    .filter((f) => !c.recherche || normaliser(`${f.titre} ${f.genres.join(' ')}`).includes(c.recherche))
    .map((f) => ({ film: f, seances: f.seances.filter((s) => seanceCorrespond(s, c)) }))
    .filter(({ seances }) => seances.length > 0);

  liste.innerHTML = visibles.length
    ? visibles.map(({ film, seances }) => rendreFilm(film, seances, idChoisi)).join('')
    : '<p class="aucun-resultat">Aucune séance ne correspond à votre recherche.</p>';
  resultats.textContent = `${visibles.length} film${visibles.length > 1 ? 's' : ''} trouvé${visibles.length > 1 ? 's' : ''}`;
  boutonReset.hidden = !(c.recherche || c.genre || c.langue || c.salle);
  formulaire.querySelectorAll('select, input').forEach((champ) => {
    champ.closest('.filtre').classList.toggle('filtre--actif', Boolean(champ.value));
  });
}

/* ---------- Halo lumineux qui suit le curseur sur les horaires ---------- */

liste.addEventListener('pointermove', (evt) => {
  const horaire = evt.target.closest('.horaire');
  if (!horaire) return;
  const r = horaire.getBoundingClientRect();
  horaire.style.setProperty('--x', `${evt.clientX - r.left}px`);
  horaire.style.setProperty('--y', `${evt.clientY - r.top}px`);
});

/* ---------- Bande-annonce ---------- */

const dialogueVideo = document.getElementById('dialogue-video');
const zoneVideo = dialogueVideo.querySelector('[data-video]');
const lienVideo = dialogueVideo.querySelector('[data-video-lien]');

function ouvrirBandeAnnonce(film) {
  dialogueVideo.querySelector('#dialogue-video-titre').textContent = `Bande-annonce : ${film.titre}`;
  const id = encodeURIComponent(film.bande_annonce);
  zoneVideo.innerHTML = id
    ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0"
        title="Bande-annonce de ${echapper(film.titre)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    : '';
  const recherche = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${film.titre} bande annonce`)}`;
  lienVideo.innerHTML = `<a href="${id ? `https://www.youtube.com/watch?v=${id}` : recherche}" target="_blank" rel="noopener">Ouvrir sur YouTube</a>`;
  dialogueVideo.showModal();
}
// Vider l'iframe à la fermeture coupe le son
dialogueVideo.addEventListener('close', () => { zoneVideo.innerHTML = ''; });
dialogueVideo.querySelector('[data-fermer-video]').addEventListener('click', () => dialogueVideo.close());
dialogueVideo.addEventListener('click', (evt) => { if (evt.target === dialogueVideo) dialogueVideo.close(); });

/* ---------- Choix de la séance ---------- */

function choisirSeance(idFilm, idSeance) {
  const film = films.find((f) => f.id === idFilm);
  const seance = film?.seances.find((s) => s.id === idSeance);
  if (!seance) return;
  modifierEtat((etat) => {
    const memeSeance = etat.seance?.id === seance.id;
    const { seances, ...infosFilm } = film;
    etat.film = infosFilm;
    etat.seance = seance;
    if (!memeSeance) {
      // Nouvelle séance : les places de l'ancienne ne sont plus valables (les snacks sont conservés)
      etat.places = [];
      etat.tarifs = { plein: 0, matin: 0, enfant: 0 };
    }
    equilibrerTarifs(etat);
    etat.etape = 'places';
  });
  naviguer(urlPage('places'));
}

liste.addEventListener('click', (evt) => {
  const horaire = evt.target.closest('[data-seance]');
  if (horaire) { choisirSeance(horaire.dataset.film, horaire.dataset.seance); return; }
  const affiche = evt.target.closest('[data-bande-annonce]');
  if (affiche) ouvrirBandeAnnonce(films.find((f) => f.id === affiche.dataset.bandeAnnonce));
});

/* ---------- Retour en haut (défilement doux) ---------- */

const boutonHaut = document.querySelector('[data-retour-haut]');
window.addEventListener('scroll', () => { boutonHaut.hidden = window.scrollY < 400; }, { passive: true });
boutonHaut.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.getElementById('contenu').focus({ preventScroll: true });
});

/* ---------- Initialisation ---------- */

async function initialiser() {
  try {
    films = await chargerFilms();
  } catch (erreur) {
    liste.innerHTML = '<p class="aucun-resultat">Le catalogue n\'a pas pu être chargé.</p>';
    console.error(erreur);
    return;
  }
  const genres = [...new Set(films.flatMap((f) => f.genres))].sort((a, b) => a.localeCompare(b, 'fr'));
  formulaire.genre.insertAdjacentHTML('beforeend', genres.map((g) => `<option value="${echapper(g)}">${echapper(g)}</option>`).join(''));

  formulaire.addEventListener('input', appliquerFiltres);
  formulaire.addEventListener('submit', (evt) => evt.preventDefault());
  formulaire.addEventListener('reset', () => window.setTimeout(appliquerFiltres));
  appliquerFiltres();

  // Arrivée depuis « Réserver maintenant » : le film du slider est mis en évidence
  const cible = window.location.hash && document.querySelector(window.location.hash);
  if (cible) {
    cible.classList.add('film--surbrillance');
    cible.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

initialiser();
