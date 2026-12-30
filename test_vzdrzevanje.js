// Testi vzdrževanja (roki, sezona) in skripte za opomnik po e-pošti v posnemanem okolju Google Apps Script. Zagon: node test_vzdrzevanje.js
// Vsi podatki so izmišljeni.
const C = require("./calc.js"), O = require("./opomnik.js"), vm = require("vm");
let slabo = 0;
const ok = (ime, je, naj = true) => { const p = JSON.stringify(je) === JSON.stringify(naj); if (!p) slabo++; console.log(`${p ? "OK " : "NAPAKA "} ${ime}${p ? "" : `: ${JSON.stringify(je)}, pričakovano ${JSON.stringify(naj)}`}`); };
const D = "2026-12-30";
ok("roki: teden, mesec, leto", [C.rokPo("2026-12-20", 2, "t"), C.rokPo("2026-11-30", 1, "m"), C.rokPo("2026-10-05", 3, "m"), C.rokPo("2026-04-14", 1, "l")], ["2027-01-03", "2026-12-30", "2027-01-05", "2027-04-14"]);
ok("konec meseca in prestopno leto", [C.rokPo("2027-01-31", 1, "m"), C.rokPo("2028-01-31", 1, "m"), C.rokPo("2028-02-29", 1, "l"), C.rokPo("2026-12-31", 6, "m")], ["2027-02-28", "2028-02-29", "2029-02-28", "2027-06-30"]);
const kl = { i: 2, e: "t", od: 5, do: 9 }, ogr = { i: 1, e: "m", od: 11, do: 3 };
ok("klima: v sezoni, po sezoni", [C.naslednjiRok(kl, "2026-07-01", "2026-07-02"), C.naslednjiRok(kl, "2026-09-27", D)], ["2026-07-15", "2027-05-01"]);
ok("klima: zamujeno septembra oktobra ne opominja več", [C.naslednjiRok(kl, "2026-09-05", "2026-09-28"), C.naslednjiRok(kl, "2026-09-05", "2026-10-03")], ["2026-09-19", "2027-05-01"]);
ok("sezona čez novo leto", [C.naslednjiRok(ogr, "2026-12-10", D), C.naslednjiRok(ogr, "2027-03-20", "2027-03-21")], ["2027-01-10", "2027-11-01"]);
ok("še nikoli opravljeno: prvi rok", [C.naslednjiRok({ i: 1, e: "m", zac: "2027-01-05" }, "", D), C.naslednjiRok({ ...kl, zac: "2027-01-05" }, "", D)], ["2027-01-05", "2027-05-01"]);
const L = [{ id: "a", n: "Napa", i: 2, e: "m", c: 1 }, { id: "b", n: "Pečica", i: 3, e: "m", c: 2 }, { id: "c", n: "Hladilnik", i: 3, e: "m", c: 3, zac: "2027-02-01" }, { id: "x", n: "Izbrisano", t: 1, x: 1 }, { id: "eposta", k: "k" },
  { id: "1", op: "a", d: "2026-08-18", kdo: "Bor" }, { id: "2", op: "a", d: "2026-10-20", kdo: "Ana" }, { id: "3", op: "b", d: "2026-10-03", kdo: "Bor" }, { id: "4", op: "b", t: 9, x: 1 }, { id: "5", op: "ni", d: D }];
const v = C.vzdrzevanje(L, D);
ok("skupine", [v.zamuja.map((q) => q.x.id), v.kmalu.map((q) => q.x.id), v.pozneje.map((q) => q.x.id)], [["a"], ["b"], ["c"]]);
ok("zamuda šteje od zadnje izvedbe", [v.zamuja[0].rok, v.zamuja[0].dni, v.zamuja[0].zg.map((z) => z.kdo)], ["2026-12-20", -10, ["Ana", "Bor"]]);
ok("prazno", C.vzdrzevanje(undefined, D).vsa, []);

