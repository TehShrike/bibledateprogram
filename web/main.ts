import {
	type AmDay, type CalendarConversion, type GregorianDate, type HebrewDate,
	addHebrewYears, convertDay, gregorianToDay, hebrewMonthName, hebrewToDay,
} from '../src/index.ts'
import {
	GREGORIAN_MONTHS, formatCycle, formatEgyptianFixed, formatEgyptianSliding,
	formatGregorian, formatHebrew, formatInteger, formatIslamic, formatJulian,
	formatOlympiad, formatPriests, formatSeleucid, hebrewDatesEqual,
} from './format.ts'

function requiredElement<T extends HTMLElement>(id: string): T {
	const element = document.getElementById(id)
	if (!element) throw new Error(`Missing element #${id}`)
	return element as T
}

const gregMonth = requiredElement<HTMLSelectElement>('greg-month')
const gregDay = requiredElement<HTMLInputElement>('greg-day')
const gregYear = requiredElement<HTMLInputElement>('greg-year')
const gregEra = requiredElement<HTMLSelectElement>('greg-era')

const hebMonth = requiredElement<HTMLSelectElement>('heb-month')
const hebDay = requiredElement<HTMLInputElement>('heb-day')
const hebYear = requiredElement<HTMLInputElement>('heb-year')

const errorBanner = requiredElement<HTMLParagraphElement>('error-banner')
const shiftBanner = requiredElement<HTMLParagraphElement>('shift-banner')

const outSummaryWeekday = requiredElement<HTMLSpanElement>('out-summary-weekday')
const outSummaryDates = requiredElement<HTMLSpanElement>('out-summary-dates')
const outWeekday = requiredElement<HTMLElement>('out-weekday')
const outAmDay = requiredElement<HTMLElement>('out-am-day')
const outGregorian = requiredElement<HTMLElement>('out-gregorian')
const outHebrew = requiredElement<HTMLElement>('out-hebrew')
const outJulian = requiredElement<HTMLElement>('out-julian')
const outJdn = requiredElement<HTMLElement>('out-jdn')
const outEgyptianSliding = requiredElement<HTMLElement>('out-egyptian-sliding')
const outEgyptianFixed = requiredElement<HTMLElement>('out-egyptian-fixed')
const outIslamic = requiredElement<HTMLElement>('out-islamic')
const outSeleucid = requiredElement<HTMLElement>('out-seleucid')
const outOlympiad = requiredElement<HTMLElement>('out-olympiad')
const outJubileeJacob = requiredElement<HTMLElement>('out-jubilee-jacob')
const outJubileeMoses = requiredElement<HTMLElement>('out-jubilee-moses')
const outSabbath = requiredElement<HTMLElement>('out-sabbath')
const outPriests = requiredElement<HTMLElement>('out-priests')

let currentDay: AmDay = todayAmDay()
let currentHebrewPreExile: boolean | null = null

function todayAmDay(): AmDay {
	const now = new Date()
	return gregorianToDay({
		year: now.getFullYear(),
		month: now.getMonth() + 1,
		day: now.getDate(),
	})
}

function populateGregorianMonths(): void {
	GREGORIAN_MONTHS.forEach((name, index) => {
		const option = document.createElement('option')
		option.value = String(index + 1)
		option.textContent = name
		gregMonth.append(option)
	})
}

function populateHebrewMonths(year: number): void {
	const isPreExile = year <= 3413
	if (currentHebrewPreExile === isPreExile) return
	currentHebrewPreExile = isPreExile

	const selected = hebMonth.value || '1'
	hebMonth.textContent = ''
	for (let month = 1; month <= 13; month++) {
		const option = document.createElement('option')
		option.value = String(month)
		option.textContent = `${month} — ${hebrewMonthName(year, month)}`
		hebMonth.append(option)
	}
	hebMonth.value = selected
}

function setGregorianInputs(date: GregorianDate): void {
	gregMonth.value = String(date.month)
	gregDay.value = String(date.day)
	gregYear.value = String(Math.abs(date.year))
	gregEra.value = date.year < 0 ? 'BC' : 'AD'
}

function setHebrewInputs(date: HebrewDate): void {
	populateHebrewMonths(date.year)
	hebMonth.value = String(date.month)
	hebDay.value = String(date.day)
	hebYear.value = String(date.year)
}

function showError(message: string | null): void {
	if (message) {
		errorBanner.textContent = message
		errorBanner.hidden = false
	} else {
		errorBanner.textContent = ''
		errorBanner.hidden = true
	}
}

function showShiftNote(entered: HebrewDate | null, actual: CalendarConversion | null): void {
	if (entered && actual && !hebrewDatesEqual(entered, actual.hebrew)) {
		shiftBanner.textContent = `Entered ${formatHebrew(entered)}, which maps to A.M. day ${formatInteger(actual.day)} and converts back to ${formatHebrew(actual.hebrew)}. (hebrewToDay and dayToHebrew use separate averages — adjust by ±1 day if needed.)`
		shiftBanner.hidden = false
	} else {
		shiftBanner.textContent = ''
		shiftBanner.hidden = true
	}
}

