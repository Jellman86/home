import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../src/lib/hortiplanner/botany.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
	compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 }
});
const {
	buildConservatory,
	sampleCubic,
	cubicTangent,
	swayedCurve,
	specimenGrowth,
	organGrowth
} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

test('conservatory scene is repeatable and covers all botanical species on desktop', () => {
	const a = buildConservatory(1440, 900, 1864);
	const b = buildConservatory(1440, 900, 1864);
	assert.deepEqual(a, b);
	const species = new Set(a.specimens.map((s) => s.species));
	assert.deepEqual(species, new Set(['rosemary', 'sweet-pea', 'salvia', 'fern']));
	assert.ok(a.motes.length >= 20);
	assert.ok(a.notes.length >= 2);
});

test('desktop specimens frame the outer margins rather than sitting behind the center panel', () => {
	const scene = buildConservatory(1440, 900);
	for (const s of scene.specimens) {
		const rootFracX = s.curve.p0.x / scene.width;
		const tipFracX = s.curve.p3.x / scene.width;
		const inLeftMargin = rootFracX <= 0.25 && tipFracX <= 0.26;
		const inRightMargin = rootFracX >= 0.75 && tipFracX >= 0.74;
		assert.ok(
			inLeftMargin || inRightMargin,
			`expected specimen ${s.id} (${s.species}) in outer margins, got root=${rootFracX}, tip=${tipFracX}`
		);
	}
});

test('narrow viewport specimens stay finite and frame the upper sky window', () => {
	const scene = buildConservatory(390, 844);
	assert.ok(scene.specimens.length >= 4);
	for (const s of scene.specimens) {
		for (const u of [0, 0.25, 0.5, 0.75, 1]) {
			const pt = sampleCubic(s.curve, u);
			const tan = cubicTangent(s.curve, u);
			assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
			assert.ok(Number.isFinite(tan.x) && Number.isFinite(tan.y));
		}
		assert.ok(s.curve.p3.y <= scene.height * 0.35);
	}
});

test('growth and organ unfurling are staggered, bounded, and immediate under reduced motion', () => {
	const scene = buildConservatory(1280, 800);
	const delayed = scene.specimens.find((s) => s.delay > 0);
	assert.ok(delayed);

	assert.equal(specimenGrowth(delayed, 0, false), 0);
	assert.equal(specimenGrowth(delayed, delayed.delay, false), 0);
	const mid = specimenGrowth(delayed, delayed.delay + delayed.duration * 0.5, false);
	assert.ok(mid > 0.5 && mid < 1);
	assert.equal(specimenGrowth(delayed, delayed.delay + delayed.duration + 1, false), 1);
	assert.equal(specimenGrowth(delayed, 0, true), 1);

	assert.equal(organGrowth(0.3, 0.4), 0);
	const opening = organGrowth(0.5, 0.4, 0.2);
	assert.ok(opening > 0 && opening < 1);
	assert.equal(organGrowth(0.7, 0.4, 0.2), 1);
});

test('wind sway keeps every stem rooted at p0 and freezes under reduced motion', () => {
	const scene = buildConservatory(1280, 800);
	for (const s of scene.specimens) {
		const moved = swayedCurve(s, 3.7, false);
		assert.deepEqual(moved.p0, s.curve.p0);
		assert.deepEqual(swayedCurve(s, 3.7, true), s.curve);
	}
});
