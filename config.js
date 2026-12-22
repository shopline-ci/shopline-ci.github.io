// Réglages communs à la page de vente et à l'application de gestion.
window.BOUTIQUE = {
  // Adresse de votre récepteur Google Apps Script (se termine par /exec).
  API_URL: "https://script.google.com/macros/s/AKfycbx_MwWKMgqdJRl94p_87wHEtCwef85uTmo4xl3gqBTH1zhH46-vqgV7dfEwt1_nfQ3R/exec",
  // Identifiants de vos pixels publicitaires (laissez vide si vous n'en avez pas encore).
  META_PIXEL_ID: "2245687119628679",
  TIKTOK_PIXEL_ID: "",
  // Vidéo de la page de vente : un fichier dans le dossier video/ (ex. "video/demo.mp4")
  // ou un lien YouTube. Laissez vide pour ne pas afficher de vidéo.
  VIDEO: "video/v1.mp4",
  // Petites photos dans la liste des commandes : si le nom du produit contient le mot, la photo s'affiche.
  // Le premier mot trouvé gagne. Pour un nouveau produit, ajoutez une ligne { mot: "...", img: "img/..." }.
  PHOTOS: [
    { mot: "(300 pcs)", img: "img/p2-t.jpg" },
    { mot: "(600 pcs)", img: "img/p5-t.jpg" },
    { mot: "sacs de conservation", img: "img/p1-t.jpg" }
  ],
  DEVISE: "FCFA"
};
