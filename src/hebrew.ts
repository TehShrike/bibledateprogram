import { type AmDay, gregorianYearPosition } from './day.ts'
import { single } from './single.ts'
import { assertInteger, nameOf } from './validate.ts'

/** Average days from one new moon to the next. */
export const LUNATION = 29.530587

/** Average lunations in a solar year. */
export const LUNATIONS_PER_YEAR = 12.368268

const MONTHS = ['Nisan', 'Iyar', 'Sivan', 'Tammuz', 'Ab', 'Elul', 'Tishri', 'Heshvan', 'Kislev', 'Tebeth', 'Shebat', 'Adar', 'Veadar']

const MONTHS_BEFORE_THE_EXILE = ['Abib', 'Ziv', 'Sivan', 'Tammuz', 'Ab', 'Elul', 'Ethanim', 'Bul', 'Kislev', 'Tebeth', 'Shebat', 'Adar', 'Veadar']

/** The year the first temple fell, 588 BC. The original switched to the Babylonian month names after it. */
const EXILE_YEAR = 3413

export interface HebrewDate {
	/** A.M. year, which begins in spring with Nisan. 4001 BC is year 0. */
	year: number
	/** 1 is Nisan, 13 is the leap month Veadar. */
	month: number
	day: number
}

export function hebrewMonthName(year: number, month: number): string {
	return nameOf(year > EXILE_YEAR ? MONTHS : MONTHS_BEFORE_THE_EXILE, month)
}

/**
 * The observed (not the modern, rule-based) Hebrew date, estimated from the moon's average age.
 *
 * The day of the month is the age of an average moon. The year begins at the new moon that falls from
 * March 8 to about April 7, days 67-97 of the Gregorian year.
 */
export function dayToHebrew(day: AmDay): HebrewDate {
	const { amYear, dayOfYear } = gregorianYearPosition(day)

	const lunations = single(day / LUNATION)
	const phase = lunations - Math.floor(lunations)
	const moonAge = single(phase * LUNATION)
	const dayOfMonth = Math.floor(single(moonAge + single(0.04)))

	// A moon less than a day old hasn't been sighted yet, so the day belongs to the month before.
	const isBeforeSighting = dayOfMonth === 0
	const lastDayOfMonth = phase < single(0.0254) ? 30 : 29

	if (dayOfYear <= 66) {
		let nextNisan = single(dayOfYear + LUNATION - moonAge)
		let month = 12
		while (nextNisan < 67) {
			nextNisan = single(nextNisan + LUNATION)
			month--
		}
		// When Nisan is this late, the year it ends had thirteen months.
		if (nextNisan > 87) month++
		return isBeforeSighting
			? { year: amYear - 1, month: month - 1, day: lastDayOfMonth }
			: { year: amYear - 1, month, day: dayOfMonth }
	}

	let monthStart = single(dayOfYear - moonAge)
	let month = 1
	while (monthStart >= 97) {
		monthStart = single(monthStart - LUNATION)
		month++
	}
	if (monthStart >= 67) {
		if (!isBeforeSighting) return { year: amYear, month, day: dayOfMonth }
		if (month > 1) return { year: amYear, month: month - 1, day: lastDayOfMonth }
		// The original calls the eve of Nisan 1 Veadar whether or not the year had a leap month.
		return { year: amYear - 1, month: 13, day: lastDayOfMonth }
	}
	// Too early for Nisan, so the old year is still running.
	const lastMonth = monthStart > 56 ? 13 : 12
	return isBeforeSighting
		? { year: amYear - 1, month: lastMonth - 1, day: lastDayOfMonth }
		: { year: amYear - 1, month: lastMonth, day: dayOfMonth }
}

/**
 * The day a Hebrew date falls on, by counting average months from creation.
 *
 * This is a separate estimate from `dayToHebrew`, not its inverse. Converting there and back can land a
 * day or two away, or a month away when the two disagree on which years had a thirteenth month. The
 * original's manual says to look at what the day converts to, and move it if it isn't the date you want.
 */
export function hebrewToDay({ year, month, day }: HebrewDate): AmDay {
	assertInteger('Hebrew year', year)
	assertInteger('Hebrew month', month, 1, 13)
	assertInteger('Hebrew day', day, 1, 30)

	const lunationsBeforeYear = Math.floor(year * LUNATIONS_PER_YEAR + 0.5)
	const daysBeforeYear = Math.floor(single(single(lunationsBeforeYear * LUNATION) + single(0.62)))
	const daysBeforeMonth = Math.floor(single((month - 1) * LUNATION) + 0.5)
	return daysBeforeYear + daysBeforeMonth + day
}

/** Moves a day by whole Hebrew years, keeping its month and day of the month. */
export function addHebrewYears(day: AmDay, years: number): AmDay {
	const date = dayToHebrew(day)
	return hebrewToDay({ ...date, year: date.year + years })
}
