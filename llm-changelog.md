# LLM changelog

Bugs in the original 1986 BASIC programs that Claude fixed while porting them to TypeScript. Line numbers refer to the listings in `decoded/`.

## Fixed after the port

These changed what the port calculated, so each has its own commit.

### New moons were two hours early: [`e5106f1`](https://github.com/TehShrike/bibledateprogram/commit/e5106f1ea17482f72ced4300b5081907bf9ccf38)

Line 30900 of `MOONCVR` has a misplaced parenthesis: `SN(84.11+16.209*T/11613)` instead of `SN(84.11+16.209*T)/11613`. That left a correction to the moon's position about 1 degree too big, and made every new moon 1.9 to 2.1 hours early.

- In a sample of modern years, the average error compared to PyEphem went from 2 hours to 7 minutes.
- About 8% of months start on a different day, because late night new moons move past midnight.
- The new moon times published in both PDFs have the error in them.

### Rounding moved dates by a day: [`c30c8bd`](https://github.com/TehShrike/bibledateprogram/commit/c30c8bd20fa63fcc00b863ea340bcfac1fd11f28)

GW-BASIC stored numbers in single precision, which is only good to a fraction of a day at the size of these day counts. In recent centuries it repeated or skipped a Hebrew day every week or two. It also skipped days of the fixed Egyptian calendar. The port had reproduced the rounding, and now doesn't round.

- Up to 10% of results moved, depending on the calendar, nearly always by one day.

### The last day of Hebrew months was misnumbered: [`1ed8b02`](https://github.com/TehShrike/bibledateprogram/commit/1ed8b024047b1f1b38a2487a69b97c1b78e1b963)

The last day of a month was numbered 29 or 30 by a cutoff (lines 44900-45000 and 46400-46500 of `CALONE`) that didn't take the day before it into account. 60% of months skipped from 28 to 30 or repeated 29. The last day is now numbered by the old moon's age, like the rest of the month.

- Two dates published in the book changed: Ziv 30, 1657 and Tishri 30, 4068 are now the 29th.

### Hebrew months were wrong around the new year: [`a8c5452`](https://github.com/TehShrike/bibledateprogram/commit/a8c5452adac8c5ccfa54e4d05f51df1a6e265166)

The original used cutoffs to guess whether a year had a thirteenth month (lines 43800-47000 of `CALONE`), and they didn't always agree with each other. Months are now counted from the new moon that began the year. In the 6101 years from 0 to 6100:

- The day before Nisan 1 was always in Veadar, even when the year had no thirteenth month.
- 93 years had two Nisans.
- 188 years went back a month on January 1.

Every Hebrew date from creation to AD 2100 now follows the one before it. No published dates changed.

### A term in the new moon formula had the wrong sign: [`d948b7b`](https://github.com/TehShrike/bibledateprogram/commit/d948b7b552c5a6c5609fda902e06ec74ea588689)

Line 6100 of `MOONCVR` subtracts `.0161*SN(MP*2)`, which should be added. It moved new moons by up to 46 minutes either way.

- The new moons of 1993 went from up to 47 minutes off to within 5 minutes of PyEphem's.

### Fixed Egyptian leap years were missing a day: [`ca84dad`](https://github.com/TehShrike/bibledateprogram/commit/ca84dadf4bb13cc487725af8bdd97421474d0bcd)

The book says that the days at the end of a fixed Egyptian leap year were "six days long". The original left out the sixth, and repeated a date on January 1 of the Julian year to get back in step. In half of all years, it was a day behind from January until Thoth 1 in July. Dates are now counted straight through from Thoth 1.

- `egyptianToDay` had the same error. Dates from January to July in the first three epochs now convert to a day earlier.
- `egyptianToDay` now finds the year to within four years, instead of three.
- One date published in the book changed: Payni 17 in 1421 BC is now the 18th.

## Fixed in the port itself

These were never in the TypeScript version. They're all part of [`9ef1ee9`](https://github.com/TehShrike/bibledateprogram/commit/9ef1ee97cbeec25f902cc7d0808a1e4c1b6906d5).

### Calendar conversions (`CALONE`)

- **Gregorian dates found from another calendar** were a day off about a third of the time, and some inputs crashed the program. It divided by an average year length, and checked for BC leap years without allowing for there being no year 0 (lines 41000-42300).
- **Hebrew years found from an A.M., Julian, Islamic, or Egyptian day** were a year too high from January to March, and a year too low in November and December (lines 19300-19400).
- **Julian calendar dates** contradicted the Julian day number beside them 5% of the time. They were labeled with the Gregorian year, and used the Gregorian calendar's leap days.
- **Julian days ending in .75**, which is how the program displayed them, could convert to the day before the one they were displayed for.
- **Entering an olympiad** set `MM` instead of `HM` (line 31100), so it used whichever Hebrew month was left over from the last conversion. It now uses month 4, Tammuz.
- **Entering an Egyptian epoch** needed a number one higher than the one displayed, because the list of epochs (line 4100) starts one earlier than the display does.
- **Day 0** could be displayed for the last day of a Hebrew or fixed Egyptian month, such as "VEADAR 0".

### New moons (`MOONCVR`)

- **Impossible dates and times** could be displayed, such as "APR 0", "24:58", and "16:60".
- **Some years couldn't be calculated.** Years 0, 1280, and 2540 were the ones found in a sample of 200.
- **Weekdays were wrong** after the second new moon of a December that had two (line 41100).
- **The last month of a year** was given 29 or 30 days without looking at when the next month began.
- **A sabbath on the 30th** was left out if the new moon was before 4 PM or so (line 45078).

## Known and not fixed

- `hebrewToDay` and `dayToHebrew` are separate estimates that don't always agree. That's waiting on a decision.
