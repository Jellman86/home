// Uses every page of the built site in a real browser.
// BROWSER=webkit checks Safari's engine. BROWSER_CHANNEL=chrome uses installed Chrome.
// JOBS=2 runs fewer checks at once, for a machine that is busy with other work.
import * as playwright from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serve } from './serve.mjs';

const site = process.env.SITE_URL ? { url: process.env.SITE_URL, close() {} } : await serve();
const engine = process.env.BROWSER || 'chromium';
const browser = await playwright[engine].launch({ channel: process.env.BROWSER_CHANNEL });
const paths = [...readFileSync('build/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/pownet\.uk\/(.*?)<\/loc>/g)].map((m) => m[1]);
const lastWeek = new Date(Date.now() - 6 * 864e5).toISOString();
const species = (common_name, scientific_name, count_30d) => ({
	common_name, scientific_name, count_1d: 0, count_7d: 1, count_30d, last_seen: lastWeek
});
const feeder = [species('Eurasian Wren', 'Troglodytes troglodytes', 7), species('European Robin', 'Erithacus rubecula', 2043)];

async function open(path, { width = 1280, height = 850, up = true, ...options } = {}) {
	const page = await browser.newPage({ viewport: { width, height }, ...options });
	page.setDefaultTimeout(8000);
	page.errors = [];
	page.outside = new Set();
	page.on('pageerror', (error) => page.errors.push(error.message));
	page.on('console', (message) => message.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(message.text()) && page.errors.push(message.text()));
	const headers = { 'access-control-allow-origin': '*' };
	await page.route((url) => url.origin !== new URL(site.url).origin, (route) => {
		const url = new URL(route.request().url());
		page.outside.add(url.host);
		if (!up) return route.abort();
		if (url.host === 'api.github.com')
			return route.fulfill({ headers, json: { tag_name: 'v9.8.7', published_at: lastWeek } });
		return route.fulfill({ headers, json: feeder });
	});
	await page.goto(site.url + path);
	return page;
}
const text = (page, selector) => page.locator(selector).first().innerText();
const press = (page, name) => page.getByRole('button', { name, exact: true }).click();

const checks = {};
for (const width of [340, 768, 1000, 1920])
	checks[`every page fits at ${width}px`] = async () => {
		for (const path of paths) {
			const page = await open(path, { width, height: 800 });
			const state = await page.evaluate(async () => {
				document.querySelectorAll('img').forEach((img) => (img.loading = 'eager'));
				await Promise.all(
					[...document.images].map(async (img) => {
						if (!img.complete)
							await new Promise((done) => {
								img.addEventListener('load', done, { once: true });
								img.addEventListener('error', done, { once: true });
							});
						await img.decode().catch(() => {});
					})
				);
				return {
					over: document.documentElement.scrollWidth - innerWidth,
					broken: [...document.images].filter((img) => !img.naturalWidth).map((img) => img.src),
					small: [...document.querySelectorAll('main button, nav a')]
						.map((el) => [el.innerText, el.getBoundingClientRect()])
						.filter(([, box]) => box.width && (box.height < 24 || box.width < 24))
						.map(([label]) => label)
				};
			});
			assert.ok(state.over <= 0, `/${path} is ${state.over}px too wide`);
			assert.deepEqual(state.broken, [], path);
			assert.deepEqual(state.small, [], path);
			assert.deepEqual(page.errors, [], path);
			await page.close();
		}
	};

checks['pages still read well when nothing outside answers'] = async () => {
	for (const path of ['yawamf/', 'yawamf/visitors/', 'optimisarr/', 'hortiplanner/setup/']) {
		const page = await open(path, { up: false });
		await page.waitForTimeout(300);
		assert.deepEqual(page.errors, [], path);
		if (path === 'yawamf/') assert.match(await text(page, '.count'), /30 days to \d+ \w+ 20\d\d/);
		await page.close();
	}
};
checks['every project page can be read without JavaScript'] = async () => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	for (const path of paths) {
		const page = await context.newPage();
		await page.goto(site.url + path);
		assert.ok((await page.locator('body').innerText()).length > 100, path);
	}
	await context.close();
};
checks['only disclosed services are contacted'] = async () => {
	const seen = new Set();
	for (const path of paths) {
		const page = await open(path);
		await page.waitForTimeout(150);
		page.outside.forEach((host) => seen.add(host));
		if (path === '' || path === 'privacy') assert.equal(page.outside.size, 0, path);
		await page.close();
	}
	assert.deepEqual([...seen].sort(), ['api.github.com', 'yetanotherwhosatmyfeeder.pownet.uk']);
};
checks['home opens each site, and each site looks like itself'] = async () => {
	const page = await open('');
	const looks = new Set();
	for (const name of ['YA-WAMF', 'Optimisarr', 'Hortiplanner']) {
		await page.getByRole('link', { name }).click();
		await page.waitForURL(/\/(yawamf|optimisarr|hortiplanner)\/$/);
		const look = () => page.evaluate(() => {
			const body = getComputedStyle(document.body);
			return `${body.backgroundColor} ${body.fontFamily} ${getComputedStyle(document.querySelector('h1')).fontFamily}`;
		});
		const fresh = await look();
		looks.add(fresh);
		await page.locator('nav a').last().click();
		await page.waitForURL(/setup\/$/);
		assert.equal((await look()).split(' ')[0], fresh.split(' ')[0]);
		assert.equal(await page.locator('nav [aria-current=page]').count(), 1);
		await page.getByRole('link', { name: 'Made by Jellman86' }).click();
		await page.waitForURL(site.url);
		assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(255, 255, 255)');
	}
	assert.equal(looks.size, 3);
};
checks['a wrong address gets a way back'] = async () => {
	const page = await open('nothing/here');
	assert.match(await text(page, 'h1'), /nothing at this address/);
	await page.getByRole('link', { name: 'Home', exact: true }).click();
	assert.match(await text(page, 'h1'), /Jellman86/);
	const short = await open('yawamf');
	assert.match(short.url(), /yawamf\/$/);
};
checks['the video starts, stops and respects reduced motion'] = async () => {
	const page = await open('yawamf/');
	const playing = () => page.evaluate(() => { const v = document.querySelector('video'); return !v.paused && v.currentTime > 0; });
	for (let i = 0; i < 20 && !(await playing()); i++) await page.waitForTimeout(150);
	// Playwright's Linux and WebKit builds may lack H.264, so only insist where it can play.
	if (await page.evaluate(() => document.querySelector('video').canPlayType('video/mp4; codecs="avc1.42E01E"'))) assert.ok(await playing());
	await page.locator('.pause').click();
	assert.match(await text(page, '.pause'), /Play/);
	const still = await open('yawamf/', { reducedMotion: 'reduce' });
	await still.waitForTimeout(400);
	assert.ok(await still.evaluate(() => document.querySelector('video').paused));
};
checks['live counts replace the saved ones'] = async () => {
	const page = await open('yawamf/');
	await page.getByText('2,050').waitFor();
	assert.match(await text(page, '.count'), /Two species, from the robin .* a eurasian wren seen 7 times/i);
	await page.getByRole('link', { name: 'Meet the visitors' }).click();
	await page.getByRole('button', { name: /Eurasian Wren/ }).click();
	assert.match(await text(page, '.card'), /7 sightings, last seen/);
	assert.match(await text(page, 'footer'), /Version 9\.8\.7/);
};
checks['the quiz can be played from start to finish by keyboard'] = async () => {
	const page = await open('yawamf/guess/');
	for (const [i, choice] of ['Blue tit', 'Robin', 'Dunnock', 'Jackdaw', 'Stock dove', 'Carrion crow', 'Wood pigeon', 'Moorhen'].entries()) {
		await page.getByRole('button', { name: choice, exact: true }).focus();
		await page.keyboard.press('Enter');
		await page.getByText(i < 7 ? /^Yes, / : /^It’s a magpie/).waitFor();
		await page.keyboard.press('Enter');
	}
	assert.match(await text(page, '.result'), /You got 7 out of 8/);
	assert.match(await text(page, '.recap .wrong'), /You said moorhen/);
	await press(page, 'Play again');
	assert.match(await text(page, '.result'), /Photo 1 of 8/);
};
checks['photos change piles with the score'] = async () => {
	const page = await open('yawamf/unsure/', { reducedMotion: 'reduce' });
	for (const [score, waiting] of [[72, 1], [100, 12], [94, 5]]) {
		await page.locator('#score').fill(String(score));
		await page.waitForFunction((n) => document.querySelectorAll('.ask li').length === n, waiting);
	}
	await press(page, 'Standard, 70%');
	await page.getByText('Nothing is waiting for you.').waitFor();
};
checks['setup follows the chosen hardware'] = async () => {
	const page = await open('yawamf/setup/');
	await press(page, 'NVIDIA graphics');
	assert.match(await page.locator('pre').nth(1).innerText(), /^YAWAMF_MONALITHIC_TAG=latest-cuda\n/);
	const optimisarr = await open('optimisarr/hardware/');
	for (const [name, file] of [['NVIDIA graphics', 'nvidia'], ['Intel graphics', 'intel-qsv'], ['AMD graphics', 'vaapi'], ['Just a processor', 'cpu']]) {
		await press(optimisarr, name);
		assert.ok((await optimisarr.getByRole('link', { name: 'Get the compose file' }).getAttribute('href')).includes(file));
	}
	const nursery = await open('hortiplanner/setup/');
	await nursery.getByText('hortiplanner:v9.8.7').waitFor();
};
checks['every set of choices shows which one is chosen'] = async () => {
	for (const path of ['yawamf/setup/', 'yawamf/visitors/', 'optimisarr/hardware/', 'optimisarr/journey/', 'hortiplanner/passports/', 'hortiplanner/year/']) {
		const page = await open(path);
		const chosen = page.locator('main [aria-pressed=true]');
		assert.equal(await chosen.count(), 1, `${path} starts with nothing chosen`);
		await page.locator('main [aria-pressed]').last().click();
		assert.equal(await page.locator('main [aria-pressed]').last().getAttribute('aria-pressed'), 'true', path);
		assert.equal(await chosen.count(), 1, path);
		await page.close();
	}
};
checks['the quiz ignores double-taps and returns focus on restart'] = async () => {
	const page = await open('yawamf/guess/');
	await page.waitForLoadState('networkidle');
	for (const [i, choice] of ['Blue tit', 'Robin', 'Dunnock', 'Jackdaw', 'Stock dove', 'Carrion crow', 'Wood pigeon', 'Magpie'].entries()) {
		await page.getByRole('button', { name: choice, exact: true }).click();
		await page.getByText(/^Yes, /).waitFor();
		if (i < 7) await press(page, 'Next photo');
	}
	await page.getByRole('button', { name: 'See your score' }).evaluate((button) => {
		button.click();
		button.click();
	});
	assert.match(await text(page, '.result'), /You got 8 out of 8/);
	await press(page, 'Play again');
	await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Great tit');
};
checks['yawamf hero stacks on mid widths and defers video fetch'] = async () => {
	const mid = await open('yawamf/', { width: 900, height: 750 });
	const stacked = await mid.evaluate(() => getComputedStyle(document.querySelector('.sign')).position);
	assert.equal(stacked, 'static', 'hero should stack below 1020px');
	await mid.close();
	const still = await open('yawamf/', { width: 390, height: 844, reducedMotion: 'reduce' });
	await still.waitForTimeout(400);
	const fetched = await still.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.name.includes('robin.mp4')).length);
	assert.equal(fetched, 0, 'reduced motion should not fetch robin.mp4 before Play');
	await still.locator('.pause').click();
	await still.waitForFunction(() => performance.getEntriesByType('resource').some((r) => r.name.includes('robin.mp4')));
	await still.close();
};
checks['yawamf visitors, unsure, setup and footer hold up on phones'] = async () => {
	const visitors = await open('yawamf/visitors/', { width: 390, height: 844 });
	await visitors.getByRole('button', { name: /Eurasian Wren/ }).click();
	const cols = await visitors.evaluate(() => getComputedStyle(document.querySelector('.card')).gridTemplateColumns.split(' ').length);
	assert.equal(cols, 1, 'unphotographed visitor card should be single column on phone');
	await visitors.close();
	const unsure = await open('yawamf/unsure/', { width: 390, height: 844, reducedMotion: 'reduce' });
	const pileCols = await unsure.evaluate(() => getComputedStyle(document.querySelector('.ask ul')).gridTemplateColumns.split(' ').length);
	assert.equal(pileCols, 1, 'unsure piles should use one compact column on phone');
	await unsure.locator('#score').fill('80');
	await unsure.waitForFunction(() => /2 waiting, 10 named/.test(document.querySelector('[role=status]')?.textContent ?? ''));
	await unsure.close();
	const setup = await open('yawamf/setup/');
	const dl = await setup.locator('pre').first().innerText();
	assert.match(dl, /curl -fLO/);
	assert.notEqual(await setup.locator('footer a[href$="/privacy"]').getAttribute('data-sveltekit-reload'), null);
	await setup.close();
};
checks['each project shows the app, its docs and its code'] = async () => {
	for (const [path, repository] of [['yawamf/', 'YetAnother-WhosAtMyFeeder'], ['optimisarr/', 'optimisarr'], ['hortiplanner/', 'hortiplanner']]) {
		const page = await open(path);
		const link = (name) => page.locator('main').getByRole('link', { name }).getAttribute('href');
		assert.equal(await link('See the code on GitHub'), `https://github.com/Jellman86/${repository}`);
		assert.equal(await link('Read the docs'), `https://github.com/Jellman86/${repository}/blob/main/docs/index.md`);
		if (path !== 'optimisarr/') assert.ok((await page.locator('figure img').count()) >= 2, path);
		await page.close();
	}
	const page = await open('optimisarr/');
	for (const name of ['Queue', 'A finished file', 'Quarantine', 'Dashboard']) {
		await press(page, name);
		assert.ok(await page.locator('figure img').evaluate((img) => img.decode().then(() => img.naturalWidth > 1000)), name);
		assert.equal(await page.locator('[aria-label="Choose a screen"] [aria-pressed=true]').innerText(), name);
	}
	await page.close();
};
checks['commands copy'] = async () => {
	const page = await open('optimisarr/setup/');
	await page.evaluate(() => {
		Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied = t; } } });
	});
	await page.getByRole('button', { name: 'Copy: Start command' }).click();
	await page.getByRole('button', { name: 'Copied: Start command' }).waitFor();
	assert.match(await page.evaluate(() => window.copied), /^docker run -d[\s\S]+optimisarr:latest$/);
};
checks['the picture is really squeezed and judged'] = async () => {
	const page = await open('optimisarr/');
	const at = async (quality) => {
		const before = await page.locator('.bars div').nth(1).innerText();
		await page.locator('#quality').fill(String(quality));
		await page.waitForFunction((old) => document.querySelectorAll('.bars div')[1].innerText !== old, before);
		return text(page, '.verdict');
	};
	await page.getByText(/Ready to replace/).waitFor();
	assert.match(await at(8), /Too much detail/);
	assert.match(await at(80), /Ready to replace/);
	assert.match(await at(96), /barely saves/);
	const handle = page.getByRole('slider', { name: /Compare/ });
	await handle.focus();
	await page.keyboard.press('ArrowRight');
	assert.equal(await handle.getAttribute('aria-valuenow'), '54');
	await page.locator('input[type=file]').setInputFiles('static/media/yawamf/robin.webp');
	await page.waitForFunction(() => /smaller|Bigger/.test(document.querySelector('.controls ul').innerText));
	await page.locator('input[type=file]').setInputFiles('README.md');
	await page.getByText('That picture wouldn’t open').waitFor();
};
checks['the film goes where the page says it goes'] = async () => {
	const page = await open('optimisarr/journey/', { reducedMotion: 'reduce' });
	const bay = (n) => page.locator('.bays section').nth(n).innerText();
	for (let i = 0; i < 4; i++) await press(page, 'Next step');
	assert.match(await bay(0), /smaller copy/);
	assert.match(await bay(2), /original/);
	await press(page, 'Undo');
	assert.match(await bay(0), /19 GB, original/);
	await press(page, 'A check fails');
	assert.match(await bay(1), /Failed/);
	assert.match(await bay(0), /19 GB, original/);
};
checks['the tray and the book agree'] = async () => {
	const page = await open('hortiplanner/');
	const badge = () => text(page, '.tray .badge');
	const photo = () => page.locator('.tray img').getAttribute('src');
	assert.match(await badge(), /Germinated · 37 of 40/);
	assert.match(await photo(), /potted\.webp$/);
	await press(page, 'Lost a few');
	assert.match(await badge(), /Germinated · 35 of 40/);
	assert.match(await page.locator('ol').innerText(), /Lost\s+−2/);
	await press(page, 'Undo');
	await press(page, 'Pricked out');
	assert.match(await photo(), /bench\.webp$/);
	await press(page, 'Potted on');
	assert.match(await photo(), /growing\.webp$/);
	await press(page, 'Ready for sale');
	assert.match(await photo(), /summer\.webp$/);
	await press(page, 'Sold the tray');
	assert.match(await badge(), /Sold · 37 plants/);
	await press(page, 'Start another tray');
	assert.match(await badge(), /Sown · 40 of 40/);
	assert.match(await photo(), /seedlings\.webp$/);
};
checks['the year starts today and follows the arrow keys'] = async () => {
	const page = await open('hortiplanner/year/');
	const month = new Date().toLocaleString('en-GB', { month: 'long' });
	await page.getByRole('heading', { name: month, exact: true }).waitFor();
	await press(page, 'March');
	await page.keyboard.press('ArrowRight');
	assert.equal(await page.locator('.leaf h2').first().innerText(), 'April');
	const passports = await open('hortiplanner/passports/');
	await passports.getByRole('button', { name: /GB-00000/ }).click();
	assert.match(await text(passports, '.tell'), /B\. Your registration number/);
};
checks['the old ship and the Plex handoff still work'] = async () => {
	const plex = await open('auspex/plex-auth');
	assert.match(await text(plex, 'h1'), /Return to Auspex/);
	const ship = await open('ship/?view=blueprint');
	await ship.getByRole('button', { name: 'Return to ship' }).waitFor();
	assert.deepEqual(ship.errors.filter((error) => !/WebGL/.test(error)), []);
};
checks['optimisarr bench clears transparency, marks equal size and works without JS'] = async () => {
	const page = await open('optimisarr/');
	await page.getByText(/Ready to replace/).waitFor();
	const makePng = (fn) =>
		page.evaluate(async (source) => {
			const c = document.createElement('canvas');
			c.width = 200;
			c.height = 200;
			new Function('ctx', source)(c.getContext('2d'));
			const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/png'));
			return Array.from(new Uint8Array(await blob.arrayBuffer()));
		}, fn);
	const transparent = Buffer.from(await makePng('ctx.fillStyle="#f00";ctx.fillRect(60,60,80,80);'));
	await page.locator('input[type=file]').setInputFiles({ name: 'alpha.png', mimeType: 'image/png', buffer: transparent });
	await page.waitForTimeout(250);
	const corner = await page.evaluate(() => Array.from(document.querySelector('canvas').getContext('2d').getImageData(10, 10, 1, 1).data));
	assert.ok(corner[0] < 25 && corner[1] < 25 && corner[2] < 25, `expected cleared backdrop, got ${corner}`);
	const solid = Buffer.from(await makePng('ctx.fillStyle="#fff";ctx.fillRect(0,0,200,200);'));
	await page.locator('input[type=file]').setInputFiles({ name: 'solid.png', mimeType: 'image/png', buffer: solid });
	await page.getByText('Same size').waitFor();
	await page.locator('input[type=file]').setInputFiles('README.md');
	await page.getByText('That picture wouldn’t open').waitFor();
	assert.equal(await page.locator('.own .problem svg').count(), 1);
	await page.close();
	const nojs = await browser.newContext({ javaScriptEnabled: false });
	const plain = await nojs.newPage();
	await plain.goto(site.url + 'optimisarr/');
	assert.equal(await plain.locator('.bench').isVisible(), false);
	assert.ok(await plain.locator('noscript img').evaluate((img) => img.complete && img.naturalWidth > 0));
	assert.doesNotMatch(await plain.locator('main').innerText(), /Squeezing/);
	await nojs.close();
};
checks['optimisarr mobile order, focus padding, journey and privacy link work'] = async () => {
	const page = await open('optimisarr/', { width: 390, height: 844 });
	const order = await page.evaluate(() => {
		const main = document.querySelector('main');
		const footer = document.querySelector('footer');
		const nav = document.querySelector('nav');
		return {
			footerAfterMain: !!(footer && main.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING),
			navBorderTop: parseFloat(getComputedStyle(nav).borderTopWidth),
			scrollPadBottom: parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom),
			hasPrivacy: !!document.querySelector('footer a[href$="/privacy"][data-sveltekit-reload]')
		};
	});
	assert.equal(order.footerAfterMain, true);
	assert.ok(order.navBorderTop >= 1);
	assert.ok(order.scrollPadBottom >= 70);
	assert.equal(order.hasPrivacy, true);
	await page.close();
	const journey = await open('optimisarr/journey/', { width: 390, height: 844, reducedMotion: 'reduce' });
	await journey.waitForLoadState('networkidle');
	assert.equal(await journey.locator('.bays section').first().locator('.empty').getAttribute('aria-hidden'), 'true');
	assert.match(await text(journey, '.step-label'), /Step 1 of 6: Found/);
	const y1 = (await journey.getByRole('button', { name: 'Next step' }).boundingBox()).y;
	await press(journey, 'Next step');
	await journey.getByText('Step 2 of 6: Encode').waitFor();
	const y2 = (await journey.getByRole('button', { name: 'Next step' }).boundingBox()).y;
	assert.equal(Math.round(y1), Math.round(y2));
	await journey.close();
	const hw = await open('optimisarr/hardware/', { width: 390, height: 844 });
	const stacked = await hw.evaluate(() => {
		const [a, b] = [...document.querySelectorAll('.pair img')].map((el) => el.getBoundingClientRect());
		return b.top >= a.bottom - 1 && a.width > 240;
	});
	assert.equal(stacked, true);
	await hw.close();
};
checks['hortiplanner setup demo, front page, year ticks, mobile tabs and privacy link work'] = async () => {
	const setup = await open('hortiplanner/setup/');
	assert.match(await text(setup, 'pre'), /Demo__Enabled:\s*"true"/);
	assert.match(await text(setup, 'ol'), /Data and backups/);
	assert.match(await text(setup, 'ol'), /false/);
	await setup.close();
	const home = await open('hortiplanner/', { width: 390, height: 844 });
	assert.match(await text(home, '.lead'), /nurser/i);
	assert.equal(await home.locator('main a[href$="/hortiplanner/setup/"]').count(), 1);
	assert.equal(await home.locator('header a[href$="/privacy"][data-sveltekit-reload]').count(), 1);
	const tabs = await home.evaluate(() => {
		const active = document.querySelector('nav a[aria-current="page"]').getBoundingClientRect();
		const other = document.querySelector('nav a:not([aria-current])').getBoundingClientRect();
		return { activeHeight: active.height, otherHeight: other.height, activeTop: active.top, otherTop: other.top };
	});
	assert.ok(tabs.activeHeight > tabs.otherHeight + 3 && tabs.activeTop < tabs.otherTop - 2, JSON.stringify(tabs));
	await home.close();
	const year = await open('hortiplanner/year/');
	const ticks = await year.locator('.ticks').evaluate((el) => ({
		hidden: el.getAttribute('aria-hidden'),
		letters: [...el.children].map((c) => c.textContent.trim()).join('')
	}));
	assert.equal(ticks.hidden, 'true');
	assert.equal(ticks.letters, 'JFMAMJJASOND');
	await year.close();
};

const only = process.argv[2];
const queue = Object.entries(checks).filter(([name]) => !only || name.includes(only));
let failed = 0;
// A few at a time: enough to be quick, few enough that timings stay honest.
await Promise.all(Array.from({ length: Number(process.env.JOBS) || 5 }, async () => {
	for (let next; (next = queue.shift()); ) {
		const [name, check] = next;
		try {
			await check();
			console.log(`ok   ${name}`);
		} catch (error) {
			failed++;
			console.log(`FAIL ${name}\n     ${error.message.slice(0, 600)}`);
		}
	}
}));
await browser.close();
site.close();
console.log(failed ? `${failed} failed in ${engine}` : `All passed in ${engine}`);
process.exitCode = failed ? 1 : 0;
