/* Testi za odplacevanje kredita z vec kreditojemalci. Samo izmisljene stevilke. Zagon: node test_odplacilo.js */
const C = require("./calc.js");
let fails = 0;
const show = (x) => (typeof x === "number" ? +x.toFixed(6) : x);
function eq(name, got, exp, tol = 1e-6) {
  const ok = got === exp || (typeof got === "number" && typeof exp === "number" && Math.abs(got - exp) <= tol);
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${show(got)} (pricakovano ${show(exp)})`);
}
const DAN = "2040-06-01";
const base = { ime: "Banka A", om: 3.5, doba: 30, stroski: 7, zacetek: "2026-01-15", euribor: [{ mesec: "2026-11", v: 2.973 }], pribitek: 1.5 };
const F = ["obrok", "obresti", "glavnica", "izredno", "stanje"];
// vsaka vrstica: vsota po osebah = skupna vrstica bancnega kredita
function vsote(label, r) {
  let worst = 0;
  r.rows.forEach((row, j) => F.forEach((f) => { const s = r.osebe.reduce((a, o) => a + o.rows[j][f], 0); worst = Math.max(worst, Math.abs(s - row[f])); }));
  eq(`${label}: vsota po osebah = skupaj (najvecja razlika)`, worst, 0, 1e-6);
  eq(`${label}: vsota dolgov oseb = skupni dolg`, r.osebe.reduce((a, o) => a + o.dolg, 0), r.dolg, 1e-6);
}

// 1) en kreditojemalec = dosedanji izracun
const ex1 = [{ datum: "2030-03-10", znesek: 15000 }, { datum: "2035-07-01", znesek: 5000 }];
const single = C.odplacilo({ ...base, znesek: 200000, izredna: ex1 }, DAN);
const one = C.odplaciloOsebe({ ...base, osebe: [{ id: "a", ime: "A", znesek: 200000, izredna: ex1 }] }, DAN);
eq("1 oseba: st. obrokov", one.rows.length, single.rows.length, 0);
eq("1 oseba: dolg danes", one.dolg, single.dolg);
eq("1 oseba: konec", one.konec, single.konec);
eq("1 oseba: dolg osebe = skupni dolg", one.osebe[0].dolg, single.dolg);
eq("1 oseba: placano osebe + vodenje = skupaj placano", one.osebe[0].placano + one.stroski, single.placano);
eq("1 oseba: obresti osebe = skupaj", one.osebe[0].obrestiSkupaj, single.obrestiSkupaj);
eq("1 oseba: ni 'cel obrok od'", one.osebe[0].celOd, null);
vsote("1 oseba", one);

// 2) star zapis brez oseb (znesek + izredna) = dosedanji izracun
const old = C.odplaciloOsebe({ ...base, znesek: 200000, izredna: ex1 }, DAN);
eq("star zapis: dolg", old.dolg, single.dolg); eq("star zapis: st. oseb", old.osebe.length, 1, 0);

// 3) 100/0 = dosedanji izracun
const z0 = C.odplaciloOsebe({ ...base, osebe: [{ id: "a", znesek: 200000, izredna: ex1 }, { id: "b", znesek: 0, izredna: [] }] }, DAN);
eq("100/0: dolg", z0.dolg, single.dolg); eq("100/0: konec", z0.konec, single.konec); eq("100/0: dolg druge osebe", z0.osebe[1].dolg, 0);
vsote("100/0", z0);

// 4) 50/50 brez izrednih: vsak polovico
const h = C.odplaciloOsebe({ ...base, osebe: [{ id: "a", znesek: 100000 }, { id: "b", znesek: 100000 }] }, DAN);
eq("50/50: obrok osebe = polovica", h.osebe[0].obrokDel, h.pay / 2);
eq("50/50: dolg A = dolg B", h.osebe[0].dolg, h.osebe[1].dolg);
eq("50/50: konec A = skupni konec", h.osebe[0].konec, h.konec);
eq("50/50: delez A", h.osebe[0].delez, 0.5);
vsote("50/50", h);

// 5) primer iz dogovora: 200.000 EUR, 3,5 %, 30 let, vsak 100.000, B po 5 letih izredno 20.000
const exB = [{ datum: "2031-01-20", znesek: 20000 }];
const q = C.odplaciloOsebe({ ...base, stroski: 0, osebe: [{ id: "a", ime: "A", znesek: 100000 }, { id: "b", ime: "B", znesek: 100000, izredna: exB }] }, DAN);
const merged = C.odplacilo({ ...base, stroski: 0, znesek: 200000, izredna: exB }, DAN);
eq("primer: skupaj = en kredit z vsemi izrednimi (st. obrokov)", q.rows.length, merged.rows.length, 0);
eq("primer: skupni dolg danes = en kredit", q.dolg, merged.dolg);
eq("primer: obrok A in B = 449,04", q.osebe[0].obrokDel, 449.0447, 0.0001);
eq("primer: del B odplacan", q.osebe[1].konec, "2048-04-15");
eq("primer: del A odplacan = konec kredita", q.osebe[0].konec, "2051-11-15");
eq("primer: A placuje cel obrok od", q.osebe[0].celOd && q.osebe[0].celOd.datum, "2048-05-15");
eq("primer: A placuje vec kot svoj del od", q.osebe[0].visjiOd && q.osebe[0].visjiOd.datum, "2048-04-15");
eq("primer: B pred koncem svojega dela placuje svoj obrok", q.osebe[1].rows[200].obrok, q.osebe[1].obrokDel);
eq("primer: A do aprila 2048 placuje svoj obrok", q.osebe[0].rows[266].obrok, q.osebe[0].obrokDel);
eq("primer: B izredno placano danes", q.osebe[1].izredno, 20000);
eq("primer: A brez izrednih", q.osebe[0].izredno, 0);
vsote("primer", q);

// 6) 60/40, oba izredno, z vodenjem
const s64 = C.odplaciloOsebe({ ...base, osebe: [
  { id: "a", znesek: 156000, izredna: [{ datum: "2029-05-03", znesek: 8000 }, { datum: "2033-11-20", znesek: 12000 }] },
  { id: "b", znesek: 104000, izredna: [{ datum: "2031-02-14", znesek: 10000 }] }] }, DAN);
const m64 = C.odplacilo({ ...base, znesek: 260000, izredna: [{ datum: "2029-05-03", znesek: 8000 }, { datum: "2033-11-20", znesek: 12000 }, { datum: "2031-02-14", znesek: 10000 }] }, DAN);
eq("60/40: skupni dolg = en kredit", s64.dolg, m64.dolg);
eq("60/40: skupni konec = en kredit", s64.konec, m64.konec);
eq("60/40: placano skupaj = en kredit", s64.placano, m64.placano);
eq("60/40: osebe placale (brez vodenja) + vodenje = skupaj", s64.osebe[0].placano + s64.osebe[1].placano + s64.stroski, s64.placano);
vsote("60/40", s64);

// 7) izredno vecje od lastnega dolga: presezek zmanjsa dolg drugega
const sp = C.odplaciloOsebe({ ...base, osebe: [{ id: "a", znesek: 20000, izredna: [{ datum: "2030-01-20", znesek: 50000 }] }, { id: "b", znesek: 180000 }] }, DAN);
const mp = C.odplacilo({ ...base, znesek: 200000, izredna: [{ datum: "2030-01-20", znesek: 50000 }] }, DAN);
eq("presezek: skupni dolg = en kredit", sp.dolg, mp.dolg);
eq("presezek: dolg A je 0", sp.osebe[0].dolg, 0);
eq("presezek: A je placal celih 50.000 izredno", sp.osebe[0].izredno, 50000);
vsote("presezek", sp);

// 8) prazni ali manjkajoci podatki
eq("brez zneska: ok = false", C.odplaciloOsebe({ ...base, osebe: [{ id: "a", znesek: null }] }, DAN).ok, false);
eq("brez datuma: ok = false", C.odplaciloOsebe({ ...base, zacetek: "", osebe: [{ id: "a", znesek: 1000 }] }, DAN).ok, false);

console.log(fails ? `\n${fails} FAIL` : "\nALL OK (odplacilo osebe)");
process.exit(fails ? 1 : 0);
