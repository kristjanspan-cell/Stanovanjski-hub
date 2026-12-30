# TheLoftly

(prej Stanovanjski HUB) Skupni mesečni proračun za dva, stanje na računih ter pripomočki za nakup stanovanja in stanovanjski kredit. Teče v brskalniku: brez namestitve in brez strežnika. Prijava in skupni HUB sta neobvezna (Firebase).

## Orodja

Na telefonu je meni spodaj kot v aplikacijah: Domov, Proračun, **+** (odpre kartico **Nov strošek**), Stanje in Več (stanovanje, orodja za kredit, skupni HUB, nastavitve, odjava). TheLoftly lahko dodaš na začetni zaslon (Safari: Deli > Dodaj na začetni zaslon); takrat se odpre brez vrstice brskalnika. Aplikacija na začetnem zaslonu ima na iPhonu svojo shrambo: prvič se v njej prijaviš znova in vpišeš obnovitveno kodo.

V meniju so spredaj **Mesečni proračun**, **Stanje na računih** in **Stanovanje**. Orodja za kredit so zbrana pod **Kredit**: skupina se odpre ob kliku, na strani orodja za kredit je odprta sama. Na domači strani so v eni kartici.

| Orodje | Kaj izračuna |
|---|---|
| **Mesečni proračun** | Stroški gospodinjstva po mesecih: vsak vpisuje svoje (datum, znesek, opis, kategorija), skupni stroški se delijo (privzeto 50 : 50) in vidiš, kdo komu nakaže razliko. Primerjava s prejšnjim mesecem, graf po kategorijah in ploščice zadnjih 12 mesecev (klik odpre mesec), poraba skupaj z obrokom kredita. Kategorije lahko dodajaš, preimenuješ in združuješ (tudi vse z enakim imenom z enim klikom), vrstice prilepiš tudi iz Google Sheeta. **Nov strošek** (gumb + na telefonu, gumb zgoraj desno na računalniku) odpre kartico z zneskom, datumom, opisom in kategorijo: kategorijo predlaga po opisu iz dosedanjih stroškov, **Dodaj in naslednji** pa pusti kartico odprto za več stroškov zapored. Na telefonu je vsak strošek ena vrstica, ob dotiku se odpre za urejanje. Odstranjen strošek vrneš z **Razveljavi**. Strošek dodaš tudi s **Skeniraj račun**: brskalnik poravna sliko in dvakrat prebere račun, predlaga skupni znesek (vrstica SKUPAJ / ZA PLAČILO / ZNESEK, večji tisk, ujemanje z ostalim računom), trgovca z vrha računa in kategorijo iz dosedanjih stroškov. Predlog z izrezom fotografije potrdiš v kartici **Preveri račun**; šele takrat se strošek shrani. Če znesek ali trgovec nista jasna, ostaneta prazna. Nova vrstica prevzame zadnji izbrani datum. Vsak razdelek lahko skrčiš s puščico (glavna številka ostane vidna; na telefonu so stranske kartice na začetku skrčene), v tabeli kategorij izbereš stolpce in prazne kategorije (izbira velja za ta brskalnik), vse vnose meseca izbrišeš z enim gumbom (z razveljavitvijo). Pogled A4: osebi druga ob drugi, kategorije pod njima. |
| **Stanje na računih** (zasebno) | Stanje na računih po datumih: skupaj in sprememba od prejšnjega vpisa, razdelitev po kategorijah (privzeto prihranki, delnice, kripto; dodaš lahko svoje), najvišje in najnižje stanje v tekočem letu, graf stanja (ploščice po mesecih ali krivulja) in tabela po mesecih z rastjo proti lanskemu letu. Celotno tabelo prilepiš iz Excela. Vidi ga samo prijavljena oseba v svojem HUB-u. |
| **Stanovanje** | **Dnevnik**: mejniki, dela, termini in plačila na eni časovnici, z naslednjim dogodkom in vsoto plačil. **Nakupi**: seznam večjih stvari po prostorih z ocenjenimi cenami. **Vzdrževanje**: ponavljajoča opravila (klima, napa, plinski grelnik …) z roki, zgodovino in tedenskim opomnikom po e-pošti. |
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

