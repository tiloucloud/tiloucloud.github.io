# Page des testeurs (test fermé Google Play)

Une seule page partagée pour toutes les applis Galaxy Studio : `tester.css`, `tester.js`, `fonts/` (Readex Pro, OFL).

## Ajouter une nouvelle appli
1. Ajouter un bloc dans `apps.json` (clé = dossier de l'appli sur le site, ex. `waraqa-pdf`) :
   `package`, `color`, `colorDeep`, `accent`, `icon`, `privacy`, `storeShot` (capture de la fiche Play, `{lang}` = ar/fr/en),
   `shotCrop` (optionnel : zone de l'écran dans la capture), `name`, `tagline`, `features` (en ar/fr/en).
2. `python3 testers/make_page.py <dossier>` → crée `<dossier>/test/index.html`, `shot-*.webp` et `share.jpg` (aperçu WhatsApp).
3. Publier. Lien à envoyer : `https://tiloucloud.github.io/<dossier>/test/`

Le texte commun (étapes, aide, formulaire) est dans `tester.js`. Les e-mails des testeurs arrivent via FormSubmit à l'adresse de `studio.email`.
