import { convertDay } from '../src/index.ts'

type Ymd = [year: number, month: number, day: number]

/** A conversion in the compact form that the tests' tables are written in. */
export interface FlatConversion {
	weekday: string
	gregorian: Ymd
	julian: Ymd
	hebrew: Ymd
	egyptianSliding: [month: number, day: number]
	egyptianFixed: [month: number, day: number, epoch: number]
	islamic: Ymd
	seleucid: Ymd | null
	olympiad: [olympiad: number, year: number] | null
	jubileeAfterJacob: [cycle: number, year: number]
	jubileeAfterMoses: [cycle: number, year: number]
	sabbathYear: [cycle: number, year: number]
	priests: [goingOffDuty: number | null, onDuty: number]
}

export function flatConversion(day: number): FlatConversion {
	const {
		weekday, gregorian, julian, hebrew, egyptianSliding, egyptianFixed, islamic, seleucid, olympiad,
		jubileeAfterJacob, jubileeAfterMoses, sabbathYear, priests,
	} = convertDay(day)
	return {
		weekday,
		gregorian: [gregorian.year, gregorian.month, gregorian.day],
		julian: [julian.astronomicalYear, julian.month, julian.day],
		hebrew: [hebrew.year, hebrew.month, hebrew.day],
		egyptianSliding: [egyptianSliding.month, egyptianSliding.day],
		egyptianFixed: [egyptianFixed.month, egyptianFixed.day, egyptianFixed.epoch],
		islamic: [islamic.year, islamic.month, islamic.day],
		seleucid: seleucid && [seleucid.year, seleucid.month, seleucid.day],
		olympiad: olympiad && [olympiad.olympiad, olympiad.year],
		jubileeAfterJacob: [jubileeAfterJacob.cycle, jubileeAfterJacob.year],
		jubileeAfterMoses: [jubileeAfterMoses.cycle, jubileeAfterMoses.year],
		sabbathYear: [sabbathYear.cycle, sabbathYear.year],
		priests: [priests.goingOffDuty?.course ?? null, priests.onDuty.course],
	}
}
