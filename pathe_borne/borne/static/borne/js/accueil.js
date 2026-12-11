/**
 * accueil.js — Page d'accueil : slider plein écran des films en vedette
 * et carte « Reprendre ma réservation » (visible seulement si une réservation existe).
 */
import { chargerFilms } from './donnees.js';
import {
  annulerTout, cheminStatique, echapper, formatDuree, formatPrix, lireEtat, reservationEnCours, totalCommande, urlPage,
} from './etat.js';
import { naviguer } from './commun.js';
import { creerSlider } from './slider.js';

async function initialiserSlider() {
  const racine = document.querySelector('[data-slider]');
  const lienReserver = document.querySelector('[data-lien-reserver]');
  const legende = document.querySelector('[data-slider-legende]');
  try {
    const films = await chargerFilms();
    racine.querySelector('[data-slider-piste]').innerHTML = films.map((f) => `
      <li class="hero__slide" role="group" aria-roledescription="diapositive" aria-label="${echapper(f.titre)}"
          style="background-image:url('${cheminStatique(f.image_vedette)}')"></li>`).join('');

    creerSlider(racine, films.length, (i) => {
      const f = films[i];
      legende.innerHTML = `À l'affiche : <strong>${echapper(f.titre)}</strong> · ${f.genres.map(echapper).join(', ')} · ${formatDuree(f.duree)}`;
      lienReserver.href = `${urlPage('films')}#film-${f.id}`;
    });
  } catch (erreur) {
    legende.textContent = 'Les films en vedette n\'ont pas pu être chargés.';
    console.error(erreur);
  }
}

function majReprise() {
  const bloc = document.querySelector('[data-reprise]');
  const etat = lireEtat();
  if (!reservationEnCours(etat)) { bloc.hidden = true; return; }
  const morceaux = etat.seance
    ? [`<strong>${echapper(etat.film.titre)}</strong>`, `séance de ${echapper(etat.seance.heure)}`]
    : ['<strong>Snacks</strong>'];
  if (etat.places.length) morceaux.push(`${etat.places.length} place(s)`);
  if (etat.snacks.length) morceaux.push(`${etat.snacks.reduce((s, p) => s + p.quantite, 0)} snack(s)`);
  morceaux.push(`total ${formatPrix(totalCommande(etat))}`);
  bloc.querySelector('[data-reprise-detail]').innerHTML = morceaux.join(' · ');
  bloc.hidden = false;
}

document.querySelector('[data-reprendre]').addEventListener('click', () => {
  const etat = lireEtat();
  naviguer(urlPage(etat.etape ?? (etat.seance ? 'places' : 'snacks')));
});
document.addEventListener('etat:maj', majReprise);

// Une commande déjà payée est terminée : retour à l'accueil = nouvelle commande
if (lireEtat().commande) annulerTout();

majReprise();
initialiserSlider();
