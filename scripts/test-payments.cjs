// Offline fixtures exercise the SDK boundary and GraphQL flow without charging.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');

for (const ext of ['.ts', '.tsx'])
	require.extensions[ext] = (module, file) =>
		module._compile(
			ts.transpileModule(fs.readFileSync(file, 'utf8'), {
				compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
			}).outputText,
			file,
		);

process.env.NEXT_PUBLIC_PORTONE_STORE_ID = 'fixture-store';
process.env.NEXT_PUBLIC_PORTONE_CHANNEL_KEY = 'fixture-channel';
const { requestKakaoPayment, asPhoneNumber } = require('../libs/payment/portone.ts');
const { userVar } = require('../apollo/store.ts');
const order = {
	_id: '507f1f77bcf86cd799439018',
	memberId: 'buyer',
	currency: 'KRW',
	orderTotal: 50000,
	orderDelivery: 0,
	orderDeliveryType: 'PICKUP',
	orderStatus: 'PAUSE',
};
const checkout = {
	paymentId: 'backend-payment',
	totalAmount: 50000,
	storeId: 'fixture-store',
	channelKey: 'fixture-channel',
	orderName: 'Gamenix365 order',
	checkoutToken: 'server-binding',
};
const ready = { order, status: 'READY', verifiedSuccess: false, checkoutAvailable: true, cancellationPending: false };
let calls, state, refs, effects, stateIndex, refIndex, sdkResult, verified;
const originalLoad = Module._load;
Module._load = function (request, parent, ...args) {
	if (request === '@portone/browser-sdk/v2')
		return {
			requestPayment: async (payload) => {
				calls.push(['sdk', payload]);
				return sdkResult;
			},
		};
	if (parent?.filename.endsWith('PortOneCheckout.tsx')) {
		if (request === 'react')
			return {
				...React,
				useState(initial) {
					const index = stateIndex++;
					if (!(index in state)) state[index] = initial;
					return [
						state[index],
						(value) => {
							state[index] = value;
						},
					];
				},
				useRef(initial) {
					const index = refIndex++;
					return (refs[index] ??= { current: initial });
				},
				useEffect(effect) {
					effects.push(effect);
				},
			};
		if (request === '@mui/material')
			return Object.fromEntries(['Alert', 'Button', 'Stack', 'Typography'].map((x) => [x, x]));
		if (request === 'next/link') return { __esModule: true, default: 'Link' };
		if (request === 'next/router')
			return {
				useRouter: () => ({
					locale: 'kr',
					defaultLocale: 'en',
					basePath: '',
					replace: async (route) => {
						calls.push(['replace', route]);
						return true;
					},
				}),
			};
		if (request === 'next-i18next') return { useTranslation: () => ({ t: (key) => key, i18n: { language: 'en' } }) };
		if (request.includes('sweetAlert'))
			return {
				sweetConfirmAlert: async () => true,
				sweetTopSmallSuccessAlert: async (message) => calls.push(['success', message]),
			};
		if (request === '@apollo/client')
			return {
				useApolloClient: () => ({ query: async () => ({}) }),
				useReactiveVar: (variable) => variable(),
				useQuery: () => ({ data: { getOrderPayment: ready }, loading: false }),
				useMutation: (document) => [
					async ({ variables }) => {
						const name = document.definitions[0].name.value;
						calls.push([name, variables]);
						switch (name) {
							case 'PrepareOrderPayment':
								return { data: { prepareOrderPayment: checkout } };
							case 'VerifyOrderPayment':
								return { data: { verifyOrderPayment: verified } };
							case 'CancelOrderPayment':
								return { data: { cancelOrderPayment: { ...verified, status: 'CANCELLED', verifiedSuccess: false } } };
							default:
								throw new Error(name);
						}
					},
				],
			};
	}
	return originalLoad.call(this, request, parent, ...args);
};

const Checkout = require('../libs/components/payment/PortOneCheckout.tsx').default;
const everyNode = (node) =>
	typeof node !== 'object' || !node ? [] : [node, ...React.Children.toArray(node.props?.children).flatMap(everyNode)];
const button = (tree, label) => everyNode(tree).find((node) => node.type === 'Button' && node.props.children === label);
const labels = (tree) =>
	everyNode(tree)
		.map((node) => node.props?.children)
		.filter((text) => typeof text === 'string');
