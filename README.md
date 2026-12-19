# LAYANG POS — Kite Courier over the Rooftops

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Siriusbounty/layang-pos-flight-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Siriusbounty/layang-pos-flight-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Senja di atas kota atap genteng. Kamu kurir layangan kantor pos: satu paket,
lima ring lentera antar-atap, satu benang yang tidak boleh putus — dan runway
atap bercahaya buat mendarat.

## Cara main

- **TAHAN SPACE / klik-tahan** — tarik benang: tegangan naik, layangan naik dan
  makin kencang. Tapi kalau over-tension kelamaan, benang **putus**.
- **LEPAS** — benang kendur: layangan turun pelan, lambat, dan aman.
- **A / D atau ← / →** — belok. **W / S atau gerak mouse** — pitch halus.
- **R** — terbang lagi. **M** — mute.

Antar paket lewat **5 ring lentera** berurutan (tengah ring = bonus skor),
jaga **integritas paket** (tikungan keras di benang tegang, nyaris nyangkut
genteng, dan hantaman gust merusaknya), awasi **angin gust menyamping**
(indikator panah di HUD — benang kendur lebih gampang keseret), lalu mendarat
pelan di **rooftop runway** kantor pos. Skor: ring + paket utuh + sisa
tegangan aman + waktu.

## Teknis

- Game statis di `game/` (canvas 2D pseudo-3D, proyeksi perspektif buatan
  sendiri), tanpa library luar, tanpa network — buka `game/index.html` di
  Chrome desktop dan langsung main.
- `main.ts` (Node 22, stdlib saja) menyalin `game/` + `screenshots/` ke
  `/output` (atau `MAKEFUN_OUTPUT_DIR`) dan menulis `dossier.json` pakai
  `buildDossier` dari `vendor/makefun-game.ts`.
- Suara WebAudio oscillator (angin, petik benang, lonceng ring) mulai setelah
  interaksi pertama.
