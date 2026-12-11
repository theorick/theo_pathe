# 🎬 Borne de réservation Pathé — Examen Front-End 2025

Application web qui simule une **borne interactive de cinéma Pathé**. Le client parcourt les films à
l'affiche, choisit une séance et ses places, sélectionne ses tarifs, ajoute des snacks, paie
(simulation) et obtient un **faux ticket de cinéma**.

- **Full front-end** : HTML, CSS et JavaScript (modules ES, sans librairie) + données **JSON**.
- **Aucune base de données** (`DATABASES = {}`) : Django sert uniquement les pages et les fichiers statiques.
- Design fidèle à la **maquette Figma fournie** et à l'univers de [pathe.fr](https://www.pathe.fr/).

**Auteur :** Théo Meuriot

---

## Sommaire

1. [Installation et lancement](#1-installation-et-lancement)
2. [Scénario de démonstration](#2-scénario-de-démonstration)
3. [Fonctionnalités par écran](#3-fonctionnalités-par-écran)
4. [Conformité au cahier des charges](#4-conformité-au-cahier-des-charges)
5. [Architecture du projet](#5-architecture-du-projet)
6. [Données JSON](#6-données-json)
7. [Sauvegarde automatique (localStorage)](#7-sauvegarde-automatique-localstorage)
8. [Animations](#8-animations)
9. [Accessibilité et SEO](#9-accessibilité-et-seo)
10. [Choix techniques](#10-choix-techniques)
11. [Dépannage](#11-dépannage)

---

## 1. Installation et lancement

**Prérequis :** Python 3.10 ou plus récent.

```bash
cd pathe_borne
python -m venv venv
venv\Scripts\activate              # Windows
# source venv/bin/activate         # macOS / Linux
pip install -r requirements.txt
python manage.py runserver
```

Ouvrir ensuite **<http://127.0.0.1:8000/>** dans le navigateur.

- Aucune migration n'est nécessaire (pas de base de données).
- Une connexion Internet est utile pour les polices Google Fonts et les bandes-annonces YouTube ;
  sans connexion, la borne fonctionne quand même avec une police de remplacement.
- Affichage conseillé : plein écran (F11), en 1440 × 900 ou plus. La tablette est aussi prise en charge.

---

## 2. Scénario de démonstration

Parcours conseillé pour la soutenance (environ 3 minutes) :

1. **Accueil** : laisser défiler le slider, survoler « Réserver maintenant », puis cliquer.
2. **Choisir une séance** : filtrer par genre « Animation », puis par « Salles 4K », rechercher « nob »,
   cliquer sur une affiche pour voir la **bande-annonce**, puis choisir une séance **avant 12h**
   (par exemple *Karate Kid : Legends* à 10:45).
3. **Vos places** : cliquer 2 ou 3 sièges (animation verte), observer le total en bas.
4. **Tarifs** : ajouter une place « Matin » et une « Moins de 14 ans », saisir le code promo **`PATHE10`**.
5. **Retour** vers les places pour montrer que rien n'est perdu, puis revenir.
6. **Snacks** : ajouter un menu et deux pop-corn (animation vers le panier), modifier une quantité, supprimer un produit.
7. **Recharger la page** (F5), revenir à l'accueil : la carte **« Reprendre ma réservation »** apparaît.
8. **Paiement** : ouvrir l'accordéon « Carte bancaire » et saisir la carte de test
   `4242 4242 4242 4242`, `12/29`, `123`, puis payer.
9. **Ticket** : faux ticket avec QR code + résumé détaillé de la commande, bouton Imprimer.

> Aucune donnée bancaire n'est enregistrée ni envoyée : les champs sont seulement vérifiés dans le navigateur.

---

## 3. Fonctionnalités par écran

| Écran | URL | Fonctionnalités |
|---|---|---|
| **Accueil** | `/` | Slider plein écran à défilement automatique (pause, flèches, points, clavier, glissement tactile) · bouton « Réserver maintenant » animé · lien « Commander uniquement des snacks » · carte « Reprendre ma réservation » / « Annuler tout » |
| **Choisir une séance** | `/films/` | Catalogue chargé depuis `films.json` · filtres **genre**, **salle 4K ou non**, **langue** (VF/VOST) · **recherche en temps réel** · badges Nouveau / Frisson, âge minimum, avertissement · horaires avec IMAX / 4DX / 4K et accès PMR · **pop-up bande-annonce YouTube** au clic sur l'affiche · bouton **retour en haut** (défilement doux) |
| **Vos places** | `/places/` | Plan de salle cliquable (pictos sièges jaune / vert / gris, places PMR, écran en bas) · places occupées **différentes à chaque séance** · sélection affichée **en temps réel** (10 places maximum) · navigation aux flèches du clavier |
| **Tarifs** | `/tarifs/` | **Matin** (9,90 €, séances avant 12h) et **Moins de 14 ans** (6,50 €) avec +/− · les autres places restent au plein tarif (12,90 €) · CinéPass / code promo `PATHE10` (−10 % sur les billets) · « Mes tarifs » en temps réel |
| **Snacks** | `/snacks/` | Produits chargés depuis `snacks.json` par catégorie (Formules, Pop Corn et Sucreries, Boissons), avec prix et points · un clic ajoute le produit (badge de quantité sur la carte) · « Mon panier » : **modifier la quantité** (+/−) et **supprimer** (poubelle) · accessible aussi sans séance (bon de retrait) |
| **Paiement** | `/paiement/` | Choix du mode de paiement en **accordéon animé** : carte bancaire (numéro, date d'expiration, cryptogramme vérifiés et mis en forme) ou Google Pay · paiement simulé avec écran de chargement |
| **Ticket** | `/recapitulatif/` | « Merci pour votre réservation » · **faux ticket de cinéma** (cinéma, film, séance, salle, sièges, total, snacks à retirer, QR code) · **résumé détaillé** de la commande · impression |

Sur chaque étape : panneau du film à gauche (affiche, séance, fin prévue), salle et bouton **Retour**
en haut à droite, barre **« Total à régler / Continuer »** en bas, fil d'Ariane et bouton **« Annuler tout »**.

---

## 4. Conformité au cahier des charges

| Exigence du cahier des charges | Où | ✓ |
|---|---|:-:|
| Slider à défilement automatique | Accueil | ✓ |
| Animation au survol de « Réserver maintenant » | Accueil | ✓ |
| Catalogue chargé dynamiquement depuis `films.json` | Séances | ✓ |
| Filtres par genre, type de salle (4K ou non) et langue | Séances | ✓ |
| Barre de recherche en temps réel | Séances | ✓ |
| Back to top avec smooth scroll | Séances | ✓ |
| Pop-up vidéo YouTube de la bande-annonce au clic sur l'affiche | Séances | ✓ |
| Animation au survol des horaires et des boutons retour | Séances + étapes | ✓ |
| Places cliquables, différentes à chaque séance, affichées en temps réel | Places | ✓ |
| Tarif matin ou enfant, panier affiché en temps réel | Tarifs | ✓ |
| Produits chargés depuis `snacks.json`, panier en temps réel | Snacks | ✓ |
| Modifier la quantité / supprimer un produit | Snacks | ✓ |
| Choix du mode de paiement en accordéon animé | Paiement | ✓ |
| Résumé de la réservation + faux ticket de cinéma | Ticket | ✓ |
| Transitions entre les écrans (fondu + glissement) | Partout | ✓ |
| Animation de la grille de places (couleur animée) | Places | ✓ |
| Animation du panier snack (glissement + rebond) | Snacks | ✓ |
| Survol des boutons, panier animé en temps réel | Partout | ✓ |
| Balises sémantiques, clavier, `alt`, contraste, texte jamais porté par une image seule | Partout | ✓ |
| `lang`, `title`, `meta description`, un seul `h1` puis `h2` / `h3` | Chaque page | ✓ |
| Arborescence lisible et propre | Projet | ✓ |
| Revenir à l'étape précédente sans rien perdre | Retour, fil d'Ariane | ✓ |
| **Bonus** : localStorage, « Reprendre ma réservation », « Annuler tout » | Accueil + étapes | ✓ |
| Responsive desktop et tablette | Partout | ✓ |
| README, code commenté et modulaire | Projet | ✓ |

Ces points ont été vérifiés automatiquement dans un navigateur (64 contrôles, tous validés,
sans erreur JavaScript).

---

## 5. Architecture du projet

```
pathe_borne/
├── manage.py
├── requirements.txt
├── README.md
├── config/                         # configuration Django
│   ├── settings.py                 # pas de base de données, types MIME forcés
│   ├── urls.py                     # pages + fichiers statiques servis sans cache
│   ├── wsgi.py / asgi.py
└── borne/                          # application de la borne
    ├── urls.py                     # une route par écran
    ├── views.py                    # vue générique + fil d'Ariane
    ├── templates/borne/
    │   ├── base.html               # gabarit commun : meta, polices, dialogue, toast, alerte
    │   ├── etape_base.html         # écran coupé en deux des étapes + barre total
    │   ├── partials/
    │   │   ├── _fil_ariane.html
    │   │   └── _bouton_retour.html
    │   ├── accueil.html
    │   ├── films.html
    │   ├── places.html
    │   ├── tarifs.html
    │   ├── snacks.html
    │   ├── paiement.html
    │   └── recapitulatif.html
    └── static/borne/
        ├── css/style.css           # styles, animations, responsive, impression
        ├── data/
        │   ├── films.json          # films_complet.json fourni (+ bande-annonce, image du slider)
        │   └── snacks.json         # snack.json fourni
        ├── img/
        │   ├── films/              # affiches
        │   ├── vedette/            # images du slider
        │   ├── snacks/             # produits
        │   ├── pictos/             # sièges, +/−, poubelle, flèches, CinéPass, QR code…
        │   └── logo-pathe-*.png, favicon.svg
        └── js/                     # modules ES (import / export)
```

### Rôle de chaque module JavaScript

| Module | Rôle |
|---|---|
| `etat.js` | État de la réservation, lecture / écriture dans le localStorage, tarifs, code promo, calcul des totaux, formatage |
| `donnees.js` | Chargement des JSON et conversion des clés fournies (`durée_minutes`, `séances`, `vf`/`vost`, `4k`…) en objets simples |
| `commun.js` | Transitions entre les pages, « Annuler tout » (avec confirmation), notifications, garde-fous du parcours |
| `etape.js` | Éléments communs aux étapes : panneau du film, salle, barre total, récapitulatif du panier |
| `slider.js` | Carrousel accessible de l'accueil |
| `accueil.js` | Slider des films en vedette, carte « Reprendre ma réservation » |
| `films.js` | Filtres, recherche, bande-annonce, choix de la séance, retour en haut |
| `places.js` | Plan de salle, places occupées par séance, sélection, navigation clavier |
| `tarifs.js` | Répartition des tarifs, code promo |
| `snacks.js` | Boutique, ajout au panier animé, badges de quantité |
| `paiement.js` | Accordéon, vérification de la carte, paiement simulé |
| `recapitulatif.js` | Génération du ticket et du résumé de commande |

### Fonctionnement général

```
films.json / snacks.json ──► donnees.js ──► pages (films.js, snacks.js…)
                                                   │ actions de l'utilisateur
                                                   ▼
                              etat.js ◄──► localStorage (« pathe-borne-reservation »)
                                 │ événement « etat:maj »
                                 ▼
                 interface mise à jour en temps réel (total, panier, sélection…)
```

Chaque modification passe par `modifierEtat()`, qui enregistre l'état dans le localStorage puis
déclenche l'événement `etat:maj`. Les composants (barre total, panier, badges) l'écoutent et se
redessinent : c'est ce qui donne l'affichage en temps réel.

---

## 6. Données JSON

### `films.json`

C'est le fichier `films_complet.json` fourni, auquel deux champs ont été ajoutés pour chaque film :
`bande_annonce` (identifiant de la vidéo YouTube) et `image_vedette` (image du slider).

```json
{
  "titre": "Karate Kid: Legends",
  "image": "karate_kid.jpg",
  "genre": ["Arts Martiaux", "Comédie"],
  "durée_minutes": 114,
  "âge_minimum": 10,
  "avertissement_violence": false,
  "mention_frisson": false,
  "nouveau": true,
  "bande_annonce": "CfjLg8lJIpg",
  "image_vedette": "karate-kid.jpg",
  "séances": [
    { "horaire": "10:45", "vf": true, "imax": false, "4k": false, "4D": false,
      "handicap": true, "libres": 275, "salle": 8, "fin": "12:39" }
  ]
}
```

### `snacks.json`

C'est le fichier `snack.json` fourni : une liste de produits (`nom`, `prix`, `image`, `points`) par catégorie.

```json
{ "Formules": [ { "nom": "Menu cinéma", "prix": 8.9, "image": "menu_cinema_1.png", "points": 2 } ] }
```

### Places occupées

Le plan de salle est généré à partir de l'**identifiant de la séance** et du champ **`libres`** :
chaque séance a sa propre salle, identique à chaque visite, sans base de données.

---

## 7. Sauvegarde automatique (localStorage)

Toute la réservation est enregistrée à chaque action sous la clé `pathe-borne-reservation` :

```json
{
  "film": { "titre": "Karate Kid: Legends" },
  "seance": { "heure": "10:45", "salle": 8, "langue": "VF" },
  "places": ["H5", "H6"],
  "tarifs": { "plein": 0, "matin": 1, "enfant": 1 },
  "promo": "PATHE10",
  "snacks": [{ "nom": "Menu cinéma", "prix": 8.9, "quantite": 1 }],
  "paiement": "carte",
  "commande": null,
  "etape": "snacks"
}
```

- Si la page est rechargée ou quittée, l'accueil affiche **« Reprendre ma réservation »**, qui ramène
  à la dernière étape. La carte n'apparaît que si une réservation est détectée.
- **« Annuler tout »** (accueil, page des séances, chaque étape) supprime la réservation après confirmation.
- Une commande payée ne peut plus être modifiée : revenir en arrière ramène au ticket.

---

## 8. Animations

| Animation | Où | Technique |
|---|---|---|
| Fondu + glissement entre les écrans | Toutes les pages | CSS `@keyframes` + JS (sortie avant navigation) |
| Fondu enchaîné et léger zoom des images | Slider de l'accueil | CSS `transition` |
| Élévation, reflet lumineux, billet qui bascule | « Réserver maintenant » | CSS `:hover` |
| Halo lumineux qui suit le curseur | Horaires des séances (comme la vidéo `hover.mp4` fournie) | JS (`pointermove`) + CSS `radial-gradient` |
| Chevron qui glisse | Boutons Retour | CSS `:hover` |
| Siège qui passe au vert avec halo et zoom, secousse si la limite est atteinte | Plan de salle | CSS `@keyframes` |
| Image du produit qui « vole » vers le panier, carte et ligne qui rebondissent, retrait animé | Snacks | Web Animations API + CSS |
| Total qui pulse à chaque changement | Barre total | CSS `@keyframes` |
| Ouverture / fermeture à hauteur animée | Accordéon du paiement | Web Animations API |
| Ticket qui « s'imprime » | Page ticket | CSS `clip-path` |

Toutes les animations sont désactivées si l'utilisateur a activé « réduire les animations »
dans son système (`prefers-reduced-motion`).

---

## 9. Accessibilité et SEO

**Accessibilité**

- Balises sémantiques : `main`, `section`, `article`, `aside`, `nav`, `dialog`, `button`, `dl`.
- Tout est utilisable **au clavier** : vrais `<button>`, lien d'évitement, focus visible, flèches dans
  le plan de salle, Échap pour fermer les pop-up, focus conservé après chaque mise à jour.
- `aria-live` (total, sélection, résultats), `aria-pressed`, `aria-expanded`, `aria-current`, `aria-label` sur chaque siège et chaque horaire.
- `alt` sur toutes les images (vide pour les pictos décoratifs) ; le texte n'est jamais porté uniquement par une image.
- Contrastes élevés : texte blanc sur fond sombre, texte noir sur jaune.

**SEO**

- `lang="fr"`, `<title>` et `<meta name="description">` propres à chaque page.
- Un seul `h1` par page, puis `h2` / `h3`.
- Noms de fichiers explicites, sans doublons ni copies.

---

## 10. Choix techniques

- **Django sans base de données** : il sert les pages HTML (gabarits réutilisables, fil d'Ariane)
  et les fichiers statiques. Toute la logique métier est en JavaScript, comme l'exige le cahier des charges.
- **Modules ES sans librairie** : chaque fichier a une seule responsabilité, ce qui rend le code
  facile à lire, à tester et à présenter.
- **Un seul état central** (`etat.js`) synchronisé avec le localStorage : chaque écran lit et écrit
  la même réservation, d'où la sauvegarde automatique et le retour en arrière sans perte.
- **Données fournies conservées** : les JSON de l'examen sont utilisés tels quels et convertis au
  chargement dans `donnees.js`, plutôt que réécrits à la main.
- **Fichiers statiques sans cache** (`config/urls.py`) : après une mise à jour, le navigateur reprend
  toujours la dernière version des fichiers JS et CSS.
- **Types MIME forcés** (`config/settings.py`) : sous Windows, le registre associe parfois `.js` à
  `text/plain`, ce qui empêcherait le navigateur de charger les modules.
- **Tarif matin réservé aux séances avant 12h** et **plein tarif** ajouté pour les places restantes
  (sinon une séance du soir n'aurait aucun tarif possible).

---

## 11. Dépannage

| Problème | Solution |
|---|---|
| Page vide, sans films ni slider | Arrêter le serveur (Ctrl + C), le relancer, puis faire Ctrl + F5 dans le navigateur |
| Message rouge en haut de l'écran | Une erreur JavaScript s'est produite : cliquer sur « Recharger la page » ; le message indique la cause |
| `ModuleNotFoundError: No module named 'django'` | Activer l'environnement virtuel puis `pip install -r requirements.txt` |
| La bande-annonce ne se lance pas | Vérifier la connexion Internet, ou utiliser le lien « Ouvrir sur YouTube » sous la vidéo |
| Police différente de la maquette | Les polices viennent de Google Fonts : une connexion Internet est nécessaire |
| Repartir de zéro | Bouton « Annuler tout », ou vider le localStorage du navigateur |

---

*Projet pédagogique — simulation de borne inspirée de Pathé. Aucun paiement réel n'est effectué.*
