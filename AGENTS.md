# Notes for anyone picking this up, person or agent

A daily puzzle app that began as a Christmas present, live at https://puzzles.wkaiser.com. The [README](README.md) says what it does,
how to change the puzzles and what to do when something breaks. This file has the rules and reasons that aren't obvious
from the code.

## Who it's for

People who aren't technical, on their own phones and tablets. iPhones come first, then Android tablets. Keep it calm,
with big buttons, short plain sentences and little scrolling. Don't add accounts, tracking, ads, or anything that needs
a server.

## Before you change anything

- **Merging to `main` publishes the site.** `main` only takes pull requests. Leave the merge to the owner unless they
  have said to do it.
- **The address can't change.** It's printed in a QR code on a card.
- **The repo is public.** No phone numbers, email addresses or family details in code, tests, pictures or pull requests.
- **No build step and no libraries in the app.** It's plain HTML, CSS and JavaScript, so it keeps working untouched. The
  packages in `package.json` are only for tests.
- **The security policy blocks inline scripts and `<style>`.** It's a tag at the top of each page, and only allows files
  from this site. Links to other websites are fine.

## Where things are

| File | What it does |
| --- | --- |
| `puzzles.js` | The puzzle list, the Christmas dates and the special days. Most changes happen here |
| `holidays.js` | The other American holidays: dates, greetings, drawings, and what each game does for them |
| `index.html`, `app.js` | The home page, menus, welcome, options and install steps |
| `styles.css` | Every color, by name and for each look, and the pieces pages share: buttons, sheets, switches, letter keys, the finished note |
| `pieces.html`, `pieces.css`, `pieces.js` | A page that shows the shared colors, pieces and movements, in light and dark. Nothing links to it. Look there before making a new one, and add new shared ones to it |
| `news.js` | The "What’s new" list in the footer. Add a line for anything people can see or play, and nothing else |
| `look.js` | Shared by every page: the saved name, animations on or off, and the Christmas look. It also rests movements that never end, out of sight or after twenty seconds without a touch, to save the battery |
| `dark.js` | Light or dark colors. It's the last thing in the head and has no `defer`, so nothing shows before the colors are right. It also says so when a script doesn't arrive |
| `daily.js` | Shared by our own games: the day's shared puzzle, the finished note with another game to go on to, sharing a result, planting the garden, bringing a hint into sight (`reveal`), the small movements, `ripple`, which spreads over the board from the last move, and `sparkle`, the ring of petals for something that is surely right. Never use that where it would give an answer away, as in the crossword |
| `guides.js` | The "How to play" button and sheet in every game of ours, with the words and a small drawing for each. A new game needs its own there. When a game changes how it's played, change its guide too |
| `garden.js` | Your garden, on the home page: a flower for each day with a puzzle finished, and the twelve drawings, one a month |
| `shop.html`, `shop.css`, `shop.js`, `shop-things.js`, `card-backs.css` | The Petal Shop: things for the garden, rainbows, card backs and confetti, for petals earned by playing. What's in it, the prices and what someone has are in `shop-things.js`, which the home page and `saves.js` read too. The card backs are drawn in `card-backs.css`, which the card games and Picture Pairs load, and the confetti in `daily.js` |
| `cards.html`, `cards.js`, `card-rules.js` | The card games. The rules and solvers are apart from the drawing code. `?turn=3` is Solitaire turning three cards at a time, with its own deal each day |
| `jigsaw.html`, `jigsaw.js`, `jigsaw/` | The jigsaw and its pictures. A test checks that no two pieces of a picture look alike |
| `word-search.html`, `word-search.js` | The word search: Christmas words in season, a theme a day the rest of the year, and the day's own words on a holiday |
| `flower-beds.html`, `flower-beds.css`, `flower-beds.js` | Flower Beds, the daily logic puzzle. Every garden has one answer, and never needs a guess |
| `hidden-pictures.html`, `hidden-pictures.css`, `hidden-pictures.js` | Hidden Pictures. The pictures are drawn in letters at the top of the script, and a test checks each can be worked out from its numbers |
| `tiles.html`, `tiles.css`, `tiles.js` | Matching Tiles, like mahjong solitaire. Each picture is on exactly two tiles, and that is why nobody can get stuck |
| `crossword.html`, `crossword.css`, `crossword.js`, `crossword-words.js` | Little Crossword. The words and clues are in their own file, with Christmas’s and each holiday’s own, and a new grid is filled from them each day |
| `trivia.html`, `trivia.css`, `trivia.js`, `trivia-questions.js` | Trivia, seven questions a day. `?set=christmas` asks the Christmas ones. The questions are in their own file. The `_MORE` lists there, in `places-map.js` and in `crossword-words.js` join in from December 26, 2026, so nothing changed on Christmas Eve. On a holiday it asks that day's own seven, from `TRIVIA_HOLIDAYS` |
| `quilt.html`, `quilt.css`, `quilt.js` | Word Quilt. Six crossing words with their letters mixed up, made from a word list each day. On holidays the first is one of that holiday’s crossword words |
| `wreath.html`, `wreath.css`, `wreath.js`, `wreath-words.js` | Word Wreath. Words hidden in six letters. The sets are in their own file, with one for each holiday, and the other real words that count as extras |
| `saying.html`, `saying.css`, `saying.js`, `sayings.js` | Secret Saying, a number code. The sayings are proverbs, or lines from carols and stories old enough to be in the public domain. Check the wording of a new one at a source. Each holiday has its own, in `SAYINGS_HOLIDAYS` |
| `places.html`, `places.css`, `places.js`, `places-map.js` | Pin the Place, six places a day on a map. The places, both maps and the sums that turn latitude and longitude into a spot are in `places-map.js` |
| `sudoku.html`, `sudoku.css`, `sudoku.js` | Sudoku, in three levels (`?level=medium`, `?level=hard`). Each is made by taking numbers away for as long as it can still be worked out without guessing, and the same steps give the hints |
| `mystery.html`, `mystery.css`, `mystery.js`, `mystery-art.js` | Cozy Mystery, a who-did-it with four people, places and things. Their faces and pictures are in `mystery-art.js`, so a new neighbor, place or thing needs one there. Each can be worked out one clue at a time, and the same steps give the hints |
| `seek.html`, `seek.css`, `seek.js`, `seek-things.js`, `seek-places.js` | Hide and Seek, in the jigsaw's pictures. `node tests/find-hiding-places.mjs` works out where each thing can hide, so run it after changing a picture or a drawing. On Christmas and most holidays it's a hunt for ten of one thing (`hunt` and `huntOn` in `holidays.js`) |
| `decorate.html`, `decorate.css`, `decorate.js`, `decorate-scenes.js` | Trim the Tree and a gingerbread house (`?scene=house`) at Christmas, a snowman in January, an egg at Easter, a pumpkin at Halloween and a cake otherwise (`craftOn` in `holidays.js`). Free play with no right answer, so it's `daily: false`. It stays from day to day, and is sent as a picture. The scenes and what goes on them are in `decorate-scenes.js` |
| `untangle.html`, `untangle.css`, `untangle.js`, `untangle-pictures.js` | Untangle. Each tangle starts as a picture with no crossings, then gets mixed up, so there's always a way. A finished one glides into a drawing. The drawings, and which holiday has which, are in their own file, eleven points each |
| `pairs.html`, `pairs.css`, `pairs.js` | Picture Pairs, twenty cards face down. The pictures come from `seek-things.js` and `holidays.js` |
| `letter.html`, `letter.css`, `letter.js` | Make a puzzle: a word search in someone's own words with a note inside, drawn by `word-search.js`. The whole puzzle is in the link after the `#`, which never reaches a website. A maker trying their own is known by `tried` on their device, never by anything in the link. A long link has a dash every hundred letters, because an iPhone's Messages cuts one that runs on without them. Links already sent have to keep opening, with and without the dashes, so keep reading version 1 of them, and keep `build` in `word-search.js` giving the same grid |
| `pick.js` | "Wade's pick", a made puzzle, or a game from the list by name, at the top of the home page for everyone for a few days. It's public, so no family details in its words or note, and never write one in someone's name. `letter.html?pick` writes the file. GitHub's sign-in is the only lock, on purpose: a page can't keep a password secret. A link that isn't in the file never says "pick", whoever signed it |
| `move.html`, `move.css`, `move.js`, `saves.js`, `qr.js` | Moving to another device, from Options. The whole copy travels in a link after the `#`, which browsers never send to a website, or in a QR code. `saves.js` decides what goes along and checks everything that comes in. `qr.js` only draws the code |
| `play.js` | Shared by the games from trivia on: saving, today's and extra puzzles, and the letter keys. Start a new game with it |
| `sw.js` | Offline use |
| `tests/features/` | Every test, in plain language: a `.feature` file for each part of the app. `accessibility.feature` is whether everyone can use it |
| `tests/features/steps/` | The code each line runs. `setup.mjs` has the lines many scenarios share and the `@tags` for kinds of device, `person.mjs` the browsers people use, and `tools.mjs` what several files need |
| `tests/moving/` | Moving, on Apple's iPhone simulator and an Android emulator, and the code as a camera sees it. Only GitHub can run most of it, in `devices.yml`. It isn't needed for a merge |
| `tests/devices/` | Adding the app to the Home Screen in Apple's iPhone simulator, from Safari and the ways Chrome and Firefox do it, and from Chrome on an Android phone and tablet. `devices.yml` runs it on GitHub. The real Chrome and Firefox can't be had for Apple's simulator, so a small stand-in passes on what each of them does |

