# Installer votre boutique et votre application de commandes

Trois pièces, toutes gratuites :

| Pièce | Rôle | Où elle vit |
|---|---|---|
| Page de vente (`index.html`) | Le lien à mettre dans vos pubs TikTok et Facebook. Le client choisit son offre et remplit le formulaire. | GitHub Pages |
| Récepteur (`apps-script/Code.gs`) | Reçoit chaque commande et l'enregistre dans une feuille Google Sheets. | Votre compte Google |
| Application de gestion (`admin/`) | Centre d'appels, préparation, étiquettes, publicités, tickets. Lit les commandes du récepteur. | GitHub Pages, protégée par une clé |

Une commande passée sur la page de vente apparaît dans l'application en moins de 20 secondes, avec un signal sonore, sans passer par aucune autre plateforme.

## Étape 1 — Le récepteur Google (environ 10 minutes, une seule fois, possible depuis un iPhone)

1. Dans Safari, ouvrez https://script.google.com et connectez-vous à votre compte Google. Sur iPhone : touchez « aA » dans la barre d'adresse → « Demander le site pour ordinateur ».
2. Touchez **Nouveau projet**.
3. Copiez le code du récepteur (fichier `apps-script/Code.gs`, ou la page « Code du récepteur » avec son bouton Copier). Dans le projet, effacez le code existant et collez. Touchez l'icône **Enregistrer** (disquette).
4. En haut, choisissez la fonction **installer**, puis **Exécuter**. Autorisez : votre compte → « Paramètres avancés » → « Accéder au projet (non sécurisé) » → « Autoriser ». Le récepteur crée tout seul la feuille Google Sheets « Commandes boutique ».
5. En bas, le **journal d'exécution** affiche « Votre clé d'administration : … ». **Notez cette clé** et ne la partagez avec personne : c'est le mot de passe de votre application.
6. **Déployer → Nouveau déploiement** → roue dentée → **Application Web**. Exécuter en tant que : **Moi** ; Qui a accès : **Tout le monde**. **Déployer**, puis copiez l'**URL de l'application Web** (elle se termine par `/exec`).
7. Envoyez cette URL à Claude, qui la place dans `config.js`. L'URL n'est pas secrète, la clé oui.

## Étape 2 — Mettre la boutique en ligne

Claude envoie les fichiers dans votre dépôt GitHub et active GitHub Pages. Vous obtenez :

- la page de vente : `https://<votre-nom>.github.io/<dépôt>/` (le lien des pubs) ;
- l'application : `https://<votre-nom>.github.io/<dépôt>/admin/`. À la première ouverture, entrez votre clé.

## Étape 3 — Les pubs

- Dans Réglages de TikTok Ads ou de Meta, copiez l'identifiant de votre pixel et donnez-le à Claude : il est ajouté dans `config.js`. Chaque commande envoie alors l'événement d'achat à la plateforme.
- Dans l'application, page **Publicités → Créer un lien de pub suivi**, fabriquez un lien par campagne (source + nom de campagne) et mettez-le dans la pub. Sans lien suivi, les visites venant de Facebook et de TikTok sont tout de même reconnues automatiquement.
- La vidéo : déposez le fichier MP4 dans `video/` ou donnez un lien YouTube, puis renseignez `VIDEO` dans `config.js`.

## Bon à savoir

- Toutes les commandes restent dans votre feuille Google Sheets, onglet « Commandes ». Vous pouvez la consulter ou l'exporter à tout moment. Si vous corrigez une case (téléphone, ville, statut…), l'application reprend la correction. Ne modifiez pas la dernière colonne.
- Après une modification du code du récepteur, il faut publier une nouvelle version : **Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer**. L'URL reste la même.
- Un même client qui valide deux fois en moins de 10 minutes le même produit ne crée qu'une seule commande.
- Google limite un récepteur gratuit à environ 20 000 appels par jour, très au-dessus des besoins d'une boutique.
