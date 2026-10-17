// Offline payment UI boundary checks. No provider, server, browser checkout or application writes.
// Run: yarn node scripts/test-payments.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, file) =>
	module._compile(
		ts.transpileModule(fs.readFileSync(file, 'utf8'), {
			compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
		}).outputText,
		file,
	);
const payment = require('../libs/payment.ts');
const storage = new Map();
global.window = {
	crypto: require('node:crypto').webcrypto,
	sessionStorage: {
		getItem: (key) => storage.get(key) ?? null,
		setItem: (key, value) => storage.set(key, value),
		removeItem: (key) => storage.delete(key),
	},
};
const id = '507f1f77bcf86cd799439011';
const result = {
	_id: id,
	orderId: id,
	status: 'PENDING',
	verifiedSuccess: false,
	environment: 'SANDBOX',
	currency: 'USD',
	amountMinor: 5500,
	reconciliationStatus: 'NONE',
};
const flush = () => new Promise(setImmediate);
(async () => {
	assert.equal(payment.paymentView({ ...result, status: 'SUCCEEDED' }), 'unknown');
	assert.equal(payment.paymentView({ ...result, status: 'SUCCEEDED', verifiedSuccess: true }), 'succeeded');
	for (const override of [{ environment: 'LIVE' }, { currency: 'KRW' }])
		assert.equal(
			payment.paymentView({ ...result, status: 'SUCCEEDED', verifiedSuccess: true, ...override }),
			'unknown',
		);
	for (const status of ['FAILED', 'CANCELLED', 'EXPIRED'])
		assert.equal(payment.paymentView({ ...result, status }), 'failed');
	assert.equal(payment.paymentView(result), 'pending');
	assert.equal(payment.paymentView(null), 'unknown');
	assert(payment.trustedCheckoutUrl('https://checkout.portone.io/checkout/test'));
	for (const url of [
		'http://checkout.portone.io',
		'https://checkout.portone.io.attacker.test',
		'https://user@checkout.portone.io',
		'https://checkout.portone.io:444',
		'javascript:alert(1)',
		null,
	])
		assert(!payment.trustedCheckoutUrl(url));
	const draft = { orderId: id, idempotencyKey: payment.checkoutKey(), buyerCountry: 'US' };
	assert.match(draft.idempotencyKey, /^[a-f0-9]{32}$/);
	payment.saveCheckoutDraft('owner', draft);
	assert.deepEqual(payment.readCheckoutDraft('owner'), draft);
	assert.equal(payment.readCheckoutDraft('other'), null);
	payment.saveCheckoutDraft('owner', { ...draft, paymentId: 'browser-success' });
	assert.equal(payment.readCheckoutDraft('owner'), null);
	payment.saveCheckoutDraft('owner', null);
	assert.equal(payment.readCheckoutDraft('owner'), null);
	console.log('PASS trusted-status rendering, redirect allowlist and owner-scoped resume identifiers');

	const originalSetTimeout = global.setTimeout,
		originalClearTimeout = global.clearTimeout;
	let timers = new Map(),
		serial = 0;
	global.setTimeout = (callback) => {
		const key = ++serial;
		timers.set(key, callback);
		return key;
	};
	global.clearTimeout = (key) => timers.delete(key);
	const next = async () => {
		const [key, callback] = timers.entries().next().value;
		timers.delete(key);
		await callback();
		await flush();
	};
	try {
		let requests = [],
			delivered = [],
			owner = 'owner';
		const client = {
			query: async (options) => {
				requests.push(options);
				return {
					data: {
						getPaymentStatus:
							requests.length === 1 ? result : { ...result, status: 'SUCCEEDED', verifiedSuccess: true },
					},
				};
			},
		};
		payment.startPaymentPolling(
			client,
			'owner',
			id,
			() => owner,
			(data, stopped) => delivered.push([data, stopped]),
		);
		await flush();
		assert.equal(requests.length, 1);
		assert.equal(timers.size, 1);
		assert.equal(requests[0].fetchPolicy, 'no-cache');
		assert.equal(requests[0].context.queryDeduplication, false);
		assert.deepEqual(requests[0].variables, { paymentId: id });
		await next();
		assert.equal(requests.length, 2);
		assert.equal(timers.size, 0);
		assert.equal(delivered[1][1], true);
		assert.equal(payment.paymentView(delivered[1][0]), 'succeeded');

		let resolve,
			deliveries = 0;
		const delayed = {
			query: () =>
				new Promise((done) => {
					resolve = done;
				}),
		};
		payment.startPaymentPolling(
			delayed,
			'owner',
			id,
			() => owner,
			() => deliveries++,
		);
		assert.equal(timers.size, 0); // No overlapping timer while HTTP is pending.
		owner = 'other';
		resolve({ data: { getPaymentStatus: { ...result, status: 'SUCCEEDED', verifiedSuccess: true } } });
		await flush();
		assert.equal(deliveries, 0);
		assert.equal(timers.size, 0);
		owner = 'owner';
		const stop = payment.startPaymentPolling(
			delayed,
			'owner',
			id,
			() => owner,
			() => deliveries++,
		);
		stop();
		resolve({ data: { getPaymentStatus: result } });
		await flush();
		assert.equal(deliveries, 0);
		assert.equal(timers.size, 0);

		requests = [];
		delivered = [];
		payment.startPaymentPolling(
			{
				query: async () => {
					requests.push(1);
					throw Error('network timeout');
				},
			},
			'owner',
			id,
			() => owner,
			(data, stopped) => delivered.push([data, stopped]),
		);
		await flush();
		while (timers.size) await next();
		assert.equal(requests.length, 40);
		assert.equal(delivered[39][1], true);
		assert(delivered.every(([data]) => data === null));
		assert.equal(payment.paymentView(delivered[39][0]), 'unknown');
		let invalid;
		payment.startPaymentPolling(
			client,
			'owner',
			'bad-id',
			() => owner,
			(data, stopped) => {
				invalid = [data, stopped];
			},
		);
		assert.deepEqual(invalid, [null, true]);
		console.log(
			'PASS authenticated no-cache polling, trusted success, owner switches, cleanup, no overlap, network uncertainty and bounded retries',
		);
	} finally {
		global.setTimeout = originalSetTimeout;
		global.clearTimeout = originalClearTimeout;
	}
})().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