## How the daily puzzles work

- Everything comes from the calendar date on the device, so there's no list of dates to run out.
- **Today's three** are a warm-up, a thinker and a wind-down (`when` in `puzzles.js`), and always our own games. Each kind goes round
  its own list by the day's number, so adding or removing a puzzle changes the days from then on. `specialDays`, or a holiday, puts its puzzle in
  its own part of the three. December 24 to 29 are set, so the first days are gentle.
- **The home page** shows every game of ours, and the name of a kind opens its menu. Someone’s favorites are the first row, once there are any. Games on other websites have one menu of their own, which is where the word about ads is. The home page
  leaves today's three in `three`, so the note in a finished game can offer the next one.
- `daily: false` marks a puzzle that isn't the same for everyone each day, or is a hard one to be handed, like Scorpion. It's never one of today's three.
- **Our own games** make random numbers from the date (`daily.from`), so everyone gets the same one. Changing the numbers
  fed to it, the word list, or the dealing rules changes that day's puzzle, so people who haven't updated yet would get
  a different one until they do.
- Finishing is remembered on the device for that day only. Another website can't tell us, so there we show an "I finished
  it" button once the puzzle has been opened.
- **A game someone has finished before has a quieter page.** The line about how to play goes, since "How to play" has it, and the line about the day stops
  explaining itself. `daily.js` keeps the list in `known`, by file name (and `?game=` for the cards), and puts the class `knows` on the page. A new game needs
  nothing but `daily.note` and an `id="day" class="day"` line in its header. It never changes as a game ends, or the board would jump.
