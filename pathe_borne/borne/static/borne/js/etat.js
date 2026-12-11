/**
 * etat.js — État de la réservation, sauvegardé dans le localStorage.
 *
 * Toutes les pages lisent et modifient le même objet :
 * { film, seance, places[], tarifs{plein,matin,enfant}, promo, snacks[], paiement, commande, etape }
 * Chaque modification déclenche l'événement « etat:maj » pour rafraîchir l'interface.
 */

const CLE_STOCKAGE = 'pathe-borne-reservation';

export const MAX_PLACES = 10;
export const MAX_PAR_PRODUIT = 20;
export const NOM_CINEMA = 'Pathé Lyon Bellecour';

export const TARIFS = {
  plein: { libelle: 'Plein tarif', prix: 12.9 },
  matin: { libelle: 'Matin', prix: 9.9, note: 'Séances avant 12h' },
  enfant: { libelle: 'Moins de 14 ans', prix: 6.5 },
};

/** Codes promo acceptés (démonstration). */
export const CODES_PROMO = {
  PATHE10: { libelle: 'Code PATHE10 (-10 % sur les billets)', taux: 0.1 },
};

function etatVide() {
  return {
    film: null,
    seance: null,
    places: [],
    tarifs: { plein: 0, matin: 0, enfant: 0 },
    promo: null,
    snacks: [],
    paiement: null,
    commande: null,
    etape: null,
    majLe: null,
  };
}

/** Lit l'état depuis le localStorage (ou un état vide si absent / corrompu). */
export function lireEtat() {
  try {
    const brut = localStorage.getItem(CLE_STOCKAGE);
    if (!brut) return etatVide();
    const etat = { ...etatVide(), ...JSON.parse(brut) };
    etat.tarifs = { ...etatVide().tarifs, ...etat.tarifs };
    return etat;
  } catch {
    return etatVide();
  }
}

/** Enregistre l'état et prévient l'interface. */
export function ecrireEtat(etat) {
  etat.majLe = Date.now();
  try {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(etat));
  } catch {
    /* stockage indisponible (navigation privée…) : l'application reste utilisable sur la page */
  }
  document.dispatchEvent(new CustomEvent('etat:maj', { detail: etat }));
  return etat;
}

/** Lit l'état, applique la fonction de modification, puis l'enregistre. */
export function modifierEtat(modification) {
  const etat = lireEtat();
  modification(etat);
  return ecrireEtat(etat);
}

/** Supprime complètement la réservation (bouton « Annuler tout »). */
export function annulerTout() {
  try {
    localStorage.removeItem(CLE_STOCKAGE);
  } catch { /* rien */ }
  document.dispatchEvent(new CustomEvent('etat:maj', { detail: etatVide() }));
}

/** Une réservation (séance ou snacks seuls) non payée existe-t-elle ? */
export function reservationEnCours(etat = lireEtat()) {
  return !etat.commande && Boolean(etat.seance || etat.snacks.length);
}

/** La commande contient-elle quelque chose à payer ? */
export function commandeNonVide(etat) {
  return etat.places.length > 0 || etat.snacks.length > 0;
}

/* ---------- Tarifs ---------- */

/** Le tarif matin n'est valable que pour les séances avant midi. */
export function tarifMatinAutorise(seance) {
  return Boolean(seance) && seance.heure < '12:00';
}

/**
 * Ajuste la répartition des tarifs au nombre de places, sans perdre les choix déjà faits.
 * Le plein tarif sert de « reste » : les places non attribuées y sont comptées.
 */
export function equilibrerTarifs(etat) {
  const t = etat.tarifs;
  if (!tarifMatinAutorise(etat.seance)) {
    t.plein += t.matin;
    t.matin = 0;
  }
  let ecart = etat.places.length - (t.plein + t.matin + t.enfant);
  if (ecart > 0) t.plein += ecart;
  for (const cle of ['plein', 'enfant', 'matin']) {
    while (ecart < 0 && t[cle] > 0) {
      t[cle] -= 1;
      ecart += 1;
    }
  }
}

/* ---------- Totaux ---------- */

export function sousTotalBillets(etat) {
  return Object.entries(etat.tarifs).reduce((s, [cle, n]) => s + (TARIFS[cle]?.prix ?? 0) * n, 0);
}

export function remiseBillets(etat) {
  const code = CODES_PROMO[etat.promo];
  return code ? Math.round(sousTotalBillets(etat) * code.taux * 100) / 100 : 0;
}

export function totalBillets(etat) {
  return sousTotalBillets(etat) - remiseBillets(etat);
}

export function totalSnacks(etat) {
  return etat.snacks.reduce((s, p) => s + p.prix * p.quantite, 0);
}

export function totalCommande(etat) {
  return totalBillets(etat) + totalSnacks(etat);
}

/* ---------- Formatage ---------- */

const formateurPrix = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
export const formatPrix = (n) => formateurPrix.format(n);

/** 88 → « 1h28 » */
export function formatDuree(minutes) {
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
}

/** Trie les places de façon naturelle : A2 avant A10. */
export function trierPlaces(places) {
  return [...places].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
}

/* ---------- Chemins (fournis par Django dans les data-attributs du <body>) ---------- */

export function urlPage(nom) {
  const cle = `url${nom.charAt(0).toUpperCase()}${nom.slice(1)}`;
  return document.body.dataset[cle] ?? '/';
}

export function cheminStatique(relatif) {
  return `${document.body.dataset.static}${relatif}`;
}

/** Échappe le texte avant insertion dans du HTML. */
export function echapper(texte) {
  return String(texte ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
