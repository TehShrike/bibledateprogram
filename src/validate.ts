export function assertInteger(name: string, value: number, min = -Infinity, max = Infinity): void {
	if (!Number.isInteger(value)) {
		throw new RangeError(`${name} must be an integer, got ${value}`)
	}
	if (value < min || value > max) {
		throw new RangeError(`${name} must be from ${min} to ${max}, got ${value}`)
	}
}

/** Looks up a month's (or priestly course's) name by its 1-based number. */
export function nameOf(names: readonly string[], number: number): string {
	const name = names[number - 1]
	if (name === undefined) {
		throw new RangeError(`No name for number ${number}`)
	}
	return name
}
