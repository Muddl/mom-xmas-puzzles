# Puzzle Corner

[![Tests](https://github.com/Muddl/mom-xmas-puzzles/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/Muddl/mom-xmas-puzzles/actions/workflows/tests.yml)

**[puzzles.wkaiser.com](https://puzzles.wkaiser.com)**

A Christmas present for my mom, who wanted something new to play beyond her usual daily puzzles. She opens it from
a QR code in her card. It suggests a puzzle for the day, keeps about two dozen more a tap or two away, and installs
on a phone or tablet like any other app.

![Four phones showing the home page at Christmas, a half-finished jigsaw, Matching Tiles, and a finished Hidden Picture of a Christmas tree](docs/phones.webp)

## What it does

- **A puzzle for today.** A new pick waits at the top each day, the same for everyone, and the kind of puzzle changes
  from day to day.
- **Fourteen games of its own**, with no ads, that work offline: Solitaire, FreeCell, Tri Peaks, a jigsaw, a word search,
  a logic puzzle called Flower Beds, Hidden Pictures, where numbers say which squares to fill until a picture appears,
  Matching Tiles, a mahjong solitaire with little drawings that nobody can get stuck in, a Little Crossword, Word Quilt, where
  letters are swapped until six words read right, Word Wreath, where words hide in six letters, Secret Saying, where an old
  saying is written in a number code, Pin the Place, where a pin goes on a map, and trivia. The
  word search has Christmas words in season, and a new theme each day the rest of the year, with its own words on holidays.
- **About two dozen more around the web.** They're good free ones, and each says which website it opens.
- **A daily game to compare.** Each of its own games starts with one that's the same for everyone that day, and the
  result can be shared without giving anything away.
- **No impossible card games.** Solitaire and Tri Peaks deals are solved by the app before they're dealt, and
  FreeCell skips the one classic deal that can't be won.
- **Dresses for the season.** The Christmas look and puzzles arrive on December 1 and leave after January 6 by
  themselves. Snowflakes drift by at Christmas, and petals the rest of the year.
- **Made for people who aren't technical.** It has big buttons and short sentences, and follows the iPhone's text
  size and the device's Reduce Motion setting.
- **For the whole family.** Each person's name, favorites and saved games stay on their own device. There are no
  accounts, no tracking and no server.

![The home page side by side on a tablet at Christmas and on a phone in spring](docs/looks.webp)

## How it's built

Plain HTML, CSS and JavaScript, with no framework and no build step. The app should keep working for years without
upkeep, and changing a puzzle should be possible from a phone.

Some of the more interesting parts:

- **Offline without going stale.** The [service worker](sw.js) tries the network first and falls back to its saved
  copy after 1.5 seconds, so changes show up quickly and a weak signal doesn't leave anyone waiting.
- **Installing on an iPhone.** Websites can't ask to be installed there, so the app shows the steps for that
  version of iOS. The installed app doesn't share storage with Safari, so the welcome waits until after installing
  and nobody has to do it twice. Chrome on Android gets a real install button.
- **Solvers for the card games.** The rules in [`card-rules.js`](card-rules.js) are kept apart from the drawing
  code. The same solvers check the deals, give the hints and let the tests play full games.
- **Logic puzzles that never need a guess.** [`flower-beds.js`](flower-beds.js) makes a new garden each day and works it
  out the way a person would, one certain step at a time. A garden that would need a guess is thrown away, and the
  same reasoning gives the hints.
- **A mahjong that can't be lost.** [`tiles.js`](tiles.js) deals by taking the stacks apart two tiles at a time, with each
  picture on exactly two. So any pair you clear can only open things up, and it needs no solver, undo or reshuffle.
- **A crossword a day from one list of words.** [`crossword.js`](crossword.js) fills a new grid from about 630 friendly
  words and clues, stepping back whenever it gets stuck. Words take turns sitting out, so none comes back too soon.
- **A jigsaw cut on the spot.** [`jigsaw.js`](jigsaw.js) cuts each picture into interlocking pieces in the browser,
  sized for the screen, and moves the loose pieces beside the picture when a tablet is turned.

I set the direction and priorities, and built it with [Claude Code](https://claude.com/claude-code).

## How it's tested

More than 100 [Playwright](https://playwright.dev) tests use the app the way a person would. They slide cards and jigsaw
pieces, play card games through to a win, turn a tablet halfway through a puzzle, and cut the connection. They
cover both looks, phones, three sizes of tablet, computers and very large text.

[GitHub Actions](.github/workflows/tests.yml) runs them on every pull request, in WebKit (the engine inside Safari) as
an iPhone and in Chromium as an Android tablet held both ways. It keeps a captioned video of the
whole run, under "Artifacts" on the run's page. It also runs Lighthouse, and fails below 95 for accessibility or
best practices, or below 90 for performance. A [security scan](.github/workflows/security.yml) checks the code and the
test packages with CodeQL and `npm audit`.

On December 23, 2026, the four live pages checked scored 99 or 100 for performance, and 100 for accessibility and best
practices. The SEO score is low on purpose: it's a present, so it asks search engines not to list it.

## Running it

```sh
python3 -m http.server     # then open http://localhost:8000
```

To run the tests:

```sh
npm install
npx playwright install chromium webkit
npm test                                     # everything, in the engines of Safari and Chrome
npm run evidence                             # the same, recorded to evidence/run.mp4 (needs ffmpeg)
npm run evidence -- -g "welcome"             # only the tests whose names match
SITE=https://puzzles.wkaiser.com npm test    # against the live site
```

## Changing the puzzles

Nearly everything you would change is in [`puzzles.js`](puzzles.js), with notes at the top. It can all be done on
GitHub, even from a phone.

1. Open `puzzles.js` on GitHub and tap the pencil.
2. Edit the text between the quote marks, or copy, change or delete a whole `{ ... },` block.
3. Tap **Commit changes**, choose to start a pull request, and wait about ten minutes for the checks.
4. When they're green, tap **Merge**. The site updates in a minute or two, and the app picks it up the next time it
   opens online.

| To change | Look in |
| --- | --- |
| The puzzles, the Christmas dates, the holiday greetings, and who gets a text when someone asks for a puzzle | `puzzles.js` |
| The small drawing for a puzzle (an emoji works too) | `pictures.js` |
| The words and themes in the word search | the top of `word-search.js` |
| The words and clues in the Little Crossword | `crossword-words.js` |
| The small pictures in Hidden Pictures | the top of `hidden-pictures.js` |
| The drawings and table shapes in Matching Tiles | the top of `tiles.js` |
| The jigsaw pictures | `jigsaw/`, listed at the top of `jigsaw.js` and in `sw.js` |
| The preview shown when the link is sent in Messages | `icons/share.png` and the top of `index.html` |

## Looking after it

It can be left alone. The daily puzzles and the Christmas look go by the calendar and never run out, and GitHub renews
the site's certificate. The one thing that has to stay paid is the `wkaiser.com` domain, so keep its auto-renew on.

| If this happens | Do this |
| --- | --- |
| An outside game disappears, or starts asking for money | Delete its block in `puzzles.js`. Nothing else needs changing |
| The page says the puzzles are "taking a little rest" | `puzzles.js` has a typo, usually a missing comma or quote. Fix it, or open the last merged pull request and tap **Revert** |
| An update breaks something | Open its pull request and tap **Revert**, then merge that. The site goes back in a minute or two |
| A check takes far longer than usual, or stops while installing a browser | GitHub's downloads are slow. Give it up to an hour, then open the check and choose **Re-run failed jobs** |
| Every check fails months later, before the tests start | The test tools have aged. Run `npm install -D @playwright/test@latest`, and use the newest versions of the actions named in `.github/workflows/` |
| `Security scan (packages)` fails | A test tool needs an update: `npm audit fix`. The site itself doesn't use any packages |
| Any other check fails | Open it to see which test failed, and what it expected. Nothing is live until you merge |

[`AGENTS.md`](AGENTS.md) explains how the parts work and why, for whoever picks this up next, person or AI agent.

It's hosted on GitHub Pages from the root of `main`, and `CNAME` holds the address. The fonts are Caprasimo and
Alegreya Sans, under the SIL Open Font License (see [`fonts/`](fonts)).

## License

The code is under the [MIT License](LICENSE). The fonts keep their own license, above.
