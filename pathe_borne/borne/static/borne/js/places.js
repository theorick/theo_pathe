/**
 * places.js — Plan de salle interactif (pictos sièges jaune / vert / gris de la maquette).
 *
 * Les places occupées sont générées de façon déterministe à partir de l'identifiant de la séance
 * et du nombre de places « libres » du JSON : chaque séance a donc sa propre salle,
 * identique à chaque visite.
 */
import {
  MAX_PLACES, echapper, equilibrerTarifs, modifierEtat, trierPlaces,
} from './etat.js';
import { afficherToast } from './commun.js';
import { initialiserEtape } from './etape.js';

const RANGEES = 'ABCDEFGHIJKL'.split('');   // A = fond de salle (en haut), L = devant l'écran
const COLONNES = 16;                        // 3 à gauche, 10 au centre, 3 à droite
const ALLEES_APRES = [3, 13];

/** Siège présent à cet emplacement ? (rangée PMR au fond, rangée avant plus courte) */
function existe(r, c) {
  if (r === 0) return c <= 3 || c >= 14 || (c >= 5 && c <= 10);
  if (r === RANGEES.length - 1) return c !== 1 && c !== 16;
  return true;
}
const estPMR = (r, c) => r === 0 && c >= 5 && c <= 10;

/** Générateur pseudo-aléatoire initialisé par une chaîne (hash FNV-1a + mulberry32). */
function generateur(texte) {
  let graine = 2166136261;
  for (const car of texte) graine = Math.imul(graine ^ car.charCodeAt(0), 16777619);
  return () => {
    graine = (graine + 0x6d2b79f5) | 0;
    let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function placesOccupees(seance) {
  const hasard = generateur(`seance-${seance.id}`);
  // « libres » du JSON (≈ 220 à 290 sur 300) → taux d'occupation de la salle
  const taux = Math.min(0.45, Math.max(0.08, 1 - (seance.libres ?? 250) / 300));
  const occupees = new Set();
  RANGEES.forEach((lettre, r) => {
    for (let c = 1; c <= COLONNES; c += 1) {
      if (existe(r, c) && hasard() < taux * (estPMR(r, c) ? 0.5 : 1)) occupees.add(`${lettre}${c}`);
    }
  });
  return occupees;
}

const plan = document.querySelector('[data-plan]');
const zoneSelection = document.querySelector('[data-selection]');
const zoneLibres = document.querySelector('[data-places-libres]');

function rendrePlan(occupees, selection) {
  plan.innerHTML = RANGEES.map((lettre, r) => {
    let html = `<div class="rangee"><span class="rangee__lettre" aria-hidden="true">${lettre}</span>`;
    for (let c = 1; c <= COLONNES; c += 1) {
      if (!existe(r, c)) {
        html += '<span class="siege-vide" aria-hidden="true"></span>';
      } else {
        const id = `${lettre}${c}`;
        const occupe = occupees.has(id);
        const choisi = selection.includes(id);
        const pmr = estPMR(r, c);
        html += `<button type="button" class="siege ${pmr ? 'siege--pmr' : ''} ${choisi ? 'siege--selectionne' : ''}"
          data-siege="${id}" data-r="${r}" data-c="${c}" aria-pressed="${choisi}" ${occupe ? 'disabled' : ''}
          aria-label="Rangée ${lettre}, place ${c}${pmr ? ', place PMR' : ''}${occupe ? ', occupée' : ''}"></button>`;
      }
      if (ALLEES_APRES.includes(c)) html += '<span class="allee" aria-hidden="true"></span>';
    }
    return `${html}<span class="rangee__lettre" aria-hidden="true">${lettre}</span></div>`;
  }).join('');
}

function majSelection(selection) {
  const n = selection.length;
  zoneSelection.innerHTML = n
    ? `${n} place${n > 1 ? 's' : ''} réservée${n > 1 ? 's' : ''} : <strong>${trierPlaces(selection).map(echapper).join(', ')}</strong>`
    : 'Aucune place sélectionnée';
}

function basculerSiege(bouton) {
  const id = bouton.dataset.siege;
  let refuse = false;
  const etat = modifierEtat((e) => {
    if (e.places.includes(id)) {
      e.places = e.places.filter((p) => p !== id);
    } else if (e.places.length >= MAX_PLACES) {
      refuse = true;
    } else {
      e.places = trierPlaces([...e.places, id]);
    }
    equilibrerTarifs(e);
  });
  if (refuse) {
    afficherToast(`Vous pouvez réserver ${MAX_PLACES} places maximum.`);
    bouton.classList.add('siege--refuse');
    bouton.addEventListener('animationend', () => bouton.classList.remove('siege--refuse'), { once: true });
    return;
  }
  const choisi = etat.places.includes(id);
  bouton.classList.toggle('siege--selectionne', choisi);
  bouton.setAttribute('aria-pressed', String(choisi));
  majSelection(etat.places);
}

/** Navigation au clavier dans le plan avec les flèches. */
function deplacerFocus(depuis, evt) {
  const directions = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
  const dir = directions[evt.key];
  if (!dir) return;
  evt.preventDefault();
  let r = Number(depuis.dataset.r) + dir[0];
  let c = Number(depuis.dataset.c) + dir[1];
  while (r >= 0 && r < RANGEES.length && c >= 1 && c <= COLONNES) {
    const cible = plan.querySelector(`[data-r="${r}"][data-c="${c}"]:not(:disabled)`);
    if (cible) { cible.focus(); return; }
    r += dir[0];
    c += dir[1];
  }
}

const etat = initialiserEtape({
  etape: 'places',
  suivante: 'tarifs',
  peutContinuer: (e) => e.places.length > 0,
});

if (etat) {
  const occupees = placesOccupees(etat.seance);
  // Sécurité : une place sauvegardée qui serait occupée est retirée
  const selection = etat.places.filter((p) => !occupees.has(p));
  if (selection.length !== etat.places.length) modifierEtat((e) => { e.places = selection; equilibrerTarifs(e); });

  rendrePlan(occupees, selection);
  majSelection(selection);
  const libres = plan.querySelectorAll('.siege:not(:disabled)').length;
  zoneLibres.textContent = `${libres} places libres`;

  plan.addEventListener('click', (evt) => {
    const bouton = evt.target.closest('[data-siege]');
    if (bouton && !bouton.disabled) basculerSiege(bouton);
  });
  plan.addEventListener('keydown', (evt) => {
    const bouton = evt.target.closest('[data-siege]');
    if (bouton) deplacerFocus(bouton, evt);
  });

}
