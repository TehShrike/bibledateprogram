import type { AmDay } from './day.ts'
import { LUNATION, dayToHebrew } from './hebrew.ts'
import { single } from './single.ts'
import { assertInteger, nameOf } from './validate.ts'

const MONTHS = [
	'Muharram', 'Safar', 'Rabi I', 'Rabi II', 'Jumada I', 'Jumada II',
	'Rajab', 'Shaaban', 'Ramadan', 'Shawwal', 'Dhu al-Qada', 'Dhu al-Hijjah',
]

/** Muharram 1, year 1: July 16, AD 622 on the Julian calendar. */
const HEGIRA = 1688266
const ISLAMIC_YEAR = 354.36704

export interface IslamicDate {
	/** Year of the Hegira, zero or negative before it. */
	year: number
	month: number
	day: number
}

export function islamicMonthName(month: number): string {
	return nameOf(MONTHS, month)
}

/** The month is an average, and the day is the Hebrew day of the month, since both follow the moon. */
export function dayToIslamic(day: AmDay): IslamicDate {
	const years = single((day - HEGIRA) / ISLAMIC_YEAR)
	const completedYears = Math.floor(years)
	const months = single(single((years - completedYears) * 12) + single(0.06))
	return {
		year: completedYears + 1,
		// The original wraps the last days of a year to Muharram without advancing the year.
		month: (Math.floor(months) % 12) + 1,
		day: dayToHebrew(day).day,
	}
}

export function islamicToDay({ year, month, day }: IslamicDate): AmDay {
	assertInteger('Islamic year', year)
	assertInteger('Islamic month', month, 1, 12)
	assertInteger('Islamic day', day, 1, 30)
	return Math.floor(single((year - 1) * ISLAMIC_YEAR + (month - 1) * LUNATION + day - 1 + HEGIRA))
}
