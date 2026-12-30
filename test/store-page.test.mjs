// Runs the store-page script (webview/) in a simulated page, without Steam.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const STORE = 'https://store.steampowered.com/';
const SETTINGS = { mode: 'hide', cache_days: 7, cache_epoch: 3, allowlist: [10], keep_owned: true, keep_wishlisted: true, show_counter: true };
const CACHE_KEY = 'aicf:verdicts:v2';
const EPOCH_KEY = 'aicf:epoch';
const AI_PAGE = `<div class="game_page_background"></div><div id="appHubAppName">Game</div>
	<div id="game_area_content_descriptors"><h2>AI Generated Content Disclosure</h2><i>Some art.</i></div>`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const compiled = Object.fromEntries(
	['checker', 'detect', 'preload', 'scanner', 'ui'].map((name) => [
		name,
		ts.transpileModule(readFileSync(new URL(`../webview/${name}.ts`, import.meta.url), 'utf8'), {
			compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
		}).outputText,
	]),
);

/** A simulated store page. Each load() is a separate copy of the script, like a second open page. */
function openPage(t, { html = '', path = '', stored = {}, getSettings = async () => JSON.stringify(SETTINGS), fetch = async () => new Response('{}') } = {}) {
	const { window } = new JSDOM(html, { url: STORE + path, pretendToBeVisual: true });
	t.after(() => window.close());
	for (const [key, value] of Object.entries(stored)) window.localStorage.setItem(key, value);

	const globals = {
		window,
		fetch,
		backend: { get_settings: getSettings },
		console: { ...console, warn() {} },
		innerWidth: 1200,
		innerHeight: 800,
		addEventListener: window.addEventListener.bind(window),
		getComputedStyle: window.getComputedStyle.bind(window),
		IntersectionObserver: class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
		// Real timeouts are 10-20 seconds.
		AbortSignal: {
			timeout() {
				const controller = new AbortController();
				setTimeout(() => controller.abort(), 30);
				return controller.signal;
			},
		},
	};
	for (const key of ['document', 'location', 'localStorage', 'history', 'HTMLAnchorElement', 'MutationObserver', 'DOMParser']) globals[key] = window[key];
	for (const key of ['setTimeout', 'clearTimeout', 'setInterval']) globals[key] = window[key].bind(window);

	const load = (entry) => {
		const modules = {};
		const need = (name) => {
			if (!modules[name]) {
				modules[name] = {};
				new Function('exports', 'require', ...Object.keys(globals), compiled[name])(
					modules[name],
					(id) => need(id.replace('./', '')),
					...Object.values(globals),
				);
			}
			return modules[name];
		};
		return need(entry);
	};
	return { window, document: window.document, load, saved: () => JSON.parse(window.localStorage.getItem(CACHE_KEY) ?? '{}') };
}

const hangs = (_url, options) =>
	new Promise((_resolve, reject) => options?.signal?.addEventListener('abort', () => reject(new Error('timed out'))));

test('an AI game page gets the block screen', async (t) => {
	const page = openPage(t, { html: AI_PAGE, path: 'app/11/' });
	await page.load('preload').default();
	assert.ok(page.document.querySelector('.aicf-gate'));
});

test('a failed settings read keeps the current settings', async (t) => {
	let fail = false;
	const getSettings = async () => {
		if (fail) throw new Error('ipc');
		return JSON.stringify(SETTINGS);
	};
	const page = openPage(t, { html: AI_PAGE, path: 'app/10/', getSettings });
	await page.load('preload').default();
	assert.equal(page.document.querySelector('.aicf-gate'), null);
	fail = true;
	page.window.dispatchEvent(new page.window.Event('focus'));
	await sleep(30);
	assert.equal(page.document.querySelector('.aicf-gate'), null);
});

test('a failed settings read at startup keeps the saved results, and later settings still apply', async (t) => {
	let fail = true;
	const getSettings = async () => {
		if (fail) throw new Error('ipc');
		return JSON.stringify(SETTINGS);
	};
	const stored = { [EPOCH_KEY]: '3', [CACHE_KEY]: JSON.stringify({ 5: ['ai', Date.now(), 'n'] }) };
	const page = openPage(t, { html: AI_PAGE, path: 'app/10/', stored, getSettings });
	await page.load('preload').default();
	assert.ok(page.saved()[5]);
	fail = false;
	page.window.dispatchEvent(new page.window.Event('focus'));
	await sleep(30);
	assert.ok(page.saved()[5]);
	assert.equal(page.document.querySelector('.aicf-gate'), null);
});

test('pages keep each other\'s saved results', async (t) => {
	const page = openPage(t);
	const [a, b] = [page.load('checker'), page.load('checker')];
	a.initCache(7, 0);
	b.initCache(7, 0);
	a.rememberVerdict(1, 'ai');
	await sleep(600);
	b.rememberVerdict(2, 'ai');
	await sleep(600);
	assert.deepEqual(Object.keys(page.saved()), ['1', '2']);
});

test('a page with old results does not undo Clear cache', async (t) => {
	const page = openPage(t);
	const [a, b] = [page.load('checker'), page.load('checker')];
	a.initCache(7, 0);
	b.initCache(7, 0);
	b.rememberVerdict(1, 'ai');
	a.initCache(7, 1);
	await sleep(600);
	assert.deepEqual(page.saved(), {});
});

test('a server error is not saved as a result', async (t) => {
	const checker = openPage(t, { fetch: async () => new Response('', { status: 503 }) }).load('checker');
	checker.initCache(7, 0);
	assert.equal(await checker.check(7), 'unknown');
	assert.equal(checker.cachedVerdict(7), undefined);
});

test('an API request that never answers falls back to the store page', async (t) => {
	const page = async () => {
		const res = new Response(AI_PAGE);
		Object.defineProperty(res, 'url', { value: `${STORE}app/7/` });
		return res;
	};
	const fetch = (url, options) => (url.startsWith('/app/') ? page() : hangs(url, options));
	const checker = openPage(t, { fetch }).load('checker');
	checker.initCache(7, 0);
	assert.equal(await Promise.race([checker.check(7), sleep(2000).then(() => 'stalled')]), 'ai');
});

for (const mode of ['hide', 'blur']) {
	test(`${mode} survives Steam rewriting a card's class names, and can be undone`, async (t) => {
		const page = openPage(t, { html: '<div id="card" class="card"><a>x</a></div>' });
		const { injectStyles, markEntry, unmarkEntry } = page.load('ui');
		injectStyles();
		const card = page.document.getElementById('card');
		const style = () => {
			const outer = page.window.getComputedStyle(card);
			const inner = page.window.getComputedStyle(card.querySelector('a'));
			return { display: outer.display, position: outer.position, opacity: inner.opacity };
		};
		const plain = style();
		markEntry(card, mode);
		const filtered = style();
		assert.notDeepEqual(filtered, plain);
		card.className = 'card hover';
		assert.deepEqual(style(), filtered);
		unmarkEntry(card);
		assert.deepEqual(style(), plain);
	});
}

test('clicking a blurred game shows it and keeps it shown', async (t) => {
	const page = openPage(t, { html: '<div id="card"><a>x</a></div>' });
	const { injectStyles, markEntry } = page.load('ui');
	injectStyles();
	const card = page.document.getElementById('card');
	markEntry(card, 'blur');
	card.querySelector('.aicf-veil').click();
	markEntry(card, 'blur');
	assert.equal(card.querySelector('.aicf-veil'), null);
	assert.notEqual(page.window.getComputedStyle(card.querySelector('a')).opacity, '0.55');
});
