/**
 * donnees.js — Chargement et normalisation des JSON fournis (films.json, snacks.json).
 *
 * Les fichiers fournis utilisent des clés avec accents (« durée_minutes », « séances »)
 * et des booléens par format (« vf », « vost », « 4k »…). On les convertit une seule fois
 * en objets plus simples à utiliser dans le reste de l'application.
 */
import { cheminStatique } from './etat.js';

const cache = new Map();

function chargerJSON(fichier) {
  if (!cache.has(fichier)) {
    cache.set(fichier, fetch(cheminStatique(`data/${fichier}`)).then((reponse) => {
      if (!reponse.ok) throw new Error(`Impossible de charger ${fichier} (${reponse.status})`);
      return reponse.json();
    }));
  }
  return cache.get(fichier);
}

/** « Karate Kid: Legends » → « karate-kid-legends » */
export function identifiant(texte) {
  return texte.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function normaliserSeance(s, idFilm, index) {
  return {
    id: `${idFilm}-${index + 1}`,
    heure: s.horaire,
    fin: s.fin,
    salle: s.salle,
    langue: s.vost && !s.vf ? 'VOST' : 'VF',
    imax: Boolean(s.imax),
    format_4k: Boolean(s['4k']),
    format_4dx: Boolean(s['4D']),
    pmr: Boolean(s.handicap),
    libres: s.libres,
  };
}

function normaliserFilm(f) {
  const id = identifiant(f.titre);
  return {
    id,
    titre: f.titre,
    affiche: `img/films/${f.image}`,
    image_vedette: f.image_vedette ? `img/vedette/${f.image_vedette}` : `img/films/${f.image}`,
    genres: f.genre,
    duree: f['durée_minutes'],
    age: f['âge_minimum'],
    avertissement: Boolean(f.avertissement_violence),
    frisson: Boolean(f.mention_frisson),
    nouveau: Boolean(f.nouveau),
    bande_annonce: f.bande_annonce ?? '',
    seances: f['séances'].map((s, i) => normaliserSeance(s, id, i)),
  };
}

export async function chargerFilms() {
  const donnees = await chargerJSON('films.json');
  return donnees.map(normaliserFilm);
}

/** snacks.json : { "Formules": [...], "Boissons": [...] } → [{ nom, produits: [...] }] */
export async function chargerSnacks() {
  const donnees = await chargerJSON('snacks.json');
  return Object.entries(donnees).map(([categorie, produits]) => ({
    nom: categorie,
    produits: produits.map((p) => ({
      id: identifiant(p.nom),
      nom: p.nom,
      prix: p.prix,
      image: `img/snacks/${p.image}`,
      points: p.points,
    })),
  }));
}
