# The World Today — 27 November 2026

[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/aint965/news-image-20261127-xingchi/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/aint965/news-image-20261127-xingchi/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

A code-drawn newspaper front page that sums up the world news of
**Friday 27 November 2026** in one image.

Competition: [news-image-20261127 — Sum up 27 November's world news in one image](https://make.fun/bounty/news-image-20261127)

## What the image shows

- **Lead story — Kuwait:** Iranian drones struck an air-defence
  surveillance station in Kuwait; two Italian technicians were killed.
  Italy and Kuwait blame Iran; Iran denies any role.
- **Gaza:** Israel killed 10 people in Gaza; Hamas weighs its response.
- **United States:** a Thanksgiving nor'easter postponed the 100th Macy's
  Thanksgiving Day Parade to Saturday — the first postponement in its
  100-year history — leaving 900,000 homes without power and cancelling
  hundreds of flights.
- **United Kingdom:** net migration falls to its lowest since 1997
  (excluding the pandemic).
- **Sport:** World Chess Championship, Game 3 — Gukesh holds Sindarov in
  a marathon draw.
- **Ticker:** tanker capsizes off Ibiza (one dead), Depardieu to stand
  trial, Black Friday opens, Trump urges Putin to pull back.

## How it works

`main.ts` (Node 22, standard library only) draws the whole front page
in code: a hand-built 5×7 bitmap font for all text, flat vector shapes
for the masthead globes and the four story pictograms, and a small PNG
encoder built on `node:zlib` (CRC32 + deflate). No network, no clock,
no randomness — every run writes byte-identical output.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes a 1024×1024 PNG to `out/entry.png` (about 16 KB, well
under the 1 MiB limit).

## License

MIT — see [LICENSE](LICENSE).
