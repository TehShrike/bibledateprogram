import { type AmDay, dayBeforeYear, gregorianYearPosition } from './day.ts'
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

/** The age, in days, of the moon on the first day of a month, when its crescent could be seen. */
const AGE_WHEN_SIGHTED = 0.96

/** The observed (not the modern, rule-based) Hebrew date, estimated from the moon's average age. */
export function dayToHebrew(day: AmDay): HebrewDate {
	// Average new moons are counted from the one at creation.
	const lunation = Math.floor((day - AGE_WHEN_SIGHTED) / LUNATION)
	const moonAge = day - lunation * LUNATION
	const dayOfMonth = Math.floor(moonAge - AGE_WHEN_SIGHTED) + 1

	const { amYear } = gregorianYearPosition(day)
	const year = lunation < firstLunation(amYear) ? amYear - 1 : amYear
	return { year, month: lunation - firstLunation(year) + 1, day: dayOfMonth }
}

/** Nisan's lunation: the last one with a new moon before the 97th day of the Gregorian year, April 7. */
function firstLunation(amYear: number): number {
	return Math.ceil((dayBeforeYear(amYear) + 97) / LUNATION) - 1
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
	const daysBeforeYear = Math.floor(lunationsBeforeYear * LUNATION + 0.62)
	const daysBeforeMonth = Math.floor((month - 1) * LUNATION + 0.5)
	return daysBeforeYear + daysBeforeMonth + day
}

/** Moves a day by whole Hebrew years, keeping its month and day of the month. */
export function addHebrewYears(day: AmDay, years: number): AmDay {
	const date = dayToHebrew(day)
	return hebrewToDay({ ...date, year: date.year + years })
}
