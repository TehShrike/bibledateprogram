import {
	type AmDay, type GregorianDate, type Weekday,
	amYearToGregorianYear, dayToGregorian, dayToJulianDayNumber, dayToWeekday, daysInMonth,
	gregorianToDay, gregorianYearPosition, julianDayToDay, modulo,
} from './day.ts'
import { LUNATIONS_PER_YEAR } from './hebrew.ts'
import { single } from './single.ts'
import { assertInteger, nameOf } from './validate.ts'

const MONTHS = ['Nisan', 'Iyar', 'Sivan', 'Tammuz', 'Ab', 'Elul', 'Tishri', 'Heshvan', 'Kislev', 'Tebeth', 'Shebat', 'Adar', 'II Adar']

const RADIANS_PER_DEGREE = 3.1415926536 / 180

/** Degrees the moon gains on the sun in a day. */
const ELONGATION_PER_DAY = 12.19074919

/** January 0.5, 1900, which the astronomical formulas count from. */
const EPOCH_1900 = 2415020

const JERUSALEM_HOURS_AHEAD = 2.3
const MINUTES_PER_DAY = 24 * 60

export interface Conjunction {
	day: AmDay
	gregorian: GregorianDate
	weekday: Weekday
	hour: number
	minute: number
}

export interface NewMoonMonth {
	/** 1 is Nisan. */
	month: number
	name: string
	conjunction: Conjunction
	/** The first day of the month, two days after the conjunction, when the crescent could be seen. */
	firstDay: AmDay
	firstWeekday: Weekday
	/** Days until the next month begins. */
	length: number
	/** The days of the month that are Saturdays. */
	sabbaths: number[]
}

/** The 12 or 13 months of a Hebrew year, each from the actual rather than the average new moon. */
export function newMoons(amYear: number): NewMoonMonth[] {
	assertInteger('Hebrew year', amYear, 0)

	const conjunctions = conjunctionsFrom(amYear, monthsInYear(amYear) + 1)
	return conjunctions.slice(0, -1).map((conjunction, index) => {
		const firstDay = conjunction.day + 2
		const length = conjunctions[index + 1]!.day - conjunction.day
		const firstSabbath = 7 - modulo(firstDay - 1, 7)
		const sabbaths = []
		for (let day = firstSabbath; day <= length; day += 7) sabbaths.push(day)

		return {
			month: index + 1,
			name: nameOf(MONTHS, index + 1),
			conjunction,
			firstDay,
			firstWeekday: dayToWeekday(firstDay),
			length,
			sabbaths,
		}
	})
}

function monthsInYear(amYear: number): number {
	const lunations = single((amYear - 1) * LUNATIONS_PER_YEAR)
	const phase = lunations - Math.floor(lunations)
	return phase > 0.88 || phase < 0.28 ? 13 : 12
}

/** Consecutive conjunctions, starting with the one nearest March 19. */
function conjunctionsFrom(amYear: number, count: number): Conjunction[] {
	const conjunctions: Conjunction[] = []
	let nearDay = gregorianToDay({ year: amYearToGregorianYear(amYear), month: 3, day: 19 })
	while (conjunctions.length < count) {
		const conjunction = conjunctionNear(nearDay)
		conjunctions.push(conjunction)
		// The same day of the next Gregorian month.
		const { year, month } = conjunction.gregorian
		nearDay = conjunction.day + daysInMonth(year, month)
	}
	return conjunctions
}

/**
 * The new moon nearest a day, following "New Moon 80", which took its formulas from Jean Meeus's
 * Astronomical Formulae for Calculators.
 */
function conjunctionNear(nearDay: AmDay): Conjunction {
	const nearNoon = dayToJulianDayNumber(nearDay)
	const centuries = (nearNoon - EPOCH_1900) / 36525

	// Ephemeris time's lead over the earth's rotation, converted from seconds to days.
	let offset = single((24.349 + 72.318 * centuries + 29.95 * centuries ** 2) / 3600 / 24)
	offset = towardMeanNewMoon(offset, lunarArguments(nearNoon, offset))
	const moon = lunarArguments(nearNoon, offset)
	offset = towardMeanNewMoon(offset, moon)
	offset = single(offset + trueMinusMeanNewMoon(moon))

	const noon = nearNoon + Math.round(offset)
	return jerusalemTime(noon, single(offset - Math.round(offset)))
}

function towardMeanNewMoon(offset: number, { elongation }: LunarArguments): number {
	const degreesPastNewMoon = normalizeDegrees(elongation + 180) - 180
	return single(offset - degreesPastNewMoon / ELONGATION_PER_DAY)
}

/** Moves a conjunction from Julian days to Jerusalem's date and time. */
function jerusalemTime(julianNoon: number, offset: number): Conjunction {
	const greenwichDay = julianDayToDay(julianNoon)
	const { amYear } = gregorianYearPosition(greenwichDay)
	const hours = 12 + offset * 24 + JERUSALEM_HOURS_AHEAD - hoursLostToSlowingRotation(amYear)

	const minutes = Math.floor(hours * 60 + 0.5)
	const day = greenwichDay + Math.floor(minutes / MINUTES_PER_DAY)
	const minuteOfDay = modulo(minutes, MINUTES_PER_DAY)
	return {
		day,
		gregorian: dayToGregorian(day),
		weekday: dayToWeekday(day),
		hour: Math.floor(minuteOfDay / 60),
		minute: minuteOfDay % 60,
	}
}