- The garden keeps how many were finished on each day, and nothing else. It never mentions a day that was missed, on purpose.

## How the Petal Shop works

- A finished puzzle earns a petal. The day's first three and the pick earn two, up to eight a day (`earn` in `daily.js`). An extra puzzle in
  the same game earns nothing. Days from before the shop count one for each puzzle in the garden.
- **It's never for real money, and never a reason to worry.** Nothing expires, goes up in price, sells out or needs a streak, and a missed day is never mentioned.
  Everything in it is only for looks.
- What's left is what was earned less what was given (`balance`), so there's no total that could go wrong. `petals` never goes down for a day.
- What someone chose shows all year, over the season's look. With nothing chosen, things follow the season as before.
- **Some things are only there for a holiday or a season** (`SEASONS` in `shop-things.js`). They come back every year at the same price, the page says so, and
  whoever has one keeps it all year. The days of remembrance have nothing for sale, on purpose. There's always at least one season on, and a test goes through four years to check.
- Seven things fit in the garden at once (`SPOTS`). An eighth puts away the one that's been out longest, and says so.
- On the hill, everything stands by the width of the page (`margin-bottom` in `styles.css`), clear of the cottage and behind the flowers. In the shop’s window the middle stays free for
  the season’s drawing. A drawing moves if part of it has the class `spins`, `hovers`, `floats`, `glows`, `breathes` or `blinks`. Keep it to a few, since the phone redraws them all the time.
