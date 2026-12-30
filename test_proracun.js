/* Testi za mesecni proracun. Samo izmisljene stevilke. Zagon: node test_proracun.js */
const C = require("./calc.js");
let fails = 0;
const show = (x) => (typeof x === "number" ? +x.toFixed(6) : JSON.stringify(x));
function eq(name, got, exp, tol = 1e-9) {
  const ok = got === exp || (typeof got === "number" && typeof exp === "number" && Math.abs(got - exp) <= tol) || (typeof exp === "object" && JSON.stringify(got) === JSON.stringify(exp));
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${show(got)} (pricakovano ${show(exp)})`);
}
const KAT = [{ id: "hr", ime: "Hrana" }, { id: "be", ime: "Bencin" }, { id: "po", ime: "Položnice" }];
const v = (m, z, k, o) => ({ m, d: "", z, k, o: o || "" });
const P = {
  kategorije: KAT, delez: 50,
  osebe: [
    { id: "a", vnosi: [v("2030-05", 100, "hr"), v("2030-05", 50, "be"), v("2030-04", 80, "hr"), v("2030-05", null, "hr"), v("2030-05", 0, "be")] },
    { id: "b", vnosi: [v("2030-05", 300, "hr"), v("2030-04", 40, "po")] },
  ],
};

// 1) vsote in poravnava 50 : 50 (kot v tabeli: razlika = drugi/2 - prvi/2)
const r = C.proracun(P, "2030-05");
eq("skupaj", r.skupaj, 450);
eq("oseba A skupaj", r.osebe[0].skupaj, 150);
eq("oseba B skupaj", r.osebe[1].skupaj, 300);
eq("prazni in nicelni zneski ne stejejo", r.osebe[0].stevilo, 2);
eq("A nakaze (polovica razlike)", r.osebe[0].saldo, 75);
eq("B prejme", r.osebe[1].saldo, -75);
eq("razlika Hrana = 300/2 - 100/2", r.kategorije[0].razlika, 100);
eq("razlika Bencin = 0/2 - 50/2", r.kategorije[1].razlika, -25);
eq("vsota razlik po kategorijah = saldo A", r.kategorije.reduce((s, k) => s + k.razlika, 0), r.osebe[0].saldo);
eq("kategorija Hrana po osebah", r.kategorije[0].po, [100, 300]);

// 2) drugacna delitev: A nosi 60 %
const r60 = C.proracun({ ...P, delez: 60 }, "2030-05");
eq("60 : 40, A nakaze", r60.osebe[0].saldo, 0.6 * 450 - 150);
eq("60 : 40, B", r60.osebe[1].saldo, 0.4 * 450 - 300);

// 3) prejsnji mesec in sprememba
eq("prejsnji mesec", r.prejsnji.mesec, "2030-04");
eq("prejsnji mesec skupaj", r.prejsnji.skupaj, 120);
eq("sprememba", r.sprememba, (450 - 120) / 120);
eq("brez prejsnjega meseca ni spremembe", C.proracun(P, "2030-04").sprememba, null);

// 4) brez kategorije (odstranjena kategorija) steje v vsote in poravnavo
const Pb = { ...P, kategorije: KAT.filter((k) => k.id !== "hr") };
const rb = C.proracun(Pb, "2030-05");
eq("brez kategorije: skupaj ostane", rb.skupaj, 450);
eq("brez kategorije: znesek", rb.brez.skupaj, 400);
eq("brez kategorije: poravnava ostane", rb.osebe[0].saldo, 75);

// 5) zadnjih 12 mesecev, tudi cez leto; povprecje samo mesecev z vnosi
const rj = C.proracun(P, "2031-01");
eq("12 mesecev", rj.meseci.length, 12);
eq("prvi mesec v nizu", rj.meseci[0].m, "2030-02");
eq("zadnji mesec v nizu", rj.meseci[11].m, "2031-01");
eq("maj 2030 v nizu", rj.meseci.find((x) => x.m === "2030-05").skupaj, 450);
eq("povprecje (april 120, maj 450)", rj.povprecje, (120 + 450) / 2);
eq("premik nazaj cez leto", C.mesecPremik("2031-01", -1), "2030-12");
eq("premik naprej cez leto", C.mesecPremik("2030-12", 2), "2031-02");

// 6) obrok kredita: v skupnem znesku, ne v poravnavi
const rk = C.proracun(P, "2030-05", { "2030-05": 900, "2030-04": 900 });
eq("z obrokom", rk.zObrokom, 1350);
eq("obrok ne spremeni poravnave", rk.osebe[0].saldo, 75);
eq("obrok v nizu mesecev", rk.meseci[11].zObrokom, 1350);

// 7) ena oseba in vracila (negativni zneski)
const r1 = C.proracun({ kategorije: KAT, osebe: [{ id: "a", vnosi: [v("2030-05", 100, "hr"), v("2030-05", -20, "hr")] }] }, "2030-05");
eq("ena oseba: skupaj z vracilom", r1.skupaj, 80);
eq("ena oseba: nic za poravnavo", r1.osebe[0].saldo, 0);
eq("brez razlike pri eni osebi", r1.kategorije[0].razlika, null);

// 8) uvoz iz Google Sheeta (stolpci Date, Amount, Description, Category)
const txt = ["Date\tAmount\tDescription\tCategory", "8.11.2030\t$18.30\tTrgovina A\tHrana", "11/9/2030\t$1,234.56\tPopravilo\tDrugo",
  "2030-11-10\t1.234,56 €\tGorivo\tBencin", "\t5,5\tParkirnina\t", "13.13.2030\t7\tNapačen datum\tHrana", "\t\t\t", "40\tbrez datuma\tHrana"].join("\n");
const u = C.uvozVrstice(txt);
eq("uvoz: stevilo vrstic", u.length, 6);
eq("uvoz: datum d.m.llll", u[0].d, "2030-11-08");
eq("uvoz: znesek $18.30", u[0].z, 18.3);
eq("uvoz: ameriski datum M/D/LLLL", u[1].d, "2030-11-09");
eq("uvoz: znesek $1,234.56", u[1].z, 1234.56);
eq("uvoz: znesek 1.234,56 €", u[2].z, 1234.56);
eq("uvoz: mesec iz datuma", u[2].m, "2030-11");
eq("uvoz: brez datuma, decimalna vejica", [u[3].d, u[3].z, u[3].o], ["", 5.5, "Parkirnina"]);
eq("uvoz: neveljaven datum ostane prazen", u[4].d, "");
eq("uvoz: kopirano brez stolpca z datumom", [u[5].z, u[5].o, u[5].kat], [40, "brez datuma", "Hrana"]);
eq("znesek: negativen", C.znesekIz("-12,50"), -12.5);
eq("znesek: tisocice s piko", C.znesekIz("1.250"), 1250);
eq("znesek: besedilo ni znesek", C.znesekIz("Amount"), null);

// uvoz zgodovine: cel list meseca z dvema tabelama drugo ob drugi (kot v Google Sheetu), vec listov zapored
const T = (...c) => c.join("\t");
const list = [
  T("", "Spremeni kategorije v listu Summary."),
  T("", "Ana", "", "", "", "", "Bor"),
  "",
  T("", "Date", "Amount", "Description", "Category", "", "Date", "Amount", "Description", "Category"),
  T("", "3.11.2030", "50,19", "Bencin", "", "", "8.11.2030", "600", "Najemnina", "Najemnina"),
  T("", "8.11.2030", "18.7", "Kosilo", "Hrana", "", "4.11.2030", "18,30", "Trgovina", "Hrana"),
  T("", "", "", "", "", "", "13.11.2030", "11.8", "Kino", ""),
  T("", "10.112030", "3.68", "Trgovina", "Hrana", "", "", "526.76", "", ""),
  T("", "", "", "", "", "", "", "263.38", "", ""),
  T("", "Bor", "", "", "", "", "Ana"),
  T("", "Date", "Amount", "Description", "Category", "", "Date", "Amount", "Description", "Category"),
  T("", "2.12.2030", "40", "Elektrika", "Položnice", "", "1.12.2030", "12", "Kava", "Hrana"),
].join("\n");
const Z = C.uvozZgodovine(list);
eq("zgodovina: tabeli po imenih iz vrstice nad glavo", Z.bloki.map((b) => b.ime), ["Ana", "Bor"]);
eq("zgodovina: Ana (tudi iz drugega lista, kjer je desno)", Z.bloki[0].vrstice.map((x) => `${x.d}|${x.z}|${x.o}|${x.kat}`), ["2030-11-03|50.19|Bencin|", "2030-11-08|18.7|Kosilo|Hrana", "2030-12-01|12|Kava|Hrana"]);
eq("zgodovina: Bor", Z.bloki[1].vrstice.map((x) => `${x.m}|${x.z}`), ["2030-11|600", "2030-11|18.3", "2030-11|11.8", "2030-12|40"]);
eq("zgodovina: napacen datum se ne uvozi, javi se", Z.napake.map((e) => `${e.ime}|${e.razlog}|${e.besedilo}`), ["Ana|napačen datum|10.112030 · 3.68 · Trgovina"]);
eq("zgodovina: vsote pod tabelo (brez datuma in opisa) odpadejo", Z.vsote, 2);
const Z2 = C.uvozZgodovine([T("1.1.2031", "10", "a", "x"), T("2.1.2031", "5", "b")].join("\n"));
eq("zgodovina brez glave: ena tabela", [Z2.bloki.length, Z2.bloki[0].ime, Z2.bloki[0].vrstice.length], [1, "", 2]);
eq("zgodovina: prazno", C.uvozZgodovine("").bloki.length, 0);

// zdruzevanje kategorij: enaka imena (tudi z razlicnimi crkami, presledki in nevidnimi znaki) v prvo
eq("kljuc kategorije", [C.katKljuc(" Trgovina "), C.katKljuc("TRGOVINA\u200B"), C.katKljuc("Trgo  vina")], ["trgovina", "trgovina", "trgo vina"]);
const KZ = { kategorije: [{ id: "t1", ime: "Trgovina" }, { id: "g", ime: "Gas" }, { id: "t2", ime: "trgovina " }, { id: "t3", ime: "TRGOVINA\u200B" }, { id: "e1", ime: "" }, { id: "e2", ime: "" }],
  osebe: [{ id: "a", vnosi: [v("2030-05", 10, "t2"), v("2030-04", 5, "t3"), v("2030-05", 7, "g")] }, { id: "b", vnosi: [v("2030-05", 3, "t1"), v("2030-06", 4, "t3")] }] };
eq("podvojene kategorije (prazna imena ne)", C.podvojeneKategorije(KZ.kategorije), [["t1", "t2", "t3"]]);
const kz1 = C.zdruziEnake(KZ);
eq("zdruzi enake: ena skupina, 3 stroski premaknjeni", kz1, { skupin: 1, stroskov: 3 });
eq("zdruzi enake: ostane prva", KZ.kategorije.map((k) => k.id), ["t1", "g", "e1", "e2"]);
eq("zdruzi enake: vsi meseci in obe osebi", KZ.osebe.map((o) => o.vnosi.map((x) => x.k)), [["t1", "t1", "g"], ["t1", "t1"]]);
eq("zdruzi enake: vsota kategorije ostane", C.proracun(KZ, "2030-05").kategorije.find((k) => k.id === "t1").skupaj, 13);
eq("zdruzi v drugo: Gas v Trgovino", [C.zdruziKategorije(KZ, ["g"], "t1"), KZ.kategorije.map((k) => k.id)], [1, ["t1", "e1", "e2"]]);
eq("zdruzi: neznan cilj ne naredi nic", [C.zdruziKategorije(KZ, ["e1"], "xx"), KZ.kategorije.length], [0, 3]);
eq("zdruzi: sama vase ne", C.zdruziKategorije(KZ, ["t1"], "t1"), 0);

// racun s kamere: najvisja stevilka in vrstica ZA PLAČILO; gotovina, vracilo, DDV in datumi ne stejejo
const L = (t, h, hw) => ({ t, h, w: t.split(/\s+/).map((x) => ({ t: x, h: /\d/.test(x) && hw ? hw : h })) });
const KR = [{ id: "trg", ime: "Trgovina" }, { id: "gas", ime: "Gas" }, { id: "bil", ime: "Bills" }];
const R1 = C.racunIzOcr([L("LIDL SLOVENIJA d.o.o. k.d.", 20), L("Datum: 05.12.2026 14:23", 20), L("MLEKO 1,29", 20), L("KRUH 2,49", 20), L("SIR 1.234,50", 20),
  L("ZA PLAČILO EUR 1.238,28", 20, 46), L("GOTOVINA 1.300,00", 20), L("VRAČILO 61,72", 20), L("DDV 9,5% 18,30 osnova 192,63", 20)], [], KR);
eq("racun: znesek je najvisja stevilka ZA PLACILO", R1.znesek, 1238.28);
eq("racun: gotovina, vracilo in DDV niso kandidati", R1.kandidati.includes(1300) || R1.kandidati.includes(61.72) || R1.kandidati.includes(18.3), false);
eq("racun: datum ni znesek", R1.kandidati.includes(5.12) || R1.kandidati.includes(12.2), false);
eq("racun: trgovina in kategorija po imenu skupine", [R1.opis, R1.k], ["Lidl", "trg"]);
const R2 = C.racunIzOcr([L("PETROL d.d.", 22), L("BENCIN 95 45,63", 22), L("SKUPAJ 45,63", 22), L("KARTICA 45,63", 22)], [{ o: "Gas", k: "gas" }], KR);
eq("racun: enake visine, SKUPAJ zmaga", [R2.znesek, R2.opis, R2.k], [45.63, "Petrol", "gas"]);
const R3 = C.racunIzOcr([L("Heker d.o.o.", 18), L("Storitev 199,64", 18, 34), L("Hvala", 18)], [{ o: "Heker", k: "bil" }, { o: "Heker", k: "bil" }, { o: "Heker", k: "trg" }], KR);
eq("racun: opis in kategorija iz dosedanjih stroskov", [R3.znesek, R3.opis, R3.k], [199.64, "Heker", "bil"]);
const R4 = C.racunIzOcr([L("Neka trgovina", 20), L("Artikel 3,50", 20), L("Artikel 12,00", 20)], [], KR);
eq("racun: brez dokazov je znesek prazen, stevilke so v kandidatih", [R4.znesek, R4.zanesljivo, R4.kandidati], [null, false, [12, 3.5]]);
// kategorija za nov strosek: najpogostejsa pri istem opisu (velike crke in presledki ne stejejo), odstranjena kategorija ne velja
{ const Z = [{ o: "Lidl", k: "trg" }, { o: " LIDL ", k: "trg" }, { o: "lidl", k: "dru" }, { o: "Kino", k: "nima" }, { o: "", k: "trg" }], K = [{ id: "trg", ime: "Trgovina" }, { id: "dru", ime: "Drugo" }];
  eq("kategorija za opis", [C.kategorijaZaOpis(Z, K, "LiDL "), C.kategorijaZaOpis(Z, K, "Kino"), C.kategorijaZaOpis(Z, K, "Lid"), C.kategorijaZaOpis(Z, K, "  "), C.kategorijaZaOpis(null, null, "Lidl")], ["trg", "", "", "", ""]); }
eq("racun: brez zneska", C.racunIzOcr([L("Hvala za nakup", 20)], [], KR).znesek, null);
const R0 = C.racunIzOcr([], [], KR);
eq("racun: prazno", [R0.znesek, R0.zanesljivo, R0.kandidati, R0.opis, R0.k, R0.mesto], [null, false, [], "", "", null]);
eq("racun: OCR presledek v znesku in negativni popust", C.racunIzOcr([L("ZA PLAČILO 23, 45", 20), L("Akcija -1,20", 20)], [], KR).znesek, 23.45);

// racun: besede z mestom na sliki (kot jih vrne racun.js), zato stolpec z zneski pride posebej
const Bs = (vr) => vr.flatMap((v, i) => { const [t, h, desno] = Array.isArray(v) ? v : [v], H = h || 20, y0 = 100 + i * 50; let x = 40; const w = t.split(" ").map((q) => { const b = { t: q, x0: x, x1: x + q.length * 12, y0, y1: y0 + H, c: 90 }; x = b.x1 + 14; return b; });
  return desno ? w.concat({ t: desno, x0: 900, x1: 1000, y0: y0 + 3, y1: y0 + H + 3, c: 90 }) : w; }).sort((a, b) => a.x0 - b.x0); // stolpec za stolpcem, ne po vrsticah
const rz = (vr, zg) => C.racunIzOcr(Bs(vr), zg || [], KR);
let q = rz(["GOSTILNA MLIN d.o.o.", ["Goveja juha", 20, "9,00"], ["Telecji zrezek", 20, "29,50"], ["SKUPAJ Z DDV:", 28, "38,50"]]);
eq("racun: SKUPAJ Z DDV je skupni znesek, stolpec z zneski se sestavi v vrstice", [q.znesek, q.zanesljivo], [38.5, true]);
eq("racun: znesek v vrstici pod kljucno besedo", rz(["BIG BANG d.o.o.", ["Pralni stroj", 20, "1.299,00"], ["Popust", 20, "-50,00"], "ZNESEK ZA PLAČILO EUR", ["1.249,00", 36], ["Kartica", 20, "1.249,00"]]).znesek, 1249);
eq("racun: napaka OCR v kljucni besedi (SKUPA3, PLAC1LO)", [rz([["Kruh", 20, "2,00"], ["Sir", 20, "5,10"], ["SKUPA3 EUR", 30, "7,10"]]).znesek, rz([["Kruh", 20, "2,00"], ["Sir", 20, "5,10"], ["ZA PLAC1LO", 30, "7,10"]]).znesek], [7.1, 7.1]);
q = rz([["Vrtalnik", 20, "79,99"], ["Svedri", 20, "19,98"], ["Vmesni sestevek", 20, "99,97"], ["Popust", 20, "-10,00"], ["SKUPAJ", 30, "89,97"], ["Visa", 20, "89,97"]]);
eq("racun: vmesni sestevek in popust nista skupni znesek", [q.znesek, q.zanesljivo], [89.97, true]);
eq("racun: gotovina - vracilo potrdi znesek", [rz([["Burek", 20, "3,20"], ["Jogurt", 20, "1,45"], ["SKUPAJ", 20, "4,65"], ["GOTOVINA", 20, "5,00"], ["VRACILO", 20, "0,35"]])].map((r) => [r.znesek, r.zanesljivo, r.kandidati.includes(5)]), [[4.65, true, false]]);
q = rz(["Racun 21.12.2026 08:05", ["41,82 L x 1,486", 20, "62,14"], ["ZA PLACILO", 28, "62,14"]]);
eq("racun: datum, ura in kolicina niso zneski", [q.znesek, q.kandidati], [62.14, []]);
eq("racun: brez kljucne besede in dokazov raje prazno", [rz([["Artikel", 20, "3,50"], ["Artikel", 20, "12,00"]])].map((r) => [r.znesek, r.kandidati]), [[null, [12, 3.5]]]);
eq("racun: ena stevka razlike med vrstico ZA PLACILO in placilom: obvelja potrjena, ne velja za zanesljivo", [rz([["Kosilnica", 20, "1.128,50"], ["ZNESEK ZA PLACILO", 28, "1.126,50"], ["MASTERCARD", 20, "1.128,50"]])].map((r) => [r.znesek, r.zanesljivo]), [[1128.5, false]]);
// trgovec samo z vrha racuna
eq("racun: opis dosedanjega stroska med artikli ni trgovec", rz(["MERCATOR d.o.o.", ["KAVA MLETA", 20, "7,49"], ["SKUPAJ", 28, "7,49"]], [{ o: "Kava", k: "bil" }]).opis, "Mercator");
eq("racun: naslov, davcna in banka niso trgovec", [rz(["Trubarjeva cesta 23, 1000 Ljubljana", "ID za DDV: SI87654321", ["SKUPAJ", 28, "4,60"]]).opis, rz(["NLB", "TID: 30118822", ["ZNESEK EUR", 28, "17,30"]]).opis], ["", ""]);
eq("racun: odrezan vrh, trgovec je prazen", rz([["PISKOTI 400G", 20, "2,35"], ["MASLO 250G", 20, "2,79"], ["SKUPAJ EUR", 28, "5,14"]]).opis, "");
eq("racun: neznano podjetje z vrha", [rz(["KOLOSEJ KINEMATOGRAFI d.o.o.", "Smartinska cesta 152", ["Skupaj", 28, "19,80"]]).opis, rz([["GOSTILNA PRI MLINU", 34], "Mlinska pot 4", ["Skupaj", 28, "19,80"]]).opis], ["Kolosej Kinematografi", "Gostilna pri Mlinu"]);
eq("racun: vrhnji napis pred lastnikom ali podjetjem pod njim", [rz([["FRIZERSKI SALON MAJA", 22], "Maja Novak s.p.", ["Skupaj", 28, "45,00"]]).opis, rz([["OPTIKA CLARUS", 28], "Clarus d.o.o., Kidriceva 5, Celje", ["Skupaj", 28, "45,00"]]).opis], ["Frizerski Salon Maja", "Optika Clarus"]);
eq("racun: znana trgovina z eno napacno crko", rz(["MERXUR trgovina, d.o.o.", ["Skupaj", 28, "19,80"]]).opis, "Merkur");
// dve branji
const br = (z, zan, kand, op, g) => ({ znesek: z, zanesljivo: zan, kandidati: kand || [], tocke: z === null ? [] : [[z, zan ? 6 : 4]], opis: op || "", k: "", gotovost: g || 0, vrstic: 9, mesto: null });
eq("dve branji: enak znesek je zanesljiv", [C.zdruziBranji(br(2.4, true), br(2.4, false))].map((r) => [r.znesek, r.zanesljivo]), [[2.4, true]]);
eq("dve branji: razlicna zneska nista zanesljiva, drugi je med kandidati", [C.zdruziBranji(br(2.46, true), br(2.4, false))].map((r) => [r.znesek, r.zanesljivo, r.kandidati]), [[2.46, false, [2.4]]]);
eq("dve branji: eno prazno, trgovec iz gotovejsega", [C.zdruziBranji(br(null, false), br(5.4, false, [], "Kavarna", 1))].map((r) => [r.znesek, r.zanesljivo, r.opis]), [[5.4, false, "Kavarna"]]);
// pravi izpis bralnika (umetna, neostra slika racuna)
const FX = (a) => a.map(([t, x0, y0, x1, y1, c]) => ({ t, x0, y0, x1, y1, c }));
const F1 = C.racunIzOcr(FX([["l",64,0,79,105,8],["GOSTILNA",283,38,638,92,96],["PRI",660,36,767,89,96],["MLINU",791,35,995,88,96],["i",70,138,78,154,36],["Mlinska",367,125,531,163,96],["pot",548,127,613,171,95],["4,",628,125,664,166,95],["4000",682,123,787,161,96],["Kranj",804,123,910,169,96],["Miza:",147,192,261,228,96],["7",281,191,305,227,96],["Natakar:",799,188,971,225,96],["Janez",988,187,1109,224,96],["2",145,291,169,327,96],["x",186,301,208,326,96],["Goveja",226,290,379,336,96],["juha",393,290,485,335,96],["9,00",1016,286,1102,326,96],["|",1156,263,1171,385,52],["1",148,355,162,389,96],["x",185,364,208,389,96],["Telečji",224,354,358,399,96],["zrezek",374,354,515,389,96],["16,50",990,350,1097,390,68],["|",1155,387,1159,404,84],["|",73,447,75,450,46],["1",146,417,162,452,46],["x",184,426,207,452,93],["Tatarski",222,416,389,453,93],["biftek",407,415,519,451,96],["900",1007,413,1093,453,95],["|",1155,405,1158,413,65],["|",59,455,70,624,90],["2",143,480,166,515,96],["x",184,490,206,515,96],["Kava",224,480,331,515,96],["z",348,489,370,515,96],["mlekom",387,480,552,515,96],["4,00",1001,473,1089,521,96],["|",72,629,76,641,80],["SKUPAJ",143,578,408,628,93],["Z",430,578,471,626,96],["DDV:",494,578,643,626,96],["38,50",872,577,1027,634,96],["€",1045,576,1081,626,96],["DDV",142,692,242,726,96],["9,5%",257,691,364,731,96],["osnova",701,699,846,725,96],["35,16",863,690,972,728,95],["3,34",988,690,1071,728,96],["|",69,740,75,758,84],["—",109,736,129,795,44],["19.12.2026",144,751,379,785,95],["13:48",399,751,511,785,95],["|",63,758,74,926,83],["ZO1:",138,842,228,876,26],["8f3a1c0b77e24d5590ab12cd34ef5678",247,841,1032,876,77],["EOR:",140,901,251,934,92],["1d2c3b4a-5566-7788-99aa-",274,901,841,934,26],["bbecddeeff00",138,958,420,993,48],["|",60,1002,75,1116,59],["Hvala",451,1016,565,1049,96],["za",579,1024,626,1050,96],["obisk!",640,1016,756,1050,96]]), [], KR);
eq("izpis OCR: racun gostilne", [F1.znesek, F1.zanesljivo, F1.opis], [38.5, true, "Gostilna pri Mlinu"]);
const F2 = C.racunIzOcr(FX([["|",30,10,44,83,56],["MERXUR",302,27,439,54,54],["trgovina,",468,26,670,62,94],["d.o.o.",701,25,839,56,96],["Gesta",279,77,396,109,72],["na",421,84,465,108,95],["Okroglo",491,80,654,114,92],["7,",685,80,718,111,96],["Naklo",753,82,870,108,95],["KOSILNICA",129,160,331,187,96],["AKU",358,163,420,187,92],["36V",459,164,515,187,74],["89%,00",929,164,1068,194,87],[";",48,228,52,246,0],["BATERIJA",134,215,310,240,92],["5AH",340,215,401,239,73],["189,00",933,217,1071,246,90],["|",50,262,57,306,71],["PODALJŠEK",138,268,333,293,2],["25M",365,267,428,293,74],["40,50",955,267,1076,300,89],["i",51,308,59,340,31],["MP",141,318,170,348,33],["————————.———.——",262,318,545,348,9],["————",557,318,650,348,0],["n.p",662,318,725,348,8],["pr",749,318,765,348,0],["neeieieei",787,318,905,348,0],["———",924,318,972,348,25],["—",984,327,997,337,64],["—",1009,328,1022,337,86],["—",1034,327,1047,337,49],["—",1059,327,1075,338,65],["i",1167,327,1173,337,11],["ZNESEK",137,366,313,420,96],["ZA",339,366,398,420,93],["PLACILO",429,366,632,420,88],["1.126,50",838,371,1076,413,61],["|",1167,339,1177,437,76],["MASTERCARD",105,430,369,463,38],["1.128,50",893,437,1075,465,95],[")",1170,438,1175,468,43],["DOV",152,518,212,541,86],["Osnova",309,519,438,541,95],["DOV",585,517,648,541,74],["Skupaj",941,518,1075,548,70],["|",54,573,56,575,76],["A",153,569,171,592,95],["22%",200,568,257,593,60],["925,00",314,568,439,596,73],["203,59",587,567,719,596,91],["1.128,50",895,564,1085,600,81],["ZO::",160,647,236,671,23],["8tda1cOb7ITeRkAS50Oabi",272,639,1010,675,0],["Zodjs4et",764,635,916,683,3],["5678",924,635,1012,683,3],["BOR:",76,690,243,736,14],["VAŽE",280,679,357,740,0],["IDA",371,679,423,740,3],["A-5566-7788-992a-bbecddeef",430,693,1028,725,3],["100",1047,694,1107,719,37],["Hvala",434,747,541,771,94],["za",574,753,610,771,96],["obisk!",641,747,768,771,92]]), [], KR);
eq("izpis OCR: racun z eno napacno stevko v skupnem znesku", [F2.znesek, F2.zanesljivo, F2.opis], [1128.5, false, "Merkur"]);

// poraba po dnevih (krivulja): vsota od 1. do dneva, brez datuma ali z datumom drugega meseca šteje od 1. dne
const PD = C.porabaPoDnevih({ osebe: [{ vnosi: [{ m: "2030-02", d: "2030-02-03", z: 10.1 }, { m: "2030-02", d: "", z: 5 }, { m: "2030-03", d: "2030-03-01", z: 99 }] }, { vnosi: [{ m: "2030-02", d: "2030-02-28", z: 0.2 }, { m: "2030-02", d: "2030-01-30", z: 1 }, { m: "2030-02", d: "2030-02-10", z: null }] }] }, "2030-02");
eq("po dnevih: število dni v februarju 2030", PD.dni.length, 28);
eq("po dnevih: 1., 2., 3. in zadnji dan", [PD.dni[0], PD.dni[1], PD.dni[2], PD.dni[27]], [6, 6, 16.1, 16.3]);
eq("po dnevih: zadnji dan s stroškom", PD.zadnji, 28);
eq("po dnevih: december ima 31 dni, brez stroškov", [C.porabaPoDnevih({}, "2030-12").dni.length, C.porabaPoDnevih({}, "2030-12").zadnji], [31, 0]);
eq("po dnevih: prestopni februar", C.porabaPoDnevih({}, "2028-02").dni.length, 29);
eq("po dnevih: zadnji dan je vsota meseca", C.porabaPoDnevih(P, "2030-05").dni[30], C.proracun(P, "2030-05", {}).skupaj);

console.log(fails ? `\n${fails} FAIL` : "\nALL OK (proracun)");
process.exit(fails ? 1 : 0);
