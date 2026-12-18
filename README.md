# Stanovanjski HUB

Pripomoček za nakup stanovanja in stanovanjski kredit. Teče v brskalniku: brez namestitve in brez strežnika. Prijava in skupni HUB sta neobvezna (Firebase).

## Orodja

V meniju sta spredaj **Mesečni proračun** in **Stanje na računih**. Orodja za kredit so zbrana pod **Kredit**: skupina se odpre ob kliku, na strani orodja za kredit je odprta sama. Na domači strani so v eni kartici.

| Orodje | Kaj izračuna |
|---|---|
| **Mesečni proračun** | Stroški gospodinjstva po mesecih: vsak vpisuje svoje (datum, znesek, opis, kategorija), skupni stroški se delijo (privzeto 50 : 50) in vidiš, kdo komu nakaže razliko. Primerjava s prejšnjim mesecem, grafa po kategorijah in zadnjih 12 mesecev, poraba skupaj z obrokom kredita. Kategorije lahko dodajaš in preimenuješ, vrstice prilepiš tudi iz Google Sheeta. |
| **Stanje na računih** (zasebno) | Stanje na računih po datumih: skupaj in sprememba od prejšnjega vpisa, razdelitev po kategorijah (privzeto prihranki, delnice, kripto; dodaš lahko svoje), najvišje in najnižje stanje v tekočem letu, graf gibanja in tabela po mesecih z rastjo proti lanskemu letu. Celotno tabelo prilepiš iz Excela. Vidi ga samo prijavljena oseba v svojem HUB-u. |
| **Kalkulator kredita** | Obrok z vodenjem in paketom, gotovina ob nakupu, kreditna sposobnost in koliko ostane od plače. |
| **Ponudbe bank** | Tri ponudbe drug ob drugi: gotovina, mesečno in skupaj preplačano. |
| **Produkti banke** | Ali se zavarovanje ali paket splača zaradi nižje obrestne mere. |
| **Prenova: kredit ali varčevanje** | Prenova takoj s kreditom ali najprej varčevanje, primerjava po 15 letih. |
| **Primerjava stanovanj** | Dve stanovanji drugo ob drugem: gotovina ob nakupu, strošek na mesec in skupaj v dobi kredita. |
| **Odplačevanje kredita** | En kredit, več kreditojemalcev: vsak odplačuje svoj del in vpisuje svoja izredna odplačila. Koliko še dolguje vsak, kolikšen del stanovanja je plačan, kaj prinesejo izredna odplačila in ali se je fiksna mera splačala. |

### Mesečni proračun: uvoz zgodovine

- **Uvoz zgodovine** (pod stroški oseb): v Google Sheetu označi list meseca, kjer sta tabeli obeh oseb druga ob drugi: od vrstice z imeni oseb do zadnjega stroška, vključno z vrstico `Date`, `Amount`, `Description`, `Category`. Kopiraj in prilepi. Prilepiš lahko več mesecev enega pod drugim (tudi celo leto).
- Vsaka tabela gre osebi z enakim imenom, sicer po vrstnem redu; v predogledu to lahko spremeniš. Vsak strošek gre v mesec svojega datuma.
- Vrstice brez datuma in opisa (npr. vsote pod tabelo) odpadejo. Vrstice z napačnim datumom (npr. `10.12026`) HUB izpiše in jih ne uvozi: popravi jih in prilepi znova ali jih vpiši ročno.
- Že vpisani stroški (isti mesec, datum, znesek in opis) se ne podvojijo, zato isti list lahko prilepiš večkrat. **Razveljavi zadnji uvoz** odstrani stroške zadnjega uvoza.

### Stanje na računih

