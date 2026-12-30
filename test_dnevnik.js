// Testi strani Stanovanje (dnevnik in večji nakupi). Zagon: node test_dnevnik.js
// Vse številke so izmišljene.
const C = require("./calc.js");
let slabo = 0;
const ok = (ime, je, naj) => { const p = JSON.stringify(je) === JSON.stringify(naj); if (!p) slabo++; console.log(`${p ? "OK " : "NAPAKA "} ${ime}${p ? "" : `: ${JSON.stringify(je)}, pričakovano ${JSON.stringify(naj)}`}`); };
const D = "2026-12-30";
const dn = {
  zapisi: [
    { id: "a", d: "2027-02-01", v: "mejnik", n: "Vselitev" }, { id: "b", d: "2027-01-07", v: "termin", n: "Keramičar", tel: "040 000 000" },
    { id: "c", d: "2027-01-15", v: "placilo", n: "Kuhinja, drugi obrok", z: 2400 }, { id: "d", d: "2026-12-22", v: "dela", n: "Elektrika", z: 640.5 },
    { id: "e", d: "2026-11-12", v: "mejnik", n: "Prevzem ključev" }, { id: "f", d: D, v: "termin", n: "Ogled danes", z: 50 }, { id: "g", d: D, v: "placilo", n: "Plačano danes", z: 100 }],
  nakupi: [
    { id: "h", n: "Hladilnik", p: "kuh", z: 800, k: "2026-12-20", zk: 749 }, { id: "i", n: "Napa", p: "kuh", z: 240, k: "" },
    { id: "j", n: "Kavč", p: "dne", z: null, k: "" }, { id: "k", n: "Brez prostora", p: "xx", z: 10, k: "" }, { id: "l", n: "Podarjena miza", p: "dne", z: 300, k: "2026-12-01", zk: 0 }] };
const od = { lastnaPlacila: [{ datum: "2026-10-20", znesek: 25000, opis: "ara", kdo: "o1" }, { datum: "", znesek: 5000 }, { datum: "2026-10-21", znesek: null }], osebe: [{ id: "o1", izredna: [{ datum: "2026-11-30", znesek: 1000 }, { datum: "", znesek: 9 }] }] };
const r = C.dnevnik(dn, od, D);
ok("v načrtu po datumu, brez datuma na koncu", r.nacrt.map((x) => x.id), ["f", "b", "c", "a", "l1"]);
ok("naslednji je današnji termin", r.naslednji.id, "f");
ok("meseci od novejšega", r.meseci.map((g) => [g.m, g.zapisi.map((x) => x.id)]), [["2026-12", ["g", "d", "h", "l"]], ["2026-11", ["i0-0", "e"]], ["2026-10", ["l0"]]]);
ok("vsote: nakup, dela, oprema", [r.nakup, r.dela, r.oprema], [26000, 740.5, 749]);
ok("plačano je vsota delov", r.placano, 27489.5);
ok("v načrtu: termin danes, obrok, plačilo brez datuma", r.vNacrtu, 7450);
ok("prazen dnevnik", (({ stevilo, naslednji, placano, meseci }) => [stevilo, naslednji, placano, meseci])(C.dnevnik(undefined, undefined, D)), [0, null, 0, []]);
ok("samo načrt brez datuma: ni naslednjega", C.dnevnik({}, { lastnaPlacila: [{ datum: "", znesek: 1 }] }, D).naslednji, null);
ok("dni do", [C.dniDo(D, "2027-01-07"), C.dniDo(D, D), C.dniDo("2027-03-27", "2027-03-29"), C.dniDo("2027-10-30", "2027-11-01")], [8, 0, 2, 2]);
const n = C.nakupi(dn.nakupi, ["kuh", "dne", "dru"]);
ok("prostori po vrsti, nekupljeno prvo", n.skupine.map((g) => [g.p, g.stvari.map((x) => x.id), g.ostane]), [["kuh", ["i", "h"], 240], ["dne", ["j", "l"], 0], ["dru", ["k"], 10]]);
ok("še za kupiti, kupljeno, skupaj", [n.ostane, n.kupljeno, n.skupaj], [250, 749, 999]);
ok("število in brez cene", [n.nekupljenih, n.kupljenih, n.brezCene], [3, 2, 1]);
ok("prazen seznam", C.nakupi(undefined, ["dru"]).skupine, []);
ok("kupljeno brez zneska: ocena se ne šteje kot plačano", [C.dnevnik({ nakupi: [{ id: "m", n: "x", z: 90, k: D, zk: null }] }, {}, D).placano, C.nakupi([{ id: "m", z: 90, k: D, zk: null }], ["dru"]).kupljeno], [0, 0]);
const st = [{ id: "a", t: 5, n: "staro" }, { id: "b", t: 1, n: "b" }], nov = [{ id: "a", t: 9, n: "novo" }, { id: "c", t: 2, n: "c" }];
ok("združevanje: novejši zapis velja, nič se ne izgubi", C.zdruziZapise(st, nov).map((x) => x.n), ["novo", "b", "c"]);
ok("združevanje: vrstni red ni pomemben", C.zdruziZapise(nov, st), C.zdruziZapise(st, nov));
ok("združevanje: enak čas da isti izid", C.zdruziZapise([{ id: "a", t: 1, n: "x" }], [{ id: "a", t: 1, n: "y" }]), C.zdruziZapise([{ id: "a", t: 1, n: "y" }], [{ id: "a", t: 1, n: "x" }]));
ok("združevanje: izbrisan zapis se ne vrne, novejša sprememba ga vrne", [C.zdruziZapise([{ id: "a", t: 7, x: 1 }], st)[0].x, C.zdruziZapise([{ id: "a", t: 7, x: 1 }], nov)[0].n], [1, "novo"]);
ok("izbrisani se ne štejejo in ne kažejo", [C.dnevnik({ zapisi: [{ id: "a", t: 1, x: 1 }], nakupi: [{ id: "b", t: 1, x: 1 }] }, {}, D).stevilo, C.nakupi([{ id: "b", t: 1, x: 1 }], ["dru"]).skupine.length], [0, 0]);
console.log(slabo ? `\n${slabo} NAPAK` : "\nVse OK"); process.exit(slabo ? 1 : 0);
