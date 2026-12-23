/**
 * Rounds to single precision, the way that GW-BASIC did.
 *
 * The original programs stored nearly every variable as a 24-bit float, and at a couple of million
 * days that is only good to about a tenth of a day. The rounding decides which side of midnight some
 * lunar dates land on, so it has to be reproduced to get the dates that the original gave.
 *
 * `Math.fround` has the same 24 bits, but it considers every bit when deciding which way to round.
 * GW-BASIC only had 8 extra bits to look at, so the rest are cut off first.
 *
 * To see what the formulas give without the rounding, return `value` instead.
 */
export function single(value: number): number {
	if (value === 0) return 0
	const lastBit = 2 ** (Math.floor(Math.log2(Math.abs(value))) - 31)
	return Math.fround(Math.trunc(value / lastBit) * lastBit)
}
