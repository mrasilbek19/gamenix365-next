// Offline basket checks. Run with: yarn node scripts/test-basket.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const root = path.resolve(__dirname, '..');
for (const ext of ['.ts', '.tsx']) {
	require.extensions[ext] = (module, file) =>
		module._compile(
			ts.transpileModule(fs.readFileSync(file, 'utf8'), {
				compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
			}).outputText,
			file,
		);
}
require.extensions['.scss'] = () => {};
const cart = require('../libs/cart.ts');
const { userVar } = require('../apollo/store.ts');
assert.deepEqual(cart.cartVar(), []);
assert.doesNotThrow(() => {
	cart.saveCart([]);
	cart.restoreCart();
});
const data = new Map(),
	listeners = new Set();
let writes = 0,
	reloads = 0,
	failRead = false,
	failWrite = false;
global.window = {
	localStorage: {
		getItem(key) {
			if (failRead) throw Error('Storage unavailable');
			return data.get(key) ?? null;
		},
		setItem(key, value) {
			if (failWrite) throw Error('Storage unavailable');
			writes++;
			data.set(key, value);
		},
		removeItem(key) {
			if (failWrite) throw Error('Storage unavailable');
			writes++;
			data.delete(key);
		},
	},
	addEventListener: (_, listener) => listeners.add(listener),
	removeEventListener: (_, listener) => listeners.delete(listener),
	location: {
		reload() {
			reloads++;
		},
	},
};
global.localStorage = window.localStorage;
window.sessionStorage = window.localStorage;
window.crypto = require('node:crypto').webcrypto;
window.location.assign = (url) => hostedRedirects.push(url);
const key = cart.basketStorageKey;
const product = {
	_id: '507f1f77bcf86cd799439011',
	memberId: '507f1f77bcf86cd799439012',
	productName: 'Gaming keyboard',
	productType: 'KEYBOARD',
	productStatus: 'PROCESS',
	productPrice: 20000,
	currency: 'KRW',
	productLeftCount: 8,
	productImages: ['uploads/product/keyboard.png'],
};
const line = { product, itemQuantity: 2 };
const saved = () => JSON.parse(data.get(key) ?? 'null');
for (const value of [
	'{',
	'{}',
	'null',
	JSON.stringify([line]),
	JSON.stringify({ memberId: '', items: [null] }),
	JSON.stringify({ memberId: '', items: [{ ...line, itemQuantity: -1 }] }),
	JSON.stringify({ memberId: '', items: [{ ...line, itemQuantity: 1.5 }] }),
	JSON.stringify({ memberId: '', items: [{ ...line, itemQuantity: 9 }] }),
	JSON.stringify({ memberId: '', items: [line, line] }),
	JSON.stringify({
		memberId: '',
		items: [line, { product: { ...product, _id: 'other', memberId: 'other-shop' }, itemQuantity: 1 }],
	}),
	...[
		{ productPrice: '25' },
		{ productPrice: -1 },
		{ productPrice: null },
		{ productImages: null },
		{ productImages: [4] },
		{ productType: 'INVALID' },
		{ productStatus: 'PAUSE' },
		{ deletedAt: '2026-01-01' },
		{ productName: '' },
		{ memberId: '' },
		{ _id: '' },
		{ productLeftCount: 1.5 },
	].map((change) => JSON.stringify({ memberId: '', items: [{ ...line, product: { ...product, ...change } }] })),
]) {
	data.set(key, value);
	cart.restoreCart();
	assert.deepEqual(cart.cartVar(), []);
}
cart.saveCart([line]);
assert.deepEqual(saved(), { memberId: '', items: [line] });
cart.addToCart(product);
assert.equal(saved().items[0].itemQuantity, 3);
cart.removeFromCart(product._id);
assert.equal(saved().items[0].itemQuantity, 2);
cart.saveCart([{ product, itemQuantity: 4 }]);
cart.cartVar([]);
cart.restoreCart();
assert.equal(cart.cartVar()[0].itemQuantity, 4);
assert.throws(() => cart.addToCart({ ...product, _id: 'other', memberId: 'another-shop' }), /one shop/);
assert.throws(() => cart.addToCart(product, 9), /stock/);
assert.throws(() => cart.addToCart(product, 0.5), /stock/);
assert.throws(() => cart.addToCart({ ...product, productStatus: 'PAUSE' }), /unavailable/);
assert.equal(saved().items.length, 1);
cart.deleteFromCart(product._id);
assert.equal(saved(), null);
cart.addToCart(product);
cart.removeFromCart(product._id);
assert.equal(saved(), null);
cart.addToCart(product);
cart.clearCart();
assert.equal(saved(), null);
cart.addToCart(product);
failRead = true;
cart.restoreCart();
assert.equal(cart.cartVar().length, 1);
failRead = false;
failWrite = true;
cart.addToCart(product);
assert.equal(cart.cartVar()[0].itemQuantity, 2);
cart.clearCart();
assert.equal(cart.cartVar().length, 0);
failWrite = false;
data.clear();
console.log('PASS SSR-safe storage, restoration, add/quantity/remove/clear, malformed records and single-shop rules');

