import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { loadTs } from './load-ts.mjs';

const birds = await loadTs('src/lib/yawamf/birds.ts');
const { savedSpecies } = await loadTs('src/lib/feeder.ts');
const { questions, verdict, nextRound } = await loadTs('src/lib/yawamf/quiz.ts');
const { scored, sortByScore, standardScore } = await loadTs('src/lib/yawamf/scores.ts');
const { judge } = await loadTs('src/lib/optimisarr/gates.ts');
const { journeys } = await loadTs('src/lib/optimisarr/journey.ts');
const tray = await loadTs('src/lib/hortiplanner/tray.ts');
const year = await loadTs('src/lib/hortiplanner/year.ts');
const { plainVersion } = await loadTs('src/lib/releases.ts');

const photo = (name) => existsSync(`static/media/yawamf/birds/${name}.webp`);
const seen = (name, scientific, month) => ({ name, scientific, day: 0, week: 0, month, lastSeen: '2026-12-01T10:00:00Z' });

test('regulars are sorted by sightings and leave out squirrels, unknowns and quiet species', () => {
	const list = birds.regulars([
		seen('Eurasian Wren', 'Troglodytes troglodytes', 4),
		seen('eastern gray squirrel', 'Sciurus carolinensis', 90),
		seen('Unknown Bird', 'Unknown Bird', 50),
		seen('Common Wood Pigeon', 'Columba palumbus', 12),
		seen('Great Tit', 'Parus major', 0)
	]);
	assert.deepEqual(list.map((v) => v.name), ['Wood pigeon', 'Eurasian Wren']);
	assert.equal(list[1].photo, undefined);
	assert.equal(birds.totalSightings(list), 16);
});

test('the summary stays true for any month', () => {
	const make = (...counts) => counts.map((month, i) => ({ name: `Bird ${i}`, month }));
	assert.match(birds.summary(make(9, 3)), /^Two species, .* a bird 1 seen 3 times\.$/);
	assert.match(birds.summary(make(9, 1)), /seen once\.$/);
	assert.equal(birds.summary([]), 'A quiet month.');
	assert.match(birds.summary(make(5)), /same species: bird 0/);
});

test('every saved regular has a photo on disk', () => {
	for (const visitor of birds.regulars(savedSpecies)) assert.ok(photo(visitor.photo), visitor.name);
});

test('each quiz question can be answered, and only once', () => {
	for (const q of questions) {
		assert.ok(photo(q.photo), q.photo);
		assert.equal(q.choices.filter((c) => c === q.answer).length, 1);
		assert.equal(new Set(q.choices).size, 4);
	}
	assert.notEqual(verdict(8, 8), verdict(0, 8));
});

test('raising the score only ever moves photos to waiting', () => {
	let waiting = -1;
	for (let needed = 60; needed <= 100; needed++) {
		const piles = sortByScore(scored, needed);
		assert.equal(piles.named.length + piles.waiting.length, scored.length);
		assert.ok(piles.waiting.length >= waiting);
		waiting = piles.waiting.length;
	}
	assert.equal(sortByScore(scored, standardScore).waiting.length, 0);
	for (const p of scored) assert.ok(photo(p.photo), p.photo);
});

test('the quiz never advances without an answer or past the end', () => {
	assert.equal(nextRound(0, false, 8), 0);
	assert.equal(nextRound(7, true, 8), 8);
	assert.equal(nextRound(8, true, 8), 8);
	assert.equal(nextRound(9, true, 8), 9);
});

test('yawamf mobile poster, bluetit crop and thumbnails stay light', () => {
	const thumb = (name) => existsSync(`static/media/yawamf/birds/thumbs/${name}.webp`);
	for (const visitor of birds.regulars(savedSpecies)) assert.ok(thumb(visitor.photo), visitor.name);
	for (const p of scored) assert.ok(thumb(p.photo), p.photo);
	assert.ok(statSync('static/media/yawamf/birds/bluetit.webp').size <= 46_080);
	assert.ok(statSync('static/media/yawamf/robin-phone.webp').size <= 107_520);
});

test('a copy must look right and save enough before it passes', () => {
	assert.equal(judge(1000, 500, 40, 36).pass, true);
	assert.match(judge(1000, 500, 30, 36).reason, /detail/);
	assert.match(judge(1000, 900, 45, 36).reason, /space/);
	assert.equal(judge(1000, 1200, 45, 36).gates[3].value, 'Bigger');
	assert.equal(judge(1000, 1000, Infinity, 36).gates[3].value, 'Same size');
	assert.equal(judge(1000, 500, Infinity, 36).gates[2].value, 'Identical');
});

test('the original is always somewhere, on every step of every journey', () => {
	for (const steps of Object.values(journeys))
		for (const step of steps) assert.equal(step.files.filter((f) => f.id === 'original').length, 1, step.name);
});

test('the tray counts plants, records losses and undoes them', () => {
	let history = tray.opening;
	assert.equal(tray.planted(history).filter(Boolean).length, 37);
	history = tray.loseSome(history);
	assert.equal(tray.planted(history).filter(Boolean).length, 35);
	assert.deepEqual(tray.ledger(history).at(-1), { when: 'Same day', what: 'Lost', count: '−2' });
	assert.deepEqual(tray.undo(history), tray.opening);
	for (let i = 0; i < 4; i++) history = tray.advance(history);
	assert.ok(tray.isSold(history));
	assert.equal(tray.ledger(history).at(-1).count, '−35');
	assert.equal(tray.planted(history).some(Boolean), false);
	assert.equal(tray.canLose(history), false);
	assert.deepEqual(tray.advance(history), [tray.opening[0]]);
});

test('losing plants stops while there is still a tray to look after', () => {
	let history = tray.opening;
	for (let i = 0; i < 50; i++) history = tray.loseSome(history);
	assert.ok(history.at(-1).alive > 0);
});

test('the year covers twelve months for every crop', () => {
	assert.equal(year.jobs.length, 12);
	for (const crop of year.crops) {
		assert.equal(crop.year.length, 12, crop.name);
		assert.ok(crop.year.every(Boolean), crop.name);
	}
});

test('only a plain version number can reach a command people copy', () => {
	assert.equal(plainVersion('v0.2.0'), '0.2.0');
	for (const tag of ['latest', 'v1.2', '1.2.3; rm -rf /', 'v1.2.3-rc1', '']) assert.equal(plainVersion(tag), null);
});