- **Nov vpis:** v obrazcu je zadnje stanje vseh računov, razvrščenih po kategorijah. Popraviš spremenjene zneske in klikneš **Shrani vpis**. Na dan je en vpis: vpis za datum, ki že obstaja, se posodobi.
- **Vpisi:** tabela kot v Excelu (datum, skupaj, sprememba, nato računi). Klik na datum odpre vpis za urejanje ali brisanje.
- **Računi in kategorije:** račune in kategorije dodajaš, preimenuješ in odstranjuješ tukaj. Vsak račun spada v eno kategorijo, kategorije so v razdelitvi na vrhu strani (do 8).
- **Uvoz iz Excela:** v Excelu označi celotno tabelo (vrstico z naslovi `Datum` in imena računov ter vse vrstice z datumi), kopiraj in prilepi. HUB pokaže predogled (koliko računov in vpisov prepozna), nato klikneš **Uvozi**. Datumi so lahko `18.12.2025` ali `2025-12-18`, zneski s pikami za tisočice. Stolpci z vsotami (npr. `Savings`, `Stocks`, `Coins`, `Skupaj`) niso računi: HUB jih prepozna po vsoti in iz njih določi kategorijo računa. Vse desno od stolpca `Skupaj` (npr. Higher/Lower, Best/Worst) odpade. Računi z enakim imenom se ujemajo z obstoječimi, vpisi z enakim datumom se posodobijo.
- **Po mesecih:** HUB izračuna sam: v vsakem mesecu velja zadnje stanje, rast in indeks sta proti istemu mesecu leto prej.

### Nastavitve: barvna shema

V **Nastavitvah** (zadnja vrstica menija; na telefonu zobnik zgoraj desno) izbereš videz:

| Shema | Videz |
|---|---|
| **Oglje** (privzeta) | temna z oranžnimi poudarki |
| **Polnoč** | temna z modrimi poudarki |
| **Papir** | svetla z oranžnimi poudarki |
| **Jasno** | svetla z modrimi poudarki |
| **Samodejno** | sledi svetli ali temni temi naprave: v svetli Papir, v temni Oglje |

Izbira se shrani v brskalnik na tej napravi (`localStorage`, ključ `hub-tema`), ne v oblak, zato ima vsak član skupnega HUB-a in vsaka naprava svojo. Besedilo in grafi so v vseh shemah preverjeni na kontrast. Dokumenta A4 in PDF sta v vseh shemah enaka in bela.

### Kako se deli kredit pri odplačevanju

- Vsak kreditojemalec vpiše svoj del kredita (ni nujno pol-pol). Obrok se deli po delih.
- Izredno odplačilo zmanjša dolg tistega, ki ga plača. Njegov obrok ostane enak, zato je njegov del prej odplačan. Nato preostanek bančnega obroka plačajo ostali.
- Izredno odplačilo velja od dneva plačila. Plačilo pred prvim obrokom zmanjša dolg že pred prvim obrokom; plačilo z datumom v prihodnosti je v načrtu in se še ne šteje med plačano.
- Delež plačanega stanovanja: lastna sredstva (kupnina − kredit) + odplačana glavnica + izredna odplačila, deljeno s kupnino.
- **Plačila lastnih sredstev** (zavihek Kredit): če lastna sredstva plačujete po delih, vpiši vsako plačilo: kdaj (datum), koliko, kdo je plačal (kreditojemalec ali skupaj) in opis. Plačilo z datumom v prihodnosti je v načrtu, plačilo brez datuma je v načrtu brez datuma, razlika do vseh lastnih sredstev je »še ostane«. Na Pregledu je kartica z zgodovino plačil in vsotami po osebah, v deležu plačanega stanovanja pa se štejejo samo že plačana lastna sredstva. Dokler ni vpisanega nobenega plačila, HUB šteje, da so lastna sredstva plačana ob nakupu.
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

Povabljeni član vidi samo **Mesečni proračun** in **Odplačevanje kredita**. **Stanje na računih** je zasebno: shrani se v ločen zapis `zasebno/<uid>`, ki ga pravila v `firestore.rules` dovolijo brati in pisati samo njegovemu lastniku. Ostala orodja za kredit so članu le skrita v meniju, njihove številke so del skupnega HUB-a.

Lastnik lahko člana odstrani, član lahko izstopi in se vrne v svoj HUB. Vsako orodje in vsak kreditojemalec se shranjujeta posebej, zato se vpisi dveh ljudi ob istem času ne prepišejo. Če dva hkrati spremenita isto polje, obvelja zadnja sprememba.

### Widget na telefonu (neobvezno)

Widget za domači zaslon (na primer widget aplikacije Claude na iPhonu) lahko kaže mesečni proračun brez prijave. HUB mu ob vsaki spremembi zapiše kratek povzetek v `widgets/<id>`: porabo meseca po osebah, kdo komu nakaže, obrok kredita in vsote zadnjih 12 mesecev. Posameznih stroškov, opisov in kategorij v povzetku ni.

