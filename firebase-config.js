/* Nastavitve Firebase za prijavo in skupni HUB.
   Te vrednosti niso skrivnost: vsak brskalnik jih mora prebrati, da se lahko prijavi. Podatke varujejo
   pravila v firestore.rules (vsak vidi samo svoj HUB) in seznam dovoljenih domen v Firebase.
   Dokler so polja prazna, HUB dela kot prej: brez prijave, številke ostanejo v brskalniku.
   Navodila: README.md, razdelek »Prijava in skupni HUB«. */
window.HUB_FIREBASE = {
  apiKey: "AIzaSyDhsS0LORDdkWYiszXstG5k3Gi1hpMKKp8",
  authDomain: "stanovanjski-hub.firebaseapp.com",
  projectId: "stanovanjski-hub",
  appId: "1:991902233985:web:82cffb345af494fc1e6480",
};
