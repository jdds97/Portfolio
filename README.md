# Portfolio

Personal site of Jesús de Dios, Python backend engineer. One static page and a 404, built with Astro and plain CSS. No JavaScript reaches the browser.

## Commands

Needs Node 22.23.4 or later.

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Local server at `localhost:4321` |
| `npm run build` | Build to `dist/` |
| `npm run preview` | Serve the build |
| `npm test` | Sheet, exercise, built HTML and live check tests |
| `npm run check` | Type check |
| `npm run check:live` | Check the live projects |
| `npm run og` | Redraw `public/og.png` (needs `google-chrome`, or set `CHROME_PATH`) |

## SITE_URL and BASE_PATH

They set Astro's `site` and `base`. Defaults: `https://jdds97.github.io` and `/`.

```sh
SITE_URL=https://jdds97.github.io BASE_PATH=/Portfolio/ npm run build
```

## check:live

Sends one `GET` to each project in `src/data/projects.json` and requires status 200 **and** an expected text on the page. It writes the date and result to `src/data/live-check.json`, which the page reads, and exits 1 if any project fails. Run it before building, and commit the file.