const tick = () => new Promise((resolve) => setImmediate(resolve));
function reset() {
	calls = [];
	state = [];
	refs = [];
	sdkResult = { paymentId: 'untrusted-browser-id' };
	verified = {
		...ready,
		status: 'PAID',
		order: { ...order, orderStatus: 'CONFIRMED' },
		verifiedSuccess: true,
		checkoutAvailable: false,
	};
	global.window = { location: { origin: 'http://localhost:3000' } };
	userVar({ ...userVar(), _id: 'buyer' });
}
function render(props = { order }) {
	stateIndex = refIndex = 0;
	effects = [];
	return Checkout(props);
}

(async () => {
	reset();
	assert.equal(asPhoneNumber('010-1234-5678'), '01012345678');
	assert.equal(asPhoneNumber('google-id'), undefined);
	await assert.rejects(
		requestKakaoPayment({ ...checkout, channelKey: 'wrong' }, 'http://localhost:3000'),
		/unavailable/,
	);
	assert.equal(calls.length, 0);
	button(render(), 'Pay with KakaoPay').props.onClick();
	await tick();
	assert.deepEqual(
		calls.map(([name]) => name),
		['PrepareOrderPayment', 'sdk', 'VerifyOrderPayment'],
	);
	assert.deepEqual(calls[0][1], { orderId: order._id });
	assert.equal(calls[1][1].paymentId, 'backend-payment');
	assert.equal(calls[1][1].totalAmount, 50000);
	assert.equal(calls[1][1].currency, 'KRW');
	assert.equal(calls[1][1].payMethod, 'EASY_PAY');
	assert.equal(calls[1][1].redirectUrl, `http://localhost:3000/kr/orders/process?orderId=${order._id}`);
	assert.deepEqual(calls[2][1], { orderId: order._id });
	const completed = render();
	assert.equal(button(completed, 'Check payment status'), undefined);
	effects.forEach((effect) => effect());
	render();
	effects.forEach((effect) => effect());
	await tick();
	assert.deepEqual(calls.slice(3), [
		['replace', '/orders'],
		['success', 'Payment successful! Your order has been placed.'],
	]);

	reset();
	verified = ready;
	sdkResult = { paymentId: 'untrusted-browser-id', code: 'CANCELLED' };
	button(render(), 'Pay with KakaoPay').props.onClick();
	await tick();
	assert(labels(render()).includes('Payment was not completed.'));
	assert(!labels(render()).includes('Payment confirmed by the payment provider.'));

	reset();
	verified = { ...ready, status: 'PENDING', checkoutAvailable: false };
	render({ order, paymentReturn: true, initialPayment: ready });
	effects.forEach((effect) => effect());
	await tick();
	render({ order, paymentReturn: true, initialPayment: ready });
	effects.forEach((effect) => effect());
	await tick();
	assert.deepEqual(calls, [['VerifyOrderPayment', { orderId: order._id }]]);
	assert.equal(button(render(), 'Pay with KakaoPay'), undefined);

	reset();
	render({ order, paymentReturn: true, initialPayment: ready });
	effects.forEach((effect) => effect());
	await tick();
	render({ order, paymentReturn: true, initialPayment: ready });
	effects.forEach((effect) => effect());
	await tick();
	assert.deepEqual(
		calls.map(([name]) => name),
		['VerifyOrderPayment', 'replace', 'success'],
	);

	for (const response of [
		{ ...ready, status: 'PENDING' },
		{ ...ready, status: 'FAILED' },
		{ ...ready, status: 'CANCELLED', order: { ...order, orderStatus: 'CANCELLED' } },
		{ ...ready, status: 'PAID', order: { ...order, orderStatus: 'CONFIRMED' } },
		{ ...ready, status: 'PAID', verifiedSuccess: true, cancellationPending: true },
	]) {
		reset();
		const tree = render({ order, initialPayment: response });
		effects.forEach((effect) => effect());
		await tick();
		assert(calls.every(([name]) => name !== 'replace' && name !== 'success'));
		assert(button(tree, 'Check payment status'));
	}

	reset();
	assert.equal(button(render({ order: { ...order, orderTotal: 0 } }), 'Pay with KakaoPay'), undefined);
	assert.equal(render({ order: { ...order, memberId: 'another-buyer' } }), null);
	console.log(
		'PASS PortOne SDK request, server-only success, failure, cancellation, paid redirects, retry states and owner boundaries',
	);
})().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
