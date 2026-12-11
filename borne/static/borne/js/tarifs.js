/**
 * tarifs.js — Choix du tarif « Matin » ou « Moins de 14 ans » pour chaque place.
 * Les places non attribuées restent au plein tarif : le nombre de billets
 * est donc toujours égal au nombre de places. Gère aussi le code promo / CinéPass.
 */
import {
  CODES_PROMO, TARIFS, cheminStatique, equilibrerTarifs, formatPrix, lireEtat, modifierEtat, tarifMatinAutorise,
} from './etat.js';
import { initialiserEtape } from './etape.js';

const liste = document.querySelector('[data-liste-tarifs]');
const consigne = document.querySelector('[data-consigne-tarifs]');
const formPromo = document.querySelector('[data-code-promo]');
const messagePromo = document.querySelector('[data-promo-message]');

function compteur(cle, libelle, n, etat, indisponible) {
  if (cle === 'plein') {
    return `<span class="compteur"><span class="compteur__valeur ${n ? 'compteur__valeur--actif' : ''}">${n}</span></span>`;
  }
  return `<span class="compteur" role="group" aria-labelledby="tarif-${cle}">
    <button type="button" class="compteur__bouton" data-tarif="${cle}" data-sens="-1" aria-label="Retirer une place ${libelle}" ${n === 0 ? 'disabled' : ''}>
      <img src="${cheminStatique('img/pictos/moins.png')}" alt=""></button>
    <span class="compteur__valeur ${n ? 'compteur__valeur--actif' : ''}">${n}</span>
    <button type="button" class="compteur__bouton" data-tarif="${cle}" data-sens="1" aria-label="Ajouter une place ${libelle}" ${indisponible || etat.tarifs.plein === 0 ? 'disabled' : ''}>
      <img src="${cheminStatique('img/pictos/plus.png')}" alt=""></button>
  </span>`;
}

function rendre(etat) {
  const matinOk = tarifMatinAutorise(etat.seance);
  liste.innerHTML = ['matin', 'enfant', 'plein'].map((cle) => {
    const tarif = TARIFS[cle];
    const indisponible = cle === 'matin' && !matinOk;
    return `<li class="tarif ${indisponible ? 'tarif--indisponible' : ''}">
      <span class="tarif__nom" id="tarif-${cle}">${tarif.libelle}
        ${cle === 'matin' ? `<span class="tarif__note">${indisponible ? 'Uniquement pour les séances avant 12h' : tarif.note}</span>` : ''}
        ${cle === 'plein' ? '<span class="tarif__note">Places restantes</span>' : ''}</span>
      <span class="tarif__trait" aria-hidden="true"></span>
      <span class="tarif__prix">${formatPrix(tarif.prix)}</span>
      ${compteur(cle, tarif.libelle, etat.tarifs[cle], etat, indisponible)}
    </li>`;
  }).join('');
  const n = etat.places.length;
  consigne.textContent = `${n} place${n > 1 ? 's' : ''} sélectionnée${n > 1 ? 's' : ''} : ${etat.places.join(', ')}`;
}

function changer(cle, sens) {
  modifierEtat((etat) => {
    const t = etat.tarifs;
    if (sens > 0 && t.plein > 0) { t.plein -= 1; t[cle] += 1; }
    if (sens < 0 && t[cle] > 0) { t[cle] -= 1; t.plein += 1; }
    equilibrerTarifs(etat);
  });
}

function afficherPromo(etat) {
  if (etat.promo && CODES_PROMO[etat.promo]) {
    messagePromo.textContent = `✓ ${CODES_PROMO[etat.promo].libelle} appliqué`;
    messagePromo.className = 'code-promo__message code-promo__message--ok';
    formPromo.querySelector('input').value = etat.promo;
  }
}

const etat = initialiserEtape({
  etape: 'tarifs',
  suivante: 'snacks',
  prerequis: (e) => Boolean(e.seance) && e.places.length > 0,
  peutContinuer: (e) => e.places.length > 0,
});

if (etat) {
  rendre(modifierEtat((e) => equilibrerTarifs(e)));
  afficherPromo(etat);

  liste.addEventListener('click', (evt) => {
    const bouton = evt.target.closest('[data-tarif]');
    if (!bouton) return;
    const { tarif, sens } = bouton.dataset;
    changer(tarif, Number(sens));
    // On garde le focus sur un bouton utilisable après le re-rendu
    const meme = liste.querySelector(`[data-tarif="${tarif}"][data-sens="${sens}"]`);
    const autre = liste.querySelector(`[data-tarif="${tarif}"][data-sens="${-sens}"]`);
    (meme && !meme.disabled ? meme : autre)?.focus();
  });
  document.addEventListener('etat:maj', (evt) => rendre(evt.detail));

  formPromo.addEventListener('submit', (evt) => {
    evt.preventDefault();
    const code = formPromo.querySelector('input').value.trim().toUpperCase();
    if (CODES_PROMO[code]) {
      modifierEtat((e) => { e.promo = code; });
      afficherPromo(lireEtat());
    } else {
      messagePromo.textContent = code ? 'Ce code n\'est pas valide.' : 'Saisissez un code.';
      messagePromo.className = 'code-promo__message code-promo__message--erreur';
    }
  });
}
