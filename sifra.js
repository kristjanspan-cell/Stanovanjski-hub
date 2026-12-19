/* TheLoftly (prej Stanovanjski HUB): šifriranje v brskalniku (AES-GCM, WebCrypto, brez knjižnic).
   Številke gredo v Firebase samo šifrirane. Ključa skrbnik strani nima, zato številk ne vidi.
   - Obnovitvena koda (24 znakov, 120 bitov naključja): iz nje nastane osebni ključ (HKDF-SHA256).
     Z njim so šifrirani stanje na računih in ključi HUB-ov, v katerih je uporabnik.
   - Ključ HUB-a (32 naključnih bajtov): z njim so šifrirane številke HUB-a. Člani ga dobijo v povezavi
     za povabilo za znakom #, ki ga brskalnik ne pošlje nobenemu strežniku.
   Šifrirana vrednost: "e1." + base64url(iv 12 bajtov | šifrirano z oznako). */
(function (root) {
  "use strict";
  const cr = (root.crypto && root.crypto.subtle) ? root.crypto : (typeof require === "function" ? require("crypto").webcrypto : null);
  const ABC = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32: brez I, L, O, U
  const PRE = "e1.";
  const enc = new TextEncoder(), dec = new TextDecoder();

  function b64u(bytes) {
    let s = ""; const b = new Uint8Array(bytes);
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function izB64u(s) {
    if (typeof s !== "string" || !/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("slab zapis");
    const t = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    const o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i);
    return o;
  }
  const nakljucno = (n) => cr.getRandomValues(new Uint8Array(n));

  // obnovitvena koda: 15 bajtov = 24 znakov, prikazano v skupinah po 4 (ABCD-EFGH-...)
  function novaKoda() {
    const b = nakljucno(15); let bits = 0, v = 0, s = "";
    for (const x of b) { v = (v << 8) | x; bits += 8; while (bits >= 5) { s += ABC[(v >>> (bits - 5)) & 31]; bits -= 5; } v &= 0xff; }
    return lepaKoda(s);
  }
  // vpisana koda: velike črke, brez presledkov in vezajev; O = 0, I in L = 1 (pogoste zamenjave pri prepisovanju)
  function normaliziraj(k) {
    const s = String(k || "").toUpperCase().replace(/[\s\-_.]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
    return /^[0-9A-HJKMNP-TV-Z]{24}$/.test(s) ? s : "";
  }
  const lepaKoda = (k) => { const s = normaliziraj(k); return s ? s.match(/.{4}/g).join("-") : ""; };

  async function kljucIzKode(koda) {
    const s = normaliziraj(koda); if (!s) throw new Error("koda ni veljavna");
    const osnova = await cr.subtle.importKey("raw", enc.encode(s), "HKDF", false, ["deriveKey"]);
    return cr.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: enc.encode("stanovanjski-hub"), info: enc.encode("osebni-kljuc-v1") },
      osnova, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  const novKljucHuba = () => b64u(nakljucno(32));
  const jeKljucHuba = (s) => typeof s === "string" && /^[A-Za-z0-9_-]{43}$/.test(s);
  function kljucHuba(s) {
    if (!jeKljucHuba(s)) return Promise.reject(new Error("ključ HUB-a ni veljaven"));
    return cr.subtle.importKey("raw", izB64u(s), { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  }

  const jeSifrirano = (s) => typeof s === "string" && s.startsWith(PRE);
  async function sifriraj(kljuc, besedilo) {
    const iv = nakljucno(12), c = new Uint8Array(await cr.subtle.encrypt({ name: "AES-GCM", iv }, kljuc, enc.encode(String(besedilo))));
    const o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12);
    return PRE + b64u(o);
  }
  // napačen ključ ali pokvarjen zapis vrže napako (nikoli ne vrne praznega)
  async function odsifriraj(kljuc, s) {
    if (!jeSifrirano(s)) throw new Error("ni šifrirano");
    const b = izB64u(s.slice(PRE.length)); if (b.length < 28) throw new Error("prekratko");
    return dec.decode(await cr.subtle.decrypt({ name: "AES-GCM", iv: b.subarray(0, 12) }, kljuc, b.subarray(12)));
  }

  // preverjanje kode: v profilu je šifrirano to besedilo; če se odšifrira, je koda prava
  const PREVERI = "stanovanjski-hub-v1";
  const preveritev = (kljuc) => sifriraj(kljuc, PREVERI);
  const kodaPrava = (kljuc, kc) => odsifriraj(kljuc, kc).then((t) => t === PREVERI, () => false);

  const api = { novaKoda, normaliziraj, lepaKoda, kljucIzKode, novKljucHuba, jeKljucHuba, kljucHuba, jeSifrirano, sifriraj, odsifriraj, preveritev, kodaPrava };
  if (typeof module === "object" && module.exports) module.exports = api; else root.HubSifra = api;
})(typeof window !== "undefined" ? window : globalThis);
