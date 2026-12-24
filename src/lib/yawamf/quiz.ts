export type Question = { photo: string; answer: string; choices: string[]; score: number };

/** Real photos, with the score YA-WAMF gave each at the time. */
export const questions: Question[] = [
	{
		photo: 'bluetit',
		answer: 'Blue tit',
		choices: ['Great tit', 'Blue tit', 'Coal tit', 'Siskin'],
		score: 98.6
	},
	{
		photo: 'u-robin',
		answer: 'Robin',
		choices: ['Robin', 'Chaffinch', 'Redstart', 'Bullfinch'],
		score: 97.2
	},
	{
		photo: 'dunnock',
		answer: 'Dunnock',
		choices: ['House sparrow', 'Wren', 'Dunnock', 'Song thrush'],
		score: 99.9
	},
	{
		photo: 'jackdaw',
		answer: 'Jackdaw',
		choices: ['Rook', 'Carrion crow', 'Blackbird', 'Jackdaw'],
		score: 99.8
	},
	{
		photo: 'stockdove',
		answer: 'Stock dove',
		choices: ['Wood pigeon', 'Stock dove', 'Collared dove', 'Feral pigeon'],
		score: 93.5
	},
	{
		photo: 'u-crow',
		answer: 'Carrion crow',
		choices: ['Carrion crow', 'Jackdaw', 'Raven', 'Rook'],
		score: 97.2
	},
	{
		photo: 'u-pigeon',
		answer: 'Wood pigeon',
		choices: ['Herring gull', 'Collared dove', 'Wood pigeon', 'Magpie'],
		score: 94.3
	},
	{
		photo: 'u-magpie',
		answer: 'Magpie',
		choices: ['Carrion crow', 'Moorhen', 'Jackdaw', 'Magpie'],
		score: 71.2
	}
];

export function verdict(right: number, of: number): string {
	if (right === of) return 'Every one. Even the blurry magpie.';
	if (right >= of * 0.8) return 'You could do this for a living.';
	if (right >= of / 2) return 'Not bad. Those crows are hard.';
	return 'The blurry ones aren’t fair, really.';
}

/** Steps forward only when the current round has an answer, and never past the end. */
export function nextRound(round: number, answered: boolean, total: number): number {
	if (!answered || round >= total) return round;
	return round + 1;
}
