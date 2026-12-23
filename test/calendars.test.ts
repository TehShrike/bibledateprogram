import assert from 'node:assert/strict'
import { suite, test } from 'node:test'
import {
	addHebrewYears, convertDay, dayToEgyptianFixed, dayToEgyptianSliding, dayToGregorian, dayToHebrew,
	dayToIslamic, dayToJulian, dayToJulianDayNumber, dayToOlympiad, dayToWeekday, egyptianToDay, gregorianToDay,
	hebrewToDay, islamicToDay, julianDayToDay, newMoons, olympiadToDay,
} from '../src/index.ts'

const LAST_DAY = gregorianToDay({ year: 2100, month: 12, day: 31 })

suite('calendars', () => {
	test('Gregorian dates and Julian days convert back to the same day', () => {
		for (let day = -1000; day <= LAST_DAY; day += 13) {
			assert.equal(gregorianToDay(dayToGregorian(day)), day)
			assert.equal(julianDayToDay(dayToJulianDayNumber(day)), day)
			assert.equal(julianDayToDay(dayToJulianDayNumber(day) - 0.25), day)
		}
	})

	test('Gregorian dates and weekdays agree with JavaScript', () => {
		const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
		const newYear1970 = gregorianToDay({ year: 1970, month: 1, day: 1 })
		for (let day = 1; day <= LAST_DAY; day += 17) {
			const date = new Date((day - newYear1970) * 24 * 60 * 60 * 1000)
			const astronomicalYear = date.getUTCFullYear()
			assert.deepEqual(dayToGregorian(day), {
				year: astronomicalYear > 0 ? astronomicalYear : astronomicalYear - 1,
				month: date.getUTCMonth() + 1,
				day: date.getUTCDate(),
			})
			assert.equal(dayToWeekday(day), weekdays[date.getUTCDay()])
		}
	})

	test('the Gregorian calendar began the day after October 4, 1582 on the Julian one', () => {
		const day = gregorianToDay({ year: 1582, month: 10, day: 15 })
		assert.deepEqual(dayToJulian(day - 1), { astronomicalYear: 1582, month: 10, day: 4 })
	})

	test('1 BC is followed by AD 1', () => {
		assert.equal(gregorianToDay({ year: 1, month: 1, day: 1 }) - gregorianToDay({ year: -1, month: 12, day: 31 }), 1)
	})

	test('every day has a valid date in every calendar', () => {
		for (let day = 1; day <= LAST_DAY; day += 7) {
			const { hebrew, egyptianSliding, egyptianFixed, islamic } = convertDay(day)
			for (const [date, months] of [[hebrew, 13], [egyptianSliding, 13], [egyptianFixed, 13], [islamic, 12]] as const) {
				assert.ok(date.month >= 1 && date.month <= months, `day ${day}: month ${date.month}`)
				assert.ok(date.day >= 1 && date.day <= 30, `day ${day}: day ${date.day}`)
			}
		}
	})

	test('the end of a month that the original displayed as day 0 of the next', () => {
		// Veadar 0
		const adar = gregorianToDay({ year: -3945, month: 3, day: 7 })
		assert.deepEqual(dayToHebrew(adar), { year: 55, month: 12, day: 30 })
		assert.deepEqual(dayToHebrew(adar + 1), { year: 55, month: 13, day: 1 })
		// Athyr 0
		const phaopi = gregorianToDay({ year: -3997, month: 8, day: 15 })
		assert.deepEqual(dayToEgyptianFixed(phaopi - 1), { epoch: 1, month: 2, day: 29 })
		assert.deepEqual(dayToEgyptianFixed(phaopi), { epoch: 1, month: 2, day: 30 })
		assert.deepEqual(dayToEgyptianFixed(phaopi + 1), { epoch: 1, month: 3, day: 1 })
	})

	test('Hebrew dates convert back to within two days, or that far from a month', () => {
		for (let day = 1; day <= LAST_DAY; day += 101) {
			const difference = Math.abs(hebrewToDay(dayToHebrew(day)) - day)
			assert.ok(difference <= 2 || (difference >= 28 && difference <= 32), `day ${day} is ${difference} off`)
		}
	})

	test('every Hebrew date follows the one before it', () => {
		let previous = dayToHebrew(0)
		for (let day = 1; day <= LAST_DAY; day++) {
			const date = dayToHebrew(day)
			if (date.day > 1) {
				assert.deepEqual(date, { ...previous, day: previous.day + 1 }, `day ${day}`)
			} else {
				assert.ok(previous.day === 29 || previous.day === 30, `day ${day}`)
				if (date.month > 1) assert.deepEqual(date, { ...previous, month: previous.month + 1, day: 1 }, `day ${day}`)
				else assert.ok(date.year === previous.year + 1 && previous.month >= 12, `day ${day}`)
			}
			previous = date
		}
	})

	test('every Hebrew year begins from March 9 to April 8', () => {
		for (let day = 1; day <= LAST_DAY; day++) {
			const hebrew = dayToHebrew(day)
			if (hebrew.month !== 1 || hebrew.day !== 1) continue
			const { year, month, day: dayOfMonth } = dayToGregorian(day)
			assert.equal(hebrew.year, year < 0 ? year + 4001 : year + 4000)
			assert.ok((month === 3 && dayOfMonth >= 9) || (month === 4 && dayOfMonth <= 8), `${month}/${dayOfMonth}`)
		}
	})

	test('fixed Egyptian years have 365 days, and 366 every fourth year', () => {
		const lengths: number[] = []
		let previous = dayToEgyptianFixed(0)
		let thoth1: number | null = null
		for (let day = 1; day <= LAST_DAY; day++) {
			const { month, day: dayOfMonth } = dayToEgyptianFixed(day)
			if (month === previous.month) {
				assert.equal(dayOfMonth, previous.day + 1, `day ${day}`)
			} else {
				assert.ok(dayOfMonth === 1 && month === (previous.month % 13) + 1, `day ${day}`)
				assert.ok(previous.month === 13 ? previous.day === 5 || previous.day === 6 : previous.day === 30, `day ${day}`)
			}
			if (month === 1 && dayOfMonth === 1) {
				if (thoth1 !== null) lengths.push(day - thoth1)
				thoth1 = day
			}
			previous = { epoch: 0, month, day: dayOfMonth }
		}
		const firstLeapYear = lengths.indexOf(366)
		assert.ok(firstLeapYear < 4)
		lengths.forEach((length, year) => assert.equal(length, year % 4 === firstLeapYear ? 366 : 365))
	})

	test('an Egyptian double date converts to a day with that fixed date', () => {
		for (let day = 1; day <= LAST_DAY; day += 101) {
			const { epoch, ...fixed } = dayToEgyptianFixed(day)
			// Not every year has a sixth intercalary day.
			if (fixed.day === 6 && fixed.month === 13) continue
			const found = egyptianToDay({ sliding: dayToEgyptianSliding(day), fixed: { epoch, ...fixed } })
			const { epoch: _, ...foundFixed } = dayToEgyptianFixed(found)
			assert.deepEqual(foundFixed, fixed, `day ${day}`)
		}
	})

	test('Egyptian double dates convert back to within four years', () => {
		for (let day = 1; day <= LAST_DAY; day += 101) {
			const found = egyptianToDay({ sliding: dayToEgyptianSliding(day), fixed: dayToEgyptianFixed(day) })
			const years = Math.abs(found - day) / 365.25
			// The calendars line up again when an epoch turns, so those days could belong to either end of it.
			assert.ok(years < 4.1 || (years > 1455.9 && years < 1461.1), `day ${day} is ${years} years off`)
		}
	})

	test('olympiads convert back to the same year within a month of when the games start', () => {
		for (let olympiad = 1; olympiad <= 700; olympiad++) {
			for (let year = 1; year <= 4; year++) {
				assert.deepEqual(dayToOlympiad(olympiadToDay({ olympiad, year }) + 30), { olympiad, year })
			}
		}
	})

	test('adding Hebrew years keeps the month and day', () => {
		const passover = hebrewToDay({ year: 4030, month: 1, day: 15 })
		assert.equal(addHebrewYears(passover, 40), hebrewToDay({ year: 4070, month: 1, day: 15 }))
		assert.equal(addHebrewYears(passover, -4030), hebrewToDay({ year: 0, month: 1, day: 15 }))
	})

	test('the new moons of 1993 are within ten minutes of the real ones', () => {
		// Universal time, from PyEphem.
		const real = [
			[3, 23, 7, 14], [4, 21, 23, 49], [5, 21, 14, 7], [6, 20, 1, 52], [7, 19, 11, 24],
			[8, 17, 19, 28], [9, 16, 3, 10], [10, 15, 11, 36], [11, 13, 21, 34], [12, 13, 9, 27],
		] as const
		const months = newMoons(5993)
		real.forEach(([month, day, hour, minute], index) => {
			const { conjunction } = months[index]!
			const realHours = gregorianToDay({ year: 1993, month, day }) * 24 + hour + minute / 60
			const jerusalemHours = conjunction.day * 24 + conjunction.hour + conjunction.minute / 60
			assert.ok(Math.abs(jerusalemHours - 2.3 - realHours) * 60 < 10, `month ${index + 1}`)
		})
	})

	test('new moons continue from one year to the next', () => {
		for (const year of [0, 500, 1280, 2540, 3413, 4000, 5993]) {
			const months = newMoons(year)
			const nextYear = newMoons(year + 1)
			const last = months.at(-1)!
			assert.equal(last.firstDay + last.length, nextYear[0]!.firstDay, `year ${year}`)
			for (const { length } of months) assert.ok(length === 29 || length === 30)
		}
	})

	test('rejects dates that do not exist', () => {
		assert.throws(() => gregorianToDay({ year: 0, month: 1, day: 1 }), RangeError)
		assert.throws(() => gregorianToDay({ year: 1993, month: 13, day: 1 }), RangeError)
		assert.throws(() => gregorianToDay({ year: 1993, month: 2, day: 29 }), RangeError)
		assert.throws(() => hebrewToDay({ year: 5993, month: 14, day: 1 }), RangeError)
		assert.throws(() => islamicToDay({ year: 1413, month: 9, day: 31 }), RangeError)
		assert.throws(() => olympiadToDay({ olympiad: 1, year: 5 }), RangeError)
		assert.throws(() => dayToGregorian(1.5), RangeError)
		assert.deepEqual(gregorianToDay({ year: 1996, month: 2, day: 29 }), 2189969)
	})
})
