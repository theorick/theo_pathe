/**
 * etape.js — Éléments communs aux écrans de réservation (maquette « écran coupé en deux ») :
 * panneau du film à gauche, salle en haut à droite, barre « Total à régler / Continuer »,
 * et récapitulatif du panier (« Mes tarifs » / « Mon panier ») mis à jour en temps réel.
 */
import {
  MAX_PAR_PRODUIT, TARIFS, CODES_PROMO, cheminStatique, echapper, formatPrix, lireEtat,
  modifierEtat, remiseBillets, totalCommande, urlPage,
} from './etat.js';
import { naviguer } from './commun.js';

const mouvementReduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Panneau du film ---------- */

function rendrePanneau(etat) {
  const { film, seance } = etat;
  if (!film || !seance) {
    // Achat de snacks seuls (sans séance) : panneau « Boutique »
    document.querySelector('[data-panneau-fond]').style.backgroundImage = `url("${cheminStatique('img/snacks/menu_duo.png')}")`;
    document.querySelector('[data-panneau-titre]').textContent = 'Boutique snacks';
    document.querySelector('[data-panneau-seance]').innerHTML = '<small class="panneau-film__note">Vos snacks seront à retirer au comptoir.</small>';
    document.querySelector('[data-salle]').textContent = 'Boutique';
    const ariane = document.querySelector('.panneau-film .fil-ariane ol');
    if (ariane) {
      ariane.innerHTML = `<li><a href="${urlPage('accueil')}" data-transition>Accueil</a>
        <img src="${cheminStatique('img/pictos/chevron.png')}" alt="" class="fil-ariane__chevron"></li>
        <li><span aria-current="page">Snacks</span></li>`;
    }
    return;
  }
  document.querySelector('[data-panneau-fond]').style.backgroundImage = `url("${cheminStatique(film.affiche)}")`;
  const affiche = document.querySelector('[data-panneau-affiche]');
  affiche.src = cheminStatique(film.affiche);
  affiche.alt = `Affiche du film ${film.titre}`;
  affiche.hidden = false;
  document.querySelector('[data-panneau-titre]').textContent = film.titre;
  document.querySelector('[data-panneau-seance]').innerHTML = `
    <strong>Séance</strong>
    <span>${echapper(seance.heure)}&nbsp;&nbsp;${echapper(seance.langue)}</span>
    <small>Fin prévue à ${echapper(seance.fin)}</small>`;
  document.querySelector('[data-salle]').innerHTML = `Salle ${seance.salle}
    ${seance.pmr ? `<img src="${cheminStatique('img/pictos/handicap-noir.png')}" alt="accessible aux personnes à mobilité réduite">` : ''}`;
}

/* ---------- Total ---------- */

function majTotal(etat) {
  const zone = document.querySelector('[data-total]');
  if (!zone) return;
  const nouveau = formatPrix(totalCommande(etat));
  if (zone.textContent === nouveau) return;
  zone.textContent = nouveau;
  zone.classList.remove('pulse');
  void zone.offsetWidth; // relance l'animation
  zone.classList.add('pulse');
}

/* ---------- Récapitulatif du panier ---------- */

function ligne(quantite, libelle, prix, actions = '', attributs = '') {
  return `<li class="ligne-panier" ${attributs}>
    <span><span class="ligne-panier__quantite">${quantite}x</span> ${libelle}</span>
    <span class="ligne-panier__prix">${formatPrix(prix)}</span>
    <span class="ligne-panier__actions">${actions}</span>
  </li>`;
}

function actionsSnack(produit) {
  const nom = echapper(produit.nom);
  return `
    <button type="button" class="compteur__bouton" data-action="moins" aria-label="Retirer un ${nom}">
      <img src="${cheminStatique('img/pictos/moins.png')}" alt=""></button>
    <button type="button" class="compteur__bouton" data-action="plus" aria-label="Ajouter un ${nom}" ${produit.quantite >= MAX_PAR_PRODUIT ? 'disabled' : ''}>
      <img src="${cheminStatique('img/pictos/plus.png')}" alt=""></button>
    <button type="button" class="bouton-poubelle" data-action="supprimer" aria-label="Supprimer ${nom} du panier">
      <img src="${cheminStatique('img/pictos/poubelle.png')}" alt=""></button>`;
}