/** The original's allowance for days having been shorter in the past, which it capped at a day. */
function hoursLostToSlowingRotation(amYear: number): number {
	if (amYear < 1000) return 24
	const rate = amYear < 2000 ? 5.4 : 6.5
	return (rate * (6000 - amYear)) / amYear
}

interface LunarArguments {
	sunAnomaly: number
	moonAnomaly: number
	/** Of the moon from the sun: 0 at a new moon. */
	elongation: number
	/** Of the moon from its ascending node. */
	latitudeArgument: number
	/** Scales the sun's terms for the changing shape of the earth's orbit. */
	eccentricity: number
}

/** Positions of the sun and moon, in degrees, at some offset in days from a Julian day's noon. */
function lunarArguments(julianNoon: number, offset: number): LunarArguments {
	const t = (julianNoon - EPOCH_1900) / 36525
	const thousands = Math.floor((julianNoon - EPOCH_1900) / 1000 + 0.5)
	const days = single(julianNoon - EPOCH_1900 - 1000 * thousands + offset)

	let sunAnomaly = normalizeDegrees(358.475833 + 0.98560027 * days + 265.6002669 * thousands - t ** 2 / 6667 - t ** 3 / 300000)
	let elongation = normalizeDegrees(350.737486 + 12.19074919 * days + 310.7491914 * thousands - t ** 2 / 696 + t ** 3 / 530000)
	let latitudeArgument = normalizeDegrees(11.250889 + 13.22935045 * days + 269.350449 * thousands - t ** 2 / 311.4 - t ** 3 / 3000000)
	let moonAnomaly = normalizeDegrees(296.104608 + 13.064992447 * days + 104.9924465 * thousands + t ** 2 / 108.8 + t ** 3 / 69500)
	const ascendingNode = normalizeDegrees(259.183275 - 0.0529539222 * days - 52.9539221994 * thousands + t ** 2 / 481 + t ** 3 / 450000)

	const shiftMoon = (degrees: number) => {
		moonAnomaly += degrees
		elongation += degrees
		latitudeArgument += degrees
	}

	const planets = sine(51.2 + 20.2 * t)
	moonAnomaly += planets / 1224
	elongation += planets / 497.2
	sunAnomaly -= planets / 562.5
	latitudeArgument += planets / 17143

	shiftMoon(sine(346.56 + 132.87 * t - 0.0091731 * t ** 2) / 252.28)

	const node = sine(ascendingNode)
	moonAnomaly += node / 385.56
	elongation += node / 495.8
	latitudeArgument -= node / 40.5867

	const nodeWithDrift = sine(ascendingNode + 275.05 - 2.3 * t)
	moonAnomaly += nodeWithDrift / 3209 + nodeWithDrift / 12766
	elongation += nodeWithDrift / 12766
	latitudeArgument += nodeWithDrift / 12766 - nodeWithDrift / 231.07

	sunAnomaly += ((1.882 - 0.016 * t) * sine(57.24 + 150.27 * t)) / 3600
	sunAnomaly += (0.266 * sine(31.8 + 119 * t)) / 3600
	sunAnomaly += sine(315.6 + 893.3 * t) / 17822

	shiftMoon(sine(235.669 + 150.679 * t) / 15190)

	// The original has the 11613 inside of the sine. It looks like a typo for
	// `sine(84.11 + 16.209 * t) / 11613`, and it moves every new moon about two hours earlier. That
	// mostly cancels out JERUSALEM_HOURS_AHEAD, and the manual's published times include it.
	shiftMoon(sine(84.11 + (16.209 * t) / 11613))

	latitudeArgument -= sine(ascendingNode + 289.65 - 0.9 * t) / 1935

	return {
		sunAnomaly,
		moonAnomaly,
		elongation,
		latitudeArgument,
		eccentricity: 1 - 0.0024954 * t - 7.522e-6 * t ** 2,
	}
}

/** Days from the mean new moon to the true one. */
function trueMinusMeanNewMoon({ sunAnomaly, moonAnomaly, latitudeArgument, eccentricity }: LunarArguments): number {
	return 0.1743 * eccentricity ** 2 * sine(sunAnomaly)
		+ 0.0021 * eccentricity ** 2 * sine(sunAnomaly * 2)
		- 0.4089 * sine(moonAnomaly)
		- 0.0161 * sine(moonAnomaly * 2)
		- 0.0004 * sine(moonAnomaly * 3)
		- 0.0051 * sine(moonAnomaly + sunAnomaly)
		+ 0.0075 * sine(moonAnomaly - sunAnomaly)
		+ 0.0104 * sine(latitudeArgument * 2)
}

/** The single precision here is worth a few minutes in ancient years. */
function normalizeDegrees(degrees: number): number {
	return modulo(single(degrees), 360)
}

function sine(degrees: number): number {
	return Math.sin(degrees * RADIANS_PER_DEGREE)
}
