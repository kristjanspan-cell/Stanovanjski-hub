# Stanovanjski HUB

Pripomoček za nakup stanovanja in stanovanjski kredit. Teče v celoti v brskalniku: brez namestitve in brez strežnika.

## Orodja

| Orodje | Kaj izračuna |
|---|---|
| **Kalkulator kredita** | Obrok z vodenjem in paketom, gotovina ob nakupu, kreditna sposobnost in koliko ostane od plače. |
| **Ponudbe bank** | Tri ponudbe drug ob drugi: gotovina, mesečno in skupaj preplačano. |
| **Produkti banke** | Ali se zavarovanje ali paket splača zaradi nižje obrestne mere. |
| **Prenova: kredit ali varčevanje** | Prenova takoj s kreditom ali najprej varčevanje, primerjava po 15 letih. |
| **Primerjava stanovanj** | Dve stanovanji drugo ob drugem: gotovina ob nakupu, strošek na mesec in skupaj v dobi kredita. |
| **Odplačevanje kredita** | Koliko je plačano, koliko še dolguješ in ali se je fiksna mera splačala. |

## Zagon

**Na svojem računalniku:** vse datoteke naj bodo v isti mapi. Odpri `index.html` v brskalniku.

**Na spletu z GitHub Pages:**

1. V repozitoriju odpri **Settings → Pages**.
2. Pod **Build and deployment** izberi **Deploy from a branch**, vejo `main` in mapo `/ (root)`, nato klikni **Save**.
3. Čez minuto ali dve je HUB dostopen na `https://<uporabniško-ime>.github.io/<ime-repozitorija>/`.

## Številke in zasebnost

- Začetne številke v `defaults.js` so izmišljeni okrogli primeri. V HUB-u jih zamenjaj s svojimi.
- Kar vpišeš, se shrani samo v tvojem brskalniku (`localStorage`). Na strežnik se nič ne pošilja, zato tvojih številk drugi obiskovalci ne vidijo.
- Pisave se naložijo z Google Fonts.

## Datoteke

| Datoteka | Vsebina |
|---|---|
| `index.html` | Vmesnik: vsa orodja, grafi in obrazci |
| `calc.js` | Izračuni: čiste funkcije brez DOM-a, formule prenesene iz Excel zvezkov |
| `defaults.js` | Začetne številke (primeri) |

## Omejitve

- Gumb **Shrani v PDF** deluje samo, ko je HUB odprt kot artefakt na claude.ai. Drugje namesto datoteke pokaže obvestilo.
- Izračuni so informativni. Dejanske pogoje kredita vedno preveri pri banki.