- **Nov vpis:** gumb zgoraj desno odpre majhno okno z zadnjim stanjem vseh računov, razvrščenih po kategorijah. Popraviš spremenjene zneske; sprememba se pokaže samo pri računih, ki so se spremenili, spodaj sta vsota in gumb **Shrani vpis**. Enter shrani, Esc ali klik ob oknu ga zapre (neshranjen nov vpis ostane, dokler strani ne osvežiš). Na dan je en vpis: vpis za datum, ki že obstaja, se posodobi.
- **Vpisi:** tabela kot v Excelu (datum, skupaj, sprememba, nato računi). Klik na datum odpre vpis za urejanje ali brisanje.
- **Računi in kategorije:** račune in kategorije dodajaš, preimenuješ in odstranjuješ tukaj. Vsak račun spada v eno kategorijo, kategorije so v razdelitvi na vrhu strani (do 8).
- **Uvoz iz Excela:** v Excelu označi celotno tabelo (vrstico z naslovi `Datum` in imena računov ter vse vrstice z datumi), kopiraj in prilepi. HUB pokaže predogled (koliko računov in vpisov prepozna), nato klikneš **Uvozi**. Datumi so lahko `18.12.2025` ali `2025-12-18`, zneski s pikami za tisočice. Stolpci z vsotami (npr. `Savings`, `Stocks`, `Coins`, `Skupaj`) niso računi: HUB jih prepozna po vsoti in iz njih določi kategorijo računa. Vse desno od stolpca `Skupaj` (npr. Higher/Lower, Best/Worst) odpade. Računi z enakim imenom se ujemajo z obstoječimi, vpisi z enakim datumom se posodobijo.
- **Po mesecih:** HUB izračuna sam: v vsakem mesecu velja zadnje stanje, rast in indeks sta proti istemu mesecu leto prej.

### Stanovanje: dnevnik in nakupi

- **Nov zapis:** izbereš vrsto (mejnik, dela, termin, plačilo, drugo), vpišeš kaj in kdaj. Izvajalec, telefon, znesek in opomba niso obvezni. Klik na zapis ga odpre za urejanje ali brisanje (z **Razveljavi**), klik na telefon pokliče.
- **V načrtu** je vse z datumom v prihodnosti in današnji termini. Najbližji zapis je v kartici **Naslednje**. Ko datum mine, gre zapis sam med pretekle.
- **Nič se ne vpisuje dvakrat:** plačila lastnih sredstev in izredna odplačila pridejo iz Odplačevanja kredita, kupljene stvari s seznama nakupov. Prva urejaš v Odplačevanju kredita.
- **Plačano do danes** sešteje nakup (lastna sredstva in izredna odplačila), dela in plačila ter kupljene stvari. Rednih obrokov kredita ni zraven.
- **Nakupi** so za pohištvo, aparate in material za prenovo, ne za živila: te vpisuj v Mesečni proračun. Ko stvar označiš kot kupljeno, potrdiš datum in plačani znesek in nakup je v dnevniku.
- Zneski na tej strani se ne štejejo v Mesečni proračun.
- Dnevnik in nakupe vidijo in urejajo vsi člani skupnega HUB-a. Vsak zapis ima svoj čas spremembe, zato se vpisi dveh ljudi združijo, tudi če shranita hkrati ali je ena naprava nekaj časa brez povezave. **Ponastavi vse** dnevnika ne izbriše.

### Stanovanje: vzdrževanje

- **Predlagana opravila:** na praznem seznamu izbereš, kar imaš, in jih dodaš naenkrat. Pogostosti so izhodišče: če navodila naprave pravijo drugače, veljajo navodila.
- **Rok šteje od zadnje izvedbe.** Krogec ob opravilu ga označi kot opravljeno danes in izračuna naslednji rok. Če zamujaš, se zamakne tudi naslednji.
- **Klik na opravilo** odpre pogostost, sezono (npr. filtri klime samo maj–september), navodilo in zgodovino. Datum in osebo lahko popraviš ali dodaš za nazaj.
- Opravljena opravila ostanejo v svoji zgodovini, v Dnevnik ne gredo.

**Opomnik po e-pošti.** HUB nima strežnika, zato sporočila pošilja skripta v tvojem Google računu (Google Apps Script, brezplačno), iz tvojega Gmaila. Vsako soboto med 8. in 9. uro pride eno sporočilo z opravili za naslednjih 7 dni in z zamujenimi. Če ni ničesar, sporočila ni. Nastavi ga enkrat en član: **Vzdrževanje → Opomnik po e-pošti → Nastavi**, navodila so v oknu.

