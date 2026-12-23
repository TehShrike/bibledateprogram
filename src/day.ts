import { assertInteger } from './validate.ts'

/**
 * The count of days since creation ("A.M. days" on the original's screen), and the calendars that are
 * plain arithmetic on it. Every other calendar converts to and from this number.
 *
 * Day 1 is Sunday, March 26, 4001 BC (Gregorian).
 */
export type AmDay = number

/** Julian Day Number (the one that starts at noon) of A.M. day 0. */
const JULIAN_DAY_NUMBER_OFFSET = 260174

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
export type Weekday = (typeof WEEKDAYS)[number]

export interface GregorianDate {
	/** Negative for BC. There is no year 0: 1 BC is -1 and is followed by 1. */
	year: number
	month: number
	day: number
}

export interface JulianDate {
	/**
	 * Astronomers' numbering, as the original displayed it: this calendar has a year 0, so 588 BC is
	 * -587. (The Gregorian dates here use historical numbering instead.)
	 */
	astronomicalYear: number
	month: number
	day: number
}

export function dayToWeekday(day: AmDay): Weekday {
	return WEEKDAYS[modulo(day - 1, 7)]!
}

export function modulo(value: number, divisor: number): number {
	return ((value % divisor) + divisor) % divisor
}

/** The Hebrew year that begins in a Gregorian year's spring: 4001 BC is 0, AD 1 is 4001. */
export function gregorianYearToAmYear(year: number): number {
	return year < 0 ? year + 4001 : year + 4000
}

export function amYearToGregorianYear(amYear: number): number {
	return amYear > 4000 ? amYear - 4000 : amYear - 4001
}

function monthLengths(amYear: number): number[] {
	// Year 4000 A.M. is 1 BC, astronomical year 0, so A.M. years follow the usual leap year rule.
	const leap = amYear % 4 === 0 && (amYear % 100 !== 0 || amYear % 400 === 0)
	return [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
}

export function daysInMonth(year: number, month: number): number {
	return monthLengths(gregorianYearToAmYear(year))[month - 1]!
}

/** The A.M. day of the December 31 before the Gregorian year that `amYear` begins in. */
export function dayBeforeYear(amYear: number): AmDay {
	const previous = amYear - 1
	return 365 * amYear + Math.floor(previous / 4) - Math.floor(previous / 100) + Math.floor(previous / 400) - 84
}

export function gregorianToDay({ year, month, day }: GregorianDate): AmDay {
	assertInteger('Gregorian year', year)
	if (year === 0) {
		throw new RangeError('There is no Gregorian year 0: 1 BC is -1 and the next year is 1')
	}
	assertInteger('Gregorian month', month, 1, 12)
	const amYear = gregorianYearToAmYear(year)
	const lengths = monthLengths(amYear)
	assertInteger('Gregorian day', day, 1, lengths[month - 1])

	return dayBeforeYear(amYear) + sum(lengths.slice(0, month - 1)) + day
}

export function dayToGregorian(day: AmDay): GregorianDate {
	const { amYear, dayOfYear } = gregorianYearPosition(day)
	let month = 1
	let remaining = dayOfYear
	for (const length of monthLengths(amYear)) {
		if (remaining <= length) break
		remaining -= length
		month++
	}
	return { year: amYearToGregorianYear(amYear), month, day: remaining }
}

/** Where a day falls in its Gregorian year, which is what the original keyed the Hebrew year off of. */
export function gregorianYearPosition(day: AmDay): { amYear: number; dayOfYear: number } {
	assertInteger('A.M. day', day)
	let amYear = Math.floor((day + 84) / 365.2425)
	while (day <= dayBeforeYear(amYear)) amYear--
	while (day > dayBeforeYear(amYear + 1)) amYear++
	return { amYear, dayOfYear: day - dayBeforeYear(amYear) }
}

function sum(values: number[]): number {
	return values.reduce((total, value) => total + value, 0)
}

/**
 * The Julian Day Number of the noon within a day. The original printed this less a quarter day
 * (`2449061.75` for number 2449062), which `julianDayToDay` also accepts.
 */
export function dayToJulianDayNumber(day: AmDay): number {
	return day + JULIAN_DAY_NUMBER_OFFSET
}

/** Accepts fractional Julian days; they change at noon, so x.5 is the midnight that starts a day. */
export function julianDayToDay(julianDay: number): AmDay {
	return Math.floor(julianDay + 0.5) - JULIAN_DAY_NUMBER_OFFSET
}

export function dayToJulian(day: AmDay): JulianDate {
	assertInteger('A.M. day', day)
	// Count from March 1, 4801 BC so that leap days fall at the end of a year.
	const days = dayToJulianDayNumber(day) + 32082
	const year = Math.floor((4 * days + 3) / 1461)
	const dayOfYear = days - Math.floor((1461 * year) / 4)
	const monthFromMarch = Math.floor((5 * dayOfYear + 2) / 153)
	const isJanuaryOrFebruary = monthFromMarch >= 10
	return {
		astronomicalYear: year - 4800 + (isJanuaryOrFebruary ? 1 : 0),
		month: monthFromMarch + (isJanuaryOrFebruary ? -9 : 3),
		day: dayOfYear - Math.floor((153 * monthFromMarch + 2) / 5) + 1,
	}
}
