import assert from 'node:assert/strict'
import { suite, test } from 'node:test'
import {
	convertDay, dayToEgyptianFixed, dayToEgyptianSliding, dayToGregorian, dayToHebrew, dayToJulian,
	dayToJulianDayNumber, dayToPriestlyService, dayToSeleucid, dayToWeekday, egyptianMonthName, egyptianToDay,
	gregorianToDay, hebrewMonthName, hebrewToDay, islamicMonthName, islamicToDay, julianDayToDay, newMoons,
	seleucidMonthName,
} from '../src/index.ts'
import { flatConversion } from './flatten.ts'

const gregorian = (year: number, month: number, day: number) => gregorianToDay({ year, month, day })

suite('the manual (original/README.PDF)', () => {
	test('p11: the sample screen for March 15, 1993', () => {
		const day = gregorian(1993, 3, 15)
		assert.equal(day, 2188888)
		assert.equal(julianDayToDay(2449061.75), day)
		assert.deepEqual(flatConversion(day), {
			weekday: 'Monday',
			gregorian: [1993, 3, 15],
			julian: [1993, 3, 2],
			hebrew: [5992, 12, 21],
			egyptianSliding: [11, 25],
			egyptianFixed: [8, 17, 5],
			islamic: [1413, 9, 21],
			seleucid: null,
			olympiad: [692, 3],
			jubileeAfterJacob: [79, 11],
			jubileeAfterMoses: [70, 25],
			sabbathYear: [487, 4],
			priests: [null, 7],
		})
		assert.equal(hebrewMonthName(5992, 12), 'Adar')
		assert.equal(egyptianMonthName(11), 'Epiphi')
		assert.equal(egyptianMonthName(8), 'Pharmouthi')
		assert.equal(islamicMonthName(9), 'Ramadan')
		assert.equal(convertDay(day).priests.onDuty.name, 'Hakkoz')
	})

	test('p11: that screen can be reached from the other calendars', () => {
		const day = 2188888
		assert.equal(egyptianToDay({ sliding: { month: 11, day: 25 }, fixed: { month: 8, day: 17, epoch: 5 } }), day)
		assert.equal(islamicToDay({ year: 1413, month: 9, day: 21 }), day)
		// The manual says March 15 for Adar 21, 5992, but the program it shipped with says March 14.
		assert.equal(hebrewToDay({ year: 5992, month: 12, day: 21 }), day - 1)
	})

	test('p15: the Macintosh sample screen for March 24, 1993', () => {
		const day = gregorian(1993, 3, 24)
		assert.equal(day, 2188897)
		assert.equal(dayToJulianDayNumber(day), 2449071)
		assert.deepEqual(flatConversion(day), {
			weekday: 'Wednesday',
			gregorian: [1993, 3, 24],
			julian: [1993, 3, 11],
			hebrew: [5993, 1, 1],
			egyptianSliding: [12, 4],
			// It says epoch 4. The Macintosh version numbered epochs one lower than the manual does.
			egyptianFixed: [8, 26, 5],
			islamic: [1413, 10, 1],
			seleucid: null,
			olympiad: [692, 4],
			jubileeAfterJacob: [79, 12],
			jubileeAfterMoses: [70, 26],
			sabbathYear: [487, 5],
			priests: [null, 8],
		})
	})

	test('p13: the new moons of 5993', () => {
		// Month, weekday of the 1st, sabbaths, A.M. day, and Gregorian date and time of the conjunction.
		const expected = [
			['Nisan', 'Thursday', [3, 10, 17, 24], 2188896, 'Tuesday', 1993, 3, 23, 7, 18],
			['Iyar', 'Friday', [2, 9, 16, 23, 30], 2188925, 'Wednesday', 1993, 4, 21, 23, 28],
			['Sivan', 'Sunday', [7, 14, 21, 28], 2188955, 'Friday', 1993, 5, 21, 13, 54],
			// Listed as day 2188983, because the original forgot to count the midnight this one moved past.
			['Tammuz', 'Tuesday', [5, 12, 19, 26], 2188985, 'Sunday', 1993, 6, 20, 2, 16],
			['Ab', 'Wednesday', [4, 11, 18, 25], 2189014, 'Monday', 1993, 7, 19, 12, 25],
			['Elul', 'Thursday', [3, 10, 17, 24], 2189043, 'Tuesday', 1993, 8, 17, 20, 37],
			['Tishri', 'Saturday', [1, 8, 15, 22, 29], 2189073, 'Thursday', 1993, 9, 16, 3, 52],
			// 11:35 here, but 11:36 in the Macintosh version's table on p16.
			['Heshvan', 'Sunday', [7, 14, 21, 28], 2189102, 'Friday', 1993, 10, 15, 11, 36],
			['Kislev', 'Monday', [6, 13, 20, 27], 2189131, 'Saturday', 1993, 11, 13, 21, 10],
			['Tebeth', 'Wednesday', [4, 11, 18, 25], 2189161, 'Monday', 1993, 12, 13, 9, 11],
			['Shebat', 'Thursday', [3, 10, 17, 24], 2189190, 'Tuesday', 1994, 1, 11, 23, 31],
			['Adar', 'Saturday', [1, 8, 15, 22, 29], 2189220, 'Thursday', 1994, 2, 10, 15, 27],
		]
		const actual = newMoons(5993).map(({ name, firstWeekday, sabbaths, conjunction }) => [
			name, firstWeekday, sabbaths, conjunction.day, conjunction.weekday,
			...Object.values(conjunction.gregorian), conjunction.hour, conjunction.minute,
		])
		assert.deepEqual(actual, expected)
	})

	test('p4: the start of the Julian period', () => {
		assert.equal(dayToJulianDayNumber(gregorian(-4714, 11, 24)), 0)
		assert.deepEqual(dayToJulian(gregorian(-4714, 11, 24)), { astronomicalYear: -4712, month: 1, day: 1 })
	})

	test('p4: September 23, 1987 is September 10 on the Julian calendar, day 2447061', () => {
		const day = gregorian(1987, 9, 23)
		assert.deepEqual(dayToJulian(day), { astronomicalYear: 1987, month: 9, day: 10 })
		assert.equal(julianDayToDay(2447061.75), day)
	})

	test('p6: the first Sunday, March 26, 4001 BC, is day 1', () => {
		assert.equal(gregorian(-4001, 3, 26), 1)
		assert.equal(dayToWeekday(1), 'Sunday')
		assert.deepEqual(dayToHebrew(1), { year: 0, month: 1, day: 1 })
	})

	test('p6: Thoth 1 coincided in both Egyptian calendars in AD 143 and 1318 BC', () => {
		for (const [day, epoch] of [[gregorian(143, 7, 18), 4], [gregorian(-1318, 7, 7), 3]] as const) {
			assert.deepEqual(dayToEgyptianSliding(day), { month: 1, day: 1 })
			assert.deepEqual(dayToEgyptianFixed(day), { month: 1, day: 1, epoch })
		}
	})

	test('p6: Egyptian and Seleucid dates through 312 BC', () => {
		const table = [
			// Fixed, sliding, Gregorian, Seleucid. From here the manual's months of 30 days skip a day in
			// January, so the rest of its Egyptian dates are a day behind its Gregorian ones.
			[1, 1, 9, 13, -312, 7, 14, 4, 10, 'Panemos'],
			[2, 1, 10, 13, -312, 8, 13, 5, 10, 'Loos'],
			[3, 1, 11, 13, -312, 9, 12, 6, 11, 'Gorpiaios'],
			[4, 1, 12, 13, -312, 10, 12, 7, 11, 'Hyperberetaios'],
			[5, 1, 1, 8, -312, 11, 11, 8, 12, 'Dios'],
			[6, 1, 2, 8, -312, 12, 11, 9, 12, 'Appellaios'],
		] as const
		for (const [fixedMonth, fixedDay, slidingMonth, slidingDay, year, month, dayOfMonth, seleucidMonth, seleucidDay, name] of table) {
			const day = gregorian(year, month, dayOfMonth)
			assert.deepEqual(dayToEgyptianFixed(day), { month: fixedMonth, day: fixedDay, epoch: 3 })
			assert.deepEqual(dayToEgyptianSliding(day), { month: slidingMonth, day: slidingDay })
			assert.deepEqual(dayToSeleucid(day), { year: 0, month: seleucidMonth, day: seleucidDay })
			assert.equal(seleucidMonthName(seleucidMonth), name)
		}
	})

	test('p3: Kislev 25 of Seleucid year 145 is December 13, 167 BC', () => {
		assert.deepEqual(dayToSeleucid(gregorian(-167, 12, 13)), { year: 145, month: 9, day: 25 })
	})

	test('p7: the first course of priests began on Julian day 1361385, day 1101212, in 986 BC', () => {
		assert.equal(julianDayToDay(1361385.75), 1101212)
		assert.equal(dayToGregorian(1101212).year, -986)
		assert.deepEqual(dayToHebrew(1101212), { year: 3015, month: 1, day: 16 })
		assert.equal(dayToPriestlyService(1101212).onDuty.name, 'Jehoiarib')
	})

	test('p10: Gregorian and A.M. years', () => {
		// Midsummer, since the years start a season apart.
		for (const [year, amYear] of [[-653, 3348], [1987, 5987], [-763, 3238]] as const) {
			assert.equal(dayToHebrew(gregorian(year, 7, 1)).year, amYear)
		}
	})

	test('p12: when the Egyptian epochs start', () => {
		const starts = [
			[1, -4241, 6, 16],
			[2, -2781, 6, 27],
			[3, -1321, 7, 8],
			[4, 140, 7, 18],
		] as const
		for (const [epoch, year, month, dayOfMonth] of starts) {
			// The program changes the number the day after the date in the manual.
			const day = gregorian(year, month, dayOfMonth)
			assert.equal(dayToEgyptianFixed(day).epoch, epoch - 1)
			assert.equal(dayToEgyptianFixed(day + 1).epoch, epoch)
		}
	})
})
