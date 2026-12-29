// Testi šifriranja (sifra.js). Zagon: node test_sifra.js
const S = require("./sifra.js");
let napak = 0;
const ok = (pogoj, opis) => { if (!pogoj) { napak++; console.log("NAPAKA:", opis); } };
const vrze = async (p) => { try { await p; return false; } catch (e) { return true; } };

(async () => {
  // obnovitvena koda
  const k = S.novaKoda();
  ok(/^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){5}$/.test(k), "oblika kode: 6 skupin po 4 znake");
  ok(S.novaKoda() !== k, "vsaka koda je druga");
  ok(S.normaliziraj(k.toLowerCase().replace(/-/g, " ")) === k.replace(/-/g, ""), "male črke in presledki");
  ok(S.normaliziraj("O1IL-0000-0000-0000-0000-0000") === "011100000000000000000000", "O = 0, I in L = 1");
  ok(S.normaliziraj("ABCD-EFGH") === "" && S.normaliziraj("") === "" && S.normaliziraj(null) === "", "prekratka ali prazna koda ni veljavna");
  ok(S.normaliziraj("ABCU-0000-0000-0000-0000-0000") === "", "črke U ni v kodi");
  ok(S.lepaKoda(k.replace(/-/g, "")) === k, "lepa oblika");

  // osebni ključ iz kode: ista koda = isti ključ, druga koda = drug ključ
  const kU = await S.kljucIzKode(k), kU2 = await S.kljucIzKode(k.toLowerCase()), kDrug = await S.kljucIzKode(S.novaKoda());
  const kc = await S.preveritev(kU);
  ok(await S.kodaPrava(kU2, kc), "ista koda (male črke) odpre preveritev");
  ok(!(await S.kodaPrava(kDrug, kc)), "druga koda ne odpre");
  ok(await vrze(S.kljucIzKode("napačna")), "neveljavna koda vrže napako");

  // šifriranje in dešifriranje
  const besedilo = JSON.stringify({ znesek: 200000, ime: "Plačnik 1 – čšž €" });
  const c1 = await S.sifriraj(kU, besedilo), c2 = await S.sifriraj(kU, besedilo);
  ok(S.jeSifrirano(c1) && c1 !== c2, "šifrirano, vsakič drugače (naključni iv)");
  ok(!c1.includes("200000") && !c1.includes("Plačnik"), "v šifriranem ni besedila");
  ok((await S.odsifriraj(kU2, c1)) === besedilo, "dešifrirano enako (šumniki, €)");
  ok(await vrze(S.odsifriraj(kDrug, c1)), "napačen ključ vrže napako, ne vrne praznega");
  ok(await vrze(S.odsifriraj(kU, c1.slice(0, -2) + (c1.endsWith("A") ? "B" : "A") + "A")), "spremenjen zapis vrže napako");
  ok(await vrze(S.odsifriraj(kU, besedilo)), "nešifrirano besedilo vrže napako");
  ok(await vrze(S.odsifriraj(kU, "e1.!!")), "pokvarjen zapis vrže napako");
  ok((await S.odsifriraj(kU, await S.sifriraj(kU, ""))) === "", "prazno besedilo");
  const velik = "x".repeat(300000);
  ok((await S.odsifriraj(kU, await S.sifriraj(kU, velik))) === velik, "velik zapis");

  // ključ HUB-a: v povezavi (43 znakov base64url), zavit z osebnim ključem
  const raw = S.novKljucHuba();
  ok(S.jeKljucHuba(raw) && raw.length === 43 && S.novKljucHuba() !== raw, "ključ HUB-a: 43 znakov, vsakič drug");
  ok(!S.jeKljucHuba("abc") && !S.jeKljucHuba(raw + "=") && !S.jeKljucHuba(null), "neveljaven ključ HUB-a");
  const kS = await S.kljucHuba(raw), zavit = await S.sifriraj(kU, raw);
  ok((await S.odsifriraj(kU2, zavit)) === raw, "zavit ključ HUB-a se odvije z osebnim ključem");
  const polje = await S.sifriraj(kS, "[1,2,3]");
  ok((await S.odsifriraj(await S.kljucHuba(raw), polje)) === "[1,2,3]", "drug član z istim ključem iz povezave prebere");
  ok(await vrze(S.odsifriraj(await S.kljucHuba(S.novKljucHuba()), polje)), "drug HUB ne prebere");
  ok(await vrze(S.kljucHuba("x".repeat(42))), "prekratek ključ HUB-a vrže napako");

  // zamenjava obnovitvene kode: vse se prešifrira na novo kodo ali pa vrže napako
  const kod = async (p) => { try { await p; return ""; } catch (e) { return e.code || "brez kode"; } };
  const kN = await S.kljucIzKode(S.novaKoda()), raw2 = S.novKljucHuba(), stanje = JSON.stringify({ vnosi: [1, 2], ime: "čšž" });
  const p = { space: "s1", own: "s1", kc, ks: { s1: await S.sifriraj(kU, raw), s2: await S.sifriraj(kU, raw2) } }, z = { x: await S.sifriraj(kU, stanje) };
  const kopija = JSON.stringify([p, z]), n = await S.prezavij(kU, kN, p, z, ["s1"]);
  ok((await S.kodaPrava(kN, n.kc)) && !(await S.kodaPrava(kU, n.kc)), "velja nova koda, stara ne več");
  ok((await S.odsifriraj(kN, n.ks.s1)) === raw && (await S.odsifriraj(kN, n.ks.s2)) === raw2, "ključi HUB-ov so isti");
  ok((await vrze(S.odsifriraj(kU, n.ks.s1))) && (await vrze(S.odsifriraj(kU, n.x))), "stara koda ne odpre ničesar novega");
  ok((await S.odsifriraj(kN, n.x)) === stanje, "stanje na računih je isto");
  ok(JSON.stringify([p, z]) === kopija, "vhodni zapisi se ne spremenijo");
  ok((await S.prezavij(kU, kN, p, null, [])).x === null, "brez zasebnega zapisa se ta ne ustvari");
  ok((await S.odsifriraj(kN, (await S.prezavij(kU, kN, p, { j: stanje }, [])).x)) === stanje, "starejši nešifriran zapis se zašifrira");
  ok((await kod(S.prezavij(kDrug, kN, p, z, []))) === "druga-koda", "napačna dosedanja koda ne zamenja ničesar");
  ok((await kod(S.prezavij(kU, kN, null, z, []))) === "druga-koda", "brez profila ni zamenjave");
  ok((await kod(S.prezavij(kU, kN, p, { x: await S.sifriraj(kDrug, stanje) }, []))) === "zaklenjeno", "neberljivo stanje ustavi zamenjavo");
  const tuj = { ...p, ks: { ...p.ks, s2: await S.sifriraj(kDrug, raw2) } };
  ok((await kod(S.prezavij(kU, kN, tuj, z, ["s2"]))) === "zaklenjeno", "neberljiv ključ odprtega HUB-a ustavi zamenjavo");
  ok((await S.prezavij(kU, kN, tuj, z, ["s1"])).ks.s2 === tuj.ks.s2, "že prej neberljiv ključ drugega HUB-a ostane, kot je");

  console.log(napak ? `${napak} napak` : "Vsi testi šifriranja so uspeli.");
  process.exit(napak ? 1 : 0);
})();
