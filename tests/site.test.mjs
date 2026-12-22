import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (relPath) => readFile(new URL(relPath, import.meta.url), 'utf8');

test('app.html avoids route-specific head tags that duplicate on sub-routes', async () => {
	const appHtml = await read('../src/app.html');
	assert.doesNotMatch(appHtml, /<title>/i);
	assert.doesNotMatch(appHtml, /<meta[^>]+name="description"/i);
	assert.doesNotMatch(appHtml, /<link[^>]+rel="canonical"/i);
	assert.doesNotMatch(appHtml, /<meta[^>]+property="og:url"/i);
});

test('home page declares its own metadata, links to Hortiplanner and /privacy, and removes Auspex', async () => {
	const home = await read('../src/routes/+page.svelte');
	assert.match(home, /<title>Jellman86 \| Pownet<\/title>/);
	assert.doesNotMatch(home, /Infrastructure Engineer/i);
	assert.match(home, /<link rel="canonical" href="https:\/\/pownet\.uk\/" \/>/);
	assert.match(home, /href="\{base\}\/privacy"/);
	assert.match(home, /<footer\b/);
	assert.match(home, /https:\/\/github\.com\/Jellman86\/hortiplanner/);
	assert.match(home, /HortiplannerPresence/);
	assert.doesNotMatch(home, /AuspexPresence|label:\s*"Auspex"/);
});

test('privacy page has canonical metadata and required disclosures', async () => {
	const privacy = await read('../src/routes/privacy/+page.svelte');
	assert.match(privacy, /<title>Privacy Policy \| Pownet<\/title>/);
	assert.match(privacy, /<link rel="canonical" href="https:\/\/pownet\.uk\/privacy" \/>/);
	// Every outside host the home page contacts must be disclosed.
	for (const module of ['feeder', 'releases']) {
		const source = await read(`../src/lib/meridian/${module}.ts`);
		for (const [, host] of source.matchAll(/https:\/\/([a-z.]+)/g)) assert.ok(privacy.includes(host), host);
	}
	assert.match(privacy, /Drive Rsync/);
	assert.match(privacy, /drive\.file/);
	assert.match(privacy, /Google API Services User Data Policy/);
	assert.match(privacy, /no cookie consent banner/i);
	assert.match(privacy, /href="\{base\}\/"/);
});

test('Blueprint does not depend on broken grainy-gradients.vercel.app noise asset', async () => {
	const blueprint = await read('../src/lib/components/themes/Blueprint.svelte');
	assert.doesNotMatch(blueprint, /grainy-gradients\.vercel\.app/);
	assert.match(blueprint, /avatar-grain/);
});

test('fonts are self-hosted without third-party Google Fonts requests', async () => {
	const appCss = await read('../src/app.css');
	const layout = await read('../src/routes/+layout.svelte');
	assert.doesNotMatch(appCss, /fonts\.googleapis\.com/);
	assert.match(layout, /@fontsource\/space-grotesk/);
	assert.match(layout, /@fontsource\/jetbrains-mono/);
});
