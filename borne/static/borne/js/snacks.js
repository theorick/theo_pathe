/**
 * snacks.js — Boutique : produits chargés depuis snacks.json, classés par catégorie.
 * Un clic sur un produit l'ajoute tout de suite au panier, puis une animation fait « glisser »
 * l'image vers le total. La quantité commandée s'affiche sur la carte du produit.
 * La boutique fonctionne aussi sans séance (achat de snacks seuls).
 */
import { chargerSnacks } from './donnees.js';
import {
  MAX_PAR_PRODUIT, cheminStatique, commandeNonVide, echapper, formatPrix, lireEtat, modifierEtat, urlPage,
} from './etat.js';
import { afficherToast } from './commun.js';
import { animerLigneSnack, initialiserEtape } from './etape.js';

const boutique = document.querySelector('[data-boutique]');
let produits = [];

function rendreBoutique(categories) {
  boutique.innerHTML = categories.map((cat, i) => `
    <section class="boutique__categorie" aria-labelledby="categorie-${i}">
      <h2 class="boutique__titre" id="categorie-${i}">${echapper(cat.nom)}</h2>
      <ul class="produits">
        ${cat.produits.map((p) => `<li>
          <button type="button" class="produit" data-ajouter="${echapper(p.id)}" aria-label="Ajouter ${echapper(p.nom)}, ${formatPrix(p.prix)}, ${p.points} point${p.points > 1 ? 's' : ''}">
            <span class="produit__quantite" data-quantite-produit="${echapper(p.id)}" hidden></span>
            <img class="produit__image" src="${cheminStatique(p.image)}" alt="" width="70" height="62" loading="lazy">
            <span class="produit__nom">${echapper(p.nom)}</span>
            <span class="produit__ligne">${formatPrix(p.prix)} <span class="points">${p.points}</span></span>
          </button>
        </li>`).join('')}
      </ul>
    </section>`).join('');
}

/** Badge de quantité sur chaque carte produit. */
function majQuantites(etat) {
  boutique.querySelectorAll('[data-quantite-produit]').forEach((badge) => {
    const ligne = etat.snacks.find((p) => p.id === badge.dataset.quantiteProduit);
    badge.hidden = !ligne;
    badge.textContent = ligne ? `×${ligne.quantite}` : '';
  });
}

/** Cible de l'animation : « Mon panier » s'il est visible, sinon le total de la barre jaune. */
function cibleAnimation() {
  const panier = document.querySelector('[data-recap-panier]');
  const r = panier?.getBoundingClientRect();
  if (r && r.top < window.innerHeight - 120) return { x: r.left + 60, y: r.top + 20 };
  const total = document.querySelector('[data-total]').getBoundingClientRect();
  return { x: total.left, y: total.top };
}

/** Fait « glisser » l'image du produit vers le panier (purement décoratif, ne bloque jamais l'ajout). */
function animerVersPanier(bouton) {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
    const image = bouton.querySelector('.produit__image');
    const a = image.getBoundingClientRect();
    const cible = cibleAnimation();
    const clone = image.cloneNode(true);
    clone.classList.add('produit__vol');
    Object.assign(clone.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    document.body.appendChild(clone);
    const dx = cible.x - a.left;
    const dy = cible.y - a.top;
    const anim = clone.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(1.2)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.35)`, opacity: 0.3 },
    ], { duration: 650, easing: 'cubic-bezier(.5,0,.5,1)' });
    anim.onfinish = () => clone.remove();
    window.setTimeout(() => clone.remove(), 1000); // sécurité
  } catch (erreur) {
    console.warn('Animation du panier ignorée :', erreur);
  }
}

function ajouter(id, bouton) {
  const produit = produits.find((p) => p.id === id);
  if (!produit) return;
  if ((lireEtat().snacks.find((p) => p.id === id)?.quantite ?? 0) >= MAX_PAR_PRODUIT) {
    afficherToast(`Quantité maximale atteinte pour ${produit.nom}.`);
    return;
  }
  // 1. On ajoute tout de suite au panier…
  modifierEtat((etat) => {
    const ligne = etat.snacks.find((p) => p.id === id);
    if (ligne) ligne.quantite += 1;
    else etat.snacks.push({ id: produit.id, nom: produit.nom, prix: produit.prix, image: produit.image, quantite: 1 });
  });
  // 2. … puis on anime (rebond de la carte, image qui glisse, ligne du panier qui rebondit)
  bouton.classList.remove('produit--ajoute');
  void bouton.offsetWidth;
  bouton.classList.add('produit--ajoute');
  animerVersPanier(bouton);
  animerLigneSnack(id);
  afficherToast(`${produit.nom} ajouté au panier`);
}

const etat = initialiserEtape({
  etape: 'snacks',
  suivante: 'paiement',
  // La boutique est accessible avec une séance réservée… ou pour acheter des snacks seuls
  prerequis: (e) => !e.seance || e.places.length > 0,
  peutContinuer: commandeNonVide,
});

if (etat) {
  chargerSnacks().then((categories) => {
    produits = categories.flatMap((c) => c.produits);
    rendreBoutique(categories);
    majQuantites(lireEtat());
  }).catch((erreur) => {
    boutique.innerHTML = '<p class="message-erreur">Les produits n\'ont pas pu être chargés.</p>';
    console.error(erreur);
  });

  document.addEventListener('etat:maj', (evt) => majQuantites(evt.detail));

  // Sans séance, le bouton Retour ramène à l'accueil
  if (!etat.seance) document.querySelector('.bouton-retour').href = urlPage('accueil');

  boutique.addEventListener('click', (evt) => {
    const bouton = evt.target.closest('[data-ajouter]');
    if (bouton) ajouter(bouton.dataset.ajouter, bouton);
  });
}