- Skripta dobi samo imena opravil, roke in navodila. V Google računu so nešifrirani, zato v navodila ne vpisuj zasebnih podatkov. Povezava in ključ skripte sta v HUB-u šifrirana.
- HUB pošlje nov seznam ob vsaki spremembi opravil, ko je odprt. Prejemnike, dan in uro spremeniš v prvih vrsticah skripte, nato jo shraniš in še enkrat zaženeš funkcijo `nastavi`.
- **Odklopi opomnik** izprazni seznam v skripti, zato sporočil ni več. Projekt nato lahko izbrišeš na script.google.com.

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

### Nastavitve: grafi

Za vsako od dveh kartic na domači strani izbereš vrsto grafa. Tudi ta izbira velja samo za ta brskalnik (`localStorage`, ključ `hub-grafi`).

| Kartica | Graf | Pokaže |
|---|---|---|
| Mesečni proračun | **Merilnik** (privzeto) | poraba tega meseca proti povprečnemu mesecu in delež vsake osebe |
| | **Krivulja** | skupna poraba po dnevih, črtkano prejšnji mesec |
| | **Ploščice** | zadnjih 12 mesecev, močnejša barva je višji znesek |
| Stanje na računih | **Razdelitev** (privzeto) | zneski in deleži po kategorijah |
| | **Krivulja** | vpisi zadnjih 12 mesecev (od dveh vpisov naprej) |
| | **Ploščice** | zadnje stanje v vsakem mesecu |

Povprečje je povprečje mesecev s stroški v zadnjih 12 mesecih, brez obroka kredita. Osebe in kategorije so odtenki poudarka izbrane sheme.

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
- šifriranje v brskalniku: v Firebase gredo številke nečitljive, zato jih skrbnik strani ne vidi (glej **Šifriranje** spodaj),
- gumb **Brez prijave** za tiste, ki računa nočejo (številke ostanejo v brskalniku).

### Nastavitev Firebase (enkrat, približno 15 minut, brezplačni paket Spark)

