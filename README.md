# Puzzle Nook

[![Tests](https://github.com/Muddl/puzzle-nook/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/Muddl/puzzle-nook/actions/workflows/tests.yml)

**[puzzles.wkaiser.com](https://puzzles.wkaiser.com)**

A calm little place for daily puzzles. It suggests three each day, keeps about thirty more in sight, dresses up
for the holidays, and installs on a phone or tablet like any other app. There are no accounts, no tracking and no ads of its own.

It began as a Christmas present for my mom, who wanted something new to play beyond her usual daily puzzles, and she
opened it from a QR code in her card. I liked it too much to stop there.

![Four phones showing the home page at Christmas, Trim the Tree with its lights on, an egg hunt at the beach, and Sudoku in dark colors](docs/phones.webp)

## What it does

- **Three for today.** A warm-up, a thinker and a wind-down wait at the top each day, the same for everyone. Every other game
  is in sight below them.
- **More than twenty games of its own.** They have no ads and work offline.
- **How to play, in every one.** A button at the top opens a few plain steps with a small drawing.
- **A daily game to compare.** Nearly all of them start with one that's the same for everyone that day, and the result can be
  shared without giving anything away.
- **A few good ones from around the web.** Each says which website it opens.
- **Dressed for the day.** Christmas arrives on December 1 and leaves after January 6 by itself. Sixteen other American
  holidays bring their own colors, drawings, words and game pieces, and days of remembrance are quieter.
- **A garden that grows.** Every day with a puzzle finished adds a flower to the hillside at the bottom of the home page, with a different kind each month.
  There are no streaks to lose.
- **A shop that takes no money.** Finished puzzles earn petals, for a gnome in the garden, new colors for the rainbow, card backs and
  confetti, with something different for each holiday and season. Petals never run out, and nothing in it changes how a game plays.
- **Light or dark**, or the same as the phone.
- **Made for people who aren't technical.** It has big buttons and short sentences, and follows the iPhone's text
  size and the device's Reduce Motion setting.
- **For the whole family.** Each person's name, favorites and saved games stay on their own device, and can be moved to
  another with a link or a code to scan. There's no account, because the link itself holds everything.

| | Its own games |
| --- | --- |
| Words | Word Search, Little Crossword, Word Quilt (swap letters until six words read right), Word Wreath (find the words in six letters), Secret Saying (an old saying in a number code) |
| Trivia and logic | Trivia, Sudoku in three levels, Cozy Mystery (follow the clues to who did it), Flower Beds (one flower in every row, column and bed), Hidden Pictures (numbers say which squares to fill), Calendar Blocks (fit nine wooden blocks so only today’s date still shows) |
| Cards, tiles and fun | Solitaire (Klondike, turning one card or three), FreeCell, Tri Peaks, Scorpion, Matching Tiles (mahjong solitaire that nobody can get stuck in), Untangle (slide the flowers until no strings cross), Picture Pairs (turn over two that match), and something to decorate and send as a picture: a tree and a gingerbread house at Christmas, a snowman in January, an egg at Easter, a pumpkin at Halloween and a cake in between |
| Pictures and places | Hide and Seek (small things hidden in a picture, and a candy cane, egg or ghost hunt and more on holidays), Jigsaw, Pin the Place (tap the map where you think it is) |

![The home page in spring, on the Fourth of July and on Halloween in dark colors, and the Petal Shop with a gnome and a birdbath in the garden](docs/looks.webp)

## How it's built

Plain HTML, CSS and JavaScript, with no framework and no build step. The app should keep working for years without
upkeep, and changing a puzzle should be possible from a phone.

Some of the more interesting parts:

- **Offline without going stale.** The [service worker](sw.js) tries the network first and falls back to its saved
  copy after 1.5 seconds, so changes show up quickly and a weak signal doesn't leave anyone waiting.
- **Installing on an iPhone.** Websites can't ask to be installed there, so the app shows the steps for that
  version of iOS. The installed app doesn't share storage with Safari, so the welcome waits until after installing
  and nobody has to do it twice. Chrome on Android gets a real install button.
- **Card games that can be won.** Solitaire, Tri Peaks and Scorpion deals are solved before they're dealt, and FreeCell skips the one
  classic deal that can't be won. The rules in [`card-rules.js`](card-rules.js) are kept apart from the drawing
  code. The same solvers check the deals, give the hints and let the tests play full games.
- **Logic puzzles that never need a guess.** [`flower-beds.js`](flower-beds.js) makes a new garden each day and works it
  out the way a person would, one certain step at a time. A garden that would need a guess is thrown away, and the
  same reasoning gives the hints. Sudoku and Cozy Mystery are made the same way, so a hint can always say why.
- **A mahjong that can't be lost.** [`tiles.js`](tiles.js) deals by taking the stacks apart two tiles at a time, with each
  picture on exactly two. So any pair you clear can only open things up, and it needs no solver, undo or reshuffle.
- **A crossword a day from one list of words.** [`crossword.js`](crossword.js) fills a new grid from about 1,750 friendly
  words and clues, stepping back whenever it gets stuck. Words take turns sitting out, so none comes back too soon.
- **One set of parts.** Every color is named for what it does, once, in [`styles.css`](styles.css), so dark mode and each
  holiday only swap the values. [`pieces.html`](https://puzzles.wkaiser.com/pieces.html) shows the shared colors, buttons, switches and movements.
- **Holidays by rule.** [`holidays.js`](holidays.js) works out the dates that move, such as Easter and Thanksgiving, so there
  is no calendar to update.
- **A jigsaw cut on the spot.** [`jigsaw.js`](jigsaw.js) cuts each picture into interlocking pieces in the browser,
  sized for the screen, and moves the loose pieces beside the picture when a tablet is turned.

I set the direction and priorities, and built it with [Claude Code](https://claude.com/claude-code).

## How it's tested

More than 300 tests use the app the way a person would. Each is a short story in plain language, in
[`tests/features`](tests/features), so anyone can read what the app promises to do:

```gherkin
Scenario: The same game open twice keeps what was done in both
  Given it is 10 AM on February 2, 2027
  And they have Little Crossword open twice
  And they get further in the second copy, with the first out of sight
  When they go back to the first copy
  Then it shows what was done in the second, and they can carry on
```

[Playwright](https://playwright.dev) acts each one out in a real browser. They slide cards and jigsaw
pieces, play card games through to a win, turn a tablet halfway through a puzzle, and cut the connection. They
cover light and dark, Christmas and everyday, phones, three sizes of tablet, computers and very large text.

[GitHub Actions](.github/workflows/tests.yml) runs them on every pull request, in WebKit (the engine inside Safari) as
an iPhone and in Chromium as an Android tablet held both ways. It keeps a captioned video of the
whole run, under "Artifacts" on the run's page. An accessibility check opens every page, sheet and finished game in light and dark, holidays included. It tests them against
WCAG 2.2 AA with [axe](https://github.com/dequelabs/axe-core), then tries a keyboard, a narrow screen, tap sizes and reduced motion. It also runs Lighthouse, and fails below 95 for accessibility or
best practices, or below 90 for performance. A [security scan](.github/workflows/security.yml) checks the code and the
test packages with CodeQL and `npm audit`.

Moving to another device leaves the browser, so [another check](.github/workflows/devices.yml) tries it on real phone
software when that part changes, or when it's started by hand under Actions. Apple's iPhone simulator adds the app to
the Home Screen, carries a copy there from Safari, and checks that Messages keeps the links whole. An Android emulator
taps a link in a text and opens it in Chrome, and Apple's barcode reader looks at pretend photos of the code. None of
them has a real camera, a real phone number or the iMessage service, and the simulator can't tap a link in Messages,
so try those by hand after a big change. A new iPhone version can move the buttons it taps.

On December 23, 2026, the four live pages checked scored 99 or 100 for performance, and 100 for accessibility and best
practices. The SEO score is low on purpose: it's made for family, so it asks search
engines not to list it.

## Running it

```sh
python3 -m http.server     # then open http://localhost:8000
```

To run the tests:

```sh
npm install
npx playwright install chromium webkit
npm test                                     # everything, in the engines of Safari and Chrome
npm run accessibility                        # screen readers, keyboards, colors and tap sizes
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
| The puzzles, the Christmas dates, a greeting for a day of your own, and who gets a text when someone asks for a puzzle | `puzzles.js` |
| The holidays: their dates, greetings, colors, drawings and words | `holidays.js`, and their colors in `styles.css` |
| The "What's new" list | `news.js` |
| Trivia questions, sayings, places and word sets | `trivia-questions.js`, `sayings.js`, `places-map.js`, `wreath-words.js` |
| The "How to play" words | the bottom of `guides.js` |
| The small drawing for a puzzle (an emoji works too) | `pictures.js` |
| The words and themes in the word search | the top of `word-search.js` |
| Your pick for the family on the home page | `pick.js`, by way of <https://puzzles.wkaiser.com/letter.html?pick>. Make the puzzle there and it copies the whole file for you to paste on GitHub. To pick a game from the list instead, add a line such as `{ from: "2027-02-14", days: 1, game: "Word Wreath" }`. Only people who can merge here can put one up. Never merge a pick someone else sent in without opening it first |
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
| Every check fails months later, before the tests start | The test tools have aged. Run `npm install -D @playwright/test@latest @axe-core/playwright@latest`, and use the newest versions of the actions named in `.github/workflows/` |
| `Security scan (packages)` fails | A test tool needs an update: `npm audit fix`. The site itself doesn't use any packages |
| Any other check fails | Open it to see which test failed, and what it expected. Nothing is live until you merge |

[`AGENTS.md`](AGENTS.md) explains how the parts work and why, for whoever picks this up next, person or AI agent.

It's hosted on GitHub Pages from the root of `main`, and `CNAME` holds the address. The fonts are Caprasimo and
Alegreya Sans, under the SIL Open Font License (see [`fonts/`](fonts)).

## License

The code is under the [MIT License](LICENSE). The fonts keep their own license, above.
