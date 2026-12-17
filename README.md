# Stanovanjski HUB

Pripomoček za nakup stanovanja in stanovanjski kredit. Teče v brskalniku: brez namestitve in brez strežnika. Prijava in skupni HUB sta neobvezna (Firebase).

## Orodja

| Orodje | Kaj izračuna |
|---|---|
| **Kalkulator kredita** | Obrok z vodenjem in paketom, gotovina ob nakupu, kreditna sposobnost in koliko ostane od plače. |
| **Ponudbe bank** | Tri ponudbe drug ob drugi: gotovina, mesečno in skupaj preplačano. |
| **Produkti banke** | Ali se zavarovanje ali paket splača zaradi nižje obrestne mere. |
| **Prenova: kredit ali varčevanje** | Prenova takoj s kreditom ali najprej varčevanje, primerjava po 15 letih. |
| **Primerjava stanovanj** | Dve stanovanji drugo ob drugem: gotovina ob nakupu, strošek na mesec in skupaj v dobi kredita. |
| **Odplačevanje kredita** | En kredit, več kreditojemalcev: vsak odplačuje svoj del in vpisuje svoja izredna odplačila. Koliko še dolguje vsak, kolikšen del stanovanja je plačan, kaj prinesejo izredna odplačila in ali se je fiksna mera splačala. |
| **Mesečni proračun** | Stroški gospodinjstva po mesecih: vsak vpisuje svoje (datum, znesek, opis, kategorija), skupni stroški se delijo (privzeto 50 : 50) in vidiš, kdo komu nakaže razliko. Primerjava s prejšnjim mesecem, grafa po kategorijah in zadnjih 12 mesecev, poraba skupaj z obrokom kredita. Kategorije lahko dodajaš in preimenuješ, vrstice prilepiš tudi iz Google Sheeta. |

### Kako se deli kredit pri odplačevanju

- Vsak kreditojemalec vpiše svoj del kredita (ni nujno pol-pol). Obrok se deli po delih.
- Izredno odplačilo zmanjša dolg tistega, ki ga plača. Njegov obrok ostane enak, zato je njegov del prej odplačan. Nato preostanek bančnega obroka plačajo ostali.
- Izredno odplačilo velja od dneva plačila. Plačilo pred prvim obrokom zmanjša dolg že pred prvim obrokom; plačilo z datumom v prihodnosti je v načrtu in se še ne šteje med plačano.
- Delež plačanega stanovanja: lastna sredstva ob nakupu (kupnina − kredit) + odplačana glavnica + izredna odplačila, deljeno s kupnino.
- Skupni izračun in graf sta enaka, kot če bi banka računala en kredit z vsemi izrednimi odplačili: obrok ostane, doba se skrajša.
- Vodenje in paket sta prikazana samo v skupnem znesku.

## Zagon

**Na svojem računalniku:** vse datoteke naj bodo v isti mapi. Odpri `index.html` v brskalniku.

**Na spletu:** GitHub Pages ali Vercel, kot statična stran brez gradnje. Za GitHub Pages: **Settings → Pages**, vir **Deploy from a branch**, veja `main`, mapa `/ (root)`, **Save**.

## Prijava in skupni HUB (neobvezno)

Dokler je `firebase-config.js` prazen, HUB dela samo v brskalniku, brez prijave. Ko ga nastaviš, dobi:

- prijavo z Googlom ali z e-pošto in geslom,
- shranjevanje v oblak, zato so iste številke na vseh napravah,
- skupni HUB: člana povabiš s povezavo, vsak se prijavi s svojim računom in oba urejata iste številke,
- gumb **Brez prijave** za tiste, ki računa nočejo (številke ostanejo v brskalniku).

### Nastavitev Firebase (enkrat, približno 15 minut, brezplačni paket Spark)

