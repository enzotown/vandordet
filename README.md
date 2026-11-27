# Vänd på ordet

Kotten visar ett ord i bild och säger det. Under bilden står ordet med första ljudet i en
egen ruta, och i bricklådan ligger brickor med första ljud. Barnet drar en bricka till ordet
och hör ett helt nytt ord bli till: **hatt → katt → ratt → natt**.

Spelet tränar **fonembyte** — att byta ut det första ljudet i ett ord — steget efter rim och
stavelser i den fonologiska trappan (Lundberg & Herrlin: "klarar fonembyte"). Bara några
brickor bildar riktiga ord; `p` + `att` blir `patt`, och appen säger vänligt att det inte blev
något ord. Ingen förlust, ingen tidspress, inga minuspoäng.

## Familjerna

| familj | ord |
| --- | --- |
| -us  | mus, hus, grus, ljus |
| -att | hatt, katt, ratt, natt |
| -o   | ko, sko, bo, bro |

Fyra ord per familj, tre familjer, sedan fest där alla tolv ord kan tryckas på och höras igen.
Första ljudet i första familjen är utdraget (m, h, lj, gr) eftersom det är lättare att höra än
korta ljud som t och k.

## Filer

- `index.html` — skal, iPad-metataggar, manifest
- `app.js` — allt spel: canvas, ljud (WebAudio), röst, drag och släpp, testkrok `window.__vo`
- `kotten.js` — figuren (KOTTEN.drawAtFeet)
- `ljud/` — 29 färdiga röstfiler från Shipholm + `lines.js` (mening → fil)
- `sw.js` — cache-first, `kotten-vandordet-v1`
- `icon-180.png`, `icon-512.png`, `delningsbild.png`, `manifest.webmanifest`
- `larare.html` — lärarsida (Lgr22, vad som tränas)

## Testkrok

```js
__vo.start()            // börja spela
__vo.state()            // familj, ord, funna ord, brickor kvar, fel
__vo.apply('k')         // lägg brickan k som om barnet drog den
__vo.dragTo('gr')       // riktig dragning med pointer-händelser
__vo.brick('h')         // brickan h:s position
__vo.skip()             // hoppa vidare till nästa familj
```

Testat i 834×1194 och 1194×834, riktiga PointerEvents, noll JS-fel i `window.__errs`.