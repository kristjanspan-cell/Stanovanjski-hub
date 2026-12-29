// Testi zasebnega orodja Stanje na računih (izračuni in uvoz iz Excela). Zagon: node test_stanje.js
// Vse številke so izmišljene.
const C = require("./calc.js");
let napak = 0;
const ok = (pogoj, opis) => { if (!pogoj) { napak++; console.log("NAPAKA:", opis); } };
const blizu = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

// ---------- izračuni ----------
const z = {
  racuni: [{ id: "a", ime: "Banka", vrsta: "pri" }, { id: "b", ime: "Borza", vrsta: "del" }, { id: "c", ime: "Kripto", vrsta: "kri" }, { id: "d", ime: "Hranilnik", vrsta: "xx" }],
  vnosi: [
    { id: "v3", d: "2026-03-10", z: { a: 1200, b: 300, c: 100, d: 50 } },
    { id: "v1", d: "2025-03-05", z: { a: 1000, b: 200, c: 50 } },
    { id: "v2", d: "2025-03-20", z: { a: 900, b: 250, c: 60, d: "40" } },
    { id: "v4", d: "2026-04-02", z: { a: 1100, b: 320, c: 80, d: 50 } },
    { id: "slab", d: "2026-13", z: { a: 1 } },
  ],
};
const r = C.stanjeRacunov(z);
ok(r.vnosi.length === 4, "slab datum odpade");
ok(r.vnosi.map((v) => v.id).join() === "v1,v2,v3,v4", "urejeno po datumu");
ok(r.vnosi[0].skupaj === 1250 && r.vnosi[1].skupaj === 1250 && r.vnosi[2].skupaj === 1650 && r.vnosi[3].skupaj === 1550, "vsote");
ok(r.vnosi[1].po.pri === 940 && r.vnosi[1].po.del === 250 && r.vnosi[1].po.kri === 60, "po vrstah (neznana vrsta = prihranki)");
ok(r.vnosi[0].razlika === null && r.vnosi[1].razlika === 0 && r.vnosi[2].razlika === 400 && r.vnosi[3].razlika === -100, "razlika do prejšnjega");
ok(r.zad.id === "v4" && r.prej.id === "v3", "zadnji in prejšnji");
ok(r.leto === 2026 && r.naj.id === "v3" && r.min.id === "v4" && r.razpon === -100, "najvišje, najnižje, razlika: leto zadnjega vpisa");
const r25 = C.stanjeRacunov(z, 2025);
ok(r25.leto === 2025 && r25.naj.id === "v1" && r25.min.id === "v1" && r25.razpon === 0, "najvišje in najnižje v podanem (tekočem) letu");
ok(C.stanjeRacunov(z, 2030).leto === 2026, "tekoče leto brez vpisov: leto zadnjega vpisa");
ok(r.leta.join() === "2025,2026", "leta");
const mar = r.tabela[2].leta, apr = r.tabela[3].leta;
ok(mar[0].v === 1250 && mar[1].v === 1650, "marec: zadnje stanje v mesecu");
ok(mar[1].rast === 400 && blizu(mar[1].indeks, 0.32), "rast in indeks proti lanskemu mesecu");
ok(mar[0].rast === null && mar[0].indeks === null, "prvo leto brez primerjave");
ok(apr[0].v === null && apr[1].v === 1550 && apr[1].rast === null, "mesec brez lanskega vpisa");
ok(r.lani === null && r.lanskaRast === null, "zadnji vpis (april) nima lanskega aprila");
ok(blizu(r.delez.pri, 1150 / 1550) && blizu(r.delez.del, 320 / 1550) && blizu(r.delez.kri, 80 / 1550), "deleži zadnjega vpisa");
const r2 = C.stanjeRacunov({ racuni: z.racuni, vnosi: z.vnosi.slice(0, 3) });
ok(r2.zad.id === "v3" && r2.lani === 1250 && r2.lanskaRast === 400 && blizu(r2.lanskiIndeks, 0.32), "leto prej za zadnji vpis");
const p = C.stanjeRacunov(null);
ok(p.vnosi.length === 0 && p.zad === null && p.naj === null && p.razpon === null && p.delez === null && p.tabela.length === 12, "prazno");
ok(C.stanjeRacunov({ racuni: z.racuni, vnosi: [{ id: "n", d: "2026-01-01", z: {} }] }).delez === null, "nič sredstev: brez deležev");
// kategorije po meri: vsote po kategorijah, račun z neznano kategorijo gre v prvo
const zk = { vrste: [{ id: "k1", ime: "Banke" }, { id: "k2", ime: "Pokojnina" }], racuni: [{ id: "a", vrsta: "k2" }, { id: "b", vrsta: "pri" }, { id: "c", vrsta: "k1" }], vnosi: [{ id: "x", d: "2026-05-01", z: { a: 100, b: 20, c: 5 } }] };
const rk = C.stanjeRacunov(zk);
ok(JSON.stringify(rk.zad.po) === JSON.stringify({ k1: 25, k2: 100 }) && rk.vrste.length === 2, "vsote po kategorijah po meri");
ok(blizu(rk.delez.k2, 0.8) && blizu(rk.delez.k1, 0.2), "deleži po kategorijah po meri");
ok(C.stanjeRacunov({ racuni: [{ id: "a", vrsta: "pri" }], vnosi: [] }).vrste.map((v) => v.id).join() === "pri,del,kri", "privzete kategorije");

