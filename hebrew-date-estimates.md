# `hebrewToDay` and `dayToHebrew` disagree

In `src/hebrew.ts`, `hebrewToDay` and `dayToHebrew` are not inverses. Across A.M. years 0–6100, converting an A.M. day to a Hebrew date and back is a day off 28% of the time and a month off 5% of the time.

Before building an interface, you need to decide whether to make `hebrewToDay` the exact inverse of `dayToHebrew`, or leave both functions alone and have the interface echo typed Hebrew dates.

## Background

Both functions count average lunations of 29.530587 days from creation, with each new moon at `lunation * 29.530587` in A.M. days. They disagree because they come from two separate routines in `decoded/CALONE.txt`. `dayToHebrew` descends from lines 42410–47100 and has since been fixed so every Hebrew date follows the one before it. `hebrewToDay` still uses the formula from lines 36900–37600, without GW-BASIC's single-precision rounding.

| | `dayToHebrew` | `hebrewToDay` |
| --- | --- | --- |
| Original routine | `CALONE.txt` 42410–47100 (fixed) | `CALONE.txt` 36900–37600 |
| Nisan's new moon | Last before Gregorian day 97 (April 7; April 6 in leap years) | `floor(year * 12.368268 + 0.5)` |
| Nisan window | About day 67.5 to 97 | About day 67.5 to 99.7 (drifts slightly) |
| Month start (day 1) | First day moon is at least 0.96 days old | Separate year (`+ 0.62`) and month (`+ 0.5`) roundings |
| Month lengths | Follow each month's new moon | Same 30- and 29-day pattern every year |

## Which new moon starts the year

`firstLunation` in `dayToHebrew` picks the last new moon before the 97th day of the Gregorian year. `hebrewToDay` picks the new moon nearest a whole number of solar years after creation (`floor(year * 12.368268 + 0.5)`). Its window shifts slightly over time because 12.368268 lunations is 365.2422 days while the average Gregorian year is 365.2425 days.

Over A.M. years 0–6100, they pick different new moons in 318 of 6101 years (5.2%): `hebrewToDay` is a month later in 317 years and a month earlier in 1. The rate falls from 7.6% in the first millennium to 3.4% in years 5000–5999.

For example, `dayToHebrew` starts A.M. 5978 on March 10, 1978, while `hebrewToDay` starts it on April 9, 1978. Veadar 27, 5978—which `dayToHebrew` gives for March 26, 1979—is converted by `hebrewToDay` to April 24, 1979, which displays as Nisan 27, 5979.

## Which day starts the month

`dayToHebrew` checks each month's own new moon: day 1 is the first day the moon is at least 0.96 days old. `hebrewToDay` rounds once for the year (`floor(lunations * 29.530587 + 0.62)`) and again for the month (`floor((month - 1) * 29.530587 + 0.5)`), giving the same pattern of 30- and 29-day months every year.

When both agree on Nisan, 29% of months still start on a different day: `hebrewToDay` is a day early in 27% and a day late in 2%, differing more in odd-numbered months than even-numbered ones. For example, `hebrewToDay` converts Adar 21, 5992 to March 14, 1993, which displays as Adar 20; `dayToHebrew` gives Adar 21 for March 15.

## Why original users did not notice

In `decoded/CALONE.txt`, Hebrew entry (lines 13300–14300) converted the input to an A.M. day and jumped straight to printing (lines 19410–20000) without recalculating the Hebrew date, printing the typed date back unchanged. The original manual (`original/README.PDF`, page 12) tells users to enter the Gregorian date shown on screen and shift it by a day if the resulting Hebrew date is not the one they wanted.

## Published dates and `newMoons()`

Of 70 distinct A.M. day and Hebrew date pairs published in the two PDFs, 42 fit both functions, 9 fit only `dayToHebrew`, 9 fit only `hebrewToDay`, and 10 fit neither. They do not settle which is right.

`newMoons()` in `src/new-moons.ts` uses a third rule, starting the year with the real, not average, new moon nearest March 19. In a sample of every fifth year (1221 years), it started a month before `dayToHebrew` in 153 years (about 1 in 8) and a month before `hebrewToDay` in 211.

## Options

1. **Make `hebrewToDay` the exact inverse of `dayToHebrew`.** What someone types is what they see. Of the 9 published dates fitting only `hebrewToDay`, 8 would move a day later than published, and Tishri 30, 4068 would no longer exist, because that month has 29 days. The 9 fitting only `dayToHebrew` would start matching. One shifted date is the dedication of the Tabernacle, Nisan 1, 2541, which the book puts on A.M. day 928088 (a Saturday) and which would become a Sunday. You would also need to decide how to handle nonexistent dates that `hebrewToDay` currently accepts, such as Veadar in a 12-month year or day 30 of a 29-day month.
2. **Leave the functions alone and echo typed Hebrew dates in the future interface**, as the original did. This keeps the original's results, but the displayed Hebrew date changes when the same day is reached another way.

Aligning `newMoons()` with whichever rule is chosen is a separate decision.

The current recommendation is option 1, done before an interface is built, pending your decision.
