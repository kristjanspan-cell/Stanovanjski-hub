/* TheLoftly (prej Stanovanjski HUB): prijava (Google, e-pošta) in skupni HUB v oblaku (Firebase).
   Nastavitve so v firebase-config.js. Dokler so prazne, se tu ne naloži nič in HUB dela samo v brskalniku.
   Številke so šifrirane v brskalniku (sifra.js), zato jih skrbnik strani v Firebase ne vidi.
   Podatki: users/{uid} = { space, own, kc, ks }: kc = preveritev obnovitvene kode, ks.<HUB> = ključ HUB-a, šifriran z osebnim ključem.
   spaces/{id} = { owner, members, names, invite, x, t, by }: x.d.<orodje> = številke orodja, x.o.<id> = en kreditojemalec (šifrirano).
   Starejši nešifrirani HUB-i imajo d in o namesto x; ob prvem odprtju z novo različico se zašifrirajo.
   zasebno/{uid} = { x, t }: stanje na računih, šifrirano z osebnim ključem; bere in piše ga samo ta uporabnik (starejši zapis: j).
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
        nastaviProfil: (uid, p) => fs.updateDoc(profil(uid), { space: p.space, own: p.own, t: Date.now() }), // ključi (kc, ks) ostanejo
        // prva obnovitvena koda za račun iz različice brez šifriranja: samo, če je še ni (dva zavihka hkrati ne naredita dveh kod)
        prvaKoda: (uid, kc) => fs.runTransaction(db, async (tx) => {
          const s = await tx.get(profil(uid));
          if (!s.exists() || s.data().kc) return false;
          tx.update(profil(uid), { kc, ks: {}, t: Date.now() });
          return true;
        }),
        // profil naravnost s strežnika (ne iz predpomnilnika): po prekinjeni zamenjavi kode pove, katera koda velja
        profilZares: async (uid) => { const s = await fs.getDocFromServer(profil(uid)); return s.exists() ? s.data() : null; },
        spremljajProfil: (uid, naPodatke, naNapako) => fs.onSnapshot(profil(uid), (s) => naPodatke(s.exists() ? s.data() : null), naNapako),
        // zamenjava obnovitvene kode: preveritev, ključi HUB-ov in zasebno stanje v eni transakciji (zapiše se vse ali nič)
        menjajKodo: (uid, gradi) => fs.runTransaction(db, async (tx) => {
          const zr = fs.doc(db, "zasebno", uid), p = await tx.get(profil(uid)), z = await tx.get(zr);
          const n = await gradi(p.exists() ? p.data() : null, z.exists() ? z.data() : null);
          tx.update(profil(uid), { kc: n.kc, ks: n.ks, t: Date.now() });
          if (n.x !== null) tx.set(zr, { x: n.x, t: Date.now() });
          return n;
        }),
        // ključ enega HUB-a (zavit z osebnim ključem); ostali ključi v profilu ostanejo
        shraniKljuc: (uid, sid, zavit) => fs.updateDoc(profil(uid), { ["ks." + sid]: zavit, t: Date.now() }),
        brisiKljuc: (uid, sid) => fs.updateDoc(profil(uid), { ["ks." + sid]: fs.deleteField(), t: Date.now() }),
        // nov HUB in profil v enem zapisu (prvi vpis ali nov začetek brez kode).
        // priprava(id) vrne šifrirane številke in ključe: { x, kc, ks }
        ustvari: async (uid, ime, priprava) => {
          const ref = fs.doc(fs.collection(db, "spaces")), b = fs.writeBatch(db), p = await priprava(ref.id);
          b.set(ref, { owner: uid, members: [uid], names: { [uid]: ime || "" }, invite: zeton(), x: p.x, t: Date.now(), by: uid });
          b.set(profil(uid), { space: ref.id, own: ref.id, kc: p.kc, ks: p.ks, t: Date.now() });
          await b.commit();
          return ref.id;
        },
        beri: async (id) => { const s = await fs.getDoc(prostor(id)); return s.exists() ? s.data() : null; },
        spremljaj: (id, naPodatke, naNapako) => fs.onSnapshot(prostor(id), (s) => naPodatke(s.exists() ? s.data() : null), naNapako),
        zapisi: (id, uid, spremembe, brisi) => { const u = { ...spremembe, t: Date.now(), by: uid }; (brisi || []).forEach((f) => (u[f] = fs.deleteField())); return fs.updateDoc(prostor(id), u); },
        // starejši nešifriran HUB zašifriramo v transakciji: če ga je medtem zašifriral drug član (ima x), ne naredimo nič in vrnemo false
        preseli: (id, uid, gradi) => fs.runTransaction(db, async (tx) => {
          const s = await tx.get(prostor(id));
          if (!s.exists() || s.data().x) return false;
          const u = await gradi(s.data());
          tx.update(prostor(id), { ...u, d: fs.deleteField(), o: fs.deleteField(), t: Date.now(), by: uid });
          return true;
        }),
        pridruzi: (id, uid, zet, ime) => fs.updateDoc(prostor(id), { members: fs.arrayUnion(uid), ["names." + uid]: ime || "", join: { uid, token: zet } }),
        novoPovabilo: (id) => { const z = zeton(); return fs.updateDoc(prostor(id), { invite: z }).then(() => z); },
        izstopi: (id, uid) => fs.updateDoc(prostor(id), { members: fs.arrayRemove(uid), ["names." + uid]: fs.deleteField() }),
        odstraniClana: (id, uid) => fs.updateDoc(prostor(id), { members: fs.arrayRemove(uid), ["names." + uid]: fs.deleteField(), invite: zeton() }),
        // stanje na računih: zasebni zapis prijavljenega uporabnika (ni v skupnem HUB-u)
        zasebno: (uid, naPodatke, naNapako) => fs.onSnapshot(fs.doc(db, "zasebno", uid), (s) => naPodatke(s.exists() ? s.data() : null), naNapako),
        shraniZasebno: (uid, x) => fs.setDoc(fs.doc(db, "zasebno", uid), { x, t: Date.now() }), // x je šifriran
      };
    });
    return zagon;
  }
  root.HubCloud = { nastavljeno, zacni };
})(window);
