/* Stanovanjski HUB: prijava (Google, e-pošta) in skupni HUB v oblaku (Firebase).
   Nastavitve so v firebase-config.js. Dokler so prazne, se tu ne naloži nič in HUB dela samo v brskalniku.
   Podatki: users/{uid} = { space, own }   spaces/{id} = { owner, members, names, invite, d, o, t, by }
   d.<orodje> = številke orodja (JSON), o.<id> = en kreditojemalec pri odplačevanju (JSON).
   widgets/{id} = { space, j, t }: kratek povzetek proračuna za widget na telefonu (samo vsote meseca, brez posameznih stroškov).
   zasebno/{uid} = { j, t }: stanje na računih (JSON); bere in piše ga samo ta uporabnik, člani skupnega HUB-a ne.
   Kdo sme brati in pisati, določajo pravila v firestore.rules. */
(function (root) {
  "use strict";
  const V = "12.19.0", BASE = "https://www.gstatic.com/firebasejs/" + V + "/";
  const ABC = "abcdefghijkmnpqrstuvwxyz23456789";
  function zeton(n) { const a = new Uint8Array(n || 24); crypto.getRandomValues(a); let s = ""; for (const b of a) s += ABC[b % 32]; return s; }
  function nastavljeno(c) { return !!(c && c.apiKey && c.authDomain && c.projectId && c.appId); }
  let zagon = null;
  function zacni(cfg) {
    if (!nastavljeno(cfg)) return Promise.resolve(null);
    if (zagon) return zagon;
    zagon = Promise.all([import(BASE + "firebase-app.js"), import(BASE + "firebase-auth.js"), import(BASE + "firebase-firestore.js")]).then(([fa, au, fs]) => {
      const app = fa.initializeApp({ apiKey: cfg.apiKey, authDomain: cfg.authDomain, projectId: cfg.projectId, appId: cfg.appId,
        storageBucket: cfg.storageBucket, messagingSenderId: cfg.messagingSenderId });
      const auth = au.getAuth(app), db = fs.getFirestore(app);
      auth.languageCode = "sl";
      const uporabnik = (u) => (u ? { uid: u.uid, ime: u.displayName || "", email: u.email || "" } : null);
      const prostor = (id) => fs.doc(db, "spaces", id), profil = (uid) => fs.doc(db, "users", uid);
      return {
        obUporabniku: (cb) => au.onAuthStateChanged(auth, (u) => cb(uporabnik(u))),
        google: () => { const p = new au.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); return au.signInWithPopup(auth, p); },
        prijava: (email, geslo) => au.signInWithEmailAndPassword(auth, email, geslo),
        nov: async (email, geslo, ime) => { const c = await au.createUserWithEmailAndPassword(auth, email, geslo); if (ime) await au.updateProfile(c.user, { displayName: ime }); return uporabnik(c.user); },
        geslo: (email) => au.sendPasswordResetEmail(auth, email),
        odjava: () => au.signOut(auth),
        // profil ali null, če ga še ni; napaka pri branju (npr. brez povezave) se ne skrije
        profil: async (uid) => { const s = await fs.getDoc(profil(uid)); return s.exists() ? s.data() : null; },
        nastaviProfil: (uid, p) => fs.setDoc(profil(uid), { space: p.space, own: p.own, t: Date.now() }),
        // prvi HUB novega uporabnika in njegov profil v enem zapisu
        ustvari: async (uid, ime, polja) => {
          const ref = fs.doc(fs.collection(db, "spaces")), b = fs.writeBatch(db);
          b.set(ref, { owner: uid, members: [uid], names: { [uid]: ime || "" }, invite: zeton(), d: polja.d, o: polja.o, t: Date.now(), by: uid });
          b.set(profil(uid), { space: ref.id, own: ref.id, t: Date.now() });
          await b.commit();
          return ref.id;
        },
        beri: async (id) => { const s = await fs.getDoc(prostor(id)); return s.exists() ? s.data() : null; },
        spremljaj: (id, naPodatke, naNapako) => fs.onSnapshot(prostor(id), (s) => naPodatke(s.exists() ? s.data() : null), naNapako),
        zapisi: (id, uid, spremembe, brisi) => { const u = { ...spremembe, t: Date.now(), by: uid }; (brisi || []).forEach((f) => (u[f] = fs.deleteField())); return fs.updateDoc(prostor(id), u); },
        pridruzi: (id, uid, zet, ime) => fs.updateDoc(prostor(id), { members: fs.arrayUnion(uid), ["names." + uid]: ime || "", join: { uid, token: zet } }),
        novoPovabilo: (id) => { const z = zeton(); return fs.updateDoc(prostor(id), { invite: z }).then(() => z); },
        izstopi: (id, uid) => fs.updateDoc(prostor(id), { members: fs.arrayRemove(uid), ["names." + uid]: fs.deleteField() }),
        odstraniClana: (id, uid) => fs.updateDoc(prostor(id), { members: fs.arrayRemove(uid), ["names." + uid]: fs.deleteField(), invite: zeton() }),
        // widget na telefonu: povzetek proračuna zapišejo in izbrišejo samo člani HUB-a, bere ga widget z dolgim naključnim id
        widget: (wid, id, j) => fs.setDoc(fs.doc(db, "widgets", wid), { space: id, j, t: Date.now() }),
        brisiWidget: (wid) => fs.deleteDoc(fs.doc(db, "widgets", wid)),
        // stanje na računih: zasebni zapis prijavljenega uporabnika (ni v skupnem HUB-u)
        zasebno: (uid, naPodatke, naNapako) => fs.onSnapshot(fs.doc(db, "zasebno", uid), (s) => naPodatke(s.exists() ? s.data() : null), naNapako),
        shraniZasebno: (uid, j) => fs.setDoc(fs.doc(db, "zasebno", uid), { j, t: Date.now() }),
      };
    });
    return zagon;
  }
  root.HubCloud = { nastavljeno, zacni };
})(window);