function rendreRecap(liste, etat) {
  const complet = liste.dataset.recapMode === 'complet';
  const editable = liste.hasAttribute('data-editable');
  let html = Object.entries(etat.tarifs).filter(([, n]) => n > 0)
    .map(([cle, n]) => ligne(n, TARIFS[cle].libelle, n * TARIFS[cle].prix)).join('');
  const remise = remiseBillets(etat);
  if (remise > 0) {
    html += `<li class="ligne-panier ligne-panier--promo"><span>${echapper(CODES_PROMO[etat.promo].libelle)}</span>
      <span class="ligne-panier__prix">-${formatPrix(remise)}</span><span class="ligne-panier__actions"></span></li>`;
  }
  if (complet) {
    html += etat.snacks.map((p) => ligne(p.quantite, echapper(p.nom), p.prix * p.quantite,
      editable ? actionsSnack(p) : '', `data-ligne-snack="${echapper(p.id)}"`)).join('');
  }
  liste.innerHTML = html || '<li class="ligne-panier__vide">Votre panier est vide.</li>';
}

/** Boutons −, + et poubelle des lignes snacks (page Snacks). */
function gererActionsSnacks(liste) {
  liste.addEventListener('click', (evt) => {
    const bouton = evt.target.closest('[data-action]');
    const ligneSnack = evt.target.closest('[data-ligne-snack]');
    if (!bouton || !ligneSnack) return;
    const id = ligneSnack.dataset.ligneSnack;
    const action = bouton.dataset.action;
    const etat = lireEtat();
    const produit = etat.snacks.find((p) => p.id === id);
    if (!produit) return;
    const retrait = action === 'supprimer' || (action === 'moins' && produit.quantite === 1);

    const appliquer = () => {
      modifierEtat((e) => {
        const p = e.snacks.find((x) => x.id === id);
        if (!p) return;
        if (action === 'plus') p.quantite = Math.min(MAX_PAR_PRODUIT, p.quantite + 1);
        if (action === 'moins') p.quantite -= 1;
        if (retrait) e.snacks = e.snacks.filter((x) => x.id !== id);
      });
      // Garder le focus dans le panier après le re-rendu
      const meme = liste.querySelector(`[data-ligne-snack="${CSS.escape(id)}"] [data-action="${action}"]`);
      (meme ?? document.getElementById('recap-titre'))?.focus?.();
    };

    if (retrait && !mouvementReduit()) {
      ligneSnack.classList.add('ligne-panier--sortie');
      ligneSnack.addEventListener('animationend', appliquer, { once: true });
    } else {
      appliquer();
    }
  });
}

/** Animation « glissement + rebond » de la ligne d'un snack qui vient d'être ajouté. */
export function animerLigneSnack(id) {
  const ligneSnack = document.querySelector(`[data-ligne-snack="${CSS.escape(id)}"]`);
  if (!ligneSnack) return;
  ligneSnack.classList.remove('ligne-panier--ajout');
  void ligneSnack.offsetWidth;
  ligneSnack.classList.add('ligne-panier--ajout');
}

/* ---------- Initialisation ---------- */

/**
 * @param {object} options
 * @param {string} options.etape        nom de l'étape (enregistré pour « Reprendre ma réservation »)
 * @param {string} [options.suivante]   page vers laquelle mène le bouton « Continuer »
 * @param {(etat) => boolean} [options.peutContinuer]
 * @param {(etat) => boolean} [options.prerequis]  sinon redirection vers le choix de la séance
 * @returns l'état courant, ou null si la page a été redirigée
 */
export function initialiserEtape({ etape, suivante, peutContinuer = () => true, prerequis }) {
  const etat = lireEtat();
  const ok = prerequis ? prerequis(etat) : Boolean(etat.seance);
  if (!ok) {
    let destination = 'films';
    if (etat.commande) destination = 'recapitulatif';
    else if (etat.seance) destination = 'places';
    window.location.replace(urlPage(destination));
    return null;
  }
  if (etape !== 'recapitulatif') modifierEtat((e) => { e.etape = etape; });

  rendrePanneau(etat);
  const recap = document.querySelector('[data-recap-panier]');
  const bouton = document.querySelector('[data-continuer]');

  const rafraichir = (e) => {
    majTotal(e);
    if (recap) rendreRecap(recap, e);
    if (bouton) bouton.disabled = !peutContinuer(e);
  };
  rafraichir(lireEtat());
  document.addEventListener('etat:maj', (evt) => rafraichir(evt.detail));

  if (recap?.hasAttribute('data-editable')) gererActionsSnacks(recap);
  if (bouton && suivante) bouton.addEventListener('click', () => naviguer(urlPage(suivante)));
  return lireEtat();
}
