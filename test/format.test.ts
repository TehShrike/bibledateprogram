import assert from 'node:assert/strict'
import { suite, test } from 'node:test'
import { convertDay, gregorianToDay } from '../src/index.ts'
import {
	formatCycle, formatEgyptianFixed, formatEgyptianSliding, formatGregorian,
	formatHebrew, formatIslamic, formatJulian, formatOlympiad, formatPriests, formatSeleucid,
} from '../web/format.ts'

suite('web formatting', () => {
	test('formats a modern date (March 15, 1993)', () => {
		const c = convertDay(gregorianToDay({ year: 1993, month: 3, day: 15 }))
		assert.equal(formatGregorian(c.gregorian), 'March 15, 1993 AD')
		assert.equal(formatJulian(c.julian), 'March 2, 1993 AD')
		assert.equal(formatHebrew(c.hebrew), 'Adar 21, 5992 A.M.')
		assert.equal(formatEgyptianSliding(c.egyptianSliding), 'Epiphi 25 (month 11)')
		assert.equal(formatEgyptianFixed(c.egyptianFixed), 'Pharmouthi 17, Epoch 5 (month 8)')
		assert.equal(formatIslamic(c.islamic), 'Ramadan 21, 1413 A.H.')
		assert.equal(formatSeleucid(c.seleucid), '— (years 0–755 only)')
		assert.equal(formatOlympiad(c.olympiad), 'Olympiad 692, Year 3')
		assert.equal(formatCycle(c.jubileeAfterJacob, 'Jubilee year'), 'Cycle 79, Year 11')
		assert.equal(formatCycle(c.sabbathYear, 'Sabbath year'), 'Cycle 487, Year 4')
		assert.equal(formatPriests(c.priests), '#7 Hakkoz')
	})

	test('formats a BC date and Saturday priestly changeover', () => {
		// Day 1101212 is Saturday in 986 BC when course 1 began duty (relieving course 24)
		const c = convertDay(1101212)
		assert.equal(c.weekday, 'Saturday')
		assert.equal(formatGregorian(c.gregorian).endsWith(' BC'), true)
		assert.match(formatJulian(c.julian), /-\d+ \(\d+ BC\)$/)
		assert.equal(formatPriests(c.priests), '#1 Jehoiarib (relieving #24 Maaziah)')
		assert.equal(formatOlympiad(c.olympiad), '— (from 776 BC)')
	})

	test('formats a Seleucid date and cycle year 0', () => {
		const c = convertDay(gregorianToDay({ year: -167, month: 12, day: 13 }))
		assert.equal(formatSeleucid(c.seleucid), 'Appellaios 25, Year 145')
		assert.equal(formatCycle({ cycle: 10, year: 0 }, 'Jubilee year'), 'Cycle 10 (Jubilee year)')
	})
})