1. Na [console.firebase.google.com](https://console.firebase.google.com) ustvari projekt. Izberi nevtralno ime (npr. `stanovanjski-hub`), ker je ime vidno v nastavitvah strani. Google Analytics ni potreben.
2. V projektu dodaj spletno aplikacijo (ikona `</>`). Iz prikazanega `firebaseConfig` prepiši `apiKey`, `authDomain`, `projectId` in `appId` v `firebase-config.js`.
3. **Authentication → Sign-in method**: vklopi **Google** in **Email/Password**.
4. **Authentication → Settings → Authorized domains**: dodaj domeno strani, npr. `tvoj-projekt.vercel.app` (in `uporabnik.github.io`, če uporabljaš GitHub Pages).
5. **Databases & Storage → Firestore → Create database**. To je Cloud Firestore. **Realtime Database** je druga baza, ki je HUB ne uporablja. Če vpraša za izdajo, izberi **Standard edition**. Polja **Database ID** ne spreminjaj: HUB uporablja privzeto bazo `(default)`. Izberi lokacijo v EU (npr. `europe-west3`, Frankfurt), ker je kasneje ni mogoče spremeniti, in **Production mode**.
6. **Firestore → Rules**: izbriši besedilo v urejevalniku pravil, prilepi celotno vsebino datoteke `firestore.rules` (odpri jo v urejevalniku besedila in kopiraj) in klikni **Publish**. Pravila se prilepijo kot besedilo, datoteke se ne nalaga.
7. Naloži spremenjeni `firebase-config.js` na GitHub. Če je Vercel povezan z GitHubom, stran posodobi sam.

Vrednosti v `firebase-config.js` niso skrivnost: vsak brskalnik jih mora prebrati, da se lahko prijavi. Podatke varujejo pravila v `firestore.rules` in seznam dovoljenih domen.

### Skupni HUB

1. Prijavi se in klikni **Povabi v skupni HUB** (zgoraj desno).
2. Kopiraj povezavo in jo pošlji osebi, s katero deliš kredit. Povezava velja za eno pridružitev; za naslednjo osebo ustvari novo.
3. Oseba odpre povezavo, se prijavi s svojim računom in klikne **Pridruži se**.

Lastnik lahko člana odstrani, član lahko izstopi in se vrne v svoj HUB. Vsako orodje in vsak kreditojemalec se shranjujeta posebej, zato se vpisi dveh ljudi ob istem času ne prepišejo. Če dva hkrati spremenita isto polje, obvelja zadnja sprememba.

## Številke in zasebnost

- Začetne številke v `defaults.js` so izmišljeni primeri. V HUB-u jih zamenjaj s svojimi.
- **Brez prijave** se številke shranijo samo v tvojem brskalniku (`localStorage`).
- **S prijavo** so številke shranjene v Googlovi storitvi Firebase (Cloud Firestore). Dostop imajo člani tvojega HUB-a in lastnik Firebase projekta (skrbnik strani), ki v Firebase vidi tudi e-naslove uporabnikov.
- Pisave se naložijo z Google Fonts. Knjižnice Firebase se naložijo z `gstatic.com`, samo ko je prijava nastavljena.

## Datoteke

| Datoteka | Vsebina |
|---|---|
| `index.html` | Vmesnik: orodja, grafi, prijava in skupni HUB |
| `calc.js` | Izračuni: čiste funkcije brez DOM-a, formule prenesene iz Excel zvezkov |
| `defaults.js` | Začetne številke (primeri) |
| `firebase-config.js` | Nastavitve Firebase (prazno = brez prijave) |
| `cloud.js` | Prijava in shranjevanje v Firebase |
| `firestore.rules` | Varnostna pravila za Cloud Firestore |
| `test_odplacilo.js` | Testi delitve kredita med kreditojemalce (`node test_odplacilo.js`) |
| `test_proracun.js` | Testi mesečnega proračuna in uvoza iz Google Sheeta (`node test_proracun.js`) |

## Omejitve

- Gumb **Shrani v PDF** pripravi PDF v brskalniku in ga shrani med prenose. Potrebuje internetno povezavo, ker ob prvem kliku naloži knjižnici html2canvas in jsPDF (cdnjs.cloudflare.com).
- Izračuni so informativni. Dejanske pogoje kredita vedno preveri pri banki.
