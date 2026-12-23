import { type AmDay, type GregorianDate, type JulianDate, type Weekday, dayToGregorian, dayToJulian, dayToJulianDayNumber, dayToWeekday } from './day.ts'
import { type EgyptianDate, type FixedEgyptianDate, dayToEgyptianFixed, dayToEgyptianSliding } from './egyptian.ts'
import { type CycleYear, type OlympiadYear, type SeleucidDate, dayToJubileeAfterJacob, dayToJubileeAfterMoses, dayToOlympiad, dayToSabbathYear, dayToSeleucid } from './eras.ts'
import { type HebrewDate, dayToHebrew } from './hebrew.ts'
import { type IslamicDate, dayToIslamic } from './islamic.ts'
import { type PriestlyService, dayToPriestlyService } from './priests.ts'

/** Everything the original's calendar conversion screen showed for a day. */
export interface CalendarConversion {
	day: AmDay
	weekday: Weekday
	hebrew: HebrewDate
	julian: JulianDate
	julianDayNumber: number
	gregorian: GregorianDate
	egyptianSliding: EgyptianDate
	egyptianFixed: FixedEgyptianDate
	islamic: IslamicDate
	seleucid: SeleucidDate | null
	olympiad: OlympiadYear | null
	jubileeAfterJacob: CycleYear
	jubileeAfterMoses: CycleYear
	sabbathYear: CycleYear
	priests: PriestlyService
}

export function convertDay(day: AmDay): CalendarConversion {
	return {
		day,
		weekday: dayToWeekday(day),
		hebrew: dayToHebrew(day),
		julian: dayToJulian(day),
		julianDayNumber: dayToJulianDayNumber(day),
		gregorian: dayToGregorian(day),
		egyptianSliding: dayToEgyptianSliding(day),
		egyptianFixed: dayToEgyptianFixed(day),
		islamic: dayToIslamic(day),
		seleucid: dayToSeleucid(day),
		olympiad: dayToOlympiad(day),
		jubileeAfterJacob: dayToJubileeAfterJacob(day),
		jubileeAfterMoses: dayToJubileeAfterMoses(day),
		sabbathYear: dayToSabbathYear(day),
		priests: dayToPriestlyService(day),
	}
}
