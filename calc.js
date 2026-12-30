/* Izracuni za TheLoftly (prej Stanovanjski HUB). Prenos formul iz Excel zvezkov (Stanovanje_in_kredit, stanje 4. 12. 2026).
   Ciste funkcije: brez DOM. Testi: node hub/test_calc.js */
(function (root) {
  "use strict";

  // PMT kot v Excelu: r = mesecna mera (decimalno), n = st. mesecev, pv = znesek. Vrne pozitiven obrok.
  function pmt(r, n, pv) {
    if (n <= 0) return 0;
    return r === 0 ? pv / n : pv * r / (1 - Math.pow(1 + r, -n));
  }
  function nper(r, pay, bal) {
    return r === 0 ? bal / pay : -Math.log(1 - bal * r / pay) / Math.log(1 + r);
  }
  // Excel RATE(n, -pay, pv): mesecna mera, pri kateri obrok pay odplaca pv v n mesecih.
  function rate(n, pay, pv) {
    if (pay * n <= pv) return null;
    let lo = 0, hi = 1;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (pmt(mid, n, pv) > pay) hi = mid; else lo = mid;
    }
    return (lo + hi) / 2;
  }

  /* ---------------- 1. Kalkulator kredita (Kalkulator_kredit_stanovanje.xlsx) ---------------- */
  function kredit(v) {
    const ok = v.cena > 0 && v.polog >= 0 && v.polog <= 1;
    const polog = ok ? v.cena * v.polog : 0;
    const loan = ok ? v.cena - polog : 0;
    const z = (x) => +x || 0;
    const offers = v.ponudbe.map((p) => {
      const valid = p.ime && p.om >= 0 && p.doba >= 5 && p.doba <= 35 && Number.isInteger(p.doba) && ok;
      const obrok = valid ? pmt(p.om / 100 / 12, p.doba * 12, loan) : null;
      const mes = valid ? obrok + z(p.vodenje) + z(p.paket) : null;     // kar gre banki vsak mesec
      const enkratno = z(p.cenitev) + z(p.odobritev);
      return { ime: p.ime, om: p.om, doba: p.doba, obrok, vodenje: z(p.vodenje), paket: z(p.paket), cenitev: z(p.cenitev),
        odobritev: z(p.odobritev), cenitevManjka: p.cenitev == null || p.cenitev === "", mes, enkratno,
        obresti: valid ? obrok * p.doba * 12 - loan : null,
        stroski: valid ? (z(p.vodenje) + z(p.paket)) * p.doba * 12 + enkratno : null,
        vrnes: valid ? mes * p.doba * 12 + enkratno : null };
    });
    const sel = offers[v.izbrana] && offers[v.izbrana].obrok != null ? offers[v.izbrana] : null;
    const ostali = v.stroski.reduce((s, c) => s + z(c.znesek), 0);
    // kreditna sposobnost: povprecje 13 placilnih list (neto + malica + prevoz + regres enkrat v 13 mesecih)
    const MIN_OD = 845, OTROK = 299.38, ODRASEL = 507.43;
    const placniki = (v.placniki || []).map((x) => ({ ime: x.ime, povp: z(x.neto) + z(x.malica) + z(x.prevoz) + z(x.regres) / 13 }));
    const prihodek = placniki.length ? placniki.reduce((s, x) => s + x.povp, 0) : z(v.prihodek);
    const k = placniki.filter((x) => x.povp > 0).length || (prihodek > 0 ? 1 : 0);
    const vzdrz = z(v.otroci) * OTROK + z(v.odrasli) * ODRASEL;
    const polovica = prihodek / 2, ostaneMin = prihodek - MIN_OD * k - vzdrz;
    const maxBreme = Math.max(0, Math.min(polovica, ostaneMin) - z(v.obstojeci));
    const ocena = z(v.ocena) || v.cena;
    const res = { polog, loan, offers, sel, ostali, prihodek, k, vzdrz, polovica, ostaneMin, maxBreme, placniki,
      omejitev: polovica <= ostaneMin ? "polovica" : "minimum",
      ltvMax: 0.8 * ocena, ltvOk: loan <= 0.8 * ocena + 0.5, pologOk: v.polog >= 0.2 - 1e-9, ocena };
    if (!sel) return res;
    const r = sel.om / 100, n = sel.doba;
    res.obrok = sel.obrok;
    res.mes = sel.mes;
    res.obresti = sel.obresti;
    res.vrnes = sel.vrnes;
    res.gotovina = polog + sel.enkratno + z(v.notar);
    res.breme = sel.obrok + sel.vodenje;           // vodenje se vracuna v obrok
    res.sposoben = prihodek > 0 ? res.breme <= maxBreme + 0.005 : null;
    res.maxKredit = maxBreme > sel.vodenje ? (maxBreme - sel.vodenje) / pmt(r / 12, n * 12, 1) : 0;
    res.skupaj = sel.mes + ostali;
    res.ostane = prihodek > 0 ? prihodek - res.skupaj : null;
    res.delez = prihodek > 0 ? res.breme / prihodek : null;
    // kaj ce (koraki kot v Excelu: 0,5 o.t., 5 let, 10.000 EUR)
    res.omGor = pmt((r + 0.005) / 12, n * 12, loan) - sel.obrok;
    if (n - 5 >= 2) {
      res.krajsaObrok = pmt(r / 12, (n - 5) * 12, loan);
      res.krajsaObresti = res.krajsaObrok * (n - 5) * 12 - loan;
    }
    res.na10k = pmt(r / 12, n * 12, 10000);
    // mreza: obrestna mera x doba
    res.mreza = {
      dobe: [-2, -1, 0, 1, 2].map((k) => n + 5 * k).map((d) => (d >= 5 && d <= 35 ? d : null)),
      mere: [-2, -1, 0, 1, 2].map((k) => r + 0.005 * k).map((x) => (x < -1e-7 ? null : Math.max(0, x))),
    };
    res.mreza.obroki = res.mreza.mere.map((m) => res.mreza.dobe.map((d) => (m == null || d == null ? null : pmt(m / 12, d * 12, loan))));
    // po letih: kumulativno glavnica in obresti
    let bal = loan; const leta = []; let cg = 0, co = 0;
    for (let y = 1; y <= n; y++) {
      let oy = 0, gy = 0;
      for (let m = 0; m < 12; m++) { const i = bal * r / 12; oy += i; gy += sel.obrok - i; bal -= sel.obrok - i; }
      cg += gy; co += oy; leta.push({ leto: y, glavnica: cg, obresti: co, dolg: Math.max(0, bal), oy, gy });
    }
    res.leta = leta;
    res.delezObresti1 = leta[0].oy / (12 * sel.obrok);
    res.delezObrestiZadnje = leta[n - 1].oy / (12 * sel.obrok);
    res.sredina = Math.floor(n / 2);
    res.dolgSredina = leta[res.sredina - 1] ? leta[res.sredina - 1].dolg : 0;
    return res;
  }

  /* ---------------- 2. Primerjava ponudb bank (primerjava_kreditov.xlsx, list Pregled) ---------------- */
  function ratePath(o, m, shift) {
    if (m <= o.fiksnoM) return o.fiksna / 100;
    return Math.max(o.euribor + (shift || 0), 0) / 100 + o.pribitek / 100;
  }
  function mesecniStroski(o) { return o.vodenje + o.paket * o.paketov; }
  // Brez izrednih odplacil (list A_): anuiteta ob 1. mesecu in ob spremembi OM na preostalo dobo.
  function nacrt(o, loan, shift) {
    const rows = []; let bal = loan, pay = 0, prev = null;
    for (let m = 1; m <= o.dobaM; m++) {
      const r = ratePath(o, m, shift);
      if (m === 1 || r !== prev) pay = pmt(r / 12, o.dobaM - m + 1, bal);
      const i = bal * r / 12, pr = pay - i;
      const fee = mesecniStroski(o) + (m <= o.premijaM ? o.premija : 0);
      rows.push({ m, r, open: bal, pay, int: i, fee });
      bal -= pr; prev = r;
    }
    return rows;
  }
  // Z izrednimi odplacili (list P_): polovica letnega zneska vsakih 6 mesecev, obrok ostane, doba se skrajsa.
  function nacrtIzredno(o, loan, letno) {
    let bal = loan, pay = 0, prev = null, months = 0, int = 0, fees = 0, pfee = 0;
    for (let m = 1; m <= o.dobaM; m++) {
      if (bal <= 0.005) break;
      const r = ratePath(o, m, 0);
      if (m === 1) pay = pmt(r / 12, o.dobaM, bal);
      else if (r !== prev) pay = pmt(r / 12, Math.min(o.dobaM - m + 1, Math.ceil(nper(prev / 12, pay, bal) - 1e-9)), bal);
      const i = bal * r / 12, p = Math.min(pay, bal + i), pr = p - i;
      const ex = m % 6 === 0 ? Math.max(0, Math.min(letno / 2, bal - pr)) : 0;
      months++; int += i;
      fees += mesecniStroski(o) + (m <= o.premijaM ? o.premija : 0);
      if (m <= o.fiksnoM) pfee += o.predcasno / 100 * ex;
      bal = bal - pr - ex; prev = r;
    }
    return { months, int, fees: fees + pfee, pfee };
  }
  const NUM = ["fiksna", "fiksnoM", "dobaM", "euribor", "pribitek", "odobritev", "cenitev", "vodenje", "paket", "paketov", "premija", "premijaM", "predcasno"];
  function opisPonudbe(o) {
    const fx = (x) => String(+(+x).toFixed(3)).replace(".", ",");
    if (o.fiksnoM >= o.dobaM) return `fiksna ${fx(o.fiksna)} % vso dobo`;
    if (o.fiksnoM > 0) return `${fx(o.fiksna)} % fiksno ${fx(o.fiksnoM / 12)} let, nato EURIBOR + ${fx(o.pribitek)} %`;
    return `spremenljiva: EURIBOR + ${fx(o.pribitek)} %`;
  }
  function ponudbe(v) {
    const out = v.ponudbe.map((raw) => {
      const o = { ...raw }; NUM.forEach((k) => { o[k] = +o[k] || 0; }); o.dobaM = Math.round(o.dobaM); o.fiksnoM = Math.round(o.fiksnoM);
      const okRate = o.fiksnoM >= o.dobaM ? raw.fiksna != null && raw.fiksna !== "" : raw.pribitek != null && raw.pribitek !== "";
      if (!(o.dobaM >= 12 && o.dobaM <= 480 && okRate && v.kredit > 0)) return { ime: raw.ime, invalid: true };
      const once = o.odobritev + o.cenitev;
      const rows = nacrt(o, v.kredit, 0);
      const int = rows.reduce((s, x) => s + x.int, 0);
      const fees = rows.reduce((s, x) => s + x.fee, 0);
      const r = {
        ime: o.ime, opis: opisPonudbe(o),
        gotovina: v.cena - v.kredit + once + v.notar, banka: once,
        m1: rows[0].pay + rows[0].fee, obrok1: rows[0].pay, stroski1: rows[0].fee,
        obresti: int, stroski: fees + once, preplacilo: int + fees + once,
      };
      const after = o.fiksnoM > 0 && o.fiksnoM < o.dobaM ? rows[o.fiksnoM] : null;
      r.fiksnaVsa = !after;
      r.vrsta = o.fiksnoM >= o.dobaM ? "fiksna" : o.fiksnoM > 0 ? "kombinirana" : "spremenljiva";
      r.mPo = after ? after.pay + after.fee : rows[Math.min(120, rows.length - 1)].pay + rows[Math.min(120, rows.length - 1)].fee;
      if (after) r.mPoPlus2 = pmt((Math.max(o.euribor + 2, 0) + o.pribitek) / 100 / 12, o.dobaM - o.fiksnoM, after.open) + after.fee;
      if (v.izredno > 0) {
        const x = nacrtIzredno(o, v.kredit, v.izredno);
        r.izr = { preplacilo: x.int + x.fees + once, leta: x.months / 12, months: x.months, pfee: x.pfee };
      }
      return r;
    });
    const ok = out.filter((x) => !x.invalid);
    const best = (k) => (ok.length ? Math.min(...ok.map(k)) : null);
    return { ponudbe: out, veljavne: ok, min: {
      gotovina: best((x) => x.gotovina), m1: best((x) => x.m1), mPo: best((x) => x.mPo),
      preplacilo: best((x) => x.preplacilo), izr: v.izredno > 0 ? best((x) => x.izr.preplacilo) : null } };
  }

  /* ---------------- 3. Produkti banke (Flat_Calculator.xlsx, list Produkti banke) ---------------- */
  // Skriti mesecni nacrt: stanje_t = max(0, stanje*(1+r) - obrok - [t mod 6 = 0] * X/2), 480 mesecev.
  function sched(ratePct, years, loan, X) {
    const n = years * 12, pay = pmt(ratePct / 1200, n, loan);
    let b = loan, cnt = 0, sum = 0;
    for (let t = 0; t < 480; t++) {
      if (b > 0.005) { cnt++; sum += b; }
      b = b <= 0.005 ? 0 : Math.max(0, b * (1 + ratePct / 1200) - pay - (((t + 1) % 6 === 0) ? X / 2 : 0));
    }
    return { months: cnt, interest: ratePct / 1200 * sum, pay };
  }
  function produkti(v) {
    const n = v.doba * 12, base = pmt(v.om / 1200, n, v.kredit), X = v.izredno || 0;
    const sb = X > 0 ? sched(v.om, v.doba, v.kredit, X) : null;
    const s01 = X > 0 ? sched(v.om - 0.1, v.doba, v.kredit, X) : null;
    const prag = X > 0 ? (sb.interest - s01.interest) / s01.months : base - pmt((v.om - 0.1) / 1200, n, v.kredit);
    const rows = v.produkti.map((p, idx) => ({ ...p, idx })).filter((p) => p.ime || p.cena || p.znizanje).map((p) => {
      if (!(p.znizanje > 0) && p.znizanje !== 0) return { ...p };
      let prihranek;
      if (X > 0) { const s = sched(v.om - p.znizanje, v.doba, v.kredit, X); prihranek = (sb.interest - s.interest) / s.months; }
      else prihranek = base - pmt((v.om - p.znizanje) / 1200, n, v.kredit);
      // ze = kar za tak produkt ze zdaj placujes drugje (npr. avtomobilsko zavarovanje): to ni dodaten strosek
      const dodatno = (+p.cena || 0) - Math.min(+p.ze || 0, +p.cena || 0);
      const neto = dodatno - prihranek;
      // vzamem: "auto" = samo ce se splaca, "da" = vedno (npr. obvezno zavarovanje), "ne" = nikoli
      const vz = p.vzamem === "da" || p.vzamem === "ne" ? p.vzamem : "auto";
      return { ...p, vzamem: vz, prihranek, dodatno, neto, da: neto < 0, izbran: vz === "da" || (vz === "auto" && neto < 0) };
    });
    const paket = (set) => { const cut = set.reduce((s, r) => s + (+r.znizanje || 0), 0), cena = set.reduce((s, r) => s + (+r.cena || 0), 0), dod = set.reduce((s, r) => s + r.dodatno, 0);
      const om = v.om - cut, obrok = pmt(om / 1200, n, v.kredit), mes = obrok + cena + v.drugi;
      return { om, obrok, cena, dodatno: dod, mesecno: mes, skupaj: mes * n + v.enkratni, razlika: obrok + dod - base }; };
    const izb = paket(rows.filter((r) => r.izbran)), opt = paket(rows.filter((r) => r.da)), brez = paket([]);
    const omKoncna = izb.om, obrokK = izb.obrok, cena = izb.cena, dodatno = izb.dodatno, mesecno = izb.mesecno, skupaj = izb.skupaj;
    const razlika = izb.razlika; // na mesec vs brez produktov (kar ze placujes drugje ni dodaten strosek)
    const res = { dodatno, base, korak01: base - pmt((v.om - 0.1) / 1200, n, v.kredit), prag, rows, omKoncna, obrokK, cenaDa: cena, mesecno, skupaj, razlika, opt, brez,
      prisiljeni: rows.some((r) => r.vzamem !== "auto") };
    if (X > 0) {
      const sf = sched(omKoncna, v.doba, v.kredit, X);
      res.izr = { months: sf.months, skupaj: v.kredit + sf.interest + (cena + v.drugi) * sf.months + v.enkratni };
      res.izr.prihranek = skupaj - res.izr.skupaj;
    }
    return res;
  }

  /* ---------------- 4. Prenova: kredit ali varcevanje (list Kredit ali lastna sredstva) ---------------- */
  function prenovaCore(L, rPct, years, S, retPct, I, c) {
    const n = years * 12, H = 180, iL = rPct / 1200, i = Math.pow(1 + retPct / 100, 1 / 12) - 1, vv = 1 / (1 + i);
    const a = (k) => (i === 0 ? k : (1 - Math.pow(vv, k)) / i);
    const P = pmt(iL, n, L), out = P + c, sok = S > 0, ok = sok && S >= out - 1e-6;
    const m = sok ? Math.ceil(L / S - 1e-9) : 0, left = sok ? m * S - L : 0;
    const an = a(n), am = a(m), aH = a(H), gH = Math.pow(1 + i, H);
    const Bc = S * am - left * Math.pow(vv, m), Ac = out * an + I;
    return { n, H, i, vv, a, P, out, sok, ok, m, left, an, am, aH, gH, Bc, Ac,
      D: (Bc - Ac) * gH,
      AF: ((S - out) * an + S * (aH - an) - I) * gH,
      BF: m > H ? 0 : (S * (aH - am) + left * Math.pow(vv, m)) * gH,
      Ain: H * S - out * n - I, Bin: H * S - L, Aren: out * n + I, cost: out * n + I - L };
  }
  function prenova(v) {
    const L = v.znesek, S = v.mesecno, I = v.zavarovanje, c = v.stroski;
    const k = prenovaCore(L, v.om, v.doba, S, v.donos, I, c);
    const res = { ...k };
    delete res.a;
    if (!k.sok) return res;
    // stanje v S&P 500 po mesecih (vplacila ob koncu meseca), za graf
    const potA = [-I], potB = [0]; let bA = -I, bB = 0;
    for (let t = 1; t <= k.H; t++) {
      bA = bA * (1 + k.i) + (t <= k.n ? S - k.out : S);
      bB = bB * (1 + k.i) + (t < k.m ? 0 : t === k.m ? k.m * S - L : S);
      potA.push(bA); potB.push(bB);
    }
    res.potA = potA; res.potB = potB;
    res.vlozA1 = S - k.out; // mesecno v S&P, dokler odplacujes kredit
    // meja OM
    const Pstar = (k.Bc - I) / k.an - c;
    if (Pstar * k.n <= L * (1 + 1e-12)) res.mejaOM = -1;
    else { const r = rate(k.n, Pstar, L); res.mejaOM = r == null ? -2 : r * 1200; }
    // meja mesecnega zneska: D(S) = 0, bisekcija med obrokom in max(L, obrok)
    const dS = (x) => { const mm = Math.ceil(L / x - 1e-9); return x * k.a(mm) - (mm * x - L) * Math.pow(k.vv, mm) - k.Ac; };
    let lo = k.out, hi = Math.max(L, k.out);
    if (dS(hi) < 0) res.mejaS = -1;
    else { for (let t = 0; t < 60; t++) { const mid = (lo + hi) / 2; if (dS(mid) >= 0) hi = mid; else lo = mid; } res.mejaS = (lo + hi) / 2; }
    // meja zneska kredita (stroski rastejo sorazmerno z zneskom)
    const kappa = k.Ac / L;
    if (k.vv <= kappa) res.mejaL = -1;
    else {
      const dL = (x) => { const mm = Math.ceil(x / S - 1e-9); return S * k.a(mm) - (mm * S - x) * Math.pow(k.vv, mm) - kappa * x; };
      let a = S, b = S * L / k.out;
      for (let t = 0; t < 60; t++) { const mid = (a + b) / 2; if (dL(mid) > 0) a = mid; else b = mid; }
      res.mejaL = (a + b) / 2;
    }
    return res;
  }

  /* ---------------- 5. Primerjava dveh stanovanj (list Calculator) ---------------- */
  function stanovanji(v) {
    const g = v.skupno;
    // provizija agencije je po stanovanju (vsaka agencija ima svojo); starejsi vnosi: agencija da/ne + skupna provizija
    const prov = (s) => (s.provizija != null && s.provizija !== "" ? +s.provizija || 0 : s.agencija ? +g.agencija || 0 : 0);
    const agFee = (s) => prov(s) / 100 * (1 + (+g.ddv || 0) / 100);
    const per = v.stanovanji.map((s) => {
      const polog = s.cena * (1 - g.ltv / 100);
      const davek = s.cena * s.davek / 100;
      const agencija = s.cena * agFee(s);
      const notar = s.cena * g.notar / 100 + g.banka;
      const gotovina = polog + davek + agencija + notar + s.prenova;
      const razlika = g.denar - gotovina;
      const loan = s.cena * g.ltv / 100 + (s.manjkajociVKredit ? Math.abs(razlika) : 0);
      const obrok = pmt(g.om / 100 / 12, g.doba * 12, loan);
      // povracilo stroskov prevoza od delodajalca: €/mes na km razdalje (iz tvoje placilne liste), odsteje se od prevoza
      const km = +s.km || 0, povracilo = km * (+g.povracilo || 0);
      const mesecno = obrok + s.stroski + s.prevoz - povracilo;
      const maxCena = Math.max(0, (g.denar - g.banka - s.prenova) / (1 - g.ltv / 100 + s.davek / 100 + agFee(s) + g.notar / 100));
      // manjkajoci denar (ce ga ne das v stanovanjski kredit): dodatni potrosniski kredit ali varcevanje
      const manjka = s.manjkajociVKredit ? 0 : Math.max(0, -razlika);
      const dOm = +g.dodatniOm || 0, dLet = Math.min(7, Math.max(1, Math.round(+g.dodatniDoba || 7)));
      const dObrok = manjka > 0 ? pmt(dOm / 1200, dLet * 12, manjka) : 0;
      const dObresti = manjka > 0 ? dObrok * dLet * 12 - manjka : 0;
      const varcujem = +g.varcujem || 0, mesecevVarcevanja = manjka > 0 && varcujem > 0 ? Math.ceil(manjka / varcujem) : null;
      const m2 = +s.m2 || 0, voznja = +s.voznja || 0;
      const ocene = Object.values(s.ocene || {}).map(Number).filter((x) => x >= 1 && x <= 10);
      return { ...s, provizija: prov(s), polog, davek: davek, agencija, notar, gotovina, razlika, loan, obrok, mesecno, maxCena,
        dosegljivo: razlika >= -0.5, manjka, dObrok, dObresti, dLet, mesecnoZacetek: mesecno + dObrok, mesecevVarcevanja,
        cenaM2: m2 ? s.cena / m2 : null, mesecnoM2: m2 ? mesecno / m2 : null, urVoznje: voznja ? (voznja * 21) / 60 : null,
        ocena: ocene.length ? ocene.reduce((x, y) => x + y, 0) / ocene.length : null, km, povracilo,
        // vse, kar placas v dobi stanovanjskega kredita: gotovina ob nakupu (tudi tisti del, ki ga das iz dodatnega kredita), obresti dodatnega kredita, vsi mesecni stroski
        skupaj: gotovina + dObresti + mesecno * 12 * g.doba };
    });
    const [A, B] = per;
    const naEvro = pmt(g.om / 100 / 12, g.doba * 12, 1) * g.ltv / 100;
    return { A, B, naEvro, mejaA: naEvro ? A.cena + (B.mesecno - A.mesecno) / naEvro : null,
      mejaB: naEvro ? B.cena - (B.mesecno - A.mesecno) / naEvro : null, prevozNaCeno: naEvro ? Math.abs(B.prevoz - A.prevoz) / naEvro : null };
  }


  /* ---------------- 6. Odplacevanje kredita (dnevnik) ---------------- */
  // datumi kot "YYYY-MM-DD" (lokalno); k-ti obrok (1..) zapade k-1 mesecev po prvem obroku, dan omejen na dolzino meseca
  function ymd(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "")); return m ? [+m[1], +m[2], +m[3]] : null; }
  function zapadlost(start, k) {
    const d = ymd(start); if (!d) return null;
    let y = d[0], mo = d[1] - 1 + (k - 1); y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12;
    const last = new Date(y, mo + 1, 0).getDate();
    return `${y}-${String(mo + 1).padStart(2, "0")}-${String(Math.min(d[2], last)).padStart(2, "0")}`;
  }
  // izredna odplacila kot dogodki: k = stevilo obrokov, ki so zapadli do datuma placila (0 = placano pred prvim obrokom).
  // Razvrscena po datumu, ob enakem datumu po vrstnem redu v seznamu.
  function izrDogodki(list, zacetek, n) {
    const z = (x) => +x || 0, kOf = (d) => { let k = 0; while (k < n && zapadlost(zacetek, k + 1) <= d) k++; return k; };
    return (list || []).map((e, j) => ({ e, j })).filter(({ e }) => z(e.znesek) > 0 && ymd(e.datum))
      .map(({ e, j }) => ({ datum: e.datum, znesek: z(e.znesek), k: kOf(e.datum), os: e.os == null ? null : e.os, j }))
      .sort((a, b) => (a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : a.j - b.j));
  }
  function odplacilo(v, danes) {
    const z = (x) => +x || 0, L = z(v.znesek), n = Math.round(z(v.doba) * 12), r = z(v.om) / 1200, fee = z(v.stroski);
    if (!(L > 0 && n > 0 && ymd(v.zacetek))) return { ok: false };
    const pay = pmt(r, n, L);
    // Izredno odplacilo zmanjsa dolg takoj po obroku, ki je zadnji zapadel do njegovega datuma (obrok ostane, doba se skrajsa).
    // Placilo pred prvim obrokom zmanjsa dolg ze pred prvim obrokom. "Doslej" velja po datumu placila, ne po datumu obroka.
    const ev = izrDogodki(v.izredna, v.zacetek, n), izr = [], rows = [];
    let bal = L, konec = null;
    const uporabi = (k) => {
      let s = 0;
      for (const e of ev) if (e.k === k) {
        const x = Math.min(e.znesek, Math.max(0, bal)); bal -= x; s += x;
        izr.push({ k, datum: e.datum, znesek: x, vpisano: e.znesek, stanje: Math.max(0, bal) });
        if (bal <= 0.005 && !konec) konec = e.datum;
      }
      return s;
    };
    uporabi(0);
    for (let k = 1; k <= n && bal > 0.005; k++) {
      const i = bal * r, p = Math.min(pay, bal + i), pr = p - i;
      bal -= pr;
      if (bal <= 0.005 && !konec) konec = zapadlost(v.zacetek, k);
      const ex = uporabi(k);
      rows.push({ k, datum: zapadlost(v.zacetek, k), obrok: p, obresti: i, glavnica: pr, izredno: ex, stroski: fee, stanje: Math.max(0, bal) });
    }
    // izredna po koncu kredita: niso upostevana (znesek 0)
    for (const e of ev) if (e.k > rows.length) izr.push({ k: e.k, datum: e.datum, znesek: 0, vpisano: e.znesek, stanje: 0 });
    // brez izrednih (za primerjavo): dolg po vsakem obroku
    const brez = [L]; let b0 = L, int0 = 0;
    for (let k = 1; k <= n; k++) { const i = b0 * r; int0 += i; b0 -= pay - i; brez.push(Math.max(0, b0)); }
    const done = rows.filter((x) => x.datum <= danes), m = done.length, sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
    const izrDone = izr.filter((e) => e.datum <= danes), glavnicaRedna = sum(done, (x) => x.glavnica), izredno = sum(izrDone, (e) => e.znesek);
    const res = { ok: true, n, pay, rows, m, nDej: rows.length, izr, brez,
      placano: sum(done, (x) => x.obrok + x.stroski) + izredno, obresti: sum(done, (x) => x.obresti), glavnica: glavnicaRedna + izredno, glavnicaRedna,
      stroski: sum(done, (x) => x.stroski), izredno, dolg: Math.max(0, L - glavnicaRedna - izredno),
      naslednji: rows[m] || null, konec: konec || (rows.length ? rows[rows.length - 1].datum : null), konecBrez: zapadlost(v.zacetek, n),
      obrestiSkupaj: sum(rows, (x) => x.obresti), obrestiBrezIzrednih: int0, izrSkupaj: sum(izr, (e) => e.znesek) };
    res.obrestiSe = res.obrestiSkupaj - res.obresti;
    res.prihranekIzredna = int0 - res.obrestiSkupaj;
    res.mesecevManj = n - rows.length;
    // primerjava s spremenljivo: EURIBOR + pribitek, mera se nastavi vsakih 6 mesecev, anuiteta se preracuna na preostalo dobo
    const eu = (v.euribor || []).filter((e) => /^\d{4}-\d{2}$/.test(e.mesec) && e.v !== null && e.v !== "" && isFinite(+e.v)).map((e) => ({ mesec: e.mesec, v: +e.v })).sort((a, b) => (a.mesec < b.mesec ? -1 : 1));
    if (eu.length && v.pribitek !== null && v.pribitek !== "" && isFinite(+v.pribitek)) {
      const euZa = (ym) => { let x = eu[0].v; for (const e of eu) if (e.mesec <= ym) x = e.v; return x; };
      let bv = L, payv = 0, rv = null; const vr = [];
      for (let k = 1; k <= Math.min(m, n); k++) {
        const reset = (k - 1) % 6 === 0;
        if (reset) { const nr = (Math.max(0, euZa(rows[k - 1].datum.slice(0, 7))) + z(v.pribitek)) / 1200; if (nr !== rv) { rv = nr; payv = pmt(rv, n - k + 1, bv); } }
        const i = bv * rv; bv -= payv - i;
        vr.push({ k, datum: rows[k - 1].datum, mera: rv * 1200, obrok: payv, obresti: i });
      }
      const nowEu = euZa(danes.slice(0, 7));
      res.var = { rows: vr, obresti: sum(vr, (x) => x.obresti), placano: sum(vr, (x) => x.obrok), meraZdaj: Math.max(0, nowEu) + z(v.pribitek), euriborZdaj: nowEu,
        obrokZdaj: vr.length ? vr[vr.length - 1].obrok : pmt((Math.max(0, nowEu) + z(v.pribitek)) / 1200, n, L) };
      // brez izrednih odplacil pri obeh, da je primerjava posteno enaka: razlika samo v obrestih na isti obrok
      res.var.razlika = res.var.placano - sum(done, (x) => x.obrok); // + = spremenljiva bi stala vec
      res.var.razlikaObresti = res.var.obresti - res.obresti;
    }
    return res;
  }

  /* ---------------- 6b. Odplacevanje kredita: vec kreditojemalcev, vsak svoj del ---------------- */
  // Banka vidi en kredit: skupni izracun je natanko odplacilo() na vsoti delov z vsemi izrednimi odplacili skupaj.
  // Delitev med kreditojemalce: vsak placuje obrok svojega dela (anuiteta njegovega zneska). Ko je del enega odplacan,
  // preostanek bancnega obroka placajo ostali (v razmerju svojih obrokov). Izredno odplacilo zmanjsa dolg tistega,
  // ki ga placa; kar preseze njegov dolg, zmanjsa dolg ostalih. Vodenje in paket sta samo v skupnem znesku.
  // Za vsako vrstico velja: vsota po osebah = skupna vrstica (obrok, obresti, glavnica, izredno, stanje).
  function odplaciloOsebe(v, danes) {
    const z = (x) => +x || 0;
    const list = Array.isArray(v.osebe) && v.osebe.length ? v.osebe : [{ id: "o1", ime: "", znesek: v.znesek, izredna: v.izredna }];
    const os = list.map((o, i) => ({ id: o.id || "o" + (i + 1), ime: o.ime || "", L: Math.max(0, z(o.znesek)),
      izredna: (o.izredna || []).filter((e) => z(e.znesek) > 0 && ymd(e.datum)) }));
    const L = os.reduce((s, o) => s + o.L, 0);
    // vsa izredna skupaj, z oznako osebe; vrstni red (datum, oseba, vpis) je enak v obeh izracunih
    const all = [].concat(...os.map((o, i) => o.izredna.map((e) => ({ datum: e.datum, znesek: z(e.znesek), os: i }))))
      .map((e, j) => ({ e, j })).sort((a, b) => (a.e.datum < b.e.datum ? -1 : a.e.datum > b.e.datum ? 1 : a.e.os - b.e.os || a.j - b.j)).map((x) => x.e);
    const res = odplacilo({ ...v, znesek: L, izredna: all }, danes);
    res.L = L;
    if (!res.ok) { res.osebe = []; return res; }
    const n = res.n, r = z(v.om) / 1200, N = os.length;
    const part = os.map((o) => pmt(r, n, o.L));
    const ev = izrDogodki(all, v.zacetek, n), dog = [];
    const bal = os.map((o) => o.L), rows = os.map(() => []), konec = os.map(() => null);
    const zmanjsaj = (i, x, d) => { bal[i] -= x; if (Math.abs(bal[i]) < 1e-7) bal[i] = 0; if (bal[i] <= 0.005 && !konec[i] && os[i].L > 0) konec[i] = d; };
    // izredna: najprej svoj dolg, presezek zmanjsa dolg ostalih (v razmerju njihovega dolga)
    const izvedi = (k) => {
      for (const e of ev) if (e.k === k) {
        const i = e.os, red = os.map(() => 0), own = Math.min(e.znesek, Math.max(0, bal[i]));
        red[i] = own; zmanjsaj(i, own, e.datum);
        const surplus = e.znesek - own; let use = 0;
        if (surplus > 1e-9) {
          const tot = bal.reduce((s, b) => s + Math.max(0, b), 0); use = Math.min(surplus, tot);
          if (tot > 0) bal.forEach((b, g) => { const d = (use * Math.max(0, b)) / tot; if (d) { red[g] += d; zmanjsaj(g, d, e.datum); } });
        }
        dog.push({ k, datum: e.datum, os: i, znesek: own + use, vpisano: e.znesek, red });
      }
    };
    izvedi(0);
    for (const row of res.rows) {
      const k = row.k, int = bal.map((b) => b * r);
      const pay = bal.map((b, i) => Math.min(part[i], b + int[i]));
      // del nekoga je odplacan: preostanek bancnega obroka placajo ostali
      let left = row.obrok - pay.reduce((s, x) => s + x, 0);
      for (let g = 0; g < N && left > 1e-9; g++) {
        const cap = bal.map((b, i) => Math.max(0, b + int[i] - pay[i])), w = cap.map((c, i) => (c > 1e-9 ? part[i] || 1 : 0)), ws = w.reduce((s, x) => s + x, 0);
        if (!ws) break;
        let used = 0;
        cap.forEach((c, i) => { if (w[i]) { const d = Math.min(c, (left * w[i]) / ws); pay[i] += d; used += d; } });
        left -= used;
      }
      const princ = pay.map((p, i) => p - int[i]);
      princ.forEach((p, i) => zmanjsaj(i, p, row.datum));
      const od = dog.length; izvedi(k); const vrsta = dog.slice(od);
      os.forEach((o, i) => rows[i].push({ k, datum: row.datum, obrok: pay[i], obresti: int[i], glavnica: princ[i],
        izredno: vrsta.reduce((s, e) => s + (e.os === i ? e.znesek : 0), 0), odplacano: princ[i] + vrsta.reduce((s, e) => s + e.red[i], 0), stanje: Math.max(0, bal[i]) }));
    }
    for (const e of ev) if (e.k > res.rows.length) dog.push({ k: e.k, datum: e.datum, os: e.os, znesek: 0, vpisano: e.znesek, red: os.map(() => 0) });
    // skupni seznam izrednih dobi oznako osebe (isti vrstni red kot v odplacilo)
    res.izr.forEach((e, j) => { if (dog[j]) e.os = dog[j].os; });
    const m = res.m, sum = (a, f) => a.reduce((s, x) => s + f(x), 0), dogDone = dog.filter((e) => e.datum <= danes);
    res.osebe = os.map((o, i) => {
      const R = rows[i], done = R.slice(0, m), endIdx = R.findIndex((x) => x.stanje <= 0.005), vis = R.findIndex((x) => x.obrok > part[i] + 0.005);
      const cel = part[i] < res.pay - 0.005 ? R.findIndex((x) => x.obrok >= res.pay - 0.005) : -1;
      const glavnicaRedna = sum(done, (x) => x.glavnica), zIzrednimi = sum(dogDone, (e) => e.red[i]), izredno = sum(dogDone, (e) => (e.os === i ? e.znesek : 0));
      // obresti brez izrednih odplacil (vsak svoj del do konca dobe)
      let b0 = o.L, int0 = 0; for (let k = 1; k <= n && b0 > 0.005; k++) { const i0 = b0 * r; int0 += i0; b0 -= part[i] - i0; }
      return { id: o.id, ime: o.ime, znesek: o.L, delez: L ? o.L / L : 0, obrokDel: part[i], rows: R,
        placano: sum(done, (x) => x.obrok) + izredno, obresti: sum(done, (x) => x.obresti), izredno,
        glavnica: glavnicaRedna + zIzrednimi, glavnicaRedna, dolg: Math.max(0, o.L - glavnicaRedna - zIzrednimi),
        izr: dog.filter((e) => e.os === i).map((e) => ({ k: e.k, datum: e.datum, znesek: e.znesek, vpisano: e.vpisano })),
        naslednji: R[m] && R[m].obrok > 0.005 ? R[m] : null,
        konec: konec[i] || (endIdx >= 0 ? R[endIdx].datum : (R.length ? R[R.length - 1].datum : null)), konecK: endIdx >= 0 ? endIdx + 1 : R.length,
        visjiOd: vis >= 0 ? R[vis] : null, celOd: cel >= 0 ? R[cel] : null, obrestiSkupaj: sum(R, (x) => x.obresti), obrestiBrezIzrednih: int0 };
    });
    return res;
  }

  /* ---------------- 7. Mesecni proracun (po vzoru tabele za mesecni proracun: vsak vpisuje svoje stroske, skupni se delijo) ---------------- */
  // premik meseca "LLLL-MM" za d mesecev (lahko cez leto)
  function mesecPremik(m, d) {
    let [y, mm] = String(m).split("-").map(Number); mm += d;
    while (mm < 1) { mm += 12; y--; } while (mm > 12) { mm -= 12; y++; }
    return `${y}-${String(mm).padStart(2, "0")}`;
  }
  // v = { kategorije: [{ id, ime }], osebe: [{ id, vnosi: [{ m: "2026-11", d, z, o, k }] }], delez: % skupnih stroskov prve osebe (samo pri dveh) }
  // vrstica spada v mesec m, v katerem je vpisana (kot list v tabeli); obroki = { "2026-11": obrok kredita } ni del poravnave
  function proracun(v, mesec, obroki) {
    v = v || {}; obroki = obroki || {};
    const kat = v.kategorije || [], os = v.osebe || [], n = os.length;
    const z = (x) => (x === null || x === undefined || x === "" || !isFinite(+x) ? 0 : +x);
    const d0 = n === 2 && v.delez !== null && v.delez !== undefined && v.delez !== "" && isFinite(+v.delez) ? Math.min(100, Math.max(0, +v.delez)) / 100 : null;
    const deli = os.map((_, i) => (d0 === null ? 1 / n : i === 0 ? d0 : 1 - d0));
    const ids = new Set(kat.map((k) => k.id));
    const zaMesec = (m) => os.map((o) => {
      const vn = (o.vnosi || []).filter((x) => x && x.m === m && z(x.z) !== 0), poKat = {};
      kat.forEach((k) => (poKat[k.id] = 0));
      let brez = 0; // brez kategorije (ali z odstranjeno) steje v vsote in poravnavo
      vn.forEach((x) => { if (ids.has(x.k)) poKat[x.k] += z(x.z); else brez += z(x.z); });
      return { id: o.id, skupaj: vn.reduce((s, x) => s + z(x.z), 0), stevilo: vn.length, poKat, brez };
    });
    const zdaj = zaMesec(mesec), skupaj = zdaj.reduce((s, o) => s + o.skupaj, 0);
    // saldo > 0: oseba mora nakazati toliko, < 0: toliko prejme (pri 50 : 50 je to polovica razlike, kot v tabeli)
    const osebe = zdaj.map((o, i) => ({ ...o, delez: deli[i], del: deli[i] * skupaj, saldo: deli[i] * skupaj - o.skupaj }));
    const vrstica = (id, ime, po) => { const s = po.reduce((a, b) => a + b, 0); return { id, ime, po, skupaj: s, razlika: n === 2 ? deli[0] * s - po[0] : null }; };
    const kategorije = kat.map((k) => vrstica(k.id, k.ime, zdaj.map((o) => o.poKat[k.id])));
    const brez = vrstica(null, "Brez kategorije", zdaj.map((o) => o.brez));
    const pm = mesecPremik(mesec, -1), prej = zaMesec(pm).reduce((s, o) => s + o.skupaj, 0);
    const meseci = []; // zadnjih 12 mesecev do izbranega (januar tako pokaze tudi lansko leto)
    for (let i = 11; i >= 0; i--) {
      const m = mesecPremik(mesec, -i), po = zaMesec(m).map((o) => o.skupaj), s = po.reduce((a, b) => a + b, 0);
      meseci.push({ m, po, skupaj: s, obrok: z(obroki[m]), zObrokom: s + z(obroki[m]) });
    }
    const zVnosi = meseci.filter((x) => x.skupaj !== 0), obrok = z(obroki[mesec]);
    return { mesec, osebe, skupaj, kategorije, brez, obrok, zObrokom: skupaj + obrok,
      prejsnji: { mesec: pm, skupaj: prej }, sprememba: prej > 0 ? (skupaj - prej) / prej : null,
      meseci, povprecje: zVnosi.length ? zVnosi.reduce((s, x) => s + x.skupaj, 0) / zVnosi.length : 0 };
  }
  // skupna poraba od 1. do vsakega dne v mesecu (vse osebe). Strošek brez datuma ali z datumom iz drugega meseca šteje od 1. dne,
  // zato je zadnji dan enak vsoti meseca. zadnji = zadnji dan s stroškom (0 = ni stroškov).
  function porabaPoDnevih(v, m) {
    const n = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(), dni = Array(n).fill(0); let zadnji = 0;
    ((v && v.osebe) || []).forEach((o) => (o.vnosi || []).forEach((x) => {
      if (!x || x.m !== m || !isFinite(+x.z) || !+x.z) return;
      const d = typeof x.d === "string" && x.d.slice(0, 7) === m ? Math.min(n, Math.max(1, +x.d.slice(8, 10) || 1)) : 1;
      dni[d - 1] += +x.z; zadnji = Math.max(zadnji, d);
    }));
    for (let i = 1; i < n; i++) dni[i] += dni[i - 1];
    return { dni: dni.map((x) => Math.round(x * 100) / 100), zadnji };
  }
  // ime kategorije za primerjavo: velike in male crke, presledki in nevidni znaki (npr. iz Google Sheeta) ne stejejo
  function katKljuc(s) {
    return String(s === null || s === undefined ? "" : s).normalize("NFC").replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  }
  // kategorije z enakim imenom: [[id prve, id druge, ...], ...]; prva (najstarejsa) ostane. Kategorije brez imena se ne zdruzujejo.
  function podvojeneKategorije(kat) {
    const g = new Map();
    (kat || []).forEach((k) => { const kl = katKljuc(k && k.ime); if (!kl) return; if (!g.has(kl)) g.set(kl, []); g.get(kl).push(k.id); });
    return [...g.values()].filter((x) => x.length > 1);
  }
  // kategorije iz seznama iz gredo v kategorijo cilj: vsi stroski vseh oseb in vseh mesecev dobijo cilj, kategorije iz se odstranijo.
  // Spremeni v (proracun) in vrne stevilo premaknjenih stroskov.
  function zdruziKategorije(v, iz, cilj) {
    const kat = (v && v.kategorije) || [], s = new Set((iz || []).filter((id) => id !== cilj));
    if (!s.size || !kat.some((k) => k.id === cilj)) return 0;
    let n = 0;
    (v.osebe || []).forEach((o) => ((o && o.vnosi) || []).forEach((x) => { if (x && s.has(x.k)) { x.k = cilj; n++; } }));
    v.kategorije = kat.filter((k) => !s.has(k.id));
    return n;
  }
  // vse enako poimenovane kategorije v prvo s tem imenom; vrne { skupin, stroskov }
  function zdruziEnake(v) {
    const g = podvojeneKategorije(v && v.kategorije); let n = 0;
    g.forEach(([prva, ...ostale]) => (n += zdruziKategorije(v, ostale, prva)));
    return { skupin: g.length, stroskov: n };
  }
  // racun s kamere. besede iz OCR z mestom na sliki: [{ t, x0, y0, x1, y1, c: zanesljivost 0-100 }] (racun.js)
  // ali ze sestavljene vrstice [{ t: "ZA PLAČILO EUR 23,45", h: visina, w: [{ t, h }] }].
  // zgodovina = [{ o: opis, k: id kategorije }] (dosedanji stroski), kategorije = [{ id, ime }]
  // Vrne { znesek, zanesljivo, kandidati, opis, k, vrstic, mesto }. Znesek: vrstica SKUPAJ / ZA PLAČILO / ZNESEK (tudi z napako OCR) ali vrstica pod njo,
  // vecji tisk in ujemanje z ostalim racunom (placilna vrstica, gotovina - vracilo, osnova + DDV, vsota artiklov).
  // Brez dokazov je znesek prazen, stevilke so v kandidatih: prazno je bolje kot napacno. Trgovec: samo z vrha racuna, sicer prazno.
  const brezStresic = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  // razdalja med besedama (koliko crk je OCR zamenjal), najvec 3
  function razdalja(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
    return Math.min(3, p[b.length]);
  }
  const RAC_CRKE = { 0: "O", 1: "I", 3: "E", 4: "A", 5: "S", 6: "G", 8: "B", "|": "I", "!": "I" };
  const racBesede = (t) => brezStresic(t).replace(/[0134568|!]/g, (c, i, s) => (/[A-Z]/.test(s[i - 1] || "") || /[A-Z]/.test(s[i + 1] || "") ? RAC_CRKE[c] : c)).split(/[^A-Z]+/).filter(Boolean);
  const imaBesedo = (B, seznam) => B.some((b) => seznam.some((k) => b === k || (k.length >= 5 && b.length >= 4 && razdalja(b, k) <= (k.length >= 8 ? 2 : 1)) || (k.length >= 6 && b.length > k.length && b.startsWith(k))));
  const RK = {
    skupaj: ["SKUPAJ", "SKUPNO", "TOTAL", "TOTALE", "SUMA", "UKUPNO", "SUMME", "GESAMT"], znesek: ["ZNESEK", "PLACILO", "PLACATI", "PLACILA", "IZNOS"],
    placano: ["KARTICA", "KARTICO", "VISA", "MASTERCARD", "MAESTRO", "MASTER", "PLACANO", "FLIK", "VALU", "DINERS", "AMERICAN", "ACTIVA", "PRODAJA"], gotovina: ["GOTOVINA", "GOTOVINO", "PREJETO", "GOTOV"], vracilo: ["VRACILO", "VRNJENO", "VRNITEV", "VRNITI", "DROBIZ", "POVRAT"],
    ne: ["BREZ", "OSNOVA", "POPUST", "POPUSTA", "POPUSTI", "POPUSTOV", "PRIHRANEK", "PRIHRANILI", "PRIHRANKA", "VMESNI", "VMESNA", "MEDVSOTA", "DELNI", "TOCKE", "TOCK", "PIKE", "PIK", "ARTIKLOV", "IZDELKOV", "KOSOV", "LIMIT", "STANJE", "BON", "KUPON", "KAVCIJA", "NAPITNINA"],
  };
  // stevilke z dvema decimalkama v vrstici; datumi, ure, kolicine (kg, l, kos) in odstotki niso zneski
  function racZneski(t) {
    const s = String(t || "").replace(/\d{1,2}\s?\.\s?\d{1,2}\s?\.\s?(?:20)?\d{2}(?!\d)|\d{1,2}[/-]\d{1,2}[/-](?:20)?\d{2}(?!\d)|20\d{2}-\d{2}-\d{2}|\d{1,2}:\d{2}(?::\d{2})?/g, " # ");
    const out = [], re = /(^|[^\d.,A-Za-z])([-−–]\s?)?((?:[\dO]{1,3}(?:[. ][\dO]{3})+)|[\dOIl|S]{1,5})\s?[.,]\s?([\dO]{2})(?![\dO])(\s?(?:kg|kos|gr|g|dag|ml|dl|cl|lit|l|m|cm|x|%|\/)(?![A-Za-z]))?/gi; let m;
    const st = (x) => x.replace(/O/gi, "0").replace(/[Il|]/gi, "1").replace(/S/gi, "5");
    while ((m = re.exec(s))) { re.lastIndex = Math.max(m.index + 1, re.lastIndex - (m[5] ? m[5].length : 0)); if (!/\d/.test(m[3] + m[4]) || m[5]) continue;
      const z = +(st(m[3]).replace(/[. ]/g, "") + "." + st(m[4])); if (z > 0 && z < 100000) out.push({ z: m[2] || /[-−–]\s?$/.test(m[1]) ? -z : z, i: m.index }); }
    return out;
  }
  // besede -> vrstice po visini na sliki (OCR stolpec z zneski pogosto vrne posebej)
  function racVrstice(B) {
    const Bs = B.filter((b) => b && b.t && b.y1 > b.y0 && !(b.c < 12 && !/\d/.test(b.t))).map((b) => ({ ...b, m: (b.y0 + b.y1) / 2, h: b.y1 - b.y0 })), hs = Bs.filter((b) => /[A-Za-z0-9]{2}/.test(b.t)).map((b) => b.h).sort((a, b) => a - b), hMed = hs[hs.length >> 1] || 1, V = [];
    Bs.filter((b) => b.h < hMed * 5).sort((a, b) => a.m - b.m).forEach((b) => { let naj = null, nd = Infinity;
      for (const v of V.slice(-4)) { const d = Math.abs(v.m - b.m); if (d < nd && d < Math.max(hMed * 0.55, Math.min(v.h, b.h) * 0.5)) { nd = d; naj = v; } }
      if (naj) { naj.w.push(b); naj.m = naj.w.reduce((s, x) => s + x.m, 0) / naj.w.length; naj.h = Math.max(naj.h, b.h); } else V.push({ w: [b], m: b.m, h: b.h }); });
    return V.sort((a, b) => a.m - b.m).map((v) => { v.w.sort((a, b) => a.x0 - b.x0); return { t: v.w.map((x) => x.t).join(" "), w: v.w, y0: Math.min(...v.w.map((x) => x.y0)), y1: Math.max(...v.w.map((x) => x.y1)) }; });
  }
  const sred = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
  function racunIzOcr(vhod, zgodovina, kategorije) {
    const V = ((vhod || []).some((x) => x && isFinite(x.y0) && !x.w) ? racVrstice(vhod) : (vhod || []).filter((x) => x && typeof x.t === "string").map((x) => ({ ...x, w: x.w || [] }))).map((v) => {
      const B = racBesede(v.t), zn = racZneski(v.t), st = v.w.filter((w) => /\d/.test(w.t) && +w.h), z = (k) => imaBesedo(B, RK[k]);
      const skupaj = z("skupaj"), znesek = z("znesek"), ne = z("ne"), ddv = B.includes("DDV") || B.includes("PDV"), zddv = /\b[ZS]\s*[DP]DV|VKLJ\w*\s*[DP]DV|[DP]DV\s*VKLJ/.test(brezStresic(v.t));
      return { ...v, B, zn, h: st.length ? Math.max(...st.map((w) => +w.h)) : +v.h || 0, skupaj, znesek, ne, ddv: ddv && !zddv, placano: z("placano"), gotovina: z("gotovina"), vracilo: z("vracilo"),
        kljuc: (skupaj || znesek) && !ne && !(ddv && !zddv) };
    });
    const opisK = racunOpis(V, zgodovina, kategorije), prazno = { znesek: null, zanesljivo: false, trdno: false, tocke: [], kandidati: [], ...opisK, vrstic: V.length, mesto: null };
    const hMed = sred([].concat(...V.map((v) => (v.w.length ? v.w.filter((w) => /[A-Za-z0-9]{2}/.test(w.t)).map((w) => +w.h) : [v.h]))).filter((h) => h > 0)) || 1;
    const K = new Map(), dodaj = (z, tock, v, dokaz) => { const k = z.toFixed(2); if (!(z > 0)) return; const c = K.get(k) || { z, s: 0, kljuc: 0, dok: new Set(), h: 0, v: null, n: 0 }; c.s += tock; if (dokaz) c.dok.add(dokaz); if (v && (!c.v || v.h > c.h * 1.12)) { c.v = v; } if (v) c.h = Math.max(c.h, v.h); K.set(k, c); return c; };
    // vsaka stevilka: velikost tiska in ponovitve
    V.forEach((v) => { if (v.ne || v.gotovina || v.vracilo || (v.ddv && !v.kljuc)) return; v.zn.filter((q) => q.z > 0).forEach((q) => { const c = dodaj(q.z, 0, v); c.n++; }); });
    // vrstica s kljucno besedo; ce v njej ni stevilke, prva vrstica pod njo, ki je skoraj sama stevilka
    V.forEach((v, i) => { if (!v.kljuc) return;
      let q = v.zn.filter((x) => x.z > 0).slice(-1)[0], u = v, t = (v.skupaj || (v.znesek && v.B.length > 1) ? 4 : 3) - (v.placano ? 1.5 : 0);
      if (!q && V[i + 1] && !V[i + 1].ne && !V[i + 1].gotovina && !V[i + 1].vracilo && V[i + 1].B.filter((b) => b.length > 3).length === 0) { u = V[i + 1]; q = u.zn.filter((x) => x.z > 0).slice(-1)[0]; t -= 0.5; }
      if (q) { const c = dodaj(q.z, 0, u); c.kljuc = Math.max(c.kljuc, t); if (!c.vk || u.h > c.vk.h) c.vk = u; } });
    // placilna vrstica, gotovina - vracilo, osnova + DDV = skupaj, vsota artiklov
    V.forEach((v) => { if (v.placano && !v.ne) v.zn.filter((q) => q.z > 0).slice(-1).forEach((q) => dodaj(q.z, 0, null, "placilo")); });
    const got = V.filter((v) => v.gotovina).map((v) => v.zn.map((q) => q.z).pop()).filter((z) => z > 0), vrn = V.filter((v) => v.vracilo).map((v) => v.zn.map((q) => Math.abs(q.z)).pop()).filter((z) => z >= 0);
    const enak = (a, b) => Math.abs(a - b) < 0.006, dokazi = (z, ime) => { const c = [...K.values()].find((x) => enak(x.z, z)); if (c) c.dok.add(ime); };
    got.forEach((g) => { if (vrn.length) vrn.forEach((r) => dokazi(g - r, "gotovina")); else dokazi(g, "gotovina"); });
    V.forEach((v) => { const a = v.zn.map((q) => q.z); for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) for (let k = 0; k < a.length; k++) if (k !== i && k !== j && a[i] > 0 && a[j] > 0 && enak(a[i] + a[j], a[k])) dokazi(a[k], "ddv"); });
    const osn = V.filter((v) => v.ddv || v.B.includes("OSNOVA") || v.B.includes("OSNOVICA")).flatMap((v) => v.zn.map((q) => q.z)); osn.forEach((a, i) => osn.slice(i + 1).forEach((b) => dokazi(a + b, "ddv")));
    { let vs = 0, n = 0; for (const v of V) { if (v.kljuc && n) { const q = v.zn.slice(-1)[0]; if (q && enak(vs, q.z)) dokazi(q.z, "artikli"); break; } if (v.ne && !v.zn.some((q) => q.z < 0)) continue; const q = v.zn.slice(-1)[0]; if (q) { vs += q.z; n++; } } }
    const kand = [...K.values()]; if (!kand.length) return prazno;
    const mx = Math.max(...kand.map((c) => c.z)), skoraj = (a, b) => { const x = a.toFixed(2), y = b.toFixed(2); return x.length === y.length && [...x].filter((q, i) => q !== y[i]).length === 1; };
    let dvom = false; // ena stevka razlike med vrstico s skupnim zneskom in ostalim racunom: OCR se je nekje zmotil
    kand.filter((c) => c.kljuc).forEach((c) => kand.forEach((d) => { if (d === c || d.kljuc || !skoraj(c.z, d.z)) return; const mc = c.dok.size + c.n - 1, md = d.dok.size + d.n; if (md > mc) { d.kljuc = c.kljuc; d.vk = c.vk; d.h = Math.max(d.h, c.h); c.kljuc = 1; dvom = true; } else if (d.dok.size) dvom = true; }));
    kand.forEach((c) => { c.vel = c.h / hMed; c.s += c.kljuc + Math.min(2, Math.max(0, (c.vel - 1.08) * 3)) + c.dok.size * 1.5 + Math.min(1.5, (c.n - 1) * 0.75) + (c.z === mx ? 0.3 : 0); });
    kand.sort((a, b) => b.s - a.s || b.z - a.z);
    const [a, b] = kand, prednost = a.s - (b ? b.s : 0), velik = a.vel >= 1.2 && kand.every((c) => c === a || c.vel < a.vel * 0.9);
    // zanesljivo: kljucna beseda in isti znesek se kje na racunu (ali se izide racun); ocitno najvecja stevilka na racunu zadosca za predlog, ne za zanesljivost
    const predlog = a.kljuc >= 2.5 || velik || a.dok.size >= 2, zanesljivo = !dvom && a.kljuc >= 2.5 && prednost >= 1 && (a.dok.size >= 1 || a.n >= 2), trdno = zanesljivo && a.dok.size >= 1 && a.n >= 2;
    const m = (a.vk || a.v), W = m && m.w.filter((w) => isFinite(w.x0));
    return { znesek: predlog ? a.z : null, zanesljivo, trdno, tocke: kand.slice(0, 6).map((c) => [c.z, c.s]), kandidati: kand.slice(predlog ? 1 : 0).filter((c) => c.z !== a.z || !predlog).slice(0, 5).map((c) => c.z), ...opisK, vrstic: V.length,
      mesto: predlog && W && W.length ? { x0: Math.min(...W.map((w) => w.x0)), y0: Math.min(...W.map((w) => w.y0)), x1: Math.max(...W.map((w) => w.x1)), y1: Math.max(...W.map((w) => w.y1)) } : null };
  }
  // dve neodvisni branji iste slike: znesek je zanesljiv samo, ce se ujemata; sicer obvelja tisti z vec dokazi, drugi je prvi med kandidati
  function zdruziBranji(a, b) {
    const opis = b.gotovost > a.gotovost ? b : a, vs = new Map(); [a, b].forEach((r) => r.tocke.forEach(([z, t]) => vs.set(z, (vs.get(z) || 0) + t)));
    const enaka = a.znesek !== null && a.znesek === b.znesek, z = enaka ? a.znesek : [a.znesek, b.znesek].filter((x) => x !== null).sort((x, y) => vs.get(y) - vs.get(x))[0], znesek = z === undefined ? null : z;
    const ost = [...vs.entries()].sort((x, y) => y[1] - x[1]).map(([x]) => x).filter((x) => x !== znesek), drugi = [a.znesek, b.znesek].filter((x) => x !== null && x !== znesek);
    return { znesek, zanesljivo: enaka && (a.zanesljivo || b.zanesljivo), kandidati: [...new Set([...drugi, ...ost])].slice(0, 5), opis: opis.opis, k: opis.k, vrstic: Math.max(a.vrstic, b.vrstic), izA: znesek === a.znesek, mesto: znesek === null ? null : znesek === a.znesek ? a.mesto : b.mesto };
  }
  // trgovec z vrha racuna: znan opis iz dosedanjih stroskov, znana trgovina, sicer vrstica z imenom podjetja ali najvecji napis. Naslov, davcna in datum niso ime.
  const TRGOVCI = [["Lidl", "LIDL", "trg"], ["Hofer", "HOFER", "trg"], ["Interspar", "INTERSPAR", "trg"], ["Spar", "SPAR", "trg"], ["Mercator", "MERCATOR", "trg"], ["Tuš", "ENGROTUS", "trg"], ["Tuš", "TUS", "trg"], ["Eurospin", "EUROSPIN", "trg"], ["Jager", "JAGER", "trg"], ["Kaufland", "KAUFLAND", "trg"],
    ["dm", "DROGERIE", "trg"], ["Müller", "MULLER", "trg"], ["Petrol", "PETROL", "gas"], ["OMV", "OMV", "gas"], ["MOL", "MOL", "gas"], ["Shell", "SHELL", "gas"], ["Elektro", "ELEKTRO", "bil"], ["Telekom", "TELEKOM", "bil"], ["Telemach", "TELEMACH", "bil"], ["Komunala", "KOMUNALA", "bil"], ["Komunala", "KOMUNALNO", "bil"], ["Energetika", "ENERGETIKA", "bil"],
    ["Konzum", "KONZUM", "trg"], ["Leclerc", "LECLERC", "trg"], ["Merkur", "MERKUR", ""], ["Ikea", "IKEA", ""], ["Bauhaus", "BAUHAUS", ""], ["OBI", "OBI", ""], ["Jysk", "JYSK", ""], ["Pepco", "PEPCO", ""], ["Decathlon", "DECATHLON", ""], ["Hervis", "HERVIS", ""], ["Intersport", "INTERSPORT", ""]];
  const SKUPINE = { trg: ["trgovina", "hrana", "zivila", "market", "nakupi", "groceries"], gas: ["gas", "gorivo", "bencin", "nafta"], bil: ["bills", "racuni", "poloznice"] };
  const NI_IME = /\b(ULICA|UL|CESTA|C|TRG|POT|NASELJE|DAVCNA|DAVCNI|DDV|ID|TEL|TELEFON|WWW|HTTP|RACUN|RACUNA|ST|DATUM|URA|BLAGAJNA|BLAGAJNIK|NATAKAR|MIZA|IZVOD|KOPIJA|DOBRODOSLI|POZDRAVLJENI|MATICNA|TRR|IBAN|POS|PE|EUR|NAROCILO|STRANKA|KUPEC|HVALA|OBISK|BANKA|NLB|NKBM|SKB|TERMINAL|TID|MID|PRODAJNO|POTRDILO|POGLAVJE|STRAN)\b|\b[1-9]\d{3}\b|\bWWW|\.SI\b|\.COM\b|@/;
  const PODJETJE = /\s*[,.]?\s*\b(D\s?[.,]?\s?[O0]\s?[.,]?\s?[O0]|D\s?[.,]\s?D|S\s?[.,]\s?P|K\s?[.,]\s?D|D\s?[.,]\s?N\s?[.,]\s?O|Z\s?[.,]\s?O\s?[.,]\s?O)\b\.?.*$/;
  function lepoIme(s) {
    const t = String(s).replace(/^[^A-Za-zÀ-ž0-9]+|[^A-Za-zÀ-ž0-9)!]+$/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
    return t !== t.toUpperCase() || t.length <= 4 ? t : t.toLowerCase().split(" ").map((w, i) => (i && /^(pri|na|v|za|in|pod|ob|nad|s|z|k|h|do|iz|od)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
  }
  // najpogostejsa kategorija dosedanjih stroskov z istim opisom (velike in male crke ter presledki ne stejejo), sicer ""
  function kategorijaZaOpis(zgodovina, kategorije, opis) {
    const kl = katKljuc(opis), n = {}; if (!kl) return "";
    (zgodovina || []).forEach((x) => { if (x && x.k && katKljuc(x.o) === kl && (kategorije || []).some((k) => k.id === x.k)) n[x.k] = (n[x.k] || 0) + 1; });
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || "";
  }
  function racunOpis(V, zgodovina, kategorije) {
    const K = kategorije || [], ima = (id) => K.some((k) => k.id === id);
    const najK = (opis) => kategorijaZaOpis(zgodovina, K, opis);
    // vrh racuna: do prvega artikla ali vsote, najvec 8 vrstic
    let k = V.findIndex((v) => racZneski(v.t).length); if (k < 0) k = V.length;
    const vrh = V.slice(0, Math.min(8, k)).filter((v) => /[A-Za-zÀ-ž]{2}/.test(v.t));
    const T = " " + vrh.map((v) => brezStresic(v.t)).join(" ").replace(/[^A-Z0-9]+/g, " ") + " ", B = racBesede(T);
    let opis = "";
    (zgodovina || []).forEach((x) => { const o = String((x && x.o) || "").trim(), b = brezStresic(o).replace(/[^A-Z0-9]+/g, " ").trim(); if (b.length >= 3 && T.includes(" " + b + " ") && o.length > opis.length) opis = o; });
    if (opis) return { opis, k: najK(opis), gotovost: 3 };
    const tr = TRGOVCI.find(([, r]) => B.includes(r)) || TRGOVCI.find(([, r]) => r.length >= 5 && B.some((b) => razdalja(b, r) <= 1));
    if (tr) return { opis: tr[0], k: najK(tr[0]) || ((K.find((c) => (SKUPINE[tr[2]] || []).includes(brezStresic(c.ime).toLowerCase().trim())) || {}).id || ""), gotovost: 2 };
    const visine = V.flatMap((v) => (v.w || []).map((w) => +w.h)).filter((h) => h > 0), hMed = sred(visine) || 1;
    const kand = vrh.slice(0, 5).map((v, i) => { const D = brezStresic(v.t), podj = PODJETJE.test(D), w = (v.w || []).filter((x) => /[A-Za-zÀ-ž]{2}/.test(x.t)), c = w.length && w.every((x) => isFinite(x.c)) ? sred(w.map((x) => x.c)) : null, h = w.length ? sred(w.map((x) => +x.h)) / hMed : 1;
      let ime = v.t; if (podj) ime = v.t.slice(0, D.search(PODJETJE)); const crke = (ime.match(/[A-Za-zÀ-ž]/g) || []).length;
      if (crke < 3 || crke < ime.replace(/\s/g, "").length * 0.75 || NI_IME.test(D) || (!podj && /\d/.test(ime)) || (c !== null && c < 70)) return null;
      return { ime, c, s: (podj ? (/\bS\s?[.,]\s?P\b/.test(D) ? 1.35 : 2) : 0) + Math.min(2, Math.max(0, (h - 1.1) * 4)) + (i === 0 ? 1.1 : 0) + (i === 0 && ime === ime.toUpperCase() ? 0.3 : 0) }; /* vrhnji napis pred imenom podjetja ali lastnika pod njim */ }).filter(Boolean).sort((a, b) => b.s - a.s);
    if (!kand.length || kand[0].s < 1.3) return { opis: "", k: "", gotovost: 0 }; // ni ocitno ime: raje prazno
    opis = lepoIme(kand[0].ime); return { opis, k: najK(opis), gotovost: 0.5 + (kand[0].c === null ? 0 : kand[0].c / 200) };
  }
  // znesek, kot ga kopira Google Sheet: "$1,234.56", "1.234,56 €", "18,3", "-5"
  function znesekIz(s) {
    let t = String(s === null || s === undefined ? "" : s).replace(/[\s €$£]|EUR/gi, "");
    if (!t) return null;
    const neg = /^\(.*\)$/.test(t) || /^[-−]/.test(t);
    t = t.replace(/[()+\-−]/g, "");
    const lc = t.lastIndexOf(","), ld = t.lastIndexOf(".");
    if (lc >= 0 && ld >= 0) t = lc > ld ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
    else if (lc >= 0) t = /,\d{1,2}$/.test(t) ? t.replace(/,(?=\d{1,2}$)/, ".").replace(/,/g, "") : t.replace(/,/g, "");
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    const x = Number(t);
    return neg ? -x : x;
  }
  // datum: "8.11.2026", "2026-11-08" ali "11/8/2026" (Google Sheet v ameriski obliki M/D/LLLL)
  function datumIz(s) {
    const t = String(s || "").trim(); let m, y, mo, d;
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t))) [y, mo, d] = [+m[1], +m[2], +m[3]];
    else if ((m = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/.exec(t))) [y, mo, d] = [+m[3], +m[2], +m[1]];
    else if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) [y, mo, d] = [+m[3], +m[1], +m[2]];
    else return "";
    if (mo < 1 || mo > 12 || d < 1 || d > new Date(y, mo, 0).getDate()) return "";
    return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  // vrstice, kopirane iz Google Sheeta (stolpci Date, Amount, Description, Category, med njimi tabulator); glava in prazne vrstice odpadejo
  function uvozVrstice(besedilo) {
    const out = [];
    String(besedilo || "").split(/\r?\n/).forEach((line) => {
      if (!line.trim()) return;
      let c = line.split("\t").map((x) => x.trim());
      if (!datumIz(c[0]) && znesekIz(c[0]) !== null && znesekIz(c[1]) === null) c = [""].concat(c); // kopirano brez stolpca z datumom
      const z = znesekIz(c[1]);
      if (z === null || z === 0) return;
      const d = datumIz(c[0]);
      out.push({ d, m: d ? d.slice(0, 7) : "", z, o: c[2] || "", kat: c[3] || "" });
    });
    return out;
  }

  // cel list meseca iz Google Sheeta: tabele oseb druga ob drugi (Date, Amount, Description, Category), nad glavo vrstica z imeni.
  // Več listov lahko prilepiš enega pod drugim. Vrstica gre v mesec svojega datuma; vrstica brez veljavnega datuma se ne uvozi.
  function uvozZgodovine(besedilo) {
    const glava = (x) => /^(date|datum)$/i.test(x), bloki0 = [], napake = [];
    let bloki = null, prejsnja = null, vsote = 0;
    const blok = (ime, k) => { const kl = ime ? ime.toLowerCase() : "#" + k; let b = bloki0.find((x) => x.kl === kl); if (!b) { b = { kl, ime, k: bloki0.length, vrstice: [] }; bloki0.push(b); } return b; };
    String(besedilo || "").split(/\r?\n/).forEach((line, n) => {
      const c = line.split("\t").map((x) => x.trim());
      if (!c.some((x) => x)) return;
      const g = c.map((x, i) => (glava(x) ? i : -1)).filter((i) => i >= 0);
      if (g.length) { // glava tabel: imena oseb so v vrstici nad njo, v stolpcu z datumom
        const imena = prejsnja && !prejsnja.some((x) => datumIz(x)) ? prejsnja : [];
        bloki = g.map((col, k) => ({ col, b: blok(imena[col] || "", k) })); prejsnja = null; return;
      }
      if (!bloki) { // brez glave: tabele se začnejo v stolpcih z datumom, ki mu sledi znesek
        const d = c.map((x, i) => (datumIz(x) && znesekIz(c[i + 1]) !== null ? i : -1)).filter((i) => i >= 0);
        if (!d.length) { prejsnja = c; return; }
        bloki = d.map((col, k) => ({ col, b: blok("", k) }));
      }
      if (!c.some((x) => datumIz(x)) && !bloki.some(({ col }) => znesekIz(c[col + 1]) !== null)) { prejsnja = c; return; } // vrstica z imeni ali besedilom, ne strošek
      bloki.forEach(({ col, b }) => {
        const [ds, zs, o, kat] = [0, 1, 2, 3].map((j) => c[col + j] || ""), z = znesekIz(zs), d = datumIz(ds);
        if (!ds && !zs && !o && !kat) return;
        if (z === null || z === 0) { if (ds || o) napake.push({ vrstica: n + 1, ime: b.ime, besedilo: [ds, zs, o].filter(Boolean).join(" · "), razlog: "brez zneska" }); return; }
        if (!d) { if (!ds && !o) { vsote++; return; } napake.push({ vrstica: n + 1, ime: b.ime, besedilo: [ds, zs, o].filter(Boolean).join(" · "), razlog: ds ? "napačen datum" : "brez datuma" }); return; }
        b.vrstice.push({ d, m: d.slice(0, 7), z: Math.round(z * 100) / 100, o, kat });
      });
    });
    return { bloki: bloki0.map(({ ime, k, vrstice }) => ({ ime, k, vrstice })), napake, vsote };
  }
  // lastna sredstva (kupnina − kredit), plačana po delih: plačano do danes, v načrtu (datum v prihodnosti ali brez datuma) in kar še ostane;
  // kdo = id kreditojemalca, ki je plačal ("" = skupaj); poKom: vsote po plačnikih v vrstnem redu prvega plačila
  function lastnaSredstva(skupaj, placila, D) {
    const P = (Array.isArray(placila) ? placila : []).filter((p) => p && +p.znesek > 0)
      .map((p) => ({ datum: p.datum || "", znesek: +p.znesek, opis: p.opis || "", kdo: p.kdo || "", placano: !!(p.datum && p.datum <= D) }))
      .sort((a, b) => ((a.datum || "9") < (b.datum || "9") ? -1 : (a.datum || "9") > (b.datum || "9") ? 1 : 0));
    const vsota = (f) => P.filter(f).reduce((s, p) => s + p.znesek, 0);
    const placano = vsota((p) => p.placano), vNacrtu = vsota((p) => !p.placano && p.datum), brezDatuma = vsota((p) => !p.datum);
    const S = +skupaj > 0 ? +skupaj : null, vpisano = placano + vNacrtu + brezDatuma;
    const poKom = [];
    P.forEach((p) => { let k = poKom.find((x) => x.kdo === p.kdo); if (!k) poKom.push((k = { kdo: p.kdo, placano: 0, vNacrtu: 0 })); if (p.placano) k.placano += p.znesek; else k.vNacrtu += p.znesek; });
    return { skupaj: S, placila: P, poKom, placano, vNacrtu, brezDatuma, ostane: S == null ? null : Math.max(0, S - vpisano), prevec: S == null ? 0 : Math.max(0, vpisano - S) };
  }

  // ---------- STANJE NA RAČUNIH (zasebno orodje): stanja računov po datumih, vsote po kategorijah ----------
  // z = { vrste: [{ id, ime }], racuni: [{ id, ime, vrsta }], vnosi: [{ id, d: "LLLL-MM-DD", z: { <id računa>: znesek } }] }
  const PRIVZETE_VRSTE = [{ id: "pri", ime: "Prihranki" }, { id: "del", ime: "Delnice" }, { id: "kri", ime: "Kripto" }];
  const c2 = (x) => Math.round((+x || 0) * 100) / 100;
  // stolpci po mesecih: zadnje stanje v mesecu, največ 12 mesecev do meseca »danes« (ali zadnjega vpisa); mesec brez vpisa prevzame prejšnje stanje (nov = false)
  function stanjeMeseci(vnosi, danes) {
    if (!vnosi.length) return [];
    const prvi = vnosi[0].d.slice(0, 7), zad = vnosi[vnosi.length - 1].d.slice(0, 7), kon = zad > danes ? zad : danes, out = [];
    for (let i = 11; i >= 0; i--) {
      const m = mesecPremik(kon, -i); if (m < prvi) continue;
      const v = vnosi.filter((x) => x.d.slice(0, 7) <= m).pop();
      out.push({ m, d: v.d, po: v.po, skupaj: v.skupaj, nov: v.d.slice(0, 7) === m });
    }
    return out;
  }
  // leto: najvišje in najnižje stanje velja za to leto (tekoče leto; če v njem še ni vpisov, leto zadnjega vpisa)
  function stanjeRacunov(z, leto) {
    const vrste = (z && Array.isArray(z.vrste) && z.vrste.length ? z.vrste : PRIVZETE_VRSTE).filter((v) => v && v.id), ids = vrste.map((v) => v.id);
    const racuni = (z && Array.isArray(z.racuni) ? z.racuni : []).filter((r) => r && r.id);
    const vrsta = (r) => (ids.includes(r.vrsta) ? r.vrsta : ids[0]);
    const vnosi = (z && Array.isArray(z.vnosi) ? z.vnosi : []).filter((v) => v && /^\d{4}-\d{2}-\d{2}$/.test(v.d)).map((v) => {
      const po = Object.fromEntries(ids.map((id) => [id, 0])); let skupaj = 0;
      racuni.forEach((r) => { const x = +((v.z || {})[r.id]) || 0; po[vrsta(r)] += x; skupaj += x; });
      ids.forEach((id) => (po[id] = c2(po[id])));
      return { id: v.id, d: v.d, po, skupaj: c2(skupaj), razlika: null };
    }).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)); // isti dan: vrstni red vpisa
    vnosi.forEach((v, i) => { if (i) v.razlika = c2(v.skupaj - vnosi[i - 1].skupaj); });
    const zad = vnosi.length ? vnosi[vnosi.length - 1] : null, prej = vnosi.length > 1 ? vnosi[vnosi.length - 2] : null;
    const L = leto && vnosi.some((v) => +v.d.slice(0, 4) === +leto) ? +leto : zad ? +zad.d.slice(0, 4) : null;
    let naj = null, min = null;
    vnosi.forEach((v) => { if (+v.d.slice(0, 4) !== L) return; if (!naj || v.skupaj > naj.skupaj) naj = v; if (!min || v.skupaj < min.skupaj) min = v; });
    // po mesecih: zadnje stanje v mesecu; rast proti istemu mesecu leto prej (indeks = rast / lanska vrednost)
    const mes = {}; vnosi.forEach((v) => (mes[v.d.slice(0, 7)] = v.skupaj));
    const kl = (y, m) => `${y}-${String(m).padStart(2, "0")}`, val = (k) => (k in mes ? mes[k] : null);
    const leta = [...new Set(vnosi.map((v) => +v.d.slice(0, 4)))].sort((a, b) => a - b);
    const tabela = Array.from({ length: 12 }, (_, i) => ({ m: i + 1, leta: leta.map((y) => {
      const v = val(kl(y, i + 1)), p = val(kl(y - 1, i + 1));
      return { y, v, rast: v !== null && p !== null ? c2(v - p) : null, indeks: v !== null && p ? (v - p) / p : null };
    }) }));
    const lani = zad ? val(kl(+zad.d.slice(0, 4) - 1, +zad.d.slice(5, 7))) : null;
    const delez = zad && zad.skupaj > 0 ? Object.fromEntries(ids.map((id) => [id, zad.po[id] / zad.skupaj])) : null;
    return { vrste, racuni, vnosi, zad, prej, naj, min, razpon: naj && min ? c2(min.skupaj - naj.skupaj) : null, leto: L, leta, tabela, lani,
      lanskaRast: zad && lani !== null ? c2(zad.skupaj - lani) : null, lanskiIndeks: zad && lani ? (zad.skupaj - lani) / lani : null, delez };
  }
  // vrsta računa po imenu (ko iz tabele ni mogoče razbrati): borze kriptovalut, borzni posredniki, ostalo prihranki
  function vrstaPoImenu(ime) {
    const t = String(ime || "").toLowerCase();
    if (/binance|nexo|coinbase|kraken|bitstamp|bitpanda|crypto|kripto|coin|btc|eth|ledger|bybit|okx|kucoin/.test(t)) return "kri";
    if (/trading ?212|ibkr|interactive|etoro|degiro|xtb|stock|delnic|etf|sklad|invest|broker|ilirika|saxo|lightyear|scalable/.test(t)) return "del";
    return "pri";
  }
  const vrstaStolpca = (ime) => { const t = String(ime || "").toLowerCase();
    if (/^(savings|prihranki|varčevanje|varcevanje|cash|gotovina)$/.test(t)) return "pri";
    if (/^(stocks|delnice|vlo[žz]be|investments|etf)$/.test(t)) return "del";
    if (/^(coins|crypto|kripto|kriptovalute)$/.test(t)) return "kri";
    return null; };
  // vrstice, kopirane iz Excela ali Google Sheeta: glava z »Datum« in imeni računov, nato vrstica na datum.
  // Stolpci z vsotami (npr. Savings, Stocks, Coins, Skupaj) se prepoznajo po vsoti in ne postanejo računi; vse desno od njih odpade.
  function uvozStanja(besedilo) {
    const vrstice = String(besedilo || "").split(/\r?\n/).map((l) => l.split("\t").map((x) => x.trim()));
    const gi = vrstice.findIndex((c) => /^(datum|date|dan)$/i.test(c[0] || ""));
    if (gi < 0) return { racuni: [], vnosi: [], napaka: "glava" };
    const glava = vrstice[gi], podatki = vrstice.slice(gi + 1).filter((c) => datumIz(c[0]));
    if (!podatki.length) return { racuni: [], vnosi: [], napaka: "vrstice" };
    const st = (c, j) => { const x = znesekIz(c[j]); return x === null ? null : x; };
    // številski stolpci za datumom (do prvega praznega naslova ali stolpca brez številk)
    const kand = [];
    for (let j = 1; j < glava.length; j++) { if (!glava[j] || !podatki.some((c) => st(c, j) !== null)) break; kand.push(j); }
    if (!kand.length) return { racuni: [], vnosi: [], napaka: "stolpci" };
    const vs = (c, js) => js.reduce((a, j) => a + (st(c, j) || 0), 0), enako = (a, b) => Math.abs(a - b) <= 1.5;
    // stolpec »Skupaj«: v vseh vrsticah vsota prvih k stolpcev (računov). Največji tak k: vmesna vsota skupine (npr. Savings,
    // ko so prvi računi ravno prihranki) tako ne odreže ostalih računov.
    let n = kand.length, skupajJ = -1;
    for (let k = kand.length - 1; k >= 1 && skupajJ < 0; k--) {
      for (let s = k; s < kand.length; s++) if (podatki.every((c) => enako(st(c, kand[s]) || 0, vs(c, kand.slice(0, k))))) { n = k; skupajJ = kand[s]; break; }
    }
    const rj = kand.slice(0, n), skupine = skupajJ >= 0 ? kand.slice(n, kand.indexOf(skupajJ)) : [];
    // skupine računov: razporeditev, pri kateri se stolpci z vsotami (npr. Savings, Stocks, Coins) ujemajo z vsotami računov
    let vrste = rj.map((j) => vrstaPoImenu(glava[j])), skup = rj.map(() => "");
    if (skupine.length && skupine.length <= 6 && Math.pow(skupine.length, rj.length) <= 2e6) {
      const N = Math.pow(skupine.length, rj.length);
      for (let code = 0; code < N; code++) {
        const dod = []; let x = code; for (let i = 0; i < rj.length; i++) { dod.push(x % skupine.length); x = Math.floor(x / skupine.length); }
        if (podatki.every((c) => skupine.every((sj, g) => enako(st(c, sj) || 0, vs(c, rj.filter((_, i) => dod[i] === g)))))) {
          skup = dod.map((g) => glava[skupine[g]]); vrste = dod.map((g) => vrstaStolpca(glava[skupine[g]])); break;
        }
      }
    }
    const racuni = rj.map((j, i) => ({ ime: glava[j], vrsta: vrste[i], skupina: skup[i] }));
    const vnosi = podatki.map((c) => ({ d: datumIz(c[0]), z: rj.map((j) => st(c, j) || 0) }));
    return { racuni, vnosi, napaka: "" };
  }

  // ---------- STANOVANJE: dnevnik (mejniki, dela, termini, plačila) in seznam večjih nakupov ----------
  // dn = { zapisi: [{ id, d, v, n, z, kdo, tel, o }], nakupi: [{ id, n, p, z, o, k: datum nakupa ali "", zk: plačano ali null (ni vpisano) }] }
  // Dnevnik doda še kupljene stvari (vir "n") ter plačila lastnih sredstev (vir "l") in izredna odplačila (vir "i") iz Odplačevanja, da se nič ne vpisuje dvakrat.
  // V načrtu: datum po dnevu D, plačilo lastnih sredstev brez datuma in termin na dan D (še pride). Vsote so brez rednih obrokov kredita.
  // Vsak zapis ima t (čas zadnje spremembe) in c (čas nastanka); izbrisan zapis ostane kot { id, t, x: 1 }.
  // Seznama z dveh naprav se združita po id: velja novejši zapis. Vrstni red združevanja ne vpliva na izid, zato se tudi zapis brez povezave ne izgubi.
  function zdruziZapise(a, b) {
    const M = new Map(), t = (x) => +x.t || 0;
    [a, b].forEach((l) => (Array.isArray(l) ? l : []).forEach((x) => { if (!x || !x.id) return; const y = M.get(x.id); if (!y || t(x) > t(y) || (t(x) === t(y) && JSON.stringify(x) > JSON.stringify(y))) M.set(x.id, x); }));
    return [...M.values()].sort((x, y) => (x.id < y.id ? -1 : 1));
  }
  const zivi = (l) => (Array.isArray(l) ? l : []).filter((x) => x && !x.x).sort((x, y) => (+x.c || 0) - (+y.c || 0)); // brez izbrisanih, po času nastanka
  function dnevnik(dn, odpl, D) {
    const L = (x) => (Array.isArray(x) ? x : []), zn = (x) => (+x > 0 ? +x : 0), V = [];
    zivi(dn && dn.zapisi).forEach((x) => V.push({ id: x.id, vir: "z", d: x.d || "", v: x.v || "drugo", n: x.n || "", z: zn(x.z), kdo: x.kdo || "", tel: x.tel || "", o: x.o || "" }));
    zivi(dn && dn.nakupi).filter((x) => x.k).forEach((x) => V.push({ id: x.id, vir: "n", d: x.k, v: "nakup", n: x.n || "", z: zn(x.zk), kdo: "", tel: "", o: x.o || "" }));
    L(odpl && odpl.lastnaPlacila).forEach((x, i) => { if (zn(x.znesek)) V.push({ id: "l" + i, vir: "l", d: x.datum || "", v: "placilo", n: x.opis || "", z: zn(x.znesek), kdo: x.kdo || "", tel: "", o: "" }); });
    L(odpl && odpl.osebe).forEach((p, j) => L(p.izredna).forEach((x, i) => { if (x.datum && zn(x.znesek)) V.push({ id: `i${j}-${i}`, vir: "i", d: x.datum, v: "placilo", n: "", z: zn(x.znesek), kdo: p.id || "", tel: "", o: "" }); }));
    const caka = (x) => !x.d || x.d > D || (x.d === D && x.v === "termin"), po = (s) => (a, b) => (a.d === b.d ? 0 : (a.d || "9") < (b.d || "9") ? -s : s);
    const nacrt = V.filter(caka).sort(po(1)), preteklo = V.filter((x) => !caka(x)).sort(po(-1)), vs = (l, f) => c2(l.filter(f || (() => true)).reduce((a, x) => a + x.z, 0));
    const meseci = [];
    preteklo.forEach((x) => { const m = x.d.slice(0, 7); let g = meseci[meseci.length - 1]; if (!g || g.m !== m) meseci.push((g = { m, zapisi: [] })); g.zapisi.push(x); });
    return { nacrt, meseci, stevilo: V.length, naslednji: nacrt.find((x) => x.d) || null,
      nakup: vs(preteklo, (x) => x.vir === "l" || x.vir === "i"), dela: vs(preteklo, (x) => x.vir === "z"), oprema: vs(preteklo, (x) => x.vir === "n"), placano: vs(preteklo), vNacrtu: vs(nacrt) };
  }
  // dni od D do d (po koledarju, brez vpliva poletnega časa)
  function dniDo(D, d) { const u = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)); return Math.round((u(d) - u(D)) / 864e5); }
  // nakupi po prostorih (vrstni red iz prostori); v prostoru najprej še nekupljeno. Stvar brez cene se šteje, vsote ne spremeni.
  function nakupi(seznam, prostori) {
    const L = zivi(seznam), cena = (x) => +(x.k ? x.zk : x.z) || 0, vs = (l) => c2(l.reduce((a, x) => a + cena(x), 0));
    const zad = prostori[prostori.length - 1], pr = (x) => (prostori.includes(x.p) ? x.p : zad);
    const skupine = prostori.map((p) => { const l = L.filter((x) => pr(x) === p), se = l.filter((x) => !x.k); return { p, stvari: se.concat(l.filter((x) => x.k)), ostane: vs(se), nekupljenih: se.length }; }).filter((g) => g.stvari.length);
    const se = L.filter((x) => !x.k), ku = L.filter((x) => x.k);
    return { skupine, ostane: vs(se), kupljeno: vs(ku), skupaj: c2(vs(se) + vs(ku)), nekupljenih: se.length, kupljenih: ku.length, brezCene: se.filter((x) => !(+x.z > 0)).length };
  }

  // ---------- VZDRŽEVANJE: ponavljajoča opravila ----------
  // Seznam ima dve vrsti zapisov: opravilo { id, n, i, e: "t" teden | "m" mesec | "l" leto, od, do: meseci sezone (0 = vse leto), o, zac: prvi rok } in
  // opravljeno { id, op: id opravila, d, kdo }. Vsaka izvedba je svoj zapis, zato se ob hkratnem vpisu dveh ljudi ne izgubi.
  // Rok šteje od zadnje izvedbe, ne po koledarju: če opravilo zamuja, se zamakne tudi naslednje.
  const datumIzD = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  function rokPo(d, i, e) {
    const [y, m, dn] = d.split("-").map(Number), n = Math.max(1, Math.round(+i || 1));
    if (e === "t") { const x = new Date(Date.UTC(y, m - 1, dn + 7 * n)); return datumIzD(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); }
    const k = y * 12 + m - 1 + n * (e === "l" ? 12 : 1), ly = Math.floor(k / 12), lm = (k % 12) + 1; // 31. januar + 1 mesec = zadnji dan februarja
    return datumIzD(ly, lm, Math.min(dn, new Date(Date.UTC(ly, lm, 0)).getUTCDate()));
  }
  function vSezoni(d, od, kon) { const m = +d.slice(5, 7); return !(+od && +kon) || (+od <= +kon ? m >= +od && m <= +kon : m >= +od || m <= +kon); }
  function naslednjiRok(x, zad, D) {
    const zacetek = (d) => { const y = +d.slice(0, 4), z = datumIzD(y, +x.od, 1); return z >= d ? z : datumIzD(y + 1, +x.od, 1); }; // prvi dan prihodnje sezone
    let r = zad ? rokPo(zad, x.i, x.e) : x.zac || D;
    if (!vSezoni(r, x.od, x.do)) r = zacetek(r);
    if (r < D && !vSezoni(D, x.od, x.do)) r = zacetek(D); // zamujeno v sezoni, ki je mimo: počaka na naslednjo
    return r;
  }
  function vzdrzevanje(seznam, D) {
    const L = zivi(seznam).filter((x) => x.id !== "eposta"), op = L.filter((x) => !x.op).map((x) => {
      const zg = L.filter((y) => y.op === x.id && y.d).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (+b.c || 0) - (+a.c || 0))), rok = naslednjiRok(x, zg.length ? zg[0].d : "", D);
      return { x, zg, rok, dni: dniDo(D, rok) };
    }).sort((a, b) => (a.rok < b.rok ? -1 : a.rok > b.rok ? 1 : 0));
    return { vsa: op, zamuja: op.filter((q) => q.dni < 0), kmalu: op.filter((q) => q.dni >= 0 && q.dni <= 7), pozneje: op.filter((q) => q.dni > 7) };
  }

  // celi odstotki, ki se seštejejo v 100 (največji ostanki dobijo manjkajoče točke); null, če je vsota 0 ali je kateri znesek negativen
  function odstotki(zneski) {
    const v = zneski.map((x) => +x || 0), vs = v.reduce((a, b) => a + b, 0);
    if (!(vs > 0) || v.some((x) => x < 0)) return null;
    const t = v.map((x) => (x / vs) * 100), o = t.map((x) => Math.floor(x + 1e-9)); let manjka = 100 - o.reduce((a, b) => a + b, 0);
    t.map((x, i) => [x - o[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (manjka > 0) { o[i]++; manjka--; } });
    return o;
  }

  const api = { pmt, rate, kredit, ponudbe, produkti, prenova, stanovanji, odplacilo, odplaciloOsebe, zapadlost, proracun, porabaPoDnevih, mesecPremik, katKljuc, podvojeneKategorije, zdruziKategorije, zdruziEnake, racunIzOcr, kategorijaZaOpis, zdruziBranji, znesekIz, datumIz, uvozVrstice, uvozZgodovine, lastnaSredstva, stanjeRacunov, stanjeMeseci, odstotki, uvozStanja, vrstaPoImenu, dnevnik, dniDo, nakupi, zdruziZapise, rokPo, vSezoni, naslednjiRok, vzdrzevanje, PRIVZETE_VRSTE };
  if (typeof module !== "undefined") module.exports = api;
  root.Calc = api;
})(typeof window !== "undefined" ? window : globalThis);
