import { type AmDay, dayToJulianDayNumber, julianDayToDay, modulo } from './day.ts'
import { assertInteger, nameOf } from './validate.ts'

const MONTHS = ['Thoth', 'Phaopi', 'Athyr', 'Choiak', 'Tybi', 'Mechir', 'Phanemoth', 'Pharmouthi', 'Pachom', 'Payni', 'Epiphi', 'Mesore', 'Intercalary']

export interface EgyptianDate {
	/** Twelve months of 30 days, then 13 for the 5 or 6 days left over at the end of the year. */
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
	return dateAfterThoth1(modulo(day - SLIDING_YEAR_END - 1, 365))
}

function dateAfterThoth1(daysElapsed: number): EgyptianDate {
	return { month: Math.floor(daysElapsed / 30) + 1, day: (daysElapsed % 30) + 1 }
}

/**
 * Days into the Julian year that Sirius rises. Julian years start a quarter of a day later each year until
 * the leap day, and Thoth 1 is the first day that starts after the rising, so every fourth Egyptian year
 * has a sixth day at its end.
 */
const RISING_OF_SIRIUS = 199.25
const JULIAN_YEAR = 365.25
const DAYS_FROM_THOTH_1_TO_NEW_YEAR = 166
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
	const daysAfterThoth1 = Math.floor(modulo(dayToJulianDayNumber(day) - RISING_OF_SIRIUS, JULIAN_YEAR))
	return { epoch, ...dateAfterThoth1(daysAfterThoth1) }
}

/**
 * Finds a day from its dates in both Egyptian calendars. The gap between the two grows by a day every
 * four years, so this only finds the year to within four. Check its neighbors against what else is known.
 */
export function egyptianToDay({ sliding, fixed }: EgyptianDoubleDate): AmDay {
	const slidingDay = dayOfEgyptianYear('Sliding', sliding)
	const fixedDay = dayOfEgyptianYear('Fixed', fixed)
	assertInteger('Epoch', fixed.epoch, 1, EPOCHS.length)

	const gap = modulo(slidingDay - fixedDay - 1, 365) + 1
	const julianPeriodYear = JULIAN_PERIOD_START + EPOCHS[fixed.epoch - 1]!.startYear + gap * 4
	// Later days of the Egyptian year are in the Julian year after its Thoth 1.
	const yearOfThoth1 = fixedDay > DAYS_FROM_THOTH_1_TO_NEW_YEAR ? julianPeriodYear - 1 : julianPeriodYear
	const thoth1 = Math.ceil(yearOfThoth1 * JULIAN_YEAR + RISING_OF_SIRIUS)
	return julianDayToDay(thoth1 + fixedDay - 1)
}

function dayOfEgyptianYear(calendar: string, { month, day }: EgyptianDate): number {
	assertInteger(`${calendar} month`, month, 1, 13)
	assertInteger(`${calendar} day`, day, 1, month === 13 ? 6 : 30)
	return (month - 1) * 30 + day
}
