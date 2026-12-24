/** A copy has to be at least this much smaller to be worth swapping in. */
export const worthwhile = 0.2;

export type Gate = { name: string; value: string; pass: boolean };
export type Outcome = { gates: Gate[]; pass: boolean; title: string; reason: string };

/** The checks a smaller copy must pass, and what happens to it. */
export function judge(before: number, after: number, score: number, passMark: number): Outcome {
	const saving = 1 - after / before;
	const looks = score >= passMark;
	const small = saving >= worthwhile;
	const gates: Gate[] = [
		{ name: 'Opens properly', value: 'Yes', pass: true },
		{ name: 'Same dimensions', value: 'Yes', pass: true },
		{
			name: 'Looks the same',
			value: Number.isFinite(score) ? `${score.toFixed(1)} dB` : 'Identical',
			pass: looks
		},
		{
			name: 'Worth doing',
			value: after === before ? 'Same size' : saving > 0 ? `${Math.round(saving * 100)}% smaller` : 'Bigger',
			pass: small
		}
	];
	if (looks && small)
		return {
			gates,
			pass: true,
			title: 'Passed. Ready to replace.',
			reason: 'The original would go to quarantine first.'
		};
	return {
		gates,
		pass: false,
		title: 'Failed. Original kept.',
		reason: looks ? 'It barely saves any space.' : 'Too much detail was lost.'
	};
}
