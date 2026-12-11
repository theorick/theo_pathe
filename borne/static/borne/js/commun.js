/**
 * commun.js — Comportements présents sur toutes les pages :
 * transitions entre écrans, bouton « Annuler tout », notifications (toast)
 * et garde-fous du parcours.
 */
import { annulerTout, lireEtat, reservationEnCours, urlPage } from './etat.js';

const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const DUREE_TRANSITION = mouvementReduit ? 0 : 280;

/* ---------- Transitions entre les pages ---------- */

/** Navigue vers une URL après l'animation de sortie (fondu + glissement). */
export function naviguer(url) {
  document.body.classList.add('sortie-page');
  window.setTimeout(() => { window.location.href = url; }, DUREE_TRANSITION);
}

function initialiserTransitions() {
  document.addEventListener('click', (evt) => {
    const lien = evt.target.closest('a[data-transition]');
    if (!lien || evt.ctrlKey || evt.metaKey || evt.shiftKey || lien.target === '_blank') return;
    evt.preventDefault();
    naviguer(lien.href);
  });
  // Retour arrière du navigateur : la page peut revenir depuis le cache, on retire l'état de sortie.
  window.addEventListener('pageshow', () => document.body.classList.remove('sortie-page'));
}

/* ---------- Notifications ---------- */

let minuteurToast;
export function afficherToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('toast--visible');
  window.clearTimeout(minuteurToast);
  minuteurToast = window.setTimeout(() => toast.classList.remove('toast--visible'), 2600);
}

/* ---------- Annuler tout ---------- */

function demanderConfirmation() {
  const dialogue = document.getElementById('dialogue-confirmation');
  if (!dialogue?.showModal) return Promise.resolve(window.confirm('Annuler toute la réservation ?'));
  return new Promise((resoudre) => {
    dialogue.returnValue = '';
    dialogue.addEventListener('close', () => resoudre(dialogue.returnValue === 'oui'), { once: true });
    dialogue.showModal();
  });
}

function initialiserAnnulation() {
  document.addEventListener('click', async (evt) => {
    if (!evt.target.closest('[data-annuler-tout]')) return;
    if (!(await demanderConfirmation())) return;
    annulerTout();
    afficherToast('Réservation annulée');
    if (document.body.dataset.page !== 'accueil') naviguer(urlPage('accueil'));
  });
}

/* ---------- Garde-fou : une commande payée ne se modifie plus ---------- */

function verifierCommandePayee() {
  const etat = lireEtat();
  const page = document.body.dataset.page;
  if (!etat.commande) return;
  if (['places', 'tarifs', 'snacks', 'paiement'].includes(page)) {
    window.location.replace(urlPage('recapitulatif'));
  } else if (page === 'films') {
    annulerTout(); // nouvelle commande
  }
}

/* ---------- Boutons visibles seulement si une réservation est en cours ---------- */

function majBoutonsReservation() {
  const enCours = reservationEnCours();
  document.querySelectorAll('[data-si-reservation]').forEach((el) => { el.hidden = !enCours; });
}

verifierCommandePayee();
majBoutonsReservation();
document.addEventListener('etat:maj', majBoutonsReservation);
initialiserTransitions();
initialiserAnnulation();
