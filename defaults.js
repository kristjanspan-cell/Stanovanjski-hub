/* Zacetne stevilke za DELJENO kopijo HUB-a: samo okrogli primeri, brez osebnih podatkov in brez imen bank. */
(function (root) {
  const D = {
    _meta: { kljuc: "stanovanjski-hub-primer-v1", opis: "Številke na začetku so samo primeri: zamenjaj jih s svojimi.",
      ponudbe: "Tri izmišljene ponudbe kot primer: vpiši pogoje iz svojih ponudb (Uredi pogoje ponudb).",
      produktiNaslov: "Dodaj produkt:", produktiBanke: ["Življenjsko zavarovanje", "Premoženjsko zavarovanje", "Avtomobilsko zavarovanje", "Paket računa", "Varčevalni načrt"], },
    kredit: { cena: 250000, polog: 0.2, izbrana: 0, ocena: null, notar: 700,
      placniki: [{ ime: "Plačnik 1", neto: 1900, malica: 120, prevoz: 80, regres: 1300 }, { ime: "Plačnik 2", neto: 1400, malica: 120, prevoz: 0, regres: 1300 }],
      otroci: 1, odrasli: 0, obstojeci: 150,
      ponudbe: [{ ime: "Banka A (30 let)", om: 3.5, doba: 30, vodenje: 2.5, paket: 5, cenitev: 250, odobritev: 0 }, { ime: "Banka A (20 let)", om: 3.3, doba: 20, vodenje: 2.5, paket: 5, cenitev: 250, odobritev: 0 },
        { ime: "Banka B (30 let)", om: 3.8, doba: 30, vodenje: 0, paket: 8, cenitev: 300, odobritev: 400 }],
      stroski: [{ ime: "Stanovanjski stroški", znesek: 250 }, { ime: "Hrana", znesek: 500 }, { ime: "Prevoz", znesek: 150 },
        { ime: "Zavarovanja", znesek: 50 }, { ime: "Telefon, internet, TV", znesek: 50 }, { ime: "Ostalo", znesek: 200 }] },
    ponudbe: { cena: 250000, kredit: 200000, notar: 700, izredno: 0,
      ponudbe: [
        { ime: "Banka A", opis: "fiksna 3,50 % vseh 30 let", fiksna: 3.5, fiksnoM: 360, dobaM: 360, euribor: 0, pribitek: 0,
          odobritev: 0, cenitev: 0, vodenje: 0, paket: 10, paketov: 1, premija: 20, premijaM: 240, predcasno: 0 },
        { ime: "Banka B", opis: "3,20 % fiksno 10 let, nato EURIBOR + 1,50 %", fiksna: 3.2, fiksnoM: 120, dobaM: 360, euribor: 3, pribitek: 1.5,
          odobritev: 500, cenitev: 0, vodenje: 0, paket: 6, paketov: 1, premija: 0, premijaM: 0, predcasno: 1 },
        { ime: "Banka C", opis: "spremenljiva: EURIBOR + 1,30 %", fiksna: 0, fiksnoM: 0, dobaM: 360, euribor: 3, pribitek: 1.3,
          odobritev: 300, cenitev: 200, vodenje: 3, paket: 5, paketov: 1, premija: 0, premijaM: 0, predcasno: 0 }] },
    produkti: { kredit: 200000, doba: 30, om: 4, drugi: 10, enkratni: 700, izredno: 0,
      produkti: [{ ime: "Življenjsko zavarovanje", cena: 15, znizanje: 0.2 }, { ime: "Premoženjsko zavarovanje", cena: 20, znizanje: 0.2 },
        { ime: "Paket računa", cena: 12, znizanje: 0.1 }] },
    prenova: { znesek: 20000, om: 4, doba: 10, mesecno: 400, donos: 7, zavarovanje: 0, stroski: 0 },
    odplacilo: { ime: "Banka A", om: 3.5, doba: 30, stroski: 7, zacetek: "2026-01-15", euribor: [{ mesec: "2026-11", v: 2.973 }], pribitek: 1.5,
      osebe: [{ id: "o1", ime: "Plačnik 1", znesek: 100000, izredna: [] }, { id: "o2", ime: "Plačnik 2", znesek: 100000, izredna: [] }] },
    stanovanji: { skupno: { denar: 60000, doba: 30, om: 3.5, ltv: 80, agencija: 2, ddv: 22, notar: 0.5, banka: 500, dodatniOm: 7, dodatniDoba: 7, varcujem: 1000, povracilo: 12 },
      stanovanji: [
        { ime: "Stanovanje A", cena: 260000, provizija: 2, davek: 2, stroski: 250, prevoz: 40, prenova: 5000, manjkajociVKredit: false, m2: 58, km: 5, voznja: 20, ocene: { lokacija: 8, mir: 4, svetloba: 6, okolica: 7, razporeditev: 6 } },
        { ime: "Stanovanje B", cena: 230000, provizija: 0, davek: 2, stroski: 220, prevoz: 120, prenova: 15000, manjkajociVKredit: false, m2: 74, km: 18, voznja: 55, ocene: { lokacija: 6, mir: 9, svetloba: 8, okolica: 8, razporeditev: 7 } }] },
  };
  if (typeof module !== "undefined") module.exports = D;
  root.HUB_DEFAULTS = D;
})(typeof window !== "undefined" ? window : globalThis);