// ---------- vrsta po imenu ----------
ok(C.vrstaPoImenu("Coinbase") === "kri" && C.vrstaPoImenu("KRAKEN") === "kri" && C.vrstaPoImenu("Interactive Brokers") === "del" && C.vrstaPoImenu("eToro") === "del" && C.vrstaPoImenu("Revolut") === "pri" && C.vrstaPoImenu("hranilnik") === "pri", "vrsta po imenu");

// ---------- uvoz: oblika kot v Excelu (zgoraj mesečna tabela, glava z računi in vsotami, desno pomožna tabela) ----------
const T = "\t";
const vrsta = (...c) => c.join(T);
const besedilo = [
  vrsta("", "2025", "2026", "Index rasti", "Rast 25/26"),
  vrsta("Januar", "0", "1.500", "100%", "1.500"),
  "",
  vrsta("Datum", "Banka A", "Denarnica", "Borza X", "Posrednik Y", "Banka B", "Menjalnica Z", "hranilnik", "Savings", "Stocks", "Coins", "Skupaj", "", "", "Best", "2.410", "2.03.2026"),
  vrsta("1.02.2026", "1.000", "100", "300", "200", "400", "50", "60", "1.560", "200", "350", "2.110", "Lower", "", "Worst", "2.110", "1.02.2026"),
  vrsta("15.02.2026", "1.050", "100", "320", "210", "380", "55", "60", "1.590", "210", "375", "2.175", "Higher", "65"),
  vrsta("2.03.2026", "1.200", "90", "350", "230", "420", "60", "60", "1.770", "230", "410", "2.410", "Higher", "235", "Savings", "1.770", "73%"),
  vrsta("Skupaj", "", "", ""),
].join("\n");
const u = C.uvozStanja(besedilo);
ok(u.napaka === "", "uvoz brez napake");
ok(u.racuni.map((x) => x.ime).join("|") === "Banka A|Denarnica|Borza X|Posrednik Y|Banka B|Menjalnica Z|hranilnik", "računi: samo stolpci pred vsotami");
ok(u.racuni.map((x) => x.vrsta).join() === "pri,pri,kri,del,pri,kri,pri", "vrste iz stolpcev Savings, Stocks, Coins (imena računov vrste ne povedo)");
ok(u.racuni.map((x) => x.skupina).join() === "Savings,Savings,Coins,Stocks,Savings,Coins,Savings", "skupina = stolpec z vsoto");
ok(u.vnosi.length === 3 && u.vnosi[0].d === "2026-02-01" && u.vnosi[2].d === "2026-03-02", "datumi vpisov");
ok(u.vnosi[0].z.join() === "1000,100,300,200,400,50,60" && u.vnosi[2].z[0] === 1200, "zneski s pikami za tisočice");
// brez stolpcev z vsotami: vse številke za datumom so računi, vrste po imenu
const u2 = C.uvozStanja(["Datum\tRevolut\tCoinbase\teToro", "3.1.2026\t1.234,50\t200\t300", "10.1.2026\t1.300\t\t310"].join("\n"));
ok(u2.racuni.length === 3 && u2.racuni.map((x) => x.vrsta).join() === "pri,kri,del", "brez vsot: vrste po imenu");
ok(u2.vnosi[0].z.join() === "1234.5,200,300" && u2.vnosi[1].z.join() === "1300,0,310", "decimalke in prazna celica = 0");
// skupina z imenom, ki ni prihranki/delnice/kripto: vrsta ostane prazna, ime skupine pove kategorijo
const u4 = C.uvozStanja(["Datum\tA\tB\tC\tSavings\tPokojnina\tSkupaj", "1.1.2026\t10\t20\t5\t15\t20\t35", "2.1.2026\t11\t25\t5\t16\t25\t41"].join("\n"));
ok(u4.racuni.map((x) => `${x.ime}:${x.vrsta}:${x.skupina}`).join() === "A:pri:Savings,B:null:Pokojnina,C:pri:Savings", "skupina po meri");
// prvi računi so ravno ena skupina (Savings = prva dva): Skupaj je še vedno pravi stolpec, tretji račun ostane račun
const u5 = C.uvozStanja(["Datum\tA\tB\tC\tSavings\tCoins\tSkupaj", "1.12.2026\t9.000\t500\t1.300\t9.500\t1.300\t10.800", "18.12.2026\t10.600\t550\t1.360\t11.150\t1.360\t12.510"].join("\n"));
ok(u5.racuni.map((x) => `${x.ime}:${x.skupina}`).join() === "A:Savings,B:Savings,C:Coins", "računi pred vmesno vsoto skupine");
// samo stolpec Skupaj (brez skupin)
const u3 = C.uvozStanja(["Datum\tA\tB\tSkupaj\tOpomba", "1.1.2026\t10\t20\t30\tx", "2.1.2026\t11\t20\t31\ty"].join("\n"));
ok(u3.racuni.map((x) => x.ime).join() === "A,B", "stolpec Skupaj ni račun");
ok(C.uvozStanja("2026\t1\t2").napaka === "glava", "brez glave");
ok(C.uvozStanja("Datum\tA\nnapis\t5").napaka === "vrstice", "brez vrstic z datumom");