let states,
	refs,
	cursor,
	refCursor,
	effects,
	requests,
	routes,
	fail,
	resolveOrder,
	waitForOrder,
	refetches,
	failRefetch,
	evictions,
	collections,
	listedOrders,
	readProfile,
	failLogin = false;
const hooks = {
	...React,
	useMemo(callback) {
		return callback();
	},
	useState(initial) {
		const i = cursor++;
		if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial;
		return [
			states[i],
			(value) => {
				states[i] = typeof value === 'function' ? value(states[i]) : value;
			},
		];
	},
	useRef(initial) {
		const i = refCursor++;
		return refs[i] ?? (refs[i] = { current: initial });
	},
	useEffect(callback) {
		effects.push(callback);
	},
};
const originalLoad = Module._load;
Module._load = function (request, parent, ...args) {
	const filename = parent?.filename;
	if (filename === path.join(root, 'libs/auth/index.ts')) {
		if (request === '../../apollo/client')
			return {
				initializeApollo: () => ({
					mutate: async () => {
						if (failLogin) throw { graphQLErrors: [{ message: 'Definer: login and password do not match' }] };
						return { data: { login: { accessToken: token('buyer') } } };
					},
				}),
			};
		if (request.includes('sweetAlert')) return { sweetMixinErrorAlert: async () => {} };
	}
	if (
		[
			'libs/components/basket/Basket.tsx',
			'libs/components/basket/AddToBasket.tsx',
			'pages/orders/index.tsx',
			'pages/orders/process.tsx',
			'pages/_app.tsx',
		].some((name) => filename === path.join(root, name))
	) {
		if (request === 'react') return hooks;
		if (request === '@mui/material')
			return Object.fromEntries(
				[
					'Alert',
					'Badge',
					'Button',
					'Divider',
					'IconButton',
					'Menu',
					'MenuItem',
					'Stack',
					'TextField',
					'Typography',
					'CssBaseline',
				].map((name) => [name, name]),
			);
		if (request === '@mui/material/styles') return { ThemeProvider: 'ThemeProvider', createTheme: (value) => value };
		if (request.includes('scss/MaterialTheme')) return { light: {} };
		if (request.startsWith('@mui/icons-material/')) return { __esModule: true, default: 'Icon' };
		if (request === 'next/link') return { __esModule: true, default: 'Link' };
		if (request === 'next/router')
			return {
				useRouter: () => ({
					asPath: '/product',
					query: {},
					isReady: true,
					push: async (target) => routes.push(target),
					replace: async () => true,
				}),
			};
		if (request === 'next-i18next')
			return {
				appWithTranslation: (Component) => Component,
				useTranslation: () => ({
					t: (key, values = {}) => key.replace(/{{(\w+)}}/g, (_, name) => values[name] ?? ''),
					i18n: { language: 'en' },
				}),
			};
		if (request === 'next-i18next/serverSideTranslations') return { serverSideTranslations: async () => ({}) };
		if (request.includes('layout/LayoutBasic')) return { __esModule: true, default: (Component) => Component };
		if (request.includes('useBasket'))
			return {
				__esModule: true,
				default: () => ({
					cartItems: cart.cartVar(),
					onAdd: cart.addToCart,
					onRemove: cart.removeFromCart,
					onDelete: cart.deleteFromCart,
					onDeleteAll: cart.clearCart,
				}),
			};
		if (request.includes('payment/PortOneCheckout')) return { __esModule: true, default: 'PortOneCheckout' };
		if (request.includes('uploads')) return { imageUrl: (image) => image };
		if (request.includes('sweetAlert')) return { sweetConfirmAlert: async () => true };
		if (request.includes('components/Session')) return { __esModule: true, default: () => null };
		if (request === '../apollo/client') return { useApollo: () => ({}) };
		if (request === '@apollo/client')
			return {
				ApolloProvider: 'ApolloProvider',
				useReactiveVar: (variable) => variable(),
				useApolloClient: () => ({ query: readProfile }),
				useQuery: () => ({
					data: {
						getMyOrders: listedOrders,
						getShippingPolicy: {
							currency: 'KRW',
							freeDeliveryThreshold: 50000,
							standardDeliveryFee: 50,
							furnitureDeliveryFee: 70,
						},
					},
					loading: false,
					refetch: async () => {
						refetches++;
						if (failRefetch) throw Error('Order refresh failed');
					},
				}),
				useMutation: () => [
					async (options) => {
						requests.push(options.variables);
						if (waitForOrder)
							await new Promise((resolve) => {
								resolveOrder = resolve;
							});
						if (fail) throw Error('Insufficient product stock');
						options.update?.({ evict: (value) => evictions.push(value), gc: () => collections++ });
						return {
							data: {
								createOrder: {
									_id: '507f1f77bcf86cd799439018',
									memberId: 'buyer',
									currency: 'KRW',
									orderTotal: 40050,
									orderDelivery: 50,
								},
							},
						};
					},
					{ loading: false },
				],
			};
	}
	return originalLoad.call(this, request, parent, ...args);
};
const auth = require('../libs/auth/index.ts');
const Basket = require('../libs/components/basket/Basket.tsx').default;
const Orders = require('../pages/orders/index.tsx').default;
const OrderProcess = require('../pages/orders/process.tsx').default;
const AddToBasket = require('../libs/components/basket/AddToBasket.tsx').default;
const App = require('../pages/_app.tsx').default;
function token(id) {
	return (
		'e30.' +
		Buffer.from(JSON.stringify({ _id: id, memberType: 'USER', memberStatus: 'ACTIVE' })).toString('base64url') +
		'.fixture'
	);
}
function reset(user = { _id: 'buyer', memberStatus: 'ACTIVE', memberAddress: 'Seoul' }) {
	states = [];
	refs = [];
	effects = [];
	requests = [];
	routes = [];
	fail = false;
	waitForOrder = false;
	refetches = 0;
	failRefetch = false;
	evictions = [];
	collections = 0;
	listedOrders = [];
	readProfile = async () => ({ data: { getMember: userVar() } });
	data.clear();
	userVar({ ...userVar(), ...user });
	cart.saveCart([{ product, itemQuantity: 2 }]);
}
function render(Component = Basket) {
	cursor = 0;
	refCursor = 0;
	effects = [];
	return Component({ Component: () => null, pageProps: {}, product });
}
function nodes(node) {
	return !node || typeof node !== 'object'
		? []
		: [node, ...React.Children.toArray(node.props?.children).flatMap(nodes)];
}
function text(node) {
	return typeof node === 'string' || typeof node === 'number'
		? String(node)
		: !node || typeof node !== 'object'
		? ''
		: React.Children.toArray(node.props?.children).map(text).join('');
}
function order(tree, Component) {
	if (Component === Basket)
		return () =>
			nodes(tree)
				.find((node) => node.type === 'Button' && node.props.variant === 'contained')
				.props.onClick();
	return () =>
		nodes(tree)
			.find((node) => node.type === 'form')
			.props.onSubmit({ preventDefault() {} });
}
function select(tree, label, value) {
	nodes(tree)
		.find((node) => node.props?.label === label)
		.props.onChange({ target: { value } });
}
(async () => {
	reset({ _id: '', memberStatus: '', memberAddress: '' });
	auth.updateUserInfo(token('buyer'));
	assert.equal(saved().memberId, 'buyer');
	assert.equal(cart.cartVar()[0].itemQuantity, 2);
	cart.cartVar([]);
	auth.updateUserInfo(token('buyer'));
	cart.restoreCart();
	assert.equal(cart.cartVar()[0].itemQuantity, 2);
	auth.updateUserInfo(token('another-buyer'));
	assert.deepEqual(cart.cartVar(), []);
	assert.equal(saved(), null);
	cart.addToCart(product);
	const beforeLogout = reloads;
	auth.logOut();
	assert.equal(reloads, beforeLogout + 1);
	assert.equal(saved(), null);
	assert.equal(userVar()._id, '');
	auth.updateUserInfo(token('buyer'));
	assert.deepEqual(cart.cartVar(), []);
	reset({ _id: '', memberStatus: '', memberAddress: '' });
	failLogin = true;
	await assert.rejects(auth.logIn('wrong', 'password'));
	failLogin = false;

	assert.equal(saved().memberId, '');
	assert.equal(cart.cartVar().length, 1);
	console.log(
		'PASS guest login adoption, account restoration, account switching/logout isolation and failed guest login retention',
	);

	reset();
	data.set('accessToken', token('buyer'));
	cart.cartVar([]);
	render(App);
	let cleanup = effects.find((effect) => effect.toString().includes('restoreCart'))();
	assert.equal(cart.cartVar()[0].itemQuantity, 2);
	assert.equal(listeners.size, 1);
	const beforeRead = writes;
	data.set(key, JSON.stringify({ memberId: 'buyer', items: [{ product, itemQuantity: 4 }] }));
	for (const listener of listeners) listener({ key });
	assert.equal(cart.cartVar()[0].itemQuantity, 4);
	assert.equal(writes, beforeRead);
	data.set(key, JSON.stringify({ memberId: 'another-buyer', items: [line] }));
	for (const listener of listeners) listener({ key });
	assert.deepEqual(cart.cartVar(), []);
	assert.equal(writes, beforeRead);
	data.delete(key);
	for (const listener of listeners) listener({ key });
	assert.deepEqual(cart.cartVar(), []);
	cleanup();
	assert.equal(listeners.size, 0);
	for (const storageKey of ['accessToken', 'login', 'logout', null]) {
		render(App);
		cleanup = effects.find((effect) => effect.toString().includes('restoreCart'))();
		const beforeReload = reloads;
		for (const listener of [...listeners]) listener({ key: storageKey });
		assert.equal(reloads, beforeReload + 1);
		assert.equal(listeners.size, 0);
		cleanup();
	}
	console.log(
		'PASS app restoration, matching cross-tab changes without write-back, owner mismatch and authentication reload/cleanup',
	);

	reset();
	let tree = render();
	assert(text(tree).includes('Subtotal'));
	assert(text(tree).includes('₩40,000'));
	assert(!/Fulfillment|Delivery|Estimated total|Payment/.test(text(tree)));
	assert(!nodes(tree).some((node) => node.props?.label === 'Delivery address'));
	const beforeNavigation = data.get(key);
	await order(tree, Basket)();
	assert.deepEqual(requests, []);
	assert.deepEqual(routes, ['/orders/process']);
	assert.equal(data.get(key), beforeNavigation);
	cart.cartVar([]);
	cart.restoreCart();
	assert.equal(cart.cartVar()[0].itemQuantity, 2);
	assert(text(render(OrderProcess)).includes('Quantity: 2'));
	assert.equal(requests.length, 0);
	assert.equal(data.get(key), beforeNavigation);
	assert(!nodes(render(Orders)).some((node) => node.type === 'form' || node.props?.component === 'form'));
	assert.equal(data.get(key), beforeNavigation);
	assert(text(render()).includes('₩40,000'));

	for (const [label, quantity] of [
		['Increase quantity for Gaming keyboard', 3],
		['Decrease quantity for Gaming keyboard', 2],
	]) {
		nodes(render())
			.find((node) => node.props?.['aria-label'] === label)
			.props.onClick();
		assert.equal(saved().items[0].itemQuantity, quantity);
	}
	nodes(render())
		.find((node) => node.props?.['aria-label'] === 'Remove Gaming keyboard')
		.props.onClick();
	assert.equal(saved(), null);
	reset();
	nodes(render())
		.find((node) => node.props?.['aria-label'] === 'Clear basket')
		.props.onClick();
	assert.equal(saved(), null);
	assert.equal(requests.length, 0);
	reset();
	cart.clearCart();
	assert(!nodes(render()).some((node) => node.type === 'Button' && node.props.variant === 'contained'));
	assert(text(render(OrderProcess)).includes('Your basket is empty'));
	assert.equal(requests.length, 0);
	reset({ _id: '', memberStatus: '', memberAddress: '' });
	await order(render(), Basket)();
	assert.equal(routes[0].pathname, '/account/join');
	assert.equal(routes[0].query.referrer, '/orders/process');
	assert.equal(saved().items[0].itemQuantity, 2);
	assert.equal(requests.length, 0);
	assert(text(render(OrderProcess)).includes('Log in to continue'));
	reset({ _id: 'buyer', memberStatus: 'BLOCK', memberAddress: '' });
	await order(render(), Basket)();
	assert.equal(routes.length, 0);
	assert.equal(requests.length, 0);
	assert(text(render()).includes('An active account is required'));
	reset({ _id: 'buyer', memberStatus: 'ACTIVE', memberAddress: '' });
	await order(render(), Basket)();
	assert.equal(routes[0], '/orders/process');
	assert.equal(requests.length, 0);
	console.log(
		'PASS product-only basket, quantity/remove/clear, processing navigation without mutation or storage changes, restoration and login/status gates',
	);

	reset();
	assert(text(render(OrderProcess)).includes('₩40,050'));
	assert(text(render(OrderProcess)).includes('KakaoPay test payment'));
	assert(text(render(OrderProcess)).includes('Payment must be verified before you can confirm it.'));
	assert(!nodes(render(OrderProcess)).some((node) => node.props?.type === 'password'));
	cart.saveCart([{ product: { ...product, productType: 'CHAIR' }, itemQuantity: 2 }]);
	assert(text(render(OrderProcess)).includes('₩40,070'));
	cart.saveCart([{ product, itemQuantity: 4 }]);
	assert(text(render(OrderProcess)).includes('₩0'));
	assert(text(render(OrderProcess)).includes('₩80,000'));
	reset();
	select(render(OrderProcess), 'Fulfillment', 'PICKUP');
	assert(!nodes(render(OrderProcess)).some((node) => node.props?.label === 'Delivery address'));
	assert(text(render(OrderProcess)).includes('₩40,000'));
	await order(render(OrderProcess), OrderProcess)();
	assert.deepEqual(requests[0].input, {
		orderDeliveryType: 'PICKUP',
		orderItems: [{ productId: product._id, itemQuantity: 2 }],
	});
	assert.equal(saved(), null);
	assert.deepEqual(routes, []);
	assert.equal(render(OrderProcess).type, 'PortOneCheckout');

	reset();
	select(render(OrderProcess), 'Delivery address', '   Seoul delivery address   ');
	await order(render(OrderProcess), OrderProcess)();
	assert.deepEqual(requests[0].input, {
		orderDeliveryType: 'DELIVERY',
		orderAddress: 'Seoul delivery address',
		orderItems: [{ productId: product._id, itemQuantity: 2 }],
	});
	assert.deepEqual(cart.cartVar(), []);
	assert.equal(saved(), null);
	assert.deepEqual(routes, []);
	assert.equal(render(OrderProcess).type, 'PortOneCheckout');
	assert.deepEqual(evictions, [{ id: 'ROOT_QUERY', fieldName: 'getMyOrders' }]);
	assert.equal(collections, 1);
	reset();
	select(render(OrderProcess), 'Delivery address', '   ');
	tree = render(OrderProcess);
	assert(nodes(tree).find((node) => node.props?.type === 'submit').props.disabled);
	await order(tree, OrderProcess)();
	assert.equal(requests.length, 0);
	assert(text(render(OrderProcess)).includes('Enter your delivery address'));
	assert.equal(saved().items[0].itemQuantity, 2);
	reset({ _id: 'buyer', memberStatus: 'BLOCK', memberAddress: 'Seoul' });
	await order(render(OrderProcess), OrderProcess)();
	assert.equal(requests.length, 0);
	assert.equal(saved().items[0].itemQuantity, 2);

	reset();
	fail = true;
	await order(render(OrderProcess), OrderProcess)();
	assert.equal(cart.cartVar()[0].itemQuantity, 2);
	assert.equal(saved().items[0].itemQuantity, 2);
	assert(text(render(OrderProcess)).includes('Insufficient product stock'));
	assert.equal(routes.length, 0);
	assert.deepEqual(evictions, []);
	cart.cartVar([]);
	cart.restoreCart();
	fail = false;
	await order(render(OrderProcess), OrderProcess)();
	assert.equal(saved(), null);
	reset();
	waitForOrder = true;
	tree = render(OrderProcess);
	const pending = order(tree, OrderProcess)();
	await order(tree, OrderProcess)();
	assert.equal(requests.length, 1);
	cart.addToCart(product);
	cart.addToCart({ ...product, _id: 'new-product', productName: 'New mouse', productType: 'MOUSE' });
	resolveOrder();
	await pending;
	assert.deepEqual(
		cart.cartVar().map((item) => [item.product._id, item.itemQuantity]),
		[
			[product._id, 1],
			['new-product', 1],
		],
	);
	assert.deepEqual(saved().items, cart.cartVar());
	assert.equal(requests[0].input.orderItems[0].itemQuantity, 2);
	reset();
	waitForOrder = true;
	const oldRequest = order(render(OrderProcess), OrderProcess)();
	auth.updateUserInfo(token('another-buyer'));
	cart.addToCart(product);
	resolveOrder();
	await oldRequest;
	assert.equal(saved().memberId, 'another-buyer');
	assert.equal(saved().items[0].itemQuantity, 1);
	assert.equal(routes.length, 0);
	console.log(
		'PASS processing shipping estimates, fulfillment/address validation, payment placeholder, final mutation, failure/retry, purchased-only clearing, duplicate guard and pending account isolation',
	);

	reset({ _id: 'buyer', memberStatus: 'ACTIVE', memberPoints: 1 });
	const pendingOrder = {
		_id: 'pending-order',
		orderStatus: 'PAUSE',
		currency: 'KRW',
		canConfirmOrder: true,
		orderTotal: 40050,
		orderDelivery: 50,
	};
	listedOrders = [{ ...pendingOrder, canConfirmOrder: false }];
	assert(text(render(Orders)).includes('Verify your KakaoPay payment before confirming this order.'));
	assert(!nodes(render(Orders)).some((node) => node.type === 'Button' && text(node) === 'Confirm order'));
	assert.equal(requests.length, 0);

	listedOrders = [{ ...pendingOrder, currency: 'USD', canConfirmOrder: undefined }];
	assert(nodes(render(Orders)).some((node) => node.type === 'Button' && text(node) === 'Confirm order'));
	listedOrders = [{ ...pendingOrder, orderTotal: 0, canConfirmOrder: undefined }];
	assert(nodes(render(Orders)).some((node) => node.type === 'Button' && text(node) === 'Confirm order'));

	const confirmSavedOrder = () => {
		listedOrders = [pendingOrder];
		return nodes(render(Orders))
			.find((node) => node.type === 'Button' && text(node) === 'Confirm order')
			.props.onClick();
	};
	readProfile = async (options) => {
		assert.equal(options.variables.input, 'buyer');
		assert.equal(options.fetchPolicy, 'no-cache');
		return { data: { getMember: { _id: 'buyer', memberPoints: 2, memberEmail: 'private@example.test' } } };
	};
	await confirmSavedOrder();
	assert.equal(userVar().memberPoints, 2);
	assert.equal(userVar().memberEmail, undefined);
	assert.equal(refetches, 0);
	assert(nodes(render(Orders)).some((node) => node.props?.['aria-selected'] && text(node) === 'In Progress'));

	reset({ _id: 'buyer', memberStatus: 'ACTIVE', memberPoints: 1 });
	readProfile = async () => {
		throw Error('Profile refresh failed');
	};
	await confirmSavedOrder();
	assert(!text(render(Orders)).includes('Profile refresh failed'));
	assert(nodes(render(Orders)).some((node) => node.props?.['aria-selected'] && text(node) === 'In Progress'));

	reset({ _id: 'buyer', memberStatus: 'ACTIVE', memberPoints: 1 });
	readProfile = async () => {
		userVar({ ...userVar(), _id: 'another-buyer', memberPoints: 10 });
		return { data: { getMember: { _id: 'buyer', memberPoints: 2 } } };
	};
	await confirmSavedOrder();
	assert.equal(userVar()._id, 'another-buyer');
	assert.equal(userVar().memberPoints, 10);
	console.log('PASS saved order confirmation, private profile isolation, refresh failure and account switching');

	reset();
	nodes(render(AddToBasket))
		.find((node) => node.type === 'Button')
		.props.onClick();
	assert.equal(saved().items[0].itemQuantity, 3);
	assert(!nodes(render(AddToBasket)).some((node) => node.type === 'Alert'));
	cart.saveCart([{ product: { ...product, _id: 'other', memberId: 'other-shop' }, itemQuantity: 1 }]);
	nodes(render(AddToBasket))
		.find((node) => node.type === 'Button')
		.props.onClick();
	assert(text(render(AddToBasket)).includes('You can only order products from one shop'));
	assert.equal(nodes(render(AddToBasket)).find((node) => node.type === 'Alert').props.severity, 'error');
	cart.clearCart();
	nodes(render(AddToBasket))
		.find((node) => node.type === 'Button')
		.props.onClick();
	assert(!nodes(render(AddToBasket)).some((node) => node.type === 'Alert'));
	cart.saveCart([{ product, itemQuantity: product.productLeftCount }]);
	nodes(render(AddToBasket))
		.find((node) => node.type === 'Button')
		.props.onClick();
	assert(text(render(AddToBasket)).includes('Not enough product stock'));
	assert.equal(saved().items[0].itemQuantity, product.productLeftCount);
	console.log(
		'PASS Add to basket remains silent on success, updates count/persistence, retains single-shop and stock errors',
	);
})().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
