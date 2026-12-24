export type Scored = { photo: string; name: string; score: number };

/** The score the app uses out of the box. */
export const standardScore = 70;

/** Real photos and scores from the feeder, least certain first. */
export const scored: Scored[] = [
	{ photo: 'u-magpie', name: 'Magpie', score: 71.2 },
	{ photo: 'u-stockdove2', name: 'Stock dove', score: 72.9 },
	{ photo: 'u-dunnock', name: 'Dunnock', score: 90.5 },
	{ photo: 'u-bluetit', name: 'Blue tit', score: 92.4 },
	{ photo: 'stockdove', name: 'Stock dove', score: 93.5 },
	{ photo: 'u-pigeon', name: 'Wood pigeon', score: 94.3 },
	{ photo: 'crow', name: 'Carrion crow', score: 94.6 },
	{ photo: 'u-stockdove', name: 'Stock dove', score: 95.8 },
	{ photo: 'u-blackbird', name: 'Blackbird', score: 97 },
	{ photo: 'u-robin', name: 'Robin', score: 97.2 },
	{ photo: 'u-bluetit2', name: 'Blue tit', score: 98.7 },
	{ photo: 'magpie', name: 'Magpie', score: 99.4 }
];

export const sortByScore = (photos: Scored[], needed: number) => ({
	named: photos.filter((p) => p.score >= needed),
	waiting: photos.filter((p) => p.score < needed)
});
