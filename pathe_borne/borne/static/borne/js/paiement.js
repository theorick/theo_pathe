/**
 * paiement.js — Choix du mode de paiement (accordéon animé) et simulation du paiement.
 * Les champs de carte sont uniquement vérifiés dans le navigateur : rien n'est enregistré ni envoyé.
 */
import { commandeNonVide, lireEtat, modifierEtat, totalCommande, urlPage } from './etat.js';
import { naviguer } from './commun.js';
import { initialiserEtape } from './etape.js';

const accordeon = document.querySelector('[data-accordeon]');
const boutonPayer = document.querySelector('[data-continuer]');
const zoneErreur = document.querySelector('[data-erreur-paiement]');
const champs = {
  numero: document.getElementById('carte-numero'),
  expiration: document.getElementById('carte-expiration'),
  cvc: document.getElementById('carte-cvc'),
};
const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let moyenChoisi = null;

/** Ouvre / ferme un panneau en animant sa hauteur. */
function animerPanneau(panneau, ouvrir) {
  if (mouvementReduit) { panneau.hidden = !ouvrir; return; }
  if (ouvrir) {
    panneau.hidden = false;
    panneau.animate([{ height: '0px', opacity: 0 }, { height: `${panneau.scrollHeight}px`, opacity: 1 }], { duration: 320, easing: 'ease-out' });
  } else if (!panneau.hidden) {
    const anim = panneau.animate([{ height: `${panneau.scrollHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 240, easing: 'ease-in' });
    anim.onfinish = () => { panneau.hidden = true; };
  }
}

function choisir(item) {
  const deja = item.dataset.moyen === moyenChoisi;
  accordeon.querySelectorAll('.accordeon__item').forEach((autre) => {
    const ouvrir = autre === item && !deja;
    autre.classList.toggle('accordeon__item--ouvert', ouvrir);
    autre.querySelector('.accordeon__bouton').setAttribute('aria-expanded', String(ouvrir));
    animerPanneau(autre.querySelector('.accordeon__panneau'), ouvrir);
  });
  moyenChoisi = deja ? null : item.dataset.moyen;
  modifierEtat((e) => { e.paiement = moyenChoisi; });
  zoneErreur.textContent = '';
  majBouton();
  if (moyenChoisi === 'carte') window.setTimeout(() => champs.numero.focus(), 330);
}

/* ---------- Vérification de la carte ---------- */

function erreursCarte() {
  const erreurs = [];
  const numero = champs.numero.value.replace(/\s/g, '');
  const [mois, annee] = champs.expiration.value.split('/').map(Number);
  const maintenant = new Date();
  const expiree = !mois || !annee || mois < 1 || mois > 12
    || new Date(2000 + annee, mois) <= new Date(maintenant.getFullYear(), maintenant.getMonth());
  champs.numero.setAttribute('aria-invalid', String(!/^\d{16}$/.test(numero)));
  champs.expiration.setAttribute('aria-invalid', String(expiree));
  champs.cvc.setAttribute('aria-invalid', String(!/^\d{3,4}$/.test(champs.cvc.value)));
  if (!/^\d{16}$/.test(numero)) erreurs.push('le numéro de carte doit contenir 16 chiffres');
  if (expiree) erreurs.push('la date d\'expiration est invalide (MM/AA)');
  if (!/^\d{3,4}$/.test(champs.cvc.value)) erreurs.push('le cryptogramme doit contenir 3 chiffres');
  return erreurs;
}

function majBouton() {
  boutonPayer.disabled = !moyenChoisi;
}

/** Mise en forme automatique pendant la saisie : « 1234 5678 … » et « MM/AA ». */
champs.numero.addEventListener('input', () => {
  champs.numero.value = champs.numero.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
});
champs.expiration.addEventListener('input', () => {
  const chiffres = champs.expiration.value.replace(/\D/g, '').slice(0, 4);
  champs.expiration.value = chiffres.length > 2 ? `${chiffres.slice(0, 2)}/${chiffres.slice(2)}` : chiffres;
});
champs.cvc.addEventListener('input', () => { champs.cvc.value = champs.cvc.value.replace(/\D/g, '').slice(0, 4); });
// Une correction efface le signalement d'erreur du champ
Object.values(champs).forEach((c) => c.addEventListener('input', () => { c.removeAttribute('aria-invalid'); zoneErreur.textContent = ''; }));

function genererNumero() {
  const lettres = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => lettres[Math.floor(Math.random() * lettres.length)]).join('');
}

async function payer() {
  if (moyenChoisi === 'carte') {
    const erreurs = erreursCarte();
    if (erreurs.length) {
      zoneErreur.textContent = `Vérifiez votre carte : ${erreurs.join(', ')}.`;
      accordeon.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
  }
  const traitement = document.querySelector('[data-traitement]');
  const texte = traitement.querySelector('[data-traitement-texte]');
  texte.textContent = moyenChoisi === 'carte' ? 'Paiement par carte en cours…' : 'Validation Google Pay en cours…';
  traitement.hidden = false;
  await new Promise((r) => { window.setTimeout(r, mouvementReduit ? 400 : 1800); });
  texte.textContent = 'Paiement accepté ✓';
  // Les champs de carte sont vidés : aucune donnée bancaire n'est conservée
  Object.values(champs).forEach((c) => { c.value = ''; });
  modifierEtat((e) => {
    e.commande = { numero: genererNumero(), date: new Date().toISOString(), total: totalCommande(e) };
    e.etape = 'recapitulatif';
  });
  await new Promise((r) => { window.setTimeout(r, 600); });
  naviguer(urlPage('recapitulatif'));
}

const etat = initialiserEtape({
  etape: 'paiement',
  prerequis: commandeNonVide,
  peutContinuer: () => Boolean(moyenChoisi),
});

if (etat) {
  accordeon.addEventListener('click', (evt) => {
    const bouton = evt.target.closest('.accordeon__bouton');
    if (bouton) choisir(bouton.closest('.accordeon__item'));
  });
  boutonPayer.addEventListener('click', payer);
  const memorise = lireEtat().paiement && accordeon.querySelector(`[data-moyen="${lireEtat().paiement}"]`);
  if (memorise) choisir(memorise);
  majBouton();
}
