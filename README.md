# Portfolio

**[jdds97.github.io/Portfolio](https://jdds97.github.io/Portfolio/)**, in [English](https://jdds97.github.io/Portfolio/), [Spanish](https://jdds97.github.io/Portfolio/es/) and [Dutch](https://jdds97.github.io/Portfolio/nl/).

I'm Jesús de Dios, a software engineer who works on backend and architecture. A list of technologies says little about how somebody works, so this page lets you try the ideas behind my projects. You press a button, and I build what happens behind it.

![Somebody presses Book on a phone. Behind it, a house in Seville with its front open: each room is lit when the booking gets there. Then the notices break, the message waits, and I fix it](docs/hero.webp)

## Things to try

| Part | What you do | What it says |
| --- | --- | --- |
| **The button** | Book a flat, or break a piece | A message can wait. The booking is already safe |
| **The canal** | Turn off a service | The other six keep working, and nothing gets lost |
| **The wall** | Look for the 28 reports that never arrived | "Sent" is not proof |
| **The missing booking** | Find the row that doesn't match | A good comparison saves opening everything |
| **The door** | Jump 24 hours with each fix | The mistake was mine, and so was the proper fix |
| **The barrier** | Choose what the robot tries | I use AI every day, with limits that are code |
| **The laptop** | Press a sticker | Where I used each tool |

![Seven canal houses, one for each service. Check-in goes dark, so the booking waits at its door. When the lights come back it goes in, and then to Locks](docs/canal.webp)

The canal follows the same rules as the real system: a service that is off keeps its messages, a repeated one counts once, and an old version never replaces a new one. The rules are in [`src/lib/canal.ts`](src/lib/canal.ts), without any drawing code, and [`tests/canal.test.mjs`](tests/canal.test.mjs) checks them.

## How it's built

Astro builds four static pages. The browser gets HTML, one style block and small TypeScript files. There is no UI framework and no animation library.

```text
src/content/     All the texts, one file for each language, with the same shape
src/components/  One component for each part of the page
src/lib/         Rules without the browser: the button, the canal, the wall
src/scripts/     What moves. It draws what src/lib decides
src/assets/art/  The drawings
tests/           Rules, texts and the built HTML
```

Some decisions, and why:

- **Rules and drawing are separate.** So the tests don't need a browser.
- **The wall is a canvas.** 1,727 elements with a magnifying glass on top were too many for the page.
- **Texts are typed.** If a language misses a sentence, the build fails. A test checks that the gaps, like `{n}`, are the same in the three.
- **No dates.** A page like this gets old quickly, so a test looks for years and months in the texts. Dates are in my CV.
- **`cssMinify` is off.** The minifier moves `animation-timeline` into the `animation` shorthand, and browsers then drop the whole rule. A test checks this too.

## Made for everyone

- All the text is there without JavaScript.
- With reduced motion, nothing flies and the games still work.
- What starts by itself plays once, and stops.
- Everything works with the keyboard, and changes are announced to screen readers.
- The first visit follows the language of the browser. If you choose another one, the page remembers it.
- The bulb in the header turns off the lights.
- Nothing makes a sound by itself. The techno in the last section starts with a button, and it stops when you leave that part.

## Run it

You need Node 22.23.4 or later.

```sh
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests, including a full build |
| `npm run check` | Types |
| `npm run build` | Build to `dist/` |
| `npm run preview` | Serve the build |
| `npm run check:live` | Open every project linked from the page and look for a text that has to be there. A status 200 is not enough |
| `npm run og` | Draw `public/og.png` again. It needs a build first, and Chrome, or `CHROME_PATH` |

`SITE_URL` and `BASE_PATH` set the address. For GitHub Pages:

```sh
SITE_URL=https://jdds97.github.io BASE_PATH=/Portfolio/ npm run build
```

## Credits

The drawings were made with Google's image model from my own descriptions, then cut out and put together with code. The fonts are [Dela Gothic One](https://fonts.google.com/specimen/Dela+Gothic+One) and [Onest](https://fonts.google.com/specimen/Onest), both with an open licence. The logos come from [Simple Icons](https://simpleicons.org) and [Devicon](https://devicon.dev), and they belong to their owners.