1. Na [console.firebase.google.com](https://console.firebase.google.com) ustvari projekt. Izberi nevtralno ime (npr. `stanovanjski-hub`), ker je ime vidno v nastavitvah strani. Google Analytics ni potreben.
2. V projektu dodaj spletno aplikacijo (ikona `</>`). Iz prikazanega `firebaseConfig` prepiši `apiKey`, `authDomain`, `projectId` in `appId` v `firebase-config.js`.
3. **Authentication → Sign-in method**: vklopi **Google** in **Email/Password**.
4. **Authentication → Settings → Authorized domains**: dodaj domeno strani, npr. `tvoj-projekt.vercel.app` (in `uporabnik.github.io`, če uporabljaš GitHub Pages).
5. **Databases & Storage → Firestore → Create database**. To je Cloud Firestore. **Realtime Database** je druga baza, ki je HUB ne uporablja. Če vpraša za izdajo, izberi **Standard edition**. Polja **Database ID** ne spreminjaj: HUB uporablja privzeto bazo `(default)`. Izberi lokacijo v EU (npr. `europe-west3`, Frankfurt), ker je kasneje ni mogoče spremeniti, in **Production mode**.
6. **Firestore → Rules**: izbriši besedilo v urejevalniku pravil, prilepi celotno vsebino datoteke `firestore.rules` (odpri jo v urejevalniku besedila in kopiraj) in klikni **Publish**. Pravila se prilepijo kot besedilo, datoteke se ne nalaga.
7. Naloži spremenjeni `firebase-config.js` na GitHub. Če je Vercel povezan z GitHubom, stran posodobi sam.

Vrednosti v `firebase-config.js` niso skrivnost: vsak brskalnik jih mora prebrati, da se lahko prijavi. Podatke varujejo šifriranje (`sifra.js`), pravila v `firestore.rules` in seznam dovoljenih domen.

**Ob posodobitvi na različico s šifriranjem** najprej v Firebase objavi nova pravila iz `firestore.rules` (korak 6), šele nato naloži nove datoteke na GitHub. Brez novih pravil se šifrirane številke ne shranijo.

### Šifriranje

- Številke se šifrirajo v brskalniku (AES-GCM, vgrajeni WebCrypto), preden gredo v Firebase. V Firestore so samo nečitljivi nizi `e1.…`.
- Ob prvi prijavi vsak uporabnik dobi **obnovitveno kodo** (24 znakov, npr. `ABCD-EFGH-…`). Iz nje nastane osebni ključ, s katerim so šifrirani stanje na računih in ključi HUB-ov. Koda ostane v tem brskalniku in je v **Nastavitvah**. Na novi napravi jo uporabnik vpiše enkrat.
- **Brez kode šifriranih številk ne more obnoviti nihče**, tudi skrbnik strani ne. Uporabnik brez kode lahko začne znova s praznim HUB-om (**Nimam kode**).
- **Zamenjava kode** (Nastavitve, **Zamenjaj kodo**): nova koda se najprej pokaže, da jo shraniš, in velja šele po potrditvi. Številke ostanejo iste. Preveritev kode, ključi HUB-ov in stanje na računih se zamenjajo v eni transakciji: če zapis ne uspe, velja dosedanja koda. Druge naprave nato zahtevajo novo kodo, drugim članom HUB-a pa se nič ne spremeni.
- Ob zamenjavi kode ostane ključ HUB-a isti. Kdor je imel hkrati staro kodo in dostop do tvojega računa, je ta ključ že lahko videl, zato v tem primeru zamenjaj tudi geslo računa.
- Vsak HUB ima svoj ključ. Člani ga dobijo v povezavi za povabilo za znakom `#`, ki ga brskalnik ne pošlje nobenemu strežniku. Član, ki se je pridružil še pred šifriranjem, dobi ključ s **povezavo s ključem** (Skupni HUB).
- Obstoječi nešifrirani HUB-i in stanje na računih se zašifrirajo ob prvem odprtju z novo različico. Ko je HUB šifriran, pravila ne dovolijo več nešifriranih zapisov, zato starejša različica strani iz predpomnilnika ne more pisati čez šifrirane številke.
- Skrbnik strani v Firebase še vedno vidi: e-naslove in imena iz prijave, imena članov HUB-a, kdo je v katerem HUB-u in kdaj so se številke spremenile. Številk ne vidi.
- Šifriranje varuje pred branjem podatkov v Firebase. Ne varuje pred spremembo kode strani: kdor nadzoruje stran (GitHub, Vercel), bi lahko objavil kodo, ki ključe pošlje drugam. Zato je dobro, da je repozitorij javen in ga lahko kdorkoli pregleda.

### Skupni HUB

1. Prijavi se in klikni **Povabi v skupni HUB** (zgoraj desno).
2. Kopiraj povezavo in jo pošlji osebi, s katero deliš kredit. Povezava velja za eno pridružitev; za naslednjo osebo ustvari novo.
3. Oseba odpre povezavo, se prijavi s svojim računom in klikne **Pridruži se**.

Povabljeni član vidi samo **Mesečni proračun**, **Stanovanje** in **Odplačevanje kredita**. **Stanje na računih** je zasebno: shrani se v ločen zapis `zasebno/<uid>`, ki ga pravila v `firestore.rules` dovolijo brati in pisati samo njegovemu lastniku. Ostala orodja za kredit so članu le skrita v meniju, njihove številke so del skupnega HUB-a.

Lastnik lahko člana odstrani, član lahko izstopi in se vrne v svoj HUB. Vsako orodje in vsak kreditojemalec se shranjujeta posebej, zato se vpisi dveh ljudi ob istem času ne prepišejo. Če dva hkrati spremenita isto polje, obvelja zadnja sprememba.

## Številke in zasebnost

- Začetne številke v `defaults.js` so izmišljeni primeri. V HUB-u jih zamenjaj s svojimi.
- **Brez prijave** se številke shranijo samo v tvojem brskalniku (`localStorage`).
- **S prijavo** so številke shranjene v Googlovi storitvi Firebase (Cloud Firestore), šifrirane v brskalniku. Berejo jih samo člani tvojega HUB-a. Skrbnik strani (lastnik Firebase projekta) številk ne vidi, vidi pa e-naslove uporabnikov.
- **Stanje na računih** se s prijavo shrani šifrirano v tvoj zasebni zapis (`zasebno/<uid>`), ki ga ne vidijo člani skupnega HUB-a. Brez prijave ostane v tem brskalniku. Ob posodobitvi HUB-a v Firebase znova objavi `firestore.rules`, sicer se stanje ne shrani.
- **Skeniraj račun**: sliko računa prebere brskalnik sam (Tesseract.js); slika in besedilo ne zapustita naprave. Ob prvi uporabi se z `cdn.jsdelivr.net` naložita bralnik (Tesseract.js 7.0.0) in slovenski jezikovni model (skupaj nekaj MB), brskalnik ju shrani za naslednjič.
- **Opomnik za vzdrževanje** (samo če ga nastaviš): imena opravil, roki in navodila gredo nešifrirani v skripto v tvojem Google računu. Zneskov, dnevnika in drugih podatkov ne dobi.
- Pisave se naložijo z Google Fonts. Knjižnice Firebase se naložijo z `gstatic.com`, samo ko je prijava nastavljena. Knjižnici za PDF se naložita s `cdnjs.cloudflare.com`, ko shraniš PDF.

## Datoteke

| Datoteka | Vsebina |
|---|---|
| `index.html` | Vmesnik: orodja, grafi, prijava, skupni HUB, stanje na računih in nastavitve (barvne sheme) |
| `calc.js` | Izračuni: čiste funkcije brez DOM-a, formule prenesene iz Excel zvezkov |
| `defaults.js` | Začetne številke (primeri) |
| `firebase-config.js` | Nastavitve Firebase (prazno = brez prijave) |
| `racun.js` | Branje računa s kamere: izravnava senc in nagiba, bralnik besedila, dve branji |
| `opomnik.js` | Opomnik za vzdrževanje: besedilo skripte za Google in pošiljanje seznama opravil |
| `sifra.js` | Šifriranje v brskalniku: obnovitvena koda, ključi HUB-ov, AES-GCM |
| `cloud.js` | Prijava in shranjevanje v Firebase |
| `firestore.rules` | Varnostna pravila za Cloud Firestore |
| `favicon.svg`, `favicon.ico` | Ikona v zavihku brskalnika (streha, L in okence podstrešja) |
| `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` | Ikone za začetni zaslon telefona (iPhone, Android) |
| `manifest.webmanifest` | Ime, ikone in barve, ko HUB dodaš na začetni zaslon |
| `test_odplacilo.js` | Testi delitve kredita med kreditojemalce (`node test_odplacilo.js`) |
| `test_proracun.js` | Testi mesečnega proračuna, uvoza iz Google Sheeta, združevanja kategorij in branja računa (`node test_proracun.js`) |
| `test_stanje.js` | Testi stanja na računih in uvoza iz Excela (`node test_stanje.js`) |
| `test_dnevnik.js` | Testi dnevnika stanovanja, nakupov in združevanja zapisov z dveh naprav (`node test_dnevnik.js`) |
| `test_vzdrzevanje.js` | Testi rokov, sezone in skripte za opomnik v posnemanem okolju Google (`node test_vzdrzevanje.js`) |
| `test_sifra.js` | Testi šifriranja, obnovitvene kode in njene zamenjave (`node test_sifra.js`) |

## Omejitve

- Na iPhonu in iPadu Safari nariše datumsko polje po svoje. HUB ga zato drži v njegovem stolpcu in mu ne dovoli čez sosednje polje. Na iOS-u so polja na ozkem zaslonu v pisavi 16 px, da Safari strani ob tapu v polje ne poveča.
- Ko se številke shranijo, jih oblak takoj vrne. HUB tega ne riše znova, polje, v katerem pišeš, pa ostane na istem mestu, tudi ko se kartica nad njim zviša. Prej je stran na telefonu ob vnosu skočila.
- Gumb **Shrani v PDF** pripravi PDF v brskalniku in ga shrani med prenose. Potrebuje internetno povezavo, ker ob prvem kliku naloži knjižnici html2canvas in jsPDF (cdnjs.cloudflare.com).
- Izračuni so informativni. Dejanske pogoje kredita vedno preveri pri banki.

Notranje oznake (`stanovanjski-hub` v šifriranju in ključ shrambe v brskalniku) ostanejo enake kot pred preimenovanjem: z drugačnimi uporabniki ne bi več odprli svojih podatkov.
