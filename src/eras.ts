import { type AmDay, gregorianYearPosition, modulo } from './day.ts'
import { dayToHebrew, hebrewToDay } from './hebrew.ts'
import { assertInteger, nameOf } from './validate.ts'

// Counts of Hebrew years from some event.

const SELEUCID_MONTHS = [
	'Xanthicus', 'Artemisios', 'Daisios', 'Panemos', 'Loos', 'Gorpiaios', 'Hyperberetaios',
	'Dios', 'Appellaios', 'Audynios', 'Peritios', 'Dystos', 'Dystos II',
]

const SELEUCID_EPOCH = 3689
const LAST_SELEUCID_YEAR = 755

export interface SeleucidDate {
	/** Year 0 is 312 BC. Years begin in spring, and months and days are the Hebrew ones. */
	year: number
	month: number
	day: number
}

export function seleucidMonthName(month: number): string {
	return nameOf(SELEUCID_MONTHS, month)
}

/** Null outside of years 0-755, when the era was in use. */
export function dayToSeleucid(day: AmDay): SeleucidDate | null {
	const hebrew = dayToHebrew(day)
	const year = hebrew.year - SELEUCID_EPOCH
	return year >= 0 && year <= LAST_SELEUCID_YEAR ? { ...hebrew, year } : null
}

export function seleucidToDay({ year, month, day }: SeleucidDate): AmDay {
	return hebrewToDay({ year: year + SELEUCID_EPOCH, month, day })
}

const FIRST_OLYMPIAD_YEAR = 3225
/** June 22, in a year without a leap day. */
const SUMMER_SOLSTICE = 173

export interface OlympiadYear {
	olympiad: number
	/** 1-4 */
	year: number
}

/**
 * Olympiad years run from summer to summer. The count begins in 776 BC, with the spring before the
 * first games as year 4 of olympiad 0, and is null before that.
 */
export function dayToOlympiad(day: AmDay): OlympiadYear | null {
	const hebrewYear = dayToHebrew(day).year
	if (hebrewYear < FIRST_OLYMPIAD_YEAR) return null
	const isBeforeSummer = gregorianYearPosition(day).dayOfYear < SUMMER_SOLSTICE
	const yearsElapsed = hebrewYear - FIRST_OLYMPIAD_YEAR - (isBeforeSummer ? 1 : 0)
	return { olympiad: Math.floor(yearsElapsed / 4) + 1, year: modulo(yearsElapsed, 4) + 1 }
}

/** The day the games would start in that year of the olympiad: Tammuz 11, around the first full moon of summer. */
export function olympiadToDay({ olympiad, year }: OlympiadYear): AmDay {
	assertInteger('Olympiad', olympiad, 1)
	assertInteger('Olympiad year', year, 1, 4)
	return hebrewToDay({ year: FIRST_OLYMPIAD_YEAR + (olympiad - 1) * 4 + year - 1, month: 4, day: 11 })
}

export interface CycleYear {
	/** Whole cycles completed. Negative before the count began. */
	cycle: number
	/** Years since the last completed cycle, so 0 is the jubilee or sabbath year itself. */
	year: number
}

function dayToCycleYear(day: AmDay, epoch: number, length: number): CycleYear {
	const years = dayToHebrew(day).year - epoch
	return { cycle: Math.floor(years / length), year: modulo(years, length) }
}

/** 49-year jubilees counted from the birth of Jacob. */
export const dayToJubileeAfterJacob = (day: AmDay): CycleYear => dayToCycleYear(day, 2110, 49)

/** 49-year jubilees counted from the call of Moses. */
export const dayToJubileeAfterMoses = (day: AmDay): CycleYear => dayToCycleYear(day, 2537, 49)

/** 7-year sabbath cycles counted from the reading of Deuteronomy. */
export const dayToSabbathYear = (day: AmDay): CycleYear => dayToCycleYear(day, 2579, 7)
