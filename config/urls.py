"""Routage principal : les pages de la borne + les fichiers statiques (CSS, JS, JSON, images)."""
from django.conf import settings
from django.urls import include, path, re_path
from django.views.static import serve


def statique_sans_cache(request, path):
    """
    Sert un fichier statique en obligeant le navigateur à revérifier qu'il est à jour
    (réponse 304 s'il n'a pas changé). Évite qu'une ancienne version d'un module
    JavaScript reste en cache et casse la page après une mise à jour.
    """
    reponse = serve(request, path, document_root=settings.STATIC_DIR)
    reponse["Cache-Control"] = "no-cache"
    return reponse


urlpatterns = [
    path("", include("borne.urls")),
    re_path(r"^static/(?P<path>.*)$", statique_sans_cache),
]
