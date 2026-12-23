import {
	type CycleYear, type EgyptianDate, type FixedEgyptianDate, type GregorianDate, type HebrewDate,
	type IslamicDate, type JulianDate, type OlympiadYear, type PriestlyService, type SeleucidDate,
	egyptianMonthName, hebrewMonthName, islamicMonthName, seleucidMonthName,
} from '../src/index.ts'

export const GREGORIAN_MONTHS = [
	'January', 'February', 'March', 'April', 'May', 'June',
	'July', 'August', 'September', 'October', 'November', 'December',
] as const

export function formatInteger(value: number): string {
	return value.toLocaleString('en-US')
}

export function formatGregorian({ year, month, day }: GregorianDate): string {
	const monthName = GREGORIAN_MONTHS[month - 1] ?? String(month)
	const era = year < 0 ? 'BC' : 'AD'
	return `${monthName} ${day}, ${Math.abs(year)} ${era}`
}

export function formatJulian({ astronomicalYear, month, day }: JulianDate): string {
	const monthName = GREGORIAN_MONTHS[month - 1] ?? String(month)
	if (astronomicalYear <= 0) {
		return `${monthName} ${day}, ${astronomicalYear} (${1 - astronomicalYear} BC)`
	}
	return `${monthName} ${day}, ${astronomicalYear} AD`
}

export function formatHebrew({ year, month, day }: HebrewDate): string {
	return `${hebrewMonthName(year, month)} ${day}, ${year} A.M.`
}

export function formatEgyptianSliding({ month, day }: EgyptianDate): string {
	return `${egyptianMonthName(month)} ${day} (month ${month})`
}

export function formatEgyptianFixed({ month, day, epoch }: FixedEgyptianDate): string {
	return `${egyptianMonthName(month)} ${day}, Epoch ${epoch} (month ${month})`
}

export function formatIslamic({ year, month, day }: IslamicDate): string {
	return `${islamicMonthName(month)} ${day}, ${year} A.H.`
}

export function formatSeleucid(date: SeleucidDate | null): string {
	if (!date) return '— (years 0–755 only)'
	return `${seleucidMonthName(date.month)} ${date.day}, Year ${date.year}`
}

export function formatOlympiad(olympiad: OlympiadYear | null): string {
	if (!olympiad) return '— (from 776 BC)'
	return `Olympiad ${olympiad.olympiad}, Year ${olympiad.year}`
}

export function formatCycle({ cycle, year }: CycleYear, zeroLabel: string): string {
	if (year === 0) return `Cycle ${cycle} (${zeroLabel})`
	return `Cycle ${cycle}, Year ${year}`
}

export function formatPriests({ onDuty, goingOffDuty }: PriestlyService): string {
	const current = `#${onDuty.course} ${onDuty.name}`
	if (!goingOffDuty) return current
	return `${current} (relieving #${goingOffDuty.course} ${goingOffDuty.name})`
}

export function hebrewDatesEqual(a: HebrewDate, b: HebrewDate): boolean {
	return a.year === b.year && a.month === b.month && a.day === b.day
}