// --- skripta v Googlu
const okolje = (dan, o = {}) => {
  const poslano = [], urniki = []; let P = {};
  const g = { console, PropertiesService: { getScriptProperties: () => ({ setProperties: (k, vse) => { Object.values(k).forEach((x) => { if (Buffer.byteLength(x) > 9000) throw new Error("prevelik zapis"); }); P = vse ? { ...k } : { ...P, ...k }; }, getProperties: () => ({ ...P }) }) },
    MailApp: { sendEmail: (m) => poslano.push(m) }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, Utilities: { formatDate: () => g.__dan }, __dan: dan,
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (t) => ({ t, setMimeType() { return this; } }) },
    ScriptApp: { WeekDay: { SATURDAY: "sob" }, getProjectTriggers: () => urniki.slice(), deleteTrigger: (t) => urniki.splice(urniki.indexOf(t), 1), newTrigger: (f) => { const u = { f, getHandlerFunction: () => f }, b = { timeBased: () => b, onWeekDay: (d) => ((u.d = d), b), atHour: (h) => ((u.h = h), b), inTimezone: (p) => ((u.p = p), b), create: () => urniki.push(u) }; return b; } } };
  vm.createContext(g); vm.runInContext(O.skripta({ p: "ana@primer.test, bor@primer.test", k: "kljuc123", hub: "https://hub.test/#vzdrzevanje", ...o }), g);
  return { g, poslano, urniki, post: (x) => JSON.parse(g.doPost({ postData: { contents: typeof x === "string" ? x : JSON.stringify(x) } }).t) };
};
const E = okolje("2027-01-02"); E.g.nastavi(); E.g.nastavi();
ok("nastavi: en urnik, sobota ob 8", E.urniki.map((u) => [u.f, u.d, u.h, u.p]), [["poslji", "sob", 8, "Europe/Ljubljana"]]); ok("nastavi: potrditev obema", E.poslano[0].to, "ana@primer.test, bor@primer.test");
E.poslano.length = 0; const op = [{ n: "Napa <b>", rok: "2026-12-20", o: "Operi & posuši" }, { n: "Pečica", rok: "2027-01-03" }, { n: "Hladilnik", rok: "2027-01-10" }, { n: "Klima", rok: "2026-09-19", od: 5, do: 9 }, { n: "Danes", rok: "2027-01-02" }, { n: "Teden", rok: "2027-01-09" }, { n: "Pokvarjen", rok: "x" }];
ok("napačen ključ", E.post({ k: "drug", t: 5, opravila: op, preizkus: 1 }), { ok: false, napaka: "kljuc" }); ok("napačni podatki", E.post("{"), { ok: false, napaka: "podatki" }); ok("brez ključa ni sporočila", E.poslano.length, 0);
ok("sprejme seznam", E.post({ k: "kljuc123", t: 5, opravila: op }).ok); E.g.poslji();
ok("sobota: samo naslednjih 7 dni in zamujeno, brez zunaj sezone", E.poslano[0].body.split("\n").filter((x) => x[0] === "-"), ["- Napa <b> (zamuja 13 dni): Operi & posuši", "- Danes (danes)", "- Pečica (3. 1.)", "- Teden (9. 1.)"]);
ok("zadeva s sklonom", E.poslano[0].subject, "Vzdrževanje: 4 opravila ta teden"); ok("ime opravila ni HTML", E.poslano[0].htmlBody.includes("Napa &lt;b&gt;") && !E.poslano[0].htmlBody.includes("<b>Napa <b>"));
E.post({ k: "kljuc123", t: 3, opravila: [] }); E.g.poslji(); ok("starejši seznam ne prepiše novejšega", E.poslano.length, 2);
E.post({ k: "kljuc123", t: 6, opravila: op.slice(2, 3) }); E.g.poslji(); ok("nič na vrsti: ni sporočila", E.poslano.length, 2);
E.post({ k: "kljuc123", t: 6, preizkus: 1 }); ok("preizkus pride vedno", E.poslano[2].subject, "Preizkus. Vzdrževanje: ta teden ni opravil");
const velik = Array.from({ length: 60 }, (_, i) => ({ n: "Čiščenje " + i, rok: "2027-01-03", o: "č".repeat(500) })); E.post({ k: "kljuc123", t: 7, opravila: velik }); E.g.poslji(); ok("dolg seznam se shrani v celoti", E.poslano[3].subject, "Vzdrževanje: 60 opravil ta teden");
E.post({ k: "kljuc123", izklop: 1 }); E.g.poslji(); ok("po odklopu ni sporočil", E.poslano.length, 4);
const zlo = okolje("2027-01-02", { hub: '";MailApp=null;"', p: '`${1}`</script>' }); zlo.g.poslji(); zlo.g.nastavi(); ok("naslov in povezava ne postaneta koda", zlo.poslano[0].to, '`${1}`</script>');
ok("e-naslovi", [O.naslovi(" a@b.si, c@d.com ;e@f.eu\n"), ["a@b.si", "a@b", "a b@c.si", "<a@b.si>"].map(O.naslovOk)], [["a@b.si", "c@d.com", "e@f.eu"], [true, false, false, false]]);
const id = "AKfycb" + "x".repeat(40); ok("samo Googlov naslov", [`https://script.google.com/macros/s/${id}/exec`, `https://script.google.com/a/macros/primer.si/s/${id}/exec`, `https://script.google.com/macros/s/${id}/dev`, `https://script.google.com.zlo.test/macros/s/${id}/exec`, `http://script.google.com/macros/s/${id}/exec`, "javascript:1"].map(O.urlOk), [true, true, false, false, false, false]);
console.log(slabo ? `\n${slabo} NAPAK` : "\nVse OK"); process.exit(slabo ? 1 : 0);
