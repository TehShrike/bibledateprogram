import { type AmDay, modulo } from './day.ts'
import { assertInteger, nameOf } from './validate.ts'

const COURSES = [
	'Jehoiarib', 'Jedaiah', 'Harim', 'Seorim', 'Malchijah', 'Mijamin', 'Hakkoz', 'Abijah',
	'Jeshua', 'Shecaniah', 'Eliashib', 'Jakim', 'Huppah', 'Jeshebeab', 'Bilgah', 'Immer',
	'Hezir', 'Aphses', 'Pethahiah', 'Jehezekel', 'Jachin', 'Gamul', 'Delaiah', 'Maaziah',
]

/** The sabbath in 986 BC when David put the first course on duty. */
const FIRST_COURSE_BEGAN = 1101212

export interface PriestlyCourse {
	/** 1-24 */
	course: number
	name: string
}

export interface PriestlyService {
	onDuty: PriestlyCourse
	/** The course finishing its week. Only set on Saturdays, when they changed over. */
	goingOffDuty: PriestlyCourse | null
}

/** Which of the 24 courses of priests was serving at the temple, each for a week at a time. */
export function dayToPriestlyService(day: AmDay): PriestlyService {
	assertInteger('A.M. day', day)
	const daysElapsed = day - FIRST_COURSE_BEGAN
	const weeksElapsed = Math.floor(daysElapsed / 7)
	return {
		onDuty: courseAt(weeksElapsed),
		goingOffDuty: modulo(daysElapsed, 7) === 0 ? courseAt(weeksElapsed - 1) : null,
	}
}

function courseAt(weeksElapsed: number): PriestlyCourse {
	const course = modulo(weeksElapsed, COURSES.length) + 1
	return { course, name: nameOf(COURSES, course) }
}