function renderConversion(conversion: CalendarConversion): void {
	const gregorianText = formatGregorian(conversion.gregorian)
	const hebrewText = formatHebrew(conversion.hebrew)

	outSummaryWeekday.textContent = conversion.weekday
	outSummaryDates.textContent = `${gregorianText} · ${hebrewText}`

	outWeekday.textContent = conversion.weekday
	outAmDay.textContent = formatInteger(conversion.day)
	outGregorian.textContent = gregorianText
	outHebrew.textContent = hebrewText
	outJulian.textContent = formatJulian(conversion.julian)
	outJdn.textContent = formatInteger(conversion.julianDayNumber)
	outEgyptianSliding.textContent = formatEgyptianSliding(conversion.egyptianSliding)
	outEgyptianFixed.textContent = formatEgyptianFixed(conversion.egyptianFixed)
	outIslamic.textContent = formatIslamic(conversion.islamic)
	outSeleucid.textContent = formatSeleucid(conversion.seleucid)
	outOlympiad.textContent = formatOlympiad(conversion.olympiad)
	outJubileeJacob.textContent = formatCycle(conversion.jubileeAfterJacob, 'Jubilee year')
	outJubileeMoses.textContent = formatCycle(conversion.jubileeAfterMoses, 'Jubilee year')
	outSabbath.textContent = formatCycle(conversion.sabbathYear, 'Sabbath year')
	outPriests.textContent = formatPriests(conversion.priests)
}

function updateUrl(day: AmDay): void {
	const url = new URL(window.location.href)
	url.searchParams.set('day', String(day))
	window.history.replaceState(null, '', url)
}

function applyDay(day: AmDay, syncInputs: 'both' | 'hebrew' | 'gregorian', enteredHebrew: HebrewDate | null = null): void {
	currentDay = day
	const conversion = convertDay(day)
	renderConversion(conversion)
	showError(null)
	showShiftNote(enteredHebrew, conversion)

	if (syncInputs === 'both' || syncInputs === 'gregorian') {
		setGregorianInputs(conversion.gregorian)
	}
	if (syncInputs === 'both' || syncInputs === 'hebrew') {
		setHebrewInputs(conversion.hebrew)
	}
	updateUrl(day)
}

function parseStrictInteger(raw: string): number | null {
	const trimmed = raw.trim()
	if (!/^-?\d+$/.test(trimmed)) return null
	const value = Number(trimmed)
	return Number.isSafeInteger(value) ? value : null
}

function onGregorianInput(): void {
	const month = parseStrictInteger(gregMonth.value)
	const day = parseStrictInteger(gregDay.value)
	const rawYear = parseStrictInteger(gregYear.value)
	if (month === null || day === null || rawYear === null) {
		showError('Enter a valid Gregorian month, day, and year.')
		return
	}

	const year = rawYear < 0 ? rawYear : gregEra.value === 'BC' ? -rawYear : rawYear
	try {
		const amDay = gregorianToDay({ year, month, day })
		applyDay(amDay, 'hebrew')
	} catch (error) {
		showError(error instanceof Error ? error.message : String(error))
	}
}

function onHebrewInput(): void {
	const year = parseStrictInteger(hebYear.value)
	if (year !== null) {
		populateHebrewMonths(year)
	}
	const month = parseStrictInteger(hebMonth.value)
	const day = parseStrictInteger(hebDay.value)
	if (month === null || day === null || year === null) {
		showError('Enter a valid Hebrew month, day, and A.M. year.')
		return
	}

	const entered: HebrewDate = { year, month, day }
	try {
		const amDay = hebrewToDay(entered)
		applyDay(amDay, 'gregorian', entered)
	} catch (error) {
		showError(error instanceof Error ? error.message : String(error))
	}
}

function initialDay(): AmDay {
	const param = new URLSearchParams(window.location.search).get('day')
	if (param !== null) {
		const parsed = parseStrictInteger(param)
		if (parsed !== null) return parsed
	}
	return todayAmDay()
}

populateGregorianMonths()
populateHebrewMonths(5993)

for (const element of [gregMonth, gregDay, gregYear, gregEra]) {
	element.addEventListener('input', onGregorianInput)
}

for (const element of [hebMonth, hebDay, hebYear]) {
	element.addEventListener('input', onHebrewInput)
}

document.getElementById('btn-today')?.addEventListener('click', () => {
	applyDay(todayAmDay(), 'both')
})

document.querySelectorAll<HTMLButtonElement>('[data-step-days]').forEach((button) => {
	button.addEventListener('click', () => {
		const delta = Number(button.dataset.stepDays)
		if (Number.isInteger(delta)) {
			applyDay(currentDay + delta, 'both')
		}
	})
})

document.querySelectorAll<HTMLButtonElement>('[data-step-hebrew-years]').forEach((button) => {
	button.addEventListener('click', () => {
		const delta = Number(button.dataset.stepHebrewYears)
		if (Number.isInteger(delta)) {
			applyDay(addHebrewYears(currentDay, delta), 'both')
		}
	})
})

const startDay = initialDay()
const startConversion = convertDay(startDay)
currentDay = startDay
renderConversion(startConversion)
setGregorianInputs(startConversion.gregorian)
setHebrewInputs(startConversion.hebrew)
