/* TheLoftly: branje računa s kamere. Vse teče v brskalniku, slika ne zapusti naprave.
   1) priprava slike: izravnava senc, okrepitev bledega tiska, poravnava nagiba, izrez besedila v stalni velikosti
   2) branje besedila (Tesseract.js, slovenščina); z jsdelivr.net se naložita samo bralnik in jezikovni model
   3) izbira zneska in trgovca: Calc.racunIzOcr (calc.js) */
(function (root) {
  "use strict";
  const CDN = "https://cdn.jsdelivr.net/npm/", TESS = CDN + "tesseract.js@7.0.0/dist/";
  const POTI = { workerPath: TESS + "worker.min.js", corePath: CDN + "tesseract.js-core@7.0.0", langPath: CDN + "@tesseract.js-data/slv/4.0.0_best_int" };
  const NAJVEC = 3000, SIRINA = 1250, SIRINA2 = 920; // najdaljša stranica vhodne slike; širina izrezanega besedila za prvo in drugo branje

  /* ---------- priprava slike (čiste funkcije nad polji sivin) ---------- */
  // sence: ozadje papirja ocenimo po celicah (svetel percentil), vsako piko delimo z ozadjem, nato okrepimo črnilo
  function izravnaj(g, w, h) {
    const c = Math.max(12, Math.round(Math.max(w, h) / 110)), gw = Math.ceil(w / c), gh = Math.ceil(h / c), oz = new Float32Array(gw * gh), hist = new Uint32Array(256);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      hist.fill(0); let n = 0;
      const x1 = Math.min(w, (i + 1) * c), y1 = Math.min(h, (j + 1) * c);
      for (let y = j * c; y < y1; y += 2) for (let x = i * c; x < x1; x += 2) { hist[g[y * w + x]]++; n++; }
      let k = 0, v = 255; const meja = n * 0.2; while (v > 0 && (k += hist[v]) < meja) v--;
      oz[j * gw + i] = v;
    }
    // celica, ki jo skoraj v celoti pokrije krepka črka, dobi ozadje sosed
    const gl = new Float32Array(gw * gh), s = [];
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { s.length = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < gw && y < gh) s.push(oz[y * gw + x]); }
      s.sort((a, b) => a - b); gl[j * gw + i] = Math.max(oz[j * gw + i], s[Math.floor(s.length * 0.6)], 1); }
    const out = new Uint8Array(w * h), H = new Uint32Array(256);
    for (let y = 0; y < h; y++) {
      const fy = Math.min(gh - 1, Math.max(0, (y + 0.5) / c - 0.5)), j0 = Math.floor(fy), j1 = Math.min(gh - 1, j0 + 1), ty = fy - j0;
      for (let x = 0; x < w; x++) {
        const fx = Math.min(gw - 1, Math.max(0, (x + 0.5) / c - 0.5)), i0 = Math.floor(fx), i1 = Math.min(gw - 1, i0 + 1), tx = fx - i0;
        const b = (gl[j0 * gw + i0] * (1 - tx) + gl[j0 * gw + i1] * tx) * (1 - ty) + (gl[j1 * gw + i0] * (1 - tx) + gl[j1 * gw + i1] * tx) * ty;
        const v = Math.min(255, (g[y * w + x] * 250) / b) | 0; out[y * w + x] = v; H[v]++;
      }
    }
    // črnilo: temna četrtina pik, ki so jasno temnejše od papirja (bled tisk se tako raztegne do črne)
    let n = 0; for (let v = 0; v < 200; v++) n += H[v];
    let lo = 0, k = 0; while (lo < 170 && (k += H[lo]) < n * 0.25) lo++;
    const hi = 226, m = new Uint8Array(256); for (let v = 0; v < 256; v++) m[v] = Math.max(0, Math.min(255, Math.round(((v - lo) / (hi - lo)) * 255)));
    for (let i = 0; i < out.length; i++) out[i] = m[out[i]];
    return out;
  }
  // pike črnila v pomanjšani sliki, brez celic, ki niso podobne besedilu (robovi mize, velike temne ploskve)
  function pikeCrnila(g, w, h) {
    const f = Math.max(1, Math.round(Math.max(w, h) / 1000)), W = Math.floor(w / f), H = Math.floor(h / f), X = [], Y = [], c = 20, gw = Math.ceil(W / c), gh = Math.ceil(H / c), st = new Uint16Array(gw * gh), P = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let b = 0; b < f; b++) for (let a = 0; a < f; a++) s += g[(y * f + b) * w + x * f + a];
      if (s < 150 * f * f) { P.push(x, y); st[((y / c) | 0) * gw + ((x / c) | 0)]++; } }
    for (let i = 0; i < P.length; i += 2) { const n = st[((P[i + 1] / c) | 0) * gw + ((P[i] / c) | 0)]; if (n >= 8 && n <= c * c * 0.62) { X.push(P[i] * f); Y.push(P[i + 1] * f); } }
    return { X, Y };
  }
  // ostrina vrstic pri kotu (radiani): vodoravna projekcija ima pri pravem kotu izrazite vrhove
  function ostrina(P, izb, t, korak) {
    let mn = Infinity, mx = -Infinity; const n = izb.length, v = new Float32Array(n);
    for (let i = 0; i < n; i++) { const k = izb[i], y = (P.Y[k] - P.X[k] * t) / korak; v[i] = y; if (y < mn) mn = y; if (y > mx) mx = y; }
    const p = new Float32Array(Math.ceil(mx - mn) + 2); for (let i = 0; i < n; i++) p[(v[i] - mn) | 0]++;
    let s = 0; for (let i = 1; i < p.length; i++) { const d = p[i] - p[i - 1]; s += d * d; } return s;
  }
  function najKot(P, izb, od, doK, korak) { // stopinje; najprej grobo, nato fino
    let naj = 0, ns = -1; const T = (a) => Math.tan((a * Math.PI) / 180);
    for (let a = od; a <= doK + 1e-9; a += 0.5) { const s = ostrina(P, izb, T(a), korak); if (s > ns) { ns = s; naj = a; } }
    for (const d of [0.25, 0.1]) { const c0 = naj; for (const a of [c0 - d, c0 + d]) { const s = ostrina(P, izb, T(a), korak); if (s > ns) { ns = s; naj = a; } } }
    return { a: naj, s: ns };
  }
  const redci = (n, najvec) => { const k = Math.max(1, Math.ceil(n / najvec)), r = []; for (let i = 0; i < n; i += k) r.push(i); return r; };
  // nagib celega računa in njegova sprememba od vrha do dna (slikano postrani): kot(y) = a + b·(y − sredina)
  function nagib(P, h) {
    if (P.X.length < 300) return { a: 0, b: 0, cy: h / 2 };
    const korak = Math.max(2, Math.round(h / 1000) * 2), vsi = redci(P.X.length, 45000), g = najKot(P, vsi, -15, 15, korak);
    const ys = vsi.map((i) => P.Y[i]).sort((a, b) => a - b), y0 = ys[Math.floor(ys.length * 0.02)], y1 = ys[Math.floor(ys.length * 0.98)], N = 5, T = [];
    for (let k = 0; k < N; k++) { const a = y0 + ((y1 - y0) * k) / N, b = y0 + ((y1 - y0) * (k + 1)) / N, izb = vsi.filter((i) => P.Y[i] >= a && P.Y[i] < b);
      if (izb.length < 250) continue; const r = najKot(P, izb, g.a - 5, g.a + 5, korak); T.push([(a + b) / 2, r.a]); }
    const cy = (y0 + y1) / 2; if (T.length < 3) return { a: g.a, b: 0, cy };
    // Theil-Sen: en napačno ocenjen pas ne pokvari premice
    const nk = []; T.forEach((p, i) => T.slice(i + 1).forEach((q) => nk.push((q[1] - p[1]) / (q[0] - p[0])))); const med = (x) => x.sort((a, b) => a - b)[x.length >> 1];
    let b = med(nk); b = Math.max(-6 / (y1 - y0), Math.min(6 / (y1 - y0), b)); // več kot 6° razlike ni verjetno
    return { a: med(T.map(([y, a]) => a - b * (y - cy))), b, cy };
  }
  // poravnana slika besedila: izrez v širini SIRINA; vrne sivine in preslikavo nazaj v vhodno sliko (za prikaz izreza)
  function poravnaj(g, w, h, sirina, prej) {
    const P = (prej && prej.P) || pikeCrnila(g, w, h), n = (prej && prej.nagib) || nagib(P, h), R = Math.PI / 180, cx = w / 2, cy = n.cy, co = Math.cos(n.a * R), si = Math.sin(n.a * R);
    // (u,v) v poravnanem sistemu -> (x,y) v vhodni sliki
    const nazaj = (u, v) => { const y1 = v + (u - cx) * Math.tan(n.b * (v - cy) * R) - cy, x1 = u - cx; return [cx + x1 * co - y1 * si, cy + x1 * si + y1 * co]; };
    const U = [], V = []; for (const i of redci(P.X.length, 60000)) { const dx = P.X[i] - cx, dy = P.Y[i] - cy, u = cx + dx * co + dy * si, v1 = cy - dx * si + dy * co; U.push(u); V.push(v1 - (u - cx) * Math.tan(n.b * (v1 - cy) * R)); }
    let x0 = 0, x1 = w, y0 = 0, y1 = h;
    if (U.length > 300) { const q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))]; U.sort((a, b) => a - b); V.sort((a, b) => a - b);
      const mx = (q(U, 0.995) - q(U, 0.005)) * 0.05 + 10, my = (q(V, 0.997) - q(V, 0.003)) * 0.02 + 10; x0 = q(U, 0.005) - mx; x1 = q(U, 0.995) + mx; y0 = q(V, 0.003) - my; y1 = q(V, 0.997) + my; }
    let k = (sirina || SIRINA) / Math.max(1, x1 - x0); k = Math.min(k, 2.5, 4200 / Math.max(1, y1 - y0));
    const W = Math.max(1, Math.round((x1 - x0) * k)), H = Math.max(1, Math.round((y1 - y0) * k)), out = new Uint8Array(W * H).fill(255);
    for (let Y = 0; Y < H; Y++) { const v = y0 + Y / k, t = Math.tan(n.b * (v - cy) * R);
      for (let X = 0; X < W; X++) { const u1 = x0 + X / k - cx, v1 = v + u1 * t - cy, x = cx + u1 * co - v1 * si, y = cy + u1 * si + v1 * co, i = x | 0, j = y | 0; if (x < 0 || y < 0 || i >= w - 1 || j >= h - 1) continue;
        const a = x - i, b = y - j, o = j * w + i; out[Y * W + X] = (g[o] * (1 - a) + g[o + 1] * a) * (1 - b) + (g[o + w] * (1 - a) + g[o + w + 1] * a) * b; } }
    return { g: out, w: W, h: H, P, nagib: n, nazaj: (X, Y) => nazaj(x0 + X / k, y0 + Y / k) };
  }

  /* ---------- brskalnik ---------- */
  const platno = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  async function nalozi(f) { // orientacijo iz fotoaparata upošteva brskalnik
    const url = URL.createObjectURL(f);
    try { const img = new Image(); img.src = url; await img.decode(); const k = Math.min(1, NAJVEC / Math.max(img.naturalWidth, img.naturalHeight)), c = platno(Math.max(1, Math.round(img.naturalWidth * k)), Math.max(1, Math.round(img.naturalHeight * k)));
      c.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(url); }
  }
  function sivine(c) { const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (d[i] * 77 + d[i + 1] * 151 + d[i + 2] * 28) >> 8; return g; }
  function vPlatno(p) { const c = platno(p.w, p.h), x = c.getContext("2d"), im = x.createImageData(p.w, p.h), d = im.data; for (let i = 0, j = 0; j < p.g.length; i += 4, j++) { d[i] = d[i + 1] = d[i + 2] = p.g[j]; d[i + 3] = 255; } x.putImageData(im, 0, 0); return c; }
  function pripravi(c) { const g = izravnaj(sivine(c), c.width, c.height), p = poravnaj(g, c.width, c.height); return { ...p, drugace: (sirina) => poravnaj(g, c.width, c.height, sirina, p) }; }
  // besede z mestom na sliki iz izpisa Tesseracta (bloki > odstavki > vrstice > besede)
  function besede(data) {
    const out = [];
    ((data && data.blocks) || []).forEach((b) => (b.paragraphs || []).forEach((p) => (p.lines || []).forEach((l) => (l.words || []).forEach((x) => { const t = String(x.text || "").trim(), q = x.bbox;
      if (t && q) out.push({ t, x0: q.x0, y0: q.y0, x1: q.x1, y1: q.y1, c: +x.confidence || 0 }); }))));
    return out;
  }
  let knjiznica = null;
  const nalozTess = () => root.Tesseract ? Promise.resolve() : (knjiznica = knjiznica || new Promise((ok, no) => { const s = document.createElement("script"); s.src = TESS + "tesseract.min.js"; s.onload = ok; s.onerror = () => { knjiznica = null; no(new Error("bralnik računov se ni naložil")); }; document.head.appendChild(s); }));
  const bralnik = (napredek, napaka) => root.Tesseract.createWorker("slv", 1, { ...POTI, errorHandler: (e) => { if (napaka) napaka(e); }, logger: (m) => { if (napredek && m && typeof m.progress === "number") napredek(m.status === "recognizing text" ? "berem" : "nalagam", m.progress); } });
  const napaka = (vrsta, e) => Object.assign(new Error((e && e.message) || String(e || vrsta)), { vrsta });
  let tekoce = null; // { w, ustavi }: branje, ki teče; preklici() ga konča tudi, če je bralnik obstal
  const preklici = () => { if (tekoce) tekoce.ustavi(napaka("preklic")); };
  // glavna funkcija: slika -> { znesek, zanesljivo, kandidati, opis, k, vrstic, izrez, slika }. Napaka ima vrsto: mreza, slika, cas, branje ali preklic.
  async function preberi(f, o) {
    o = o || {}; const np = o.napredek || (() => {}), t = { w: o.bralnik || null }; np("nalagam", 0);
    const stop = new Promise((_, no) => { t.ustavi = no; }), ura = setTimeout(() => t.ustavi(napaka("cas")), o.cas || 60000); tekoce = t;
    const delo = (async () => {
      const slika = nalozi(f).catch((e) => { throw napaka("slika", e); }), knj = nalozTess().catch((e) => { throw napaka("mreza", e); }), [c] = await Promise.all([slika, knj]);
      if (!t.w) { const w = await bralnik(np, (e) => t.ustavi(napaka(t.bere ? "branje" : "mreza", e))).catch((e) => { throw napaka("mreza", e); }); t.w = w; if (t.konec) throw napaka("preklic"); }
      t.bere = true; return zBralnikom(t.w, c, o).catch((e) => { throw e.vrsta ? e : napaka("branje", e); });
    })();
    delo.catch(() => {}).then(() => { if (t.konec && t.w && !o.bralnik) Promise.resolve().then(() => t.w.terminate()).catch(() => {}); }); // bralnik, ki se je naložil šele po preklicu
    try { return await Promise.race([delo, stop]); }
    finally { clearTimeout(ura); t.konec = true; if (tekoce === t) tekoce = null; if (t.w && !o.bralnik) Promise.resolve().then(() => t.w.terminate()).catch(() => {}); }
  }
  // slika, obrnjena za k četrtin kroga
  function obrni(c, k) { const q = k % 2 ? platno(c.height, c.width) : platno(c.width, c.height), x = q.getContext("2d", { willReadFrequently: true }); x.translate(q.width / 2, q.height / 2); x.rotate((k * Math.PI) / 2); x.drawImage(c, -c.width / 2, -c.height / 2); return q; }
  const dobrih = (B) => B.filter((b) => b.c >= 70 && /[A-Za-zČŠŽčšž]{3}/.test(b.t)).length;
  async function zBralnikom(w, c, o) {
    const beri = async (psm, slika) => { await w.setParameters({ tessedit_pageseg_mode: String(psm), user_defined_dpi: "300" }); return besede((await w.recognize(slika, {}, { text: false, blocks: true })).data); };
    const izberi = (B) => root.Calc.racunIzOcr(B, o.zgodovina, o.kategorije), np = o.napredek || (() => {});
    let p = pripravi(c), s = vPlatno(p), B = await beri(6, s), B2 = null, r = izberi(B), izP = p, kot = 0;
    // skoraj brez berljivih besed: telefon je bil morda držan plosko in je slika shranjena obrnjena
    if (!r.zanesljivo && dobrih(B) < 6) { np("obracam", 0); let naj = dobrih(B);
      for (const k of [1, 3, 2]) { const c2 = obrni(c, k), p2 = pripravi(c2), s2 = vPlatno(p2), Bk = await beri(6, s2), d = dobrih(Bk); if (d > naj + 2) { naj = d; kot = k; p = izP = p2; s = s2; B = Bk; } if (d >= 15) break; } // na glavo obrnjeno besedilo da kakšno navidezno besedo, zato odloči največ berljivih
      if (kot) { c = obrni(c, kot); r = izberi(B); } }
    if (!r.trdno) { np("preverjam", 0); const p2 = p.drugace(SIRINA2); B2 = await beri(4, vPlatno(p2)); r = root.Calc.zdruziBranji(r, izberi(B2)); if (!r.izA) izP = p2; }
    return { ...r, besed: Math.max(B.length, B2 ? B2.length : 0), izrez: r.mesto ? izrez(c, izP, r.mesto) : null, slika: r.mesto ? null : pomanjsana(c), _p: o.razhrosci ? { p, s, B, B2, kot } : undefined };
  }
  function pomanjsana(c) { const k = Math.min(1, 700 / Math.max(c.width, c.height)), q = platno(Math.round(c.width * k), Math.round(c.height * k)); q.getContext("2d").drawImage(c, 0, 0, q.width, q.height); return q.toDataURL("image/jpeg", 0.8); }
  // kos izvirne fotografije z izbranim zneskom (za preverjanje na pogled); ostane v pomnilniku, ne shrani se nikamor
  function izrez(c, p, m) {
    const v = (m.y1 - m.y0) * 1.1, T = [[0, m.y0 - v], [p.w, m.y0 - v], [0, m.y1 + v], [p.w, m.y1 + v]].map(([x, y]) => p.nazaj(x, y)), xs = T.map((t) => t[0]), ys = T.map((t) => t[1]);
    const x0 = Math.max(0, Math.min(...xs)), y0 = Math.max(0, Math.min(...ys)), w = Math.min(c.width, Math.max(...xs)) - x0, h = Math.min(c.height, Math.max(...ys)) - y0; if (w < 10 || h < 5) return null;
    const k = Math.min(1, 900 / w), q = platno(Math.round(w * k), Math.round(h * k)); q.getContext("2d").drawImage(c, x0, y0, w, h, 0, 0, q.width, q.height); return q.toDataURL("image/jpeg", 0.8);
  }
  const api = { preberi, preklici, pripravi, izravnaj, poravnaj, nagib, pikeCrnila, besede, bralnik, nalozTess, vPlatno };
  if (typeof module !== "undefined") module.exports = api;
  root.HubRacun = api;
})(typeof window !== "undefined" ? window : globalThis);
