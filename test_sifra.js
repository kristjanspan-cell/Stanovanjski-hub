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

  console.log(napak ? `${napak} napak` : "Vsi testi šifriranja so uspeli.");
  process.exit(napak ? 1 : 0);
})();
