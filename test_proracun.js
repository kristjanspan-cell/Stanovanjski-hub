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
eq("racun: brez kljucnih besed in visin najvecja", [R4.znesek, R4.opis, R4.k, R4.kandidati], [12, "", "", [3.5]]);
eq("racun: brez zneska", C.racunIzOcr([L("Hvala za nakup", 20)], [], KR).znesek, null);
eq("racun: prazno", C.racunIzOcr([], [], KR), { znesek: null, kandidati: [], opis: "", k: "" });
eq("racun: OCR presledek v znesku in negativni popust", C.racunIzOcr([L("ZA PLAČILO 23, 45", 20), L("Akcija -1,20", 20)], [], KR).znesek, 23.45);

console.log(fails ? `\n${fails} FAIL` : "\nALL OK (proracun)");
process.exit(fails ? 1 : 0);
