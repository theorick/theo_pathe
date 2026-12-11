"""
Vues de la borne.

Chaque étape du parcours est une simple page HTML : toute la logique
(catalogue, places, panier, paiement) est exécutée côté navigateur en
JavaScript à partir des fichiers JSON statiques. L'état de la réservation
est conservé dans le localStorage.
"""
from django.urls import reverse
from django.views.generic import TemplateView

# Étapes du parcours, dans l'ordre du fil d'Ariane de la maquette.
ETAPES = [
    ("accueil", "Accueil"),
    ("films", "Choisir une séance"),
    ("places", "Vos places"),
    ("tarifs", "Tarifs"),
    ("snacks", "Snacks"),
    ("paiement", "Paiement"),
]


class PageBorne(TemplateView):
    """Page générique de la borne, avec le fil d'Ariane jusqu'à l'étape courante."""

    etape = "accueil"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        cles = [cle for cle, _ in ETAPES]
        fin = cles.index(self.etape) + 1 if self.etape in cles else len(cles)
        context["etape"] = self.etape
        context["fil_ariane"] = [
            {
                "libelle": libelle,
                "url": reverse(f"borne:{cle}"),
                "courant": cle == self.etape,
            }
            for cle, libelle in ETAPES[:fin]
        ]
        return context