- A card back that has a pattern leaves out the picture in the middle of Picture Pairs (`--own` in `card-backs.css`).
- An id in `shop-things.js` is how a thing is saved, so it can't change. A new price only counts for people who don't have it yet.

## How the Christmas look works

- It follows `christmasLook` in `puzzles.js`: December 1 to January 6, every year. `look.js` puts the class `christmas`
  on the page, and `styles.css` does the rest.
- Puzzles marked `christmas: true` only show while it's on, and `christmas: false` only while it's off. The Christmas
  pictures in the jigsaw, Hidden Pictures and Matching Tiles do the same, and so do the Christmas words in Little Crossword.
- The Home Screen icon is one design all year, because iPhones seem to keep the one from the day it was added.
- That icon is in two places, `icons/apple-touch-icon.png` and `apple-touch-icon.png`. Firefox on an iPhone doesn't pass on the page's link to it,
  so the iPhone has to find it at the top of the site. A test checks they're the same.

## How the other holidays work

- `holidays.js` lists each one with its date, how many days early the look begins, its colors, drawings and words. Dates that
  move, like Easter, are worked out, so there's nothing to update. `window.holiday` is today's, or null.
- Each has a look in `styles.css` (`on-halloween` and so on), a drawing under the rainbow, a word search on the day, seven trivia questions and a secret saying, often a hunt in Hide and Seek, and its
  own pieces in Matching Tiles. Its drawings come down with the confetti too, and New Year’s and the Fourth of July have fireworks (`fireworks`). Some also have a jigsaw, a hidden picture, a case in Cozy Mystery, or
  something of their own to grow in Flower Beds and Untangle, and each has a drawing a finished tangle turns into. `pieces.html` can put on any of the looks.
- Days of remembrance are quieter: the page names the day under the greeting, and the petals stay.
- A holiday’s colors are for the rainbow, the buttons and the cottage. The grass, trees and stems stay green, in `.village` and `.days`.
- During the Christmas look only New Year's joins in, and it keeps the tree.

## How the dark look works

- Light, Dark or Same as phone, picked in Options and saved as `colors`. It starts light, even on a dark phone.
- `dark.js` puts the class `dark` on the page, and `styles.css` gives each color name another value. So use the names, such as
  `var(--paper)`, and never a plain color. White words go on `--button` and `--good`, which stay deep in both looks.
- Things a game is played with, such as cards and tiles, keep their light faces.

## Things that will catch you out

- **A new file has to be listed in `sw.js`,** or it won't work offline. No version number needs changing.
- **A weak signal is waited for once.** `sw.js` asks the internet first, for up to a second and a half. A page is a dozen
  files, one after another, so once a file has been slow the rest come from the saved copies for a minute, and are fetched in the background.
- **`dark.js` goes after the styles, and stays without `defer`.** Safari waits for the styles before a plain script, but not before a `defer` one, so
  without it the games could lay themselves out before their styles arrive.
- **Every other script says `defer`.** Without it, the security policy makes Chrome ask for them one after another, which
  doubles the wait on a weak signal.
- **Old and new files can mix.** On a slow connection right after an update, a device may use a saved copy of one file
  with a new copy of another. Scripts have to cope with an older neighbor. There are tests for it. It's also why the
  word search, Flower Beds, Hidden Pictures, Matching Tiles and Little Crossword each carry the same few lines for getting
  back to today's puzzle, rather than sharing them: a new game file would break beside an old `daily.js`.
- **Saved games must survive an update.** They're in `localStorage`: `cards-solitaire`, `cards-solitaire-three`, `cards-freecell`, `cards-peaks`, `cards-scorpion`,
  `jigsaw`, `wordSearch`, `flowers`, `pictures`, `tiles`, `crossword`, `trivia`, `trivia-christmas`, `quilt`, `wreath`, `saying`, `places`, `sudoku-gentle`, `sudoku-medium`, `sudoku-hard`, `sudoku-level`, `mystery`, `untangle`, `pairs`, `letter`, `three`, `petals`, `shop`, `seek`, `decorate`, `decorate-house`, `favorites`, `added`, `finished`, `known`, `garden`, `name`, `animations`, `colors`, `news`, `welcomed` and
  `installShown`. Keep reading the old shape if you change one. If the word search's puzzles come out differently, raise `LAYOUT`
  in `word-search.js`, so old marks don't land on the wrong letters.