1. V Firebase objavi pravila iz `firestore.rules` (vsebujejo pravilo za `widgets`).
2. Prijavljen odpri `https://<tvoja-stran>/#widget=<id>`, kjer je `<id>` dolg naključen niz (20 do 40 malih črk in števk), ki ga pozna widget. HUB pokaže, kaj bo widget videl, in poveže ga šele, ko klikneš **Poveži widget**. Povezave, ki je nisi dobil od svojega widgeta, ne potrdi.
3. Widget bere `https://firestore.googleapis.com/v1/projects/<projectId>/databases/(default)/documents/widgets/<id>` (polje `j` je povzetek v JSON).

Povzetek lahko prebere vsak, ki pozna id, zato ga ne deli. Widget odklopiš v Mesečnem proračunu pod **Kategorije, osebe in delitev**: povzetek se izbriše iz oblaka. Gumb v widgetu lahko odpre `#proracun/nov/0` (ali `/1`): HUB doda nov strošek prve (ali druge) osebe.

## Številke in zasebnost

- Začetne številke v `defaults.js` so izmišljeni primeri. V HUB-u jih zamenjaj s svojimi.
- **Brez prijave** se številke shranijo samo v tvojem brskalniku (`localStorage`).
- **S prijavo** so številke shranjene v Googlovi storitvi Firebase (Cloud Firestore). Dostop imajo člani tvojega HUB-a in lastnik Firebase projekta (skrbnik strani), ki v Firebase vidi tudi e-naslove uporabnikov.
- **Stanje na računih** se s prijavo shrani v tvoj zasebni zapis (`zasebno/<uid>`), ki ga ne vidijo člani skupnega HUB-a. Brez prijave ostane v tem brskalniku. Ob posodobitvi HUB-a v Firebase znova objavi `firestore.rules`, sicer se stanje ne shrani.
- **Z widgetom** je povzetek proračuna (vsote, imena oseb, poravnava, obrok kredita) berljiv vsakomur, ki pozna id widgeta. Brez widgeta tega zapisa ni.
- Pisave se naložijo z Google Fonts. Knjižnice Firebase se naložijo z `gstatic.com`, samo ko je prijava nastavljena.

## Datoteke

| Datoteka | Vsebina |
|---|---|
| `index.html` | Vmesnik: orodja, grafi, prijava, skupni HUB, stanje na računih in nastavitve (barvne sheme) |
| `calc.js` | Izračuni: čiste funkcije brez DOM-a, formule prenesene iz Excel zvezkov |
| `defaults.js` | Začetne številke (primeri) |
| `firebase-config.js` | Nastavitve Firebase (prazno = brez prijave) |
| `cloud.js` | Prijava in shranjevanje v Firebase |
| `firestore.rules` | Varnostna pravila za Cloud Firestore |
| `test_odplacilo.js` | Testi delitve kredita med kreditojemalce (`node test_odplacilo.js`) |
| `test_proracun.js` | Testi mesečnega proračuna, uvoza iz Google Sheeta in povzetka za widget (`node test_proracun.js`) |
| `test_stanje.js` | Testi stanja na računih in uvoza iz Excela (`node test_stanje.js`) |

## Omejitve

- Na iPhonu in iPadu Safari nariše datumsko polje po svoje. HUB ga zato drži v njegovem stolpcu in mu ne dovoli čez sosednje polje. Na iOS-u so polja na ozkem zaslonu v pisavi 16 px, da Safari strani ob tapu v polje ne poveča.
- Ko se številke shranijo, jih oblak takoj vrne. HUB tega ne riše znova, polje, v katerem pišeš, pa ostane na istem mestu, tudi ko se kartica nad njim zviša. Prej je stran na telefonu ob vnosu skočila.
- Gumb **Shrani v PDF** pripravi PDF v brskalniku in ga shrani med prenose. Potrebuje internetno povezavo, ker ob prvem kliku naloži knjižnici html2canvas in jsPDF (cdnjs.cloudflare.com).
- Izračuni so informativni. Dejanske pogoje kredita vedno preveri pri banki.
