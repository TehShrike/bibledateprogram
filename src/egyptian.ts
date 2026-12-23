import { type AmDay, dayToJulianDayNumber, julianDayToDay, modulo } from './day.ts'
import { single } from './single.ts'
import { assertInteger, nameOf } from './validate.ts'

const MONTHS = ['Thoth', 'Phaopi', 'Athyr', 'Choiak', 'Tybi', 'Mechir', 'Phanemoth', 'Pharmouthi', 'Pachom', 'Payni', 'Epiphi', 'Mesore', 'Intercalary']

export interface EgyptianDate {
	/** Twelve months of 30 days, then 13 for the days left over at the end of the year. */
	month: number
	day: number
}

export interface FixedEgyptianDate extends EgyptianDate {
	/** Which 1460-year Sothic cycle. They begin in 4241 BC, 2781 BC, 1321 BC, AD 140 and AD 1600. */
	epoch: number
}

export interface EgyptianDoubleDate {
	sliding: EgyptianDate
	fixed: FixedEgyptianDate
}

export function egyptianMonthName(month: number): string {
	return nameOf(MONTHS, month)
}

/** An A.M. day that was the last day of a sliding year. */
const SLIDING_YEAR_END = 1188828

/** The 365-day calendar, which slides a day against the star Sirius every four years. */
export function dayToEgyptianSliding(day: AmDay): EgyptianDate {
	assertInteger('A.M. day', day)
	const dayOfYear = modulo(day - SLIDING_YEAR_END - 1, 365)
	return { month: Math.floor(dayOfYear / 30) + 1, day: (dayOfYear % 30) + 1 }
}

/** Days into the Julian year that Sirius rises, on Thoth 1. */
const RISING_OF_SIRIUS = 199
const JULIAN_YEAR = 365.25
/** Years from the start of the Julian day count to 1 BC. */
const JULIAN_PERIOD_START = 4713

const EPOCHS = [
	{ startYear: -4241, afterDay: -87575 },
	{ startYear: -2781, afterDay: 445690 },
	{ startYear: -1321, afterDay: 978955 },
	{ startYear: 140, afterDay: 1512219 },
	{ startYear: 1600, afterDay: 2045484 },
	{ startYear: 3060, afterDay: 2578748 },
]

/** The calendar that is fixed to the rising of Sirius by leap days. */
export function dayToEgyptianFixed(day: AmDay): FixedEgyptianDate {
	assertInteger('A.M. day', day)
	const epoch = EPOCHS.filter(({ afterDay }) => day > afterDay).length
	return { epoch, ...dateFromRisingOfSirius(day) }
}

function dateFromRisingOfSirius(day: AmDay): EgyptianDate {
	const years = single(dayToJulianDayNumber(day) / JULIAN_YEAR)
	const dayOfJulianYear = single((years - Math.floor(years)) * JULIAN_YEAR)

	if (dayOfJulianYear > RISING_OF_SIRIUS) {
		const months = single(single(dayOfJulianYear - RISING_OF_SIRIUS) / 30)
		const month = Math.floor(months) + 1
		const dayOfMonth = dayWithinMonth(months, 0.9)
		// The original displayed the last day of some months as day 0 of the next.
		if (dayOfMonth === 0) return month === 1 ? { month: 13, day: 5 } : { month: month - 1, day: 30 }
		return { month, day: dayOfMonth }
	}
	const daysToIntercalary = RISING_OF_SIRIUS - 4 - Math.floor(single(dayOfJulianYear + single(0.7)))
	if (daysToIntercalary > 0) {
		const months = single(13 - single(daysToIntercalary / 30))
		return { month: Math.floor(months), day: dayWithinMonth(months, 1.1) }
	}
	return { month: 13, day: 1 - daysToIntercalary }
}

function dayWithinMonth(months: number, rounding: number): number {
	const days = single((months - Math.floor(months)) * 30)
	return Math.floor(single(days + single(rounding)))
}

/**
 * Finds a day from its dates in both Egyptian calendars. The gap between the two grows by a day every
 * four years, so this only finds the year to within three. Check its neighbors against what else is known.
 */
export function egyptianToDay({ sliding, fixed }: EgyptianDoubleDate): AmDay {
	const slidingDay = dayOfEgyptianYear('Sliding', sliding)
	const fixedDay = dayOfEgyptianYear('Fixed', fixed)
	assertInteger('Epoch', fixed.epoch, 1, EPOCHS.length)

	const gap = modulo(slidingDay - fixedDay - 1, 365) + 1
	const julianPeriodYear = JULIAN_PERIOD_START + EPOCHS[fixed.epoch - 1]!.startYear + gap * 4
	const dayOfJulianYear = modulo(fixedDay + RISING_OF_SIRIUS - 1, 365) + 1
	return julianDayToDay(julianPeriodYear * JULIAN_YEAR + dayOfJulianYear)
}

function dayOfEgyptianYear(calendar: string, { month, day }: EgyptianDate): number {
	assertInteger(`${calendar} month`, month, 1, 13)
	assertInteger(`${calendar} day`, day, 1, month === 13 ? 6 : 30)
	return (month - 1) * 30 + day
}
