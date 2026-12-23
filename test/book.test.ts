import assert from 'node:assert/strict'
import { suite, test } from 'node:test'
import {
	dayToEgyptianSliding, dayToGregorian, dayToHebrew, dayToPriestlyService, dayToWeekday, gregorianToDay,
	hebrewToDay, newMoons,
} from '../src/index.ts'
import { type FlatConversion, flatConversion } from './flatten.ts'

type Ymd = [number, number, number]

interface Screen extends Partial<FlatConversion> {
	page: number
	day: number
	/**
	 * Fields that are a day away from what the screen's own day number converts to. The Gregorian ones
	 * are what the original approximates when it's given a day number rather than a Gregorian date. The fixed
	 * Egyptian one is because the original left out the last day of the leap year before it.
	 */
	aDayOff?: (keyof FlatConversion)[]
	/** The Hebrew date was typed in, which finds the day by a different estimate than the one that shows it. */
	enteredAsHebrew?: true
}

// Screenshots of the Macintosh version. It numbered Egyptian epochs one lower than the PC version and
// the manual do, so these have been raised by one.
const screens: Screen[] = [
	{
		page: 17, day: 1246700, weekday: 'Saturday', gregorian: [-588, 7, 31], julian: [-587, 8, 6], hebrew: [3413, 5, 7],
		egyptianSliding: [7, 22], egyptianFixed: [1, 19, 3], olympiad: [48, 1],
		jubileeAfterJacob: [26, 29], jubileeAfterMoses: [17, 43], sabbathYear: [119, 1], priests: [24, 1],
	},
	{ page: 25, day: 1, weekday: 'Sunday', gregorian: [-4001, 3, 26], julian: [-4000, 4, 28], hebrew: [0, 1, 1], aDayOff: ['julian'] },
	{ page: 25, day: 88209, weekday: 'Monday', gregorian: [-3760, 9, 26], julian: [-3759, 10, 27], hebrew: [241, 7, 1], aDayOff: ['gregorian'] },
	{ page: 25, day: 927780, weekday: 'Saturday', gregorian: [-1461, 5, 29], julian: [-1460, 6, 11], hebrew: [2540, 3, 17], aDayOff: ['gregorian', 'julian'] },
	{ page: 25, day: 982193, weekday: 'Monday', gregorian: [-1312, 5, 19], julian: [-1311, 6, 1], hebrew: [2689, 3, 6], aDayOff: ['gregorian'], enteredAsHebrew: true },
	{
		page: 25, day: 927819, weekday: 'Wednesday', gregorian: [-1461, 7, 7], julian: [-1460, 7, 20], hebrew: [2540, 4, 27],
		egyptianSliding: [12, 1], egyptianFixed: [1, 1, 2], aDayOff: ['gregorian', 'julian'],
	},
	{
		page: 25, day: 982232, weekday: 'Friday', gregorian: [-1312, 6, 27], julian: [-1311, 7, 10], hebrew: [2689, 4, 15],
		egyptianSliding: [12, 29], egyptianFixed: [12, 27, 3], aDayOff: ['gregorian'],
	},
	{ page: 25, day: 942263, weekday: 'Saturday', gregorian: [-1421, 1, 22], julian: [-1420, 2, 4], hebrew: [2579, 11, 1], sabbathYear: [0, 0] },
	{ page: 26, day: 997042, weekday: 'Wednesday', gregorian: [-1271, 1, 14], julian: [-1270, 1, 26], hebrew: [2729, 11, 1], sabbathYear: [21, 3], aDayOff: ['gregorian'], enteredAsHebrew: true },
	{ page: 26, day: 1307680, weekday: 'Tuesday', gregorian: [-421, 7, 15], julian: [-420, 7, 21], hebrew: [3580, 5, 7], sabbathYear: [143, 0], priests: [null, 24], aDayOff: ['julian', 'hebrew'] },
	{ page: 26, day: 1400602, weekday: 'Saturday', gregorian: [-167, 12, 13], julian: [-166, 12, 16], hebrew: [3834, 9, 25], seleucid: [145, 9, 25], sabbathYear: [179, 2], priests: [2, 3] },
	{ page: 26, day: 1438045, weekday: 'Saturday', gregorian: [-64, 6, 18], julian: [-63, 6, 21], hebrew: [3937, 3, 23], olympiad: [178, 4], sabbathYear: [194, 0], priests: [23, 24], aDayOff: ['gregorian'] },
	{ page: 26, day: 1486009, weekday: 'Saturday', gregorian: [68, 10, 13], julian: [68, 10, 15], hebrew: [4068, 7, 30], sabbathYear: [212, 5], priests: [11, 12], enteredAsHebrew: true },
	{ page: 32, day: 1, weekday: 'Sunday', gregorian: [-4001, 3, 26], julian: [-4000, 4, 27], hebrew: [0, 1, 1] },
	{ page: 33, day: 90, weekday: 'Friday', gregorian: [-4001, 6, 23], julian: [-4000, 7, 25], hebrew: [0, 4, 1] },
	{ page: 37, day: 748600, weekday: 'Friday', gregorian: [-1952, 10, 29], julian: [-1951, 11, 15], hebrew: [2049, 7, 29] },
	{ page: 37, day: 773377, weekday: 'Tuesday', gregorian: [-1884, 8, 31], julian: [-1883, 9, 16], hebrew: [2117, 5, 30], egyptianSliding: [10, 14], egyptianFixed: [2, 30, 2] },
	{
		page: 39, day: 942350, weekday: 'Tuesday', gregorian: [-1421, 4, 18], julian: [-1420, 5, 1], hebrew: [2580, 1, 29],
		egyptianSliding: [9, 22], egyptianFixed: [10, 17, 2],
		jubileeAfterJacob: [9, 29], jubileeAfterMoses: [0, 43], sabbathYear: [0, 1], aDayOff: ['egyptianFixed'],
	},
	{
		page: 40, day: 944706, weekday: 'Saturday', gregorian: [-1415, 9, 30], julian: [-1414, 10, 13], hebrew: [2586, 7, 22],
		egyptianSliding: [3, 3], egyptianFixed: [3, 27, 2],
		jubileeAfterJacob: [9, 35], jubileeAfterMoses: [1, 0], sabbathYear: [1, 0],
	},
	{
		page: 42, day: 1182729, weekday: 'Monday', gregorian: [-763, 6, 7], julian: [-762, 6, 15], hebrew: [3238, 3, 29],
		egyptianSliding: [4, 16], egyptianFixed: [12, 2, 3], olympiad: [4, 1],
		jubileeAfterJacob: [23, 1], jubileeAfterMoses: [14, 15], sabbathYear: [94, 1], priests: [null, 6],
	},
	{ page: 45, day: 1459860, weekday: 'Tuesday', gregorian: [-4, 3, 11], julian: [-3, 3, 13], hebrew: [3996, 12, 15] },
	{ page: 47, day: 1459193, weekday: 'Sunday', gregorian: [-6, 5, 14], julian: [-5, 5, 16], hebrew: [3995, 2, 28], egyptianSliding: [9, 25], sabbathYear: [202, 2], priests: [null, 21], aDayOff: ['hebrew'] },
	{ page: 47, day: 1459201, weekday: 'Monday', gregorian: [-6, 5, 22], julian: [-5, 5, 24], hebrew: [3995, 3, 6], sabbathYear: [202, 2], priests: [null, 22] },
	{ page: 47, day: 1458772, weekday: 'Saturday', gregorian: [-7, 3, 19], julian: [-6, 3, 21], hebrew: [3993, 13, 20], sabbathYear: [202, 0], priests: [8, 9] },
	{ page: 49, day: 1463560, weekday: 'Saturday', gregorian: [7, 4, 28], hebrew: [4007, 1, 24], egyptianSliding: [9, 12], jubileeAfterMoses: [30, 0], sabbathYear: [204, 0], priests: [20, 21] },
	{ page: 49, day: 1470739, weekday: 'Wednesday', gregorian: [26, 12, 23], hebrew: [4026, 9, 27], egyptianSliding: [5, 11], jubileeAfterMoses: [30, 19], sabbathYear: [206, 5], priests: [null, 14] },
	{ page: 49, day: 1471022, weekday: 'Saturday', gregorian: [27, 10, 2], hebrew: [4027, 7, 15], egyptianSliding: [2, 19], jubileeAfterMoses: [30, 20], sabbathYear: [206, 6], priests: [6, 7], enteredAsHebrew: true },
	{ page: 49, day: 1471379, weekday: 'Saturday', gregorian: [28, 9, 23], hebrew: [4028, 7, 18], egyptianSliding: [2, 11], jubileeAfterMoses: [30, 21], sabbathYear: [207, 0], priests: [9, 10], aDayOff: ['hebrew'] },
	{ page: 50, day: 1471938, weekday: 'Friday', gregorian: [30, 4, 5], hebrew: [4030, 1, 15], egyptianSliding: [8, 25], jubileeAfterMoses: [30, 23], sabbathYear: [207, 2], priests: [null, 17] },
]

