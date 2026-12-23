# Bible date program

A TypeScript port of the calendar calculations in the Chronology-History Research Institute's 1986 BASIC programs, with a minimal web interface for converting dates. It converts days between ancient calendars, and finds the new moons of a year. The core library has no dependencies and runs in node or a browser.

```ts
import { convertDay, gregorianToDay, hebrewToDay, newMoons } from 'bibledateprogram'

const day = gregorianToDay({ year: -588, month: 7, day: 31 }) // 1246700. BC years are negative
convertDay(day) // the date in every calendar, as on the original's screen
convertDay(hebrewToDay({ year: 3413, month: 5, day: 7 }))
newMoons(5993) // the 12 or 13 months of a Hebrew year
```

Everything goes through a count of days since creation, the "A.M. day". Day 1 is Sunday, March 26, 4001 BC. There's an `…ToDay` function for each kind of date that the original let you enter, and a `dayTo…` function for each line that it displayed. To add days or weeks, add to the day. `addHebrewYears` adds years.

## Development

Needs node 24 or later.

```sh
pnpm install
pnpm test
pnpm typecheck
pnpm build      # library to dist/
pnpm build:web  # static site to site/
npm run dev     # local dev server (http://127.0.0.1:3000)
```

## The original

The `.BAS` files in `original/` aren't obfuscated. They're in GW-BASIC's tokenized format, so all of the source is recoverable, including the comments. It's in `decoded/`.

- `CALONE` converts dates.
- `MOONCVR` finds new moons.
- `MAINMENU` starts the other two.

## How it works

| Calendar | Calculation |
| --- | --- |
| Gregorian, Julian | Exact calendar arithmetic. |
| Hebrew | An average moon's age, from dividing the day by 29.530587, is the day of the month. Nisan is the last month with a new moon before April 7. |
| Seleucid, olympiads, jubilees, sabbath years | Counted from a Hebrew year: 3689, 3225, 2110 (Jacob), 2537 (Moses), and 2579. |
| Egyptian sliding | A 365-day cycle. |
| Egyptian fixed | A 365.25-day cycle from the rising of Sirius, on day 200 of the Julian year. |
| Islamic | Average 354.36704-day years from AD 622, with the Hebrew day of the month. |
| Priests | A cycle of 24 weeks from day 1101212. |
| New moons | Jean Meeus's formulas for the sun's and moon's positions, moved to Jerusalem's time. A month starts two days after the conjunction. |

The original could give different answers for the same day depending on which kind of date was typed in. Its manual says to always finish by entering the Gregorian date, so this works the way that did.

### Differences from the original

- **Hebrew, Islamic, and fixed Egyptian dates** are a day different up to 5% of the time. GW-BASIC rounded to single precision, which is only good to a fraction of a day at these sizes, so in recent centuries it repeated or skipped a Hebrew day every week or two.
- **Julian calendar dates** always agree with the Julian day number. The original's were a day or a year off 5% of the time.
- **Gregorian dates found from another calendar** are exact. The original's were a day off a third of the time, and it crashed on some.
- **Hebrew years found from an A.M., Julian, Islamic, or Egyptian day** are right. The original was a year off from January to March and in November and December.
- **Entering a Julian day ending in .75**, as the original displays them, gives the day it was displayed for.
- **Entering an olympiad** gives Tammuz 11. The original set the wrong variable, so it used whichever month was last on the screen.
- **Entering Egyptian dates** takes the epoch number that's displayed. The original wanted one higher.
- **The last day of a Hebrew month** is always numbered one more than the day before it. The original skipped from 28 to 30, or repeated 29, in 60% of months. Two dates in the book are a day different because of it: Ziv 30, 1657 and Tishri 30, 4068 are the 29th.
- **Fixed Egyptian leap years** have a sixth day at the end of the year, as the book describes. The original left it out and repeated a date on January 1 instead, so it was a day behind until July in half of all years. One date in the book is a day different because of it: Payni 17 in 1421 BC is the 18th.
- **Hebrew months around the new year** follow each other. The original used cutoffs to guess whether a year had a thirteenth month, and they didn't always agree. The day before Nisan 1 was always in Veadar, 1.5% of years had two Nisans, and 3% went back a month on January 1.
- **Day 0** of a Hebrew or Egyptian month is the last day of the month before.
- **New moon times** are one to three hours later, which starts 8% of months on a different day. The original's formula had two typos, so the times published in the PDFs are early. Line 30900 of `MOONCVR` had a misplaced parenthesis (`SN(84.11+16.209*T/11613)` instead of `SN(84.11+16.209*T)/11613`), which took two hours off. Line 6100 subtracted `.0161*SN(MP*2)` instead of adding it, which moved them by up to 46 minutes either way.
- **New moons** past midnight move to the next day, where the original could display `APR 0` or `24:58`. A year's last month has its actual length, and a 30th that is a sabbath is always listed.

### Oddities that are the same as the original

- `hebrewToDay` and `dayToHebrew` are separate estimates. Converting a date there and back is a day off 28% of the time, and a month off 5% of the time.

## Tests

- `manual.test.ts` and `book.test.ts` have the dates that are published in the two PDFs, including their screenshots of the program. A few of the book's are a day off from each other, and are marked.
- `original.test.ts` compares to output recorded from the original programs running in an emulator. `uv run test/fixtures/generate.py` records it again.
- `calendars.test.ts` checks the calendars against themselves and JavaScript's.
