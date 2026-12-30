/* TheLoftly: opomnik za vzdrževanje po e-pošti.
   HUB nima strežnika, zato sporočila pošilja majhna skripta v Google računu uporabnika (Google Apps Script, brezplačno).
   Ta datoteka sestavi besedilo te skripte. HUB ji pošlje samo imena opravil, roke in navodila; ti podatki so v Google računu nešifrirani.
   Skripto varuje ključ, ki je v njej in (šifriran) v HUB-u: brez njega seznama ne more spremeniti ali sprožiti sporočila nihče. */
(function (root) {
  "use strict";
  // vse vrednosti gredo v skripto z JSON.stringify, da naslov ali povezava ne more postati koda
  function skripta(o) {
    return `/* TheLoftly: opomnik za vzdrževanje. Vsako soboto med 8. in 9. uro pošlje opravila za naslednjih 7 dni.
   Naslova, dan in uro lahko spremeniš tukaj; nato shrani in še enkrat zaženi funkcijo nastavi. */
const PREJEMNIKI = ${JSON.stringify(o.p)};
const DAN = "SATURDAY", URA = 8, PAS = "Europe/Ljubljana";
const HUB = ${JSON.stringify(o.hub)};
const KLJUC = ${JSON.stringify(o.k)}; // ne deli ga z nikomer

// 1. korak: zaženi enkrat. Nastavi tedenski urnik in pošlje potrditev.
function nastavi() {
  ScriptApp.getProjectTriggers().forEach((t) => { if (t.getHandlerFunction() === "poslji") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("poslji").timeBased().onWeekDay(ScriptApp.WeekDay[DAN]).atHour(URA).inTimezone(PAS).create();
  MailApp.sendEmail({ to: PREJEMNIKI, name: "TheLoftly", subject: "Opomnik za vzdrževanje je nastavljen", body: "Urnik je nastavljen. Dokončaj še povezavo v HUB-u: " + HUB });
}

// urnik: če ta teden ni ničesar, sporočila ni
function poslji() { const L = naVrsti(); if (L.length) sporocilo(L, false); }

// HUB pošlje seznam ob vsaki spremembi
function doPost(e) {
  let d; try { d = JSON.parse(e.postData.contents); } catch (x) { return odgovor({ ok: false, napaka: "podatki" }); }
  if (!d || d.k !== KLJUC) return odgovor({ ok: false, napaka: "kljuc" });
  const kljucavnica = LockService.getScriptLock(); kljucavnica.waitLock(10000);
  try {
    if (d.izklop) { shrani({ t: 0, opravila: [] }); return odgovor({ ok: true }); }
    if (Array.isArray(d.opravila) && (+d.t || 0) >= (+beri().t || 0)) shrani({ t: +d.t || 0, opravila: d.opravila.slice(0, 100) }); // starejši seznam z druge naprave ne prepiše novejšega
  } finally { kljucavnica.releaseLock(); }
  if (d.preizkus) sporocilo(naVrsti(), true);
  return odgovor({ ok: true, p: PREJEMNIKI });
}
function odgovor(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// seznam v shrambi skripte, po kosih (en zapis ima omejeno velikost)
function shrani(o) {
  const P = PropertiesService.getScriptProperties(), s = JSON.stringify(o), k = {}; let n = 0;
  for (let i = 0; i < s.length; i += 2500) k["s" + n++] = s.slice(i, i + 2500);
  k.n = String(n); P.setProperties(k, true);
}
function beri() {
  const k = PropertiesService.getScriptProperties().getProperties(); let s = "";
  for (let i = 0; i < +(k.n || 0); i++) s += k["s" + i];
  try { return JSON.parse(s); } catch (x) { return { t: 0, opravila: [] }; }
}

function danes() { return Utilities.formatDate(new Date(), PAS, "yyyy-MM-dd"); }
function dni(a, b) { const u = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)); return Math.round((u(b) - u(a)) / 864e5); }
function vSezoni(d, od, kon) { const m = +d.slice(5, 7); return !(od && kon) || (od <= kon ? m >= od && m <= kon : m >= od || m <= kon); }
function naVrsti() {
  const D = danes();
  return beri().opravila.filter((x) => /^\\d{4}-\\d{2}-\\d{2}$/.test(x.rok || "") && dni(D, x.rok) <= 7 && (x.rok >= D || vSezoni(D, +x.od, +x.do))).sort((a, b) => (a.rok < b.rok ? -1 : 1));
}

function sporocilo(L, preizkus) {
  const D = danes(), ob = (n, o) => o[n % 100 === 1 ? 0 : n % 100 === 2 ? 1 : n % 100 === 3 || n % 100 === 4 ? 2 : 3], esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const kdaj = (x) => { const n = dni(D, x.rok); return n < 0 ? "zamuja " + -n + " " + ob(-n, ["dan", "dneva", "dni", "dni"]) : n === 0 ? "danes" : +x.rok.slice(8) + ". " + +x.rok.slice(5, 7) + "."; };
  const nasl = L.length ? "Vzdrževanje: " + L.length + " " + ob(L.length, ["opravilo", "opravili", "opravila", "opravil"]) + " ta teden" : "Vzdrževanje: ta teden ni opravil", siva = "#6b625b", crta = "border-bottom:1px solid #e7e0d9";
  const html = '<div style="max-width:560px;font:15px/1.5 -apple-system,Helvetica,Arial,sans-serif;color:#1b1714"><div style="font-size:19px;font-weight:700">' + nasl + "</div>" +
    (preizkus ? '<div style="font-size:13px;color:' + siva + '">Preizkusno sporočilo. Redna pridejo ob sobotah zjutraj, kadar je kaj na vrsti.</div>' : "") +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border-top:1px solid #e7e0d9">' +
    L.map((x) => '<tr><td style="padding:12px 0;' + crta + '"><b>' + esc(x.n) + "</b>" + (x.o ? '<div style="font-size:13.5px;color:' + siva + '">' + esc(x.o) + "</div>" : "") + '</td><td align="right" valign="top" style="padding:12px 0 12px 16px;white-space:nowrap;color:' + siva + ";" + crta + '">' + kdaj(x) + "</td></tr>").join("") +
    '</table><p style="margin:18px 0"><a href="' + esc(HUB) + '" style="display:inline-block;padding:11px 20px;border-radius:99px;background:#b8400f;color:#ffffff;font-weight:600;text-decoration:none">Odpri in označi opravljeno</a></p></div>';
  MailApp.sendEmail({ to: PREJEMNIKI, name: "TheLoftly", subject: (preizkus ? "Preizkus. " : "") + nasl, htmlBody: html, body: nasl + "\\n\\n" + L.map((x) => "- " + x.n + " (" + kdaj(x) + ")" + (x.o ? ": " + x.o : "")).join("\\n") + "\\n\\n" + HUB });
}
`;
  }
  const naslovi = (t) => String(t || "").split(/[\s,;]+/).filter(Boolean);
  const naslovOk = (n) => /^[^\s@,;<>"']+@[^\s@,;<>"']+\.[^\s@,;<>"']{2,}$/.test(n);
  // samo naslov Googlove spletne aplikacije: seznam opravil ne sme nikamor drugam
  const urlOk = (u) => /^https:\/\/script\.google\.com\/(a\/macros\/[A-Za-z0-9.-]+|macros)\/s\/[A-Za-z0-9_-]{20,200}\/exec$/.test(String(u || ""));
  // Google odgovori s preusmeritvijo; text/plain ne sproži predhodnega preverjanja, ki ga Apps Script ne podpira.
  // Napaka "mreza": ni povezave ali pa skripta ni dostopna vsem (Google takrat pokaže prijavo, ki je brskalnik ne sme prebrati).
  async function poslji(url, podatki) {
    if (!urlOk(url)) return { ok: false, napaka: "url" };
    const z = { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(podatki), credentials: "omit", redirect: "follow" };
    try { const r = await root.fetch(url, z); const t = await r.text(); try { return JSON.parse(t); } catch (e) { return { ok: false, napaka: "odgovor" }; } }
    catch (e) { return { ok: false, napaka: "mreza" }; }
  }
  const api = { skripta, naslovi, naslovOk, urlOk, poslji };
  if (typeof module !== "undefined") module.exports = api;
  root.HubOpomnik = api;
})(typeof window !== "undefined" ? window : globalThis);