const gregorian = ([year, month, day]: Ymd) => gregorianToDay({ year, month, day })

suite('the book (original/Science and God in Balance.pdf)', () => {
	for (const { page, day, aDayOff = [], enteredAsHebrew = false, ...expected } of screens) {
		test(`p${page}: the screen for day ${day}`, () => {
			for (const field of Object.keys(expected) as (keyof typeof expected)[]) {
				if (field === 'hebrew' && enteredAsHebrew) {
					const [year, month, dayOfMonth] = expected.hebrew!
					assert.equal(hebrewToDay({ year, month, day: dayOfMonth }), day)
				} else if (aDayOff.includes(field)) {
					const neighbors = [day - 1, day + 1].map((neighbor) => String(flatConversion(neighbor)[field]))
					assert.ok(neighbors.includes(String(expected[field])), `${field} ${expected[field]} isn't next to day ${day}`)
				} else {
					assert.deepEqual(flatConversion(day)[field], expected[field], field)
				}
			}
		})
	}

	test('p32: the new moons of 4001 BC, other than being one to three hours early', () => {
		// Conjunction, and the weekday that the month began.
		const expected: [Ymd, string, number, string][] = [
			[[-4001, 3, 24], 'Friday', 15 * 60 + 29, 'Sunday'],
			[[-4001, 4, 22], 'Saturday', 21 * 60 + 11, 'Monday'],
			[[-4001, 5, 22], 'Monday', 4 * 60 + 46, 'Wednesday'],
			[[-4001, 6, 20], 'Tuesday', 15 * 60 + 17, 'Thursday'],
			[[-4001, 7, 20], 'Thursday', 4 * 60 + 58, 'Saturday'],
		]
		const actual = newMoons(0)
		assert.equal(actual[0]!.firstDay, 1)
		expected.forEach(([date, weekday, minutes, firstWeekday], index) => {
			const { conjunction, firstWeekday: actualFirstWeekday } = actual[index]!
			assert.equal(conjunction.day, gregorian(date))
			assert.equal(conjunction.weekday, weekday)
			assert.equal(actualFirstWeekday, firstWeekday)
			const minutesLater = conjunction.hour * 60 + conjunction.minute - minutes
			assert.ok(minutesLater >= 65 && minutesLater <= 170, `${minutesLater} minutes later`)
		})
	})

	test('p33: weekdays of the flood', () => {
		const events: [string, Ymd, Ymd][] = [
			['Thursday', [-2345, 3, 30], [1656, 1, 1]],
			['Thursday', [-2345, 4, 13], [1656, 1, 15]],
			['Sunday', [-2345, 5, 7], [1656, 2, 10]],
			['Sunday', [-2345, 5, 14], [1656, 2, 17]],
			['Friday', [-2345, 6, 23], [1656, 3, 27]],
			['Monday', [-2345, 10, 9], [1656, 7, 17]],
			['Sunday', [-2344, 1, 28], [1656, 11, 10]],
			['Sunday', [-2344, 2, 4], [1656, 11, 17]],
			['Sunday', [-2344, 2, 11], [1656, 11, 24]],
			['Monday', [-2344, 3, 19], [1657, 1, 1]],
			// The book has the 30th, because the original skipped from the 28th to the 30th.
			['Wednesday', [-2344, 5, 16], [1657, 2, 29]],
		]
		for (const [weekday, date, [year, month, dayOfMonth]] of events) {
			const day = gregorian(date)
			assert.equal(dayToWeekday(day), weekday)
			assert.deepEqual(dayToHebrew(day), { year, month, day: dayOfMonth })
		}
	})

	test('p16: Israel held the Sinai for 777 weeks', () => {
		const captured = gregorian([1967, 6, 7])
		const returned = gregorian([1982, 4, 28])
		assert.equal(returned - captured, 777 * 7)
		assert.equal(dayToWeekday(captured), 'Wednesday')
		assert.equal(dayToWeekday(returned), 'Wednesday')
	})

	test('p77: 100,000 weeks from Passover in AD 30 to October 18, 1946', () => {
		assert.equal(gregorian([30, 4, 5]), 1471938)
		assert.equal(gregorian([1946, 10, 18]), 2171938)
		assert.deepEqual(dayToHebrew(2171938), { year: 5946, month: 7, day: 22 })
	})

	test('p88-90: the priests on duty', () => {
		// Some are the course coming on duty and some the one going off, which overlap on Saturdays.
		const services: [day: number, course: string, hebrew: Ymd][] = [
			[1101212, 'Jehoiarib', [3015, 1, 16]],
			[1233428, 'Jehoiarib', [3376, 13, 24]],
			[1233449, 'Seorim', [3377, 1, 15]],
			[1246700, 'Jehoiarib', [3413, 5, 7]],
			[1246703, 'Jehoiarib', [3413, 5, 10]],
			[1260987, 'Jedaiah', [3452, 7, 1]],
			[1273244, 'Jehoiarib', [3486, 1, 3]],
			[1282204, 'Jeshua', [3510, 7, 15]],
			[1400602, 'Jedaiah', [3834, 9, 25]],
			[1458772, 'Abijah', [3993, 13, 20]],
			[1471939, 'Hezir', [4030, 1, 16]],
			// The book has the 30th, because the original skipped from the 28th to the 30th.
			[1486009, 'Jakim', [4068, 7, 29]],
		]
		for (const [day, course, [year, month, dayOfMonth]] of services) {
			const { onDuty, goingOffDuty } = dayToPriestlyService(day)
			assert.ok([onDuty.name, goingOffDuty?.name].includes(course), `${course} on day ${day}`)
			assert.deepEqual(dayToHebrew(day), { year, month, day: dayOfMonth })
		}
	})

	test('p91-93: sliding Egyptian dates of the Elephantine letters', () => {
		const letters: [Ymd, string, month: number, day: number][] = [
			[[-471, 9, 7], 'Sunday', 9, 28],
			[[-464, 12, 18], 'Saturday', 1, 7],
			[[-460, 11, 6], 'Thursday', 12, 1],
			[[-451, 7, 1], 'Saturday', 7, 25],
			[[-440, 8, 21], 'Monday', 9, 19],
			[[-437, 9, 10], 'Thursday', 10, 10],
			[[-434, 10, 25], 'Wednesday', 11, 25],
			[[-427, 6, 6], 'Thursday', 7, 6],
			[[-416, 9, 17], 'Tuesday', 10, 22],
			[[-416, 12, 11], 'Wednesday', 1, 12],
			[[-415, 12, 4], 'Thursday', 1, 5],
			[[-410, 2, 5], 'Tuesday', 3, 9],
			[[-402, 3, 4], 'Thursday', 4, 8],
		]
		for (const [date, weekday, month, dayOfMonth] of letters) {
			const day = gregorian(date)
			assert.equal(dayToWeekday(day), weekday)
			assert.deepEqual(dayToEgyptianSliding(day), { month, day: dayOfMonth })
		}
	})

	test('p98: dated events', () => {
		const events: [day: number, weekday: string, Ymd, hebrew: Ymd][] = [
			[928325, 'Friday', [-1460, 11, 24], [2541, 9, 1]],
			[942325, 'Friday', [-1421, 3, 24], [2580, 1, 4]],
			[2173294, 'Wednesday', [1950, 7, 5], [5950, 4, 20]],
			[2179475, 'Wednesday', [1967, 6, 7], [5967, 3, 29]],
			[2183785, 'Monday', [1979, 3, 26], [5978, 13, 27]],
			[2189070, 'Monday', [1993, 9, 13], [5993, 6, 26]],
			[2189303, 'Wednesday', [1994, 5, 4], [5994, 2, 23]],
			[2189478, 'Wednesday', [1994, 10, 26], [5994, 8, 21]],
		]
		for (const [day, weekday, date, [year, month, dayOfMonth]] of events) {
			assert.equal(gregorian(date), day)
			assert.equal(dayToWeekday(day), weekday)
			assert.deepEqual(dayToHebrew(day), { year, month, day: dayOfMonth })
		}
	})

	test('p98-99: dated events whose Hebrew dates are a day or two away', () => {
		const events: [day: number, weekday: string, Ymd, hebrew: Ymd][] = [
			[928276, 'Friday', [-1460, 10, 6], [2541, 7, 10]],
			[942276, 'Friday', [-1421, 2, 4], [2579, 11, 15]],
			[2181788, 'Saturday', [1973, 10, 6], [5973, 7, 10]],
			[2191894, 'Thursday', [2001, 6, 7], [6001, 3, 16]],
		]
		for (const [day, weekday, [year, month, dayOfMonth], [hebrewYear, hebrewMonth, hebrewDay]] of events) {
			assert.deepEqual(dayToGregorian(day), { year, month, day: dayOfMonth })
			assert.equal(dayToWeekday(day), weekday)
			const entered = hebrewToDay({ year: hebrewYear, month: hebrewMonth, day: hebrewDay })
			assert.ok(Math.abs(entered - day) <= 2)
		}
	})
})