- **A copy from another device is untrusted.** Anyone can make a link. `saves.js` rebuilds each part from checked values, so a new game
  goes in its `GAMES` with a check of its own, and a test fails until it's there. It only adds to what's on the device. Keep reading old
  copies, since people may have kept the message. Raise `VERSION` only when an older app couldn't read a new copy safely.
  `letter`, `three` and `known` stay behind on purpose: nothing in them is precious. `sudoku-level` goes along, or a Medium one on the go would seem lost behind an untouched Gentle one.
- **An iPhone's Messages cuts a link with a long stretch and no dash in it.** 300 letters in a row were fine and 400 weren't, however long the
  link was (iOS 26.2). The rest turns into plain words that nobody can tap. So our long links have a dash every hundred letters.
- **Older tablets skip any CSS line with a unit they don't know,** such as `svh` or `cqw`. Put the same line with `vh`, `rem` or
  `px` before it.
- **Text follows the size set on the phone,** up to about double. Use `rem` for text, and expect lines to wrap.
- **`@media (min-width:40rem)` doesn't follow the text size, but `rem` in a width does.** So a phone on its side with large text still gets the two columns:
  give the words' column a limit in `vw` too, or the board has nothing left. Look at a new game that way.
- **A double tap's second touch lands on what came under the finger.** `daily.js` ignores it on the finished note and the buttons for a new puzzle.
- **Phones can clear saved data to make room.** `look.js` asks them not to, on installed copies only, because some browsers would
  show the person a question.
- **An iPhone Home Screen app doesn't share storage with Safari.** That's why the install steps come first and the
  welcome waits for the installed app. It's also why a moved copy that opens in Safari has to be copied and pasted into the app.

## Testing

Every feature has a test that uses the app the way a person would. Add one with each change, and run it before opening a
pull request. The commands are in the README.

- **To add a test,** write a scenario in the `.feature` file for that part of the app, then run it: `npm test -- --project=phone -g "its name"`.
  If a line has no code yet, the run stops and shows what to add to the file of the same name in `steps/`. Use a shared line when there is one,
  such as `it is 10 AM on December 24, 2026` or `they open Sudoku`. The words are matched across every file, so no two lines can say the same thing with different code.
- Write a line about what the person does or sees, not about the code. What one line leaves for the next goes in `kept`.
- `@tablet` also runs a scenario on Android tablets, and `@android` keeps it off the iPhone. `@fail` is for a known problem that isn't fixed yet.
- List a new game in `OURS` in `tests/helpers.mjs`, and write its guide in `guides.js`. The general checks and the accessibility check then include it: offline, large text, older tablets,
  today's puzzle for everyone, and more.
- Tests set their own dates, so they don't go stale.
- Don't name a particular outside game in a test. Use `outsideGame(page)`, so that removing a puzzle breaks nothing.
- After tapping a link to another of our pages, use `follow(page, link)`. WebKit can lose track of the page otherwise.
- `CHROMIUM=/path/to/chromium` uses a browser that's already installed. WebKit has to come from
  `npx playwright install webkit`.
- A random deal can hide a problem. After touching the card games, add `--repeat-each 3`.

## Choices already made

- **Not in search engines, on purpose.** It's for family, so pages say `noindex` and Lighthouse's SEO score is low.
  `robots.txt` still allows visits, since a blocked search engine would never see `noindex`, and link previews need them.
- **Few ads.** Outside games are on well-kept sites with light ads. When a good game's site was covered in them, we
  dropped it or built our own.
- **No default name.** Everyone in the family types their own.
- **Asking for a puzzle writes a text message** for the person to send. They choose the contact, so no number is stored.
- **No `security.txt` or `agents.txt`.** The first needs its expiry date renewed, and the second isn't a standard.
- **No scheduled jobs.** The checks run when something changes. GitHub also pauses schedules after 60 quiet days.
