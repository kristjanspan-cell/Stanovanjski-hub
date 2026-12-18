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

// povzetek za widget na telefonu: vsote, poravnava, obrok in zadnjih 12 mesecev, nic drugega
const Wp = C.widgetPovzetek(P, "2030-05", { "2030-05": 900, "2030-06": 910 }, { "2030-05": [450, 450], "2030-06": [455, 455] }, ["Ana", " "], 123);
eq("widget: samo ta polja (brez stroskov, opisov in kategorij)", Object.keys(Wp), ["v", "m", "t", "n", "s", "sal", "ps", "psal", "ob", "obPo", "obN", "obNPo", "avg", "h"]);
eq("widget: mesec in cas", [Wp.m, Wp.t], ["2030-05", 123]);
eq("widget: prazno ime dobi privzeto", Wp.n, ["Ana", "Oseba 2"]);
eq("widget: vsote oseb in poravnava", [Wp.s, Wp.sal], [[150, 300], 75]);
eq("widget: prejsnji mesec in njegova poravnava (120/2 - 80)", [Wp.ps, Wp.psal], [120, -20]);
eq("widget: obrok tega in naslednjega meseca", [Wp.ob, Wp.obN, Wp.obPo, Wp.obNPo], [900, 910, [450, 450], [455, 455]]);
eq("widget: 12 mesecev, zadnji je ta mesec", [Wp.h.length, Wp.h[11], Wp.h[10], Wp.h[0]], [12, 450, 120, 0]);
eq("widget: povprecje mesecev s stroski", Wp.avg, 285);
eq("widget: zaokrozeno na cente", C.widgetPovzetek({ kategorije: KAT, osebe: [{ id: "a", vnosi: [v("2030-05", 10.005, "hr"), v("2030-05", 0.3333, "hr")] }] }, "2030-05", {}, {}, ["Ana"]).s, [10.34]);
const W1 = C.widgetPovzetek({ ...P, osebe: [P.osebe[0]] }, "2030-05", { "2030-05": 900 }, { "2030-05": [450, 450] }, ["Ana"]);
eq("widget: ena oseba nima poravnave, deli obroka se ne ujemajo z osebami", [W1.sal, W1.psal, W1.obPo, W1.n], [null, null, [], ["Ana"]]);
eq("widget: dolga imena so skrajsana", C.widgetPovzetek(P, "2030-05", {}, {}, ["x".repeat(90), "B"]).n[0].length, 40);
eq("widget: zapis je kratek", JSON.stringify(C.widgetPovzetek(P, "2030-05", {}, {}, ["x".repeat(90), "y".repeat(90)], Date.now())).length < 1000, true);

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

console.log(fails ? `\n${fails} FAIL` : "\nALL OK (proracun)");
process.exit(fails ? 1 : 0);
