from django.urls import path

from .views import PageBorne

app_name = "borne"

urlpatterns = [
    path("", PageBorne.as_view(template_name="borne/accueil.html", etape="accueil"), name="accueil"),
    path("films/", PageBorne.as_view(template_name="borne/films.html", etape="films"), name="films"),
    path("places/", PageBorne.as_view(template_name="borne/places.html", etape="places"), name="places"),
    path("tarifs/", PageBorne.as_view(template_name="borne/tarifs.html", etape="tarifs"), name="tarifs"),
    path("snacks/", PageBorne.as_view(template_name="borne/snacks.html", etape="snacks"), name="snacks"),
    path("paiement/", PageBorne.as_view(template_name="borne/paiement.html", etape="paiement"), name="paiement"),
    path(
        "recapitulatif/",
        PageBorne.as_view(template_name="borne/recapitulatif.html", etape="recapitulatif"),
        name="recapitulatif",
    ),
]
