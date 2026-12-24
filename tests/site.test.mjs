import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { globSync, readFileSync } from 'node:fs';

const read = (relPath) => readFile(new URL(relPath, import.meta.url), 'utf8');

test('app.html avoids route-specific head tags that duplicate on sub-routes', async () => {
	const appHtml = await read('../src/app.html');
	assert.doesNotMatch(appHtml, /<title>/i);
	assert.doesNotMatch(appHtml, /<meta[^>]+(name="description"|property="og:)/i);
	assert.doesNotMatch(appHtml, /<link[^>]+rel="(canonical|icon)"/i);
});

test('home page lists the three projects under the chosen heading', async () => {
	const home = await read('../src/routes/+page.svelte');
	assert.match(home, /<h1>Jellman86<\/h1>/);
	assert.doesNotMatch(home, /Infrastructure Engineer|Scott Powdrill/i);
	for (const project of ['yawamf', 'optimisarr', 'hortiplanner']) assert.match(home, new RegExp(`id: '${project}'`));
	assert.match(home, /href="\{base\}\/privacy"/);
});

test('privacy page keeps its required disclosures', async () => {
	const privacy = await read('../src/routes/privacy/+page.svelte');
	assert.match(privacy, /title="Privacy Policy \| Pownet"/);
	// Every outside host the site contacts must be disclosed.
	for (const module of ['feeder', 'releases']) {
		const source = await read(`../src/lib/${module}.ts`);
		for (const [, host] of source.matchAll(/https:\/\/([a-z.]+)/g)) assert.ok(privacy.includes(host), host);
	}
	assert.match(privacy, /Drive Rsync/);
	assert.match(privacy, /drive\.file/);
	assert.match(privacy, /Google API Services User Data Policy/);
	assert.match(privacy, /no\s+cookie consent banner/i);
	assert.match(privacy, /href="\{base\}\/"/);
});

test('project pages fetch only through the disclosed modules and store nothing', () => {
	const files = [
		'src/lib/*.svelte',
		'src/lib/{yawamf,optimisarr,hortiplanner}/*.{svelte,ts}',
		'src/routes/{yawamf,optimisarr,hortiplanner}/**/*.svelte'
	].flatMap((pattern) => globSync(pattern));
	assert.ok(files.length > 20);
	for (const file of files)
		assert.doesNotMatch(readFileSync(file, 'utf8'), /\bfetch\(|localStorage|sessionStorage|document\.cookie/, file);
});

test('Blueprint does not depend on broken grainy-gradients.vercel.app noise asset', async () => {
	const blueprint = await read('../src/lib/components/themes/Blueprint.svelte');
	assert.doesNotMatch(blueprint, /grainy-gradients\.vercel\.app/);
	assert.match(blueprint, /avatar-grain/);
});

test('fonts are self-hosted without third-party requests', () => {
	for (const file of globSync('src/**/*.{css,svelte,html}'))
		assert.doesNotMatch(readFileSync(file, 'utf8'), /fonts\.(googleapis|gstatic)\.com/, file);
});