// deleži: celi odstotki se vedno seštejejo v 100
ok(C.odstotki([11716, 3956, 1133]).join() === "70,23,7", "70 + 24 + 7 ni 101: " + C.odstotki([11716, 3956, 1133]));
ok(C.odstotki([1, 1, 1]).join() === "34,33,33" && C.odstotki([5]).join() === "100" && C.odstotki([0, 3]).join() === "0,100", "tretjine, en del, prazen del");
ok(C.odstotki([]) === null && C.odstotki([0, 0]) === null && C.odstotki([5, -1]) === null, "brez vsote ali z negativnim zneskom: brez deležev");
for (let i = 0; i < 500; i++) { const v = Array.from({ length: 1 + (i % 8) }, (_, j) => ((i * 7919 + j * 104729) % 9973) + 0.37), o = C.odstotki(v), vs = v.reduce((a, b) => a + b, 0); if (o.reduce((a, b) => a + b, 0) !== 100 || o.some((x, j) => Math.abs(x - (v[j] / vs) * 100) >= 1)) { ok(false, "vsota 100, odmik pod 1: " + v); break; } }

// stolpci po mesecih: zadnje stanje v mesecu, mesec brez vpisa prevzame prejšnje
const mv = (d, a) => ({ id: d, d, z: { a } }), ms = (v, danes) => C.stanjeMeseci(C.stanjeRacunov({ racuni: [{ id: "a", ime: "A", vrsta: "pri" }], vnosi: v }).vnosi, danes);
const m1 = ms([mv("2026-10-05", 10), mv("2026-10-28", 20), mv("2026-12-02", 40)], "2026-12");
ok(m1.map((x) => `${x.m}:${x.skupaj}:${x.nov}`).join() === "2026-10:20:true,2026-11:20:false,2026-12:40:true", "zadnje v mesecu in prazen mesec");
ok(m1[0].po.pri === 20 && m1[1].d === "2026-10-28", "delitev po kategorijah in datum prevzetega stanja");
const m2 = ms([mv("2025-01-05", 5), mv("2026-11-05", 7)], "2026-12");
ok(m2.length === 12 && m2[0].m === "2026-01" && m2[0].skupaj === 5 && !m2[0].nov && m2[11].skupaj === 7, "največ 12 mesecev, starejše stanje se prenese");
ok(ms([mv("2027-02-01", 9)], "2026-12").map((x) => x.m).join() === "2027-02" && ms([], "2026-12").length === 0, "vpis v prihodnosti, brez vpisov");

console.log(napak ? `${napak} NAPAK` : "ALL OK (stanje)");
process.exitCode = napak ? 1 : 0;
