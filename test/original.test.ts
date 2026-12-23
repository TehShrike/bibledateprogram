import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { suite, test } from 'node:test'
import {
	convertDay, egyptianMonthName, egyptianToDay, gregorianToDay, hebrewMonthName, hebrewToDay, islamicMonthName,
	islamicToDay, julianDayToDay, newMoons, olympiadToDay, seleucidMonthName, seleucidToDay,
} from '../src/index.ts'
import { flatConversion } from './flatten.ts'

// Recorded from the original programs by fixtures/generate.py.
const original = JSON.parse(readFileSync(new URL('./fixtures/original-output.json', import.meta.url), 'utf8'))

suite('matches the original programs', () => {
	test('converting a Gregorian date to everything else', () => {
		for (const { gregorian, day, julianDay, monthNames, ...expected } of original.gregorian) {
			const label = `Gregorian ${gregorian.join('-')}`
			const [year, month, dayOfMonth] = gregorian
			assert.equal(gregorianToDay({ year, month, day: dayOfMonth }), day, label)
			assert.equal(julianDayToDay(julianDay), day, label)

			const { julian, ...actual } = flatConversion(day)
			// The original could display the last day of a month as day 0 of the next. There's a test for
			// what those should be in calendars.test.ts.
			const isHebrewDayZero = expected.hebrew[2] === 0
			const isEgyptianDayZero = expected.egyptianFixed[1] === 0
			if (isHebrewDayZero) {
				expected.hebrew = actual.hebrew
				// It has the Hebrew date's day of the month.
				expected.islamic = actual.islamic
			}
			if (isEgyptianDayZero) expected.egyptianFixed = actual.egyptianFixed
			assert.deepEqual(actual, { gregorian, ...expected }, label)

			if (!isHebrewDayZero && !isEgyptianDayZero) {
				const { hebrew, egyptianSliding, egyptianFixed, islamic, seleucid } = convertDay(day)
				const names = [
					hebrewMonthName(hebrew.year, hebrew.month),
					egyptianMonthName(egyptianSliding.month),
					egyptianMonthName(egyptianFixed.month),
					islamicMonthName(islamic.month),
				]
				if (seleucid) names.push(seleucidMonthName(seleucid.month))
				assert.deepEqual(names.map((name) => name.toUpperCase()), monthNames, label)
			}
		}
	})

	const entries: Record<string, (...input: number[]) => number> = {
		hebrew: (year, month, day) => hebrewToDay({ year: year!, month: month!, day: day! }),
		seleucid: (year, month, day) => seleucidToDay({ year: year!, month: month!, day: day! }),
		islamic: (year, month, day) => islamicToDay({ year: year!, month: month!, day: day! }),
		julianDay: (julianDay) => julianDayToDay(julianDay!),
		olympiad: (olympiad, year) => olympiadToDay({ olympiad: olympiad!, year: year! }),
		egyptian: (slidingMonth, slidingDay, fixedMonth, fixedDay, inputEpoch) => egyptianToDay({
			sliding: { month: slidingMonth!, day: slidingDay! },
			fixed: { month: fixedMonth!, day: fixedDay!, epoch: inputEpoch! - 1 },
		}),
	}
	for (const [kind, toDay] of Object.entries(entries)) {
		test(`finding a day from its ${kind} date`, () => {
			for (const { input, day } of original[kind]) {
				assert.equal(toDay(...input), day, `${kind} ${input.join('-')}`)
			}
		})
	}

	test('new moon times, other than being two hours early', () => {
		for (const { year, conjunctions } of original.newMoons) {
			const actual = newMoons(year)
			assert.equal(actual.length, conjunctions.length, `months in ${year}`)
			conjunctions.forEach((printed: number[], index: number) => {
				const minutesLater = minutesOf(actual[index]!.conjunction) - printedMinutes(printed)
				assert.ok(minutesLater >= 110 && minutesLater <= 130, `${year} month ${index + 1} is ${minutesLater} minutes later`)
			})
		}
	})
})

function minutesOf({ day, hour, minute }: { day: number; hour: number; minute: number }): number {
	return (day * 24 + hour) * 60 + minute
}

/** Handles the impossible values that the original could print, like "APR 0" and "24:58". */
function printedMinutes([year, month, day, hour, minute]: number[]): number {
	const firstOfMonth = gregorianToDay({ year: year!, month: month!, day: 1 })
	return minutesOf({ day: firstOfMonth + day! - 1, hour: hour!, minute: minute! })
}
