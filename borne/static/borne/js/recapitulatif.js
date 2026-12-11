/**
 * recapitulatif.js — Génération du faux ticket de cinéma (maquette « Merci pour votre réservation »).
 */
import {
  CODES_PROMO, NOM_CINEMA, TARIFS, annulerTout, cheminStatique, echapper, formatPrix, remiseBillets, urlPage,
} from './etat.js';
import { naviguer } from './commun.js';
import { initialiserEtape } from './etape.js';

function bonSnacks(etat) {
  return `
    <article class="ticket" aria-label="Bon de retrait des snacks">
      <img class="ticket__filigrane" src="${cheminStatique('img/logo-pathe-jaune.png')}" alt="">
      <div class="ticket__contenu">
        <p class="ticket__cinema">${NOM_CINEMA}</p>
        <h2 class="ticket__film">Bon de retrait</h2>
        <p>À présenter au comptoir</p>
        ${etat.snacks.map((p) => `<p>${p.quantite}× ${echapper(p.nom)}</p>`).join('')}
        <p>Total : ${formatPrix(etat.commande.total)}</p>
        <div class="ticket__bas">
          <img class="ticket__qr" src="${cheminStatique('img/pictos/qr-code.png')}" alt="QR code à présenter au comptoir">
        </div>
        <p class="ticket__numero">Commande n° ${echapper(etat.commande.numero)}</p>
      </div>
    </article>`;
}

function ticket(etat) {
  const sieges = etat.places.map(echapper).join(', ');
  const snacks = etat.snacks.length
    ? `<p class="ticket__snacks">Snacks à retirer au comptoir : ${etat.snacks.map((p) => `${p.quantite}× ${echapper(p.nom)}`).join(', ')}</p>`
    : '';
  return `
    <article class="ticket" aria-label="Ticket de cinéma">
      <img class="ticket__filigrane" src="${cheminStatique('img/logo-pathe-jaune.png')}" alt="">
      <div class="ticket__contenu">
        <p class="ticket__cinema">${NOM_CINEMA}</p>
        <h2 class="ticket__film">${echapper(etat.film.titre)}</h2>
        <p>Séance ${echapper(etat.seance.heure)} ${echapper(etat.seance.langue)}</p>
        <p>Salle ${etat.seance.salle}</p>
        <p>Siège${etat.places.length > 1 ? 's' : ''} ${sieges}</p>
        <p>Total : ${formatPrix(etat.commande.total)}</p>
        ${snacks}
        <div class="ticket__bas">
          <img class="ticket__qr" src="${cheminStatique('img/pictos/qr-code.png')}" alt="QR code à présenter à l'entrée de la salle">
        </div>
        <p class="ticket__numero">Commande n° ${echapper(etat.commande.numero)}</p>
      </div>
    </article>`;
}

const MOYENS = { carte: 'Carte bancaire', 'google-pay': 'Google Pay' };

/** Résumé détaillé : film, séance, places, tarifs, snacks, remise, paiement, total. */
function resume(etat) {
  const date = new Date(etat.commande.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
  const infos = etat.seance && etat.places.length ? [
    ['Film', echapper(etat.film.titre)],
    ['Séance', `${echapper(etat.seance.heure)} ${echapper(etat.seance.langue)} · fin prévue à ${echapper(etat.seance.fin)}`],
    ['Salle', etat.seance.salle],
    ['Places', etat.places.map(echapper).join(', ')],
  ] : [['Commande', 'Snacks à retirer au comptoir']];
  infos.push(
    ['Paiement', `${MOYENS[etat.paiement] ?? 'Carte bancaire'} · le ${date}`],
    ['N° de commande', echapper(etat.commande.numero)],
  );
  document.querySelector('[data-resume-infos]').innerHTML = infos
    .map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join('');

  const ligne = (q, libelle, prix) => `<li class="ligne-panier"><span><span class="ligne-panier__quantite">${q}x</span> ${libelle}</span>
    <span class="ligne-panier__prix">${formatPrix(prix)}</span><span class="ligne-panier__actions"></span></li>`;
  let html = Object.entries(etat.tarifs).filter(([, n]) => n > 0)
    .map(([cle, n]) => ligne(n, TARIFS[cle].libelle, n * TARIFS[cle].prix)).join('');
  const remise = remiseBillets(etat);
  if (remise > 0) {
    html += `<li class="ligne-panier ligne-panier--promo"><span>${echapper(CODES_PROMO[etat.promo].libelle)}</span>
      <span class="ligne-panier__prix">-${formatPrix(remise)}</span><span class="ligne-panier__actions"></span></li>`;
  }
  html += etat.snacks.map((p) => ligne(p.quantite, echapper(p.nom), p.prix * p.quantite)).join('');
  document.querySelector('[data-resume-lignes]').innerHTML = html;
  document.querySelector('[data-resume-total]').textContent = formatPrix(etat.commande.total);
}

const etat = initialiserEtape({
  etape: 'recapitulatif',
  prerequis: (e) => Boolean(e.commande),
});

if (!etat) {
  window.location.replace(urlPage('accueil'));
} else {
  document.querySelector('[data-tickets]').innerHTML = etat.seance && etat.places.length ? ticket(etat) : bonSnacks(etat);
  resume(etat);
  document.querySelector('[data-imprimer]').addEventListener('click', () => window.print());
  document.querySelector('[data-terminer]').addEventListener('click', () => {
    annulerTout();
    naviguer(urlPage('accueil'));
  });
}
