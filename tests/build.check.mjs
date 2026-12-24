// Reads the finished build: every page's head, and every link and file it uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const origin = 'https://pownet.uk';
const files = globSync('build/**/*.html');
const html = Object.fromEntries(files.map((file) => [file, readFileSync(file, 'utf8')]));
const sitemap = [...readFileSync('build/sitemap.xml', 'utf8').matchAll(/<loc>(.+?)<\/loc>/g)].map((m) => m[1]);
const fileFor = (path) =>
	path.endsWith('/') ? `build${path}index.html` : existsSync(`build${path}.html`) ? `build${path}.html` : `build${path}`;
const all = (text, pattern) => [...text.matchAll(pattern)].map((m) => m[1]);
const indexed = files.filter((file) => !/name="robots" content="noindex"/.test(html[file]));

test('the sitemap lists exactly the pages search engines may index', () => {
	assert.deepEqual(sitemap.map((url) => fileFor(url.slice(origin.length))).sort(), indexed.sort());
	assert.match(readFileSync('build/robots.txt', 'utf8'), /^Sitemap: https:\/\/pownet\.uk\/sitemap\.xml$/m);
});

test('each indexed page has one complete, unique set of head tags', () => {
	const titles = new Set();
	const descriptions = new Set();
	for (const url of sitemap) {
		const page = html[fileFor(url.slice(origin.length))];
		const one = (pattern, name) => {
			const found = all(page, pattern);
			assert.equal(found.length, 1, `${url} has ${found.length} ${name}`);
			return found[0];
		};
		const title = one(/<title>(.+?)<\/title>/g, 'titles');
		const description = one(/<meta name="description" content="(.+?)"/g, 'descriptions');
		assert.ok(title.length <= 65, `${url} title is ${title.length} long`);
		assert.ok(description.length >= 70 && description.length <= 165, `${url} description is ${description.length} long`);
		assert.equal(one(/<link rel="canonical" href="(.+?)"/g, 'canonicals'), url);
		assert.equal(one(/property="og:url" content="(.+?)"/g, 'og:url'), url);
		const card = one(/property="og:image" content="(.+?)"/g, 'og:image');
		assert.ok(existsSync('build' + card.slice(origin.length)), card);
		one(/<meta name="theme-color" content="(.+?)"/g, 'theme colours');
		one(/<link rel="icon" href="(.+?)"/g, 'icons');
		one(/<h1[^>]*>([^<]+)/g, 'main headings');
		titles.add(title);
		descriptions.add(description);
	}
	assert.equal(titles.size, sitemap.length);
	assert.equal(descriptions.size, sitemap.length);
});

test('structured data parses and stays on this site', () => {
	for (const file of indexed)
		for (const block of all(html[file], /<script type="application\/ld\+json">(.+?)<\/script>/g)) {
			const data = JSON.parse(block);
			assert.equal(data['@context'], 'https://schema.org');
			assert.ok(data['@graph'].length);
			for (const crumb of data['@graph'].flatMap((node) => node.itemListElement ?? []))
				assert.ok(sitemap.includes(crumb.item), crumb.item);
		}
});

test('every internal link and file exists', () => {
	for (const file of files) {
		const used = [
			...all(html[file], /(?:href|src|poster)="(\/[^"#?]*)/g),
			...all(html[file], /srcset="([^"]+)"/g).flatMap((set) => set.split(',').map((item) => item.trim().split(' ')[0]))
		];
		for (const path of used) assert.ok(existsSync(fileFor(path)), `${file} -> ${path}`);
	}
});

test('headings never skip a level', () => {
	for (const file of indexed) {
		let last = 0;
		for (const level of all(html[file], /<h([1-6])[\s>]/g).map(Number)) {
			assert.ok(level <= last + 1, `${file} jumps from h${last} to h${level}`);
			last = level;
		}
	}
});

test('images reserve their space', () => {
	for (const file of indexed)
		for (const tag of html[file].match(/<img[^>]*>/g) ?? []) {
			assert.match(tag, /\balt="/, `${file} ${tag}`);
			assert.match(tag, /\bwidth="\d+"/, `${file} ${tag}`);
		}
});

test('the home page is light and needs no script', () => {
	assert.doesNotMatch(html['build/index.html'], /<script(?! type="application\/ld)/);
	assert.ok(statSync('build/index.html').size < 12_000);
});

test('project pages never load the ship', () => {
	const ship = globSync('build/_app/immutable/chunks/*.js').filter((file) => statSync(file).size > 300_000);
	assert.ok(ship.length, 'expected the 3D engine to be a chunk of its own');
	for (const file of indexed)
		for (const chunk of ship) assert.ok(!html[file].includes(chunk.slice(join('build', '/').length - 1)), file);
});
