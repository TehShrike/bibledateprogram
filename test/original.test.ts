import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { suite, test } from 'node:test'
import {
	convertDay, egyptianMonthName, egyptianToDay, gregorianToDay, hebrewMonthName, hebrewToDay, islamicMonthName,
	islamicToDay, julianDayToDay, newMoons, olympiadToDay, seleucidMonthName, seleucidToDay,
} from '../src/index.ts'
import { flatConversion } from './flatten.ts'

// Recorded from the original programs by fixtures/generate.py. They rounded to single precision, which
// moved some of their dates by a day.
const original = JSON.parse(readFileSync(new URL('./fixtures/original-output.json', import.meta.url), 'utf8'))

suite('matches the original programs', () => {
	test('converting a Gregorian date to everything else', () => {
		let sameHebrew = 0
		let sameEgyptian = 0
		for (const { gregorian, day, julianDay, monthNames, ...expected } of original.gregorian) {
			const label = `Gregorian ${gregorian.join('-')}`
			const [year, month, dayOfMonth] = gregorian
			assert.equal(gregorianToDay({ year, month, day: dayOfMonth }), day, label)
			assert.equal(julianDayToDay(julianDay), day, label)

			const { julian, ...actual } = flatConversion(day)
			const isSameHebrew = String(actual.hebrew) === String(expected.hebrew)
			const egyptianFixed = String(expected.egyptianFixed)
			if (isSameHebrew) {
				sameHebrew++
			} else {
				const difference = Math.abs(actual.hebrew[2] - expected.hebrew[2])
				assert.ok(difference <= 1 || difference >= 28, `${label}: ${expected.hebrew} became ${actual.hebrew}`)
				if (actual.hebrew[0] !== expected.hebrew[0]) {
					// The original began some years twice, a month apart.
					assert.deepEqual([actual.hebrew[0], actual.hebrew[1]], [expected.hebrew[0] - 1, 13], label)
					const { olympiad, jubileeAfterJacob, jubileeAfterMoses, sabbathYear } = actual
					Object.assign(expected, { olympiad, jubileeAfterJacob, jubileeAfterMoses, sabbathYear })
				}
				// These have the Hebrew date's day of the month.
				const { hebrew, islamic, seleucid } = actual
				Object.assign(expected, { hebrew, islamic, seleucid })
			}
			// The original left out the sixth intercalary day of leap years, and repeated a date on January 1 to
			// make up for it, so it was a day behind in the first half of some Julian years.
			const isBeforeThoth1 = julian[1] < 7 || (julian[1] === 7 && julian[2] < 19)
			const isBehind = isBeforeThoth1 && [0, 3].includes(Math.abs(julian[0] + 4000) % 4)
			const originalDay = isBehind ? day - 1 : day
			if (String(flatConversion(originalDay).egyptianFixed) === egyptianFixed) {
				sameEgyptian++
			} else {
				// It could display the last day of a month as day 0 of the next.
				const neighbors = [originalDay - 1, originalDay + 1].map((neighbor) => String(flatConversion(neighbor).egyptianFixed))
				assert.ok(expected.egyptianFixed[1] === 0 || neighbors.includes(egyptianFixed), label)
			}
			expected.egyptianFixed = actual.egyptianFixed
			assert.deepEqual(actual, { gregorian, ...expected }, label)

			if (isSameHebrew && String(actual.egyptianFixed) === egyptianFixed) {
				const conversion = convertDay(day)
				const { hebrew, islamic, seleucid } = conversion
				const names = [
					hebrewMonthName(hebrew.year, hebrew.month),
					egyptianMonthName(conversion.egyptianSliding.month),
					egyptianMonthName(conversion.egyptianFixed.month),
					islamicMonthName(islamic.month),
				]
				if (seleucid) names.push(seleucidMonthName(seleucid.month))
				assert.deepEqual(names.map((name) => name.toUpperCase()), monthNames, label)
			}
		}
		assertMostlySame(sameHebrew, original.gregorian.length)
		assertMostlySame(sameEgyptian, original.gregorian.length)
	})

	const entries: Record<string, (...input: number[]) => number> = {
		hebrew: (year, month, day) => hebrewToDay({ year: year!, month: month!, day: day! }),
		seleucid: (year, month, day) => seleucidToDay({ year: year!, month: month!, day: day! }),
		islamic: (year, month, day) => islamicToDay({ year: year!, month: month!, day: day! }),
		olympiad: (olympiad, year) => olympiadToDay({ olympiad: olympiad!, year: year! }),
		julianDay: (julianDay) => julianDayToDay(julianDay!),
	}
	for (const [kind, toDay] of Object.entries(entries)) {
		test(`finding a day from its ${kind} date`, () => {
			let same = 0
			for (const { input, day } of original[kind]) {
				const actual = toDay(...input)
				if (actual === day) same++
				else assert.equal(actual, day - 1, `${kind} ${input.join('-')}`)
			}
			if (kind === 'julianDay') assert.equal(same, original[kind].length)
			else assertMostlySame(same, original[kind].length)
		})
	}

	test('finding a day from its egyptian dates', () => {
		for (const { input, day } of original.egyptian) {
			const [slidingMonth, slidingDay, fixedMonth, fixedDay, inputEpoch] = input
			const epoch = inputEpoch - 1
			const actual = egyptianToDay({
				sliding: { month: slidingMonth, day: slidingDay },
				fixed: { month: fixedMonth, day: fixedDay, epoch },
			})
			// The years it finds in the first three epochs are ones where the original was a day behind.
			const isBeforeThoth1 = (fixedMonth - 1) * 30 + fixedDay > 166
			assert.equal(actual, isBeforeThoth1 && epoch <= 3 ? day - 1 : day, input.join('-'))
		}
	})

	test('new moon times, other than being one to three hours early', () => {
		for (const { year, conjunctions } of original.newMoons) {
			const actual = newMoons(year)
			assert.equal(actual.length, conjunctions.length, `months in ${year}`)
			conjunctions.forEach((printed: number[], index: number) => {
				const minutesLater = minutesOf(actual[index]!.conjunction) - printedMinutes(printed)
				assert.ok(minutesLater >= 65 && minutesLater <= 170, `${year} month ${index + 1} is ${minutesLater} minutes later`)
			})
		}
	})
})

function assertMostlySame(same: number, total: number): void {
	assert.ok(same / total >= 0.9, `only ${same} of ${total} are the same`)
}

function minutesOf({ day, hour, minute }: { day: number; hour: number; minute: number }): number {
	return (day * 24 + hour) * 60 + minute
}

/** Handles the impossible values that the original could print, like "APR 0" and "24:58". */
function printedMinutes([year, month, day, hour, minute]: number[]): number {
	const firstOfMonth = gregorianToDay({ year: year!, month: month!, day: 1 })
	return minutesOf({ day: firstOfMonth + day! - 1, hour: hour!, minute: minute! })
}
