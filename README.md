# Taglia e Verticalizza

Un programma gratuito di [FreeShelf](https://freeshelf-it.github.io/) per trasformare un video orizzontale in un video verticale pronto per Reels, TikTok e Shorts.

**Usalo qui: https://freeshelf-it.github.io/taglia-e-verticalizza/**

- Taglia il video tenendo solo il pezzo che ti serve
- Formato 9:16, 4:5, 1:1 o 16:9, con sfondo sfocato, a tutto schermo (scegli tu l'inquadratura) o con bande colorate
- Sottotitoli automatici (Whisper, direttamente nel browser), modificabili, in quattro stili; importa ed esporta file SRT
- Titolo in alto
- Esporta in MP4 (H.264 + AAC) a 1080p o 720p, **senza filigrana**

Tutto avviene nel browser: il video non viene caricato su nessun server. Funziona meglio con Chrome o Edge su computer.

## Come funziona

- `index.html` – interfaccia, taglio, anteprima ed esportazione (con [Mediabunny](https://mediabunny.dev/))
- `disegno.js` – disegna ogni fotogramma: la stessa funzione serve per l'anteprima e per il video finale
- `trascrivi.js` – riconoscimento vocale con Whisper tramite Transformers.js, in un worker
- `vendor/` – librerie e caratteri inclusi, con le loro licenze in `vendor/LICENZE.txt`

Il codice è sotto licenza MIT.
