/* ============================================================
   CONFIGURATION DES ACCÈS — c'est le seul fichier à modifier.
   ------------------------------------------------------------
   • Chaque ligne de "codes" = une personne qui peut entrer.
   • "empreinte" = le code d'accès chiffré. Pour en créer un :
     connecte-toi avec ton code administrateur > onglet Admin >
     « Créer un code d'accès », puis colle la ligne obtenue ici.
   • Pour couper l'accès à quelqu'un : supprime sa ligne.
   • "suiviUrl" : adresse du Google Sheet de suivi (laisser vide
     tant que le suivi n'est pas activé).
   ============================================================ */
window.APP_CONFIG = {
  codes: [
    { nom: "Administrateur", admin: true, empreinte: "5f3f699187b8e358d19a608b4e577adbfcff1babf68b6909c594621d6b070fb1" },
    { nom: "Garage test", empreinte: "7330d7c319e25fb3e846e3b0f06cc9a02a8ccd63ee80dd76da0a901e0f91d843" },
    { nom: "Cuneyt", empreinte: "6543f5eae0ceba655d805166b7c264114d7db44036548cfb5867df64e704be27" }
  ],
  suiviUrl: ""
};
