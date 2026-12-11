"""
Configuration Django du projet « Borne Pathé ».

Le cahier des charges impose une application 100 % front-end sans base de
données : Django sert uniquement les pages HTML et les fichiers statiques
(CSS, JavaScript, JSON). Aucune application nécessitant une base n'est activée.
"""
import mimetypes
import os
from pathlib import Path

# Sous Windows, le registre associe parfois « .js » à « text/plain » : le navigateur
# refuse alors de charger les modules JavaScript et la borne reste vide.
# On force les bons types MIME pour les fichiers statiques.
for _type, _extension in [
    ("text/javascript", ".js"),
    ("text/javascript", ".mjs"),
    ("text/css", ".css"),
    ("application/json", ".json"),
    ("image/svg+xml", ".svg"),
    ("image/webp", ".webp"),
]:
    mimetypes.add_type(_type, _extension, True)

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY", "dev-uniquement-a-changer-en-production"
)
DEBUG = os.environ.get("DJANGO_DEBUG", "1") == "1"
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "[::1]"]

# Les fichiers statiques sont servis par config/urls.py (et non par django.contrib.staticfiles)
# afin d'envoyer « Cache-Control: no-cache » : le navigateur vérifie à chaque chargement que
# ses fichiers JS/CSS sont à jour, et ne mélange jamais une ancienne et une nouvelle version.
INSTALLED_APPS = [
    "borne",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# Pas de base de données (exigence du cahier des charges).
DATABASES = {}

LANGUAGE_CODE = "fr-fr"
TIME_ZONE = "Europe/Paris"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_DIR = BASE_DIR / "borne" / "static"
