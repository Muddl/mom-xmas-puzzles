# Puzzle corner

A small puzzle-discovery web app. Plain HTML, CSS and JavaScript, with nothing to install or build.

## Changing the puzzles

Everything you would normally change is in [`puzzles.js`](puzzles.js), with notes at the top.

1. Open `puzzles.js` on GitHub and tap the pencil.
2. Edit the text between the quote marks, or copy, change or delete a whole `{ ... },` block.
3. Commit. The site updates in a minute or two, and the app picks it up the next time it opens online.

If the page says the puzzles are "taking a little rest", `puzzles.js` has a typo, usually a missing
comma or quote. Fix it, or undo the last commit.

`helper` is who Amy texts when she asks for a puzzle. Links she adds herself stay on her own phone.

Each puzzle's drawing is in `pictures.js`, but an emoji works too. The word list for the Christmas word
search is at the top of `word-search.js`.

FreeCell, Tri Peaks and the jigsaw are built in, so they have no ads and work offline. They are
`cards.html` and `jigsaw.html`. The jigsaw pictures are in `jigsaw/`, listed at the top of `jigsaw.js`.

The Christmas look and the Christmas puzzles switch on and off by themselves each year. The dates are `christmasLook` in `puzzles.js`.

## Checking a change

`npm install` once, plus `npx playwright install chromium`. Then:

- `npm test` checks every feature in a phone-size browser.
- `npm run evidence` does the same and records a captioned video in `evidence/` (needs ffmpeg).
- `SITE=https://puzzles.wkaiser.com npm test` checks the live site.

GitHub runs the same tests and Lighthouse on every pull request (`.github/workflows/tests.yml`). The video is
under "Artifacts" on the run's page.

## Trying it on a computer

Run `python3 -m http.server` in this folder, then open http://localhost:8000.

## Hosting

GitHub Pages, from the root of the main branch. `CNAME` holds the custom address.
Fonts are Caprasimo and Alegreya Sans, under the SIL Open Font License (see `fonts/`).
