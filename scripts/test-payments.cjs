// Offline only: no real KakaoPay/provider requests, orders or payments. PortOne imports are forbidden.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const root = path.resolve(__dirname, '..');
require.extensions['.css'] = () => {};
require.extensions['.scss'] = () => {};
for (const extension of ['.ts', '.tsx']) require.extensions[extension] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
	compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
}).outputText, file);
const payment = require('../libs/payment/kakaopay.ts');
const { userVar } = require('../apollo/store.ts');
const cart = require('../libs/cart.ts');
const orderId = '507f1f77bcf86cd799439018';
const otherId = '507f1f77bcf86cd799439019';
const order = { _id: orderId, memberId: 'buyer', shopId: 'shop', orderStatus: 'PAUSE', currency: 'KRW',
	orderTotal: 50000, orderDelivery: 0, orderDeliveryType: 'PICKUP', createdAt: '2026-10-28T03:00:00Z' };
const status = (state = 'NOT_STARTED', extra = {}) => ({ orderId, order, provider: 'DIRECT', paymentId: state === 'NOT_STARTED' ? null : `gamenix-test-kakao-${orderId}`,
	status: state, verifiedSuccess: false, paidAt: null, cancellationPending: false, preparationRetryable: false, preparationError: null, ...extra });
const paid = () => status('PAID', { verifiedSuccess: true, paidAt: '2026-10-28T03:01:00Z' });
const session = { orderId, paymentId: `gamenix-test-kakao-${orderId}`,
    nextRedirectPcUrl: 'https://mockup-pg-web.kakao.com/v1/offline-pc', nextRedirectMobileUrl: 'https://mockup-pg-web.kakao.com/v1/offline-mobile' };
const tick = () => new Promise(resolve => setImmediate(resolve));
const operation = document => document.definitions.find(value => value.kind === 'OperationDefinition').name.value;
let states, refs, dependencies, cleanups, pendingEffects, cursor, refCursor, effectCursor, router, localStatus, verifyStatuses,
	available, requests, sdkRequests, clientQueries, readyOrder, orders, prepareHold, resolvePrepare, statusHold, resolveStatus,
	selectedProvider, redirects, cancelResults, confirmCancellation, approveResults, approveHold, resolveApprove,
	verifyHold, resolveVerify, requestTimeoutMs, prepareResults;
const client = { query: async options => {
	clientQueries.push(options);
	if (statusHold) await new Promise(resolve => { resolveStatus = resolve; });
	return { data: { getKakaoPayPaymentStatus: localStatus } };
} };
const hooks = { ...React,
	useState(initial) { const index = cursor++; if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
		return [states[index], value => { states[index] = typeof value === 'function' ? value(states[index]) : value; }]; },
	useRef(initial) { const index = refCursor++; return refs[index] ?? (refs[index] = { current: initial }); },
	useEffect(callback, deps) { const index = effectCursor++; if (!dependencies[index] || deps.some((value, i) => value !== dependencies[index][i])) {
		pendingEffects.push(() => { cleanups[index]?.(); dependencies[index] = deps; cleanups[index] = callback(); }); } },
};
const originalLoad = Module._load;
Module._load = function(request, parent, ...rest) {
	if (request.startsWith('@portone/')) throw Error('PortOne must not be imported by direct checkout');
	if (['libs/components/payment/KakaoPayCheckout.tsx', 'pages/orders/process.tsx', 'pages/orders/index.tsx'].some(file => parent?.filename === path.join(root, file))) {
		if (request === 'react') return hooks;
		if (request === 'next/link') return { __esModule: true, default: 'Link' };
		if (request === 'next/router') return { useRouter: () => router };
		if (request === 'next-i18next') return { useTranslation: () => ({ t: key => key, i18n: { language: 'en' } }) };
		if (request === 'next-i18next/serverSideTranslations') return { serverSideTranslations: async () => ({}) };
		if (request === '@mui/material') return Object.fromEntries(['Alert', 'Button', 'MenuItem', 'Stack', 'TextField', 'Typography'].map(name => [name, name]));
		if (request.includes('layout/LayoutBasic')) return { __esModule: true, default: component => component };
		if (request.includes('payment/KakaoPayCheckout')) return { __esModule: true, default: 'KakaoPayCheckout' };
		if (request === '../../payment/kakaopay') return { ...payment, requestKakaoPay: (run, signal) => payment.requestKakaoPay(run, signal, requestTimeoutMs),
			pollKakaoPayVerification: options => payment.pollKakaoPayVerification({ ...options, maxChecks: 3, intervalMs: 0 }) };
		if (request.includes('sweetAlert')) return { sweetConfirmAlert: async () => confirmCancellation };
		if (request === '@apollo/client') return {
			useReactiveVar: variable => variable(), useApolloClient: () => client,
			useQuery: (document, options) => {
				const name = operation(document);
				return { data: name === 'GetKakaoPayTestAvailability' ? { getKakaoPayTestAvailability: { enabled: available, provider: selectedProvider, blockers: available ? [] : ['DIRECT_TEST_NOT_CONFIGURED'] } }
					: name === 'GetShippingPolicy' ? { getShippingPolicy: { currency: 'KRW', freeDeliveryThreshold: 50000, standardDeliveryFee: 50, furnitureDeliveryFee: 70 } }
					: name === 'GetKakaoPayPaymentStatus' && !options.skip ? { getKakaoPayPaymentStatus: localStatus } : { getMyOrders: orders }, loading: false, refetch: async () => ({}) };
			},
			useMutation: document => [async options => {
				const name = operation(document); requests.push({ name, options });
				if (name === 'PrepareKakaoPayCheckout') {
					if (prepareHold) await new Promise(resolve => { resolvePrepare = resolve; });
					const value = prepareResults.shift() ?? session;
					if (value instanceof Error) throw value;
					return { data: { prepareKakaoPayCheckout: value } };
				}
                if (name === 'ApproveKakaoPayPayment') {
                    if (approveHold) await new Promise(resolve => { resolveApprove = resolve; });
                    const result = approveResults.shift() ?? paid();
                    if (result instanceof Error) throw result;
                    return { data: { approveKakaoPayPayment: result } };
                }
				if (name === 'CancelKakaoPayPayment') return { data: { cancelKakaoPayPayment: cancelResults.shift() ?? status('CANCELLED') } };
				if (name === 'VerifyKakaoPayPayment') {
					if (verifyHold) await new Promise(resolve => { resolveVerify = resolve; });
					const value = verifyStatuses.shift() ?? localStatus;
					if (value instanceof Error) throw value;
					return { data: { verifyKakaoPayPayment: value } };
				}
				if (name === 'CreateOrder') return { data: { createOrder: readyOrder } };
				throw Error('Unexpected operation ' + name);
			}, { loading: false }],
		};
	}
	return originalLoad.call(this, request, parent, ...rest);
};
const Checkout = require('../libs/components/payment/KakaoPayCheckout.tsx').default;
const OrderProcess = require('../pages/orders/process.tsx').default;
const Orders = require('../pages/orders/index.tsx').default;
function reset() {
	states = []; refs = []; dependencies = []; cleanups = []; pendingEffects = [];
	requests = []; sdkRequests = []; clientQueries = []; verifyStatuses = []; available = true; prepareHold = false; statusHold = false;
	localStatus = status(); readyOrder = order; orders = []; verifyHold = false; requestTimeoutMs = 20000; prepareResults = [];
	selectedProvider = 'DIRECT'; redirects = []; cancelResults = []; confirmCancellation = true; approveResults = []; approveHold = false;
	userVar({ ...userVar(), _id: 'buyer', memberStatus: 'ACTIVE', memberAddress: 'Seoul' });
	router = { query: {}, asPath: '/orders/process', pathname: '/orders/process', isReady: true, locale: 'en', defaultLocale: 'en', basePath: '', push: async () => true, replace: async target => { router.replaced = target; return true; } };
	global.window = { location: { origin: 'http://localhost:3000', href: 'http://localhost:3000/orders/process', assign: url => redirects.push(url) }, navigator: { userAgent: 'Desktop fixture' },
		history: { state: { __N: true, idx: 4, url: '/orders/process', as: '/orders/process' }, replaceState(value, _, url) { this.state = value; window.location.href = url; } } };
}
function render(Component = Checkout, props = { order }) {
	cursor = 0; refCursor = 0; effectCursor = 0; pendingEffects = [];
	return Component(props);
}
async function mount(Component = Checkout, props = { order }) { render(Component, props); for (const effect of pendingEffects) effect(); await tick(); return render(Component, props); }
function unmount() { cleanups.forEach(cleanup => cleanup?.()); }
const nodes = node => !node || typeof node !== 'object' ? [] : [node, ...React.Children.toArray(node.props?.children).flatMap(nodes)];
const text = node => typeof node === 'string' || typeof node === 'number' ? String(node) : !node || typeof node !== 'object' ? '' : React.Children.toArray(node.props?.children).map(text).join('');
const button = (tree, label) => nodes(tree).find(node => node.type === 'Button' && text(node) === label);
(async () => {
    assert.equal(payment.isVerifiedKakaoPayPayment(status('PAID')), false);
    assert.equal(payment.isVerifiedKakaoPayPayment(status('PAID', { verifiedSuccess: true })), false);
    assert.equal(payment.isVerifiedKakaoPayPayment({ ...paid(), paidAt: 'invalid' }), false);
    assert.equal(payment.isVerifiedKakaoPayPayment(paid()), true);
    assert.equal(payment.directKakaoPayRedirect(session, 'Desktop'), session.nextRedirectPcUrl);
    assert.equal(payment.directKakaoPayRedirect(session, 'iPhone Mobile'), session.nextRedirectMobileUrl);
    for (const host of ['mockup-pg-web.kakao.com', 'online-pay.kakao.com', 'online-pay.kakaopay.com', 'online-payment.kakaopay.com'])
        assert.equal(payment.directKakaoPayRedirect({ ...session, nextRedirectPcUrl: `https://${host}/fixture` }, 'Desktop'), `https://${host}/fixture`);
    for (const url of ['http://mockup-pg-web.kakao.com/fixture', 'https://mockup-pg-web.kakao.com.evil.example/fixture',
        'https://online-pay.kakaopay.com.evil.example/fixture', 'http://online-pay.kakaopay.com/fixture', 'https://user:secret@mockup-pg-web.kakao.com/fixture', 'https://mockup-pg-web.kakao.com:444/fixture', 'javascript:alert(1)'])
        assert.throws(() => payment.directKakaoPayRedirect({ ...session, nextRedirectPcUrl: url }, 'Desktop'));
    const query = { orderId, kakaoState: 'a'.repeat(64), kakaoReturn: 'approve', pg_token: 'offline-pg-token' };
    const callback = payment.readDirectKakaoPayReturn(query, orderId);
    assert.deepEqual(callback, { orderId, state: 'a'.repeat(64), pgToken: 'offline-pg-token', outcome: 'approve' });
    assert.equal(payment.readDirectKakaoPayReturn({ ...query, pg_token: ['invalid'] }, orderId), null);
    assert.equal(payment.readDirectKakaoPayReturn({ ...query, pg_token: 'x'.repeat(2049) }, orderId), null);
    assert.equal(payment.readDirectKakaoPayReturn(query, otherId), null);
    console.log('PASS direct redirect HTTPS allowlist/mobile selection, strict callback shape, order binding and verified-only capture guard');

    let checks = 0, inFlight = 0, peak = 0, accepted = [];
    const outcome = await payment.pollKakaoPayVerification({ signal: new AbortController().signal, isCurrent: () => true, intervalMs: 0,
        verify: async () => { checks++; peak = Math.max(peak, ++inFlight); await tick(); inFlight--; return checks === 3 ? paid() : status('PENDING'); }, onStatus: value => accepted.push(value) });
    assert.equal(outcome, 'settled'); assert.equal(checks, 3); assert.equal(peak, 1); assert.equal(accepted.length, 3);
    checks = 0; await payment.pollKakaoPayVerification({ signal: new AbortController().signal, isCurrent: () => true, intervalMs: 0, maxChecks: 3,
        verify: async () => { checks++; return status('READY'); }, onStatus: () => {} }); assert.equal(checks, 1);
    const aborted = new AbortController(); accepted = [];
    assert.equal(await payment.pollKakaoPayVerification({ signal: aborted.signal, isCurrent: () => true,
        verify: async () => { aborted.abort(); return paid(); }, onStatus: value => accepted.push(value) }), 'cancelled');
    assert.deepEqual(accepted, []);
    let current = true;
    assert.equal(await payment.pollKakaoPayVerification({ signal: new AbortController().signal, isCurrent: () => current,
        verify: async () => { current = false; return paid(); }, onStatus: () => assert.fail('stale result accepted') }), 'cancelled');
    console.log('PASS bounded sequential verification, pending recovery, abort and stale-owner rejection');

    reset(); available = false; let tree = await mount();
    assert.equal(button(tree, 'KakaoPay is currently unavailable').props.disabled, true);
    assert.equal(requests.length, 0); assert.equal(redirects.length, 0); unmount();
    reset(); tree = await mount();
    assert(text(tree).includes('Continue to KakaoPay to request a test payment.'));
    assert(!text(tree).includes('KakaoPay test payment is configured.'));
    assert(!text(tree).includes('KakaoPay sandbox checkout is available.'));
    button(tree, 'Pay with KakaoPay').props.onClick(); button(tree, 'Pay with KakaoPay').props.onClick(); await tick();
    assert.equal(requests.filter(row => row.name === 'PrepareKakaoPayCheckout').length, 1);
    assert.deepEqual(requests[0].options.variables, { orderId });
    assert.equal(requests[0].options.context.handleErrorsLocally, true);
    assert.deepEqual(redirects, [session.nextRedirectPcUrl]); assert.equal(sdkRequests.length, 0); unmount();
    reset(); window.navigator.userAgent = 'iPhone Mobile'; tree = await mount(); button(tree, 'Pay with KakaoPay').props.onClick(); await tick();
    assert.deepEqual(redirects, [session.nextRedirectMobileUrl]); unmount();
    reset(); prepareHold = true; tree = await mount(); button(tree, 'Pay with KakaoPay').props.onClick(); await tick();
    userVar({ ...userVar(), _id: 'other-buyer' }); resolvePrepare(); await tick();
    assert.equal(redirects.length, 0); assert.equal(render(), null); unmount();
    reset(); prepareHold = true; tree = await mount(); button(tree, 'Pay with KakaoPay').props.onClick(); await tick();
    unmount(); resolvePrepare(); await tick(); assert.equal(redirects.length, 0);
    console.log('PASS direct readiness gate, one ready on duplicate clicks, no SDK, mobile redirect and owner/unmount races');

    const callbackProps = { order, paymentReturn: callback };
    reset(); localStatus = status('READY'); tree = await mount(Checkout, callbackProps);
    assert(text(tree).includes('Payment confirmed by the payment provider.'));
    assert.equal(requests.filter(row => row.name === 'ApproveKakaoPayPayment').length, 1);
    assert.deepEqual(requests.find(row => row.name === 'ApproveKakaoPayPayment').options.variables, { orderId, state: 'a'.repeat(64), pgToken: 'offline-pg-token' });
    assert.equal(redirects.length, 0); assert(!requests.some(row => row.name.startsWith('Prepare'))); unmount();
    reset(); localStatus = status('READY'); approveResults = [Error('Invalid or expired payment state'), paid()];
    tree = await mount(Checkout, callbackProps); assert(!text(tree).includes('Payment confirmed by the payment provider.'));
    assert.equal(button(tree, 'Pay with KakaoPay').props.disabled, true);
    button(tree, 'Check payment status').props.onClick(); await tick();
    assert(text(render(Checkout, callbackProps)).includes('Payment confirmed by the payment provider.'));
    const retries = requests.filter(row => row.name === 'ApproveKakaoPayPayment');
    assert.equal(retries.length, 2); assert.deepEqual(retries[0].options.variables, retries[1].options.variables); unmount();
    reset(); localStatus = status('READY'); approveHold = true;
    render(Checkout, callbackProps); pendingEffects.forEach(effect => effect()); await tick(); tree = render(Checkout, callbackProps);
    button(tree, 'Check payment status').props.onClick(); await tick(); assert.equal(requests.filter(row => row.name === 'ApproveKakaoPayPayment').length, 1);
    userVar({ ...userVar(), _id: 'other-buyer' }); resolveApprove(); await tick(); assert.equal(render(Checkout, callbackProps), null); unmount();
    reset(); localStatus = status('READY'); approveResults = [status('PENDING')]; verifyStatuses = [paid()];
    tree = await mount(Checkout, callbackProps); assert(text(tree).includes('Payment confirmed by the payment provider.')); unmount();
    reset(); localStatus = status('READY'); verifyStatuses = [status('CANCELLED')];
    await mount(Checkout, { order, paymentReturn: { orderId, state: 'a'.repeat(64), outcome: 'cancel' } });
    assert(!requests.some(row => row.name === 'ApproveKakaoPayPayment')); unmount();
    console.log('PASS owner-bound nonce approval, duplicate guard, query-recovery after ambiguous approval, invalid-state retry and forged cancel never approves');

    for (const terminal of ['FAILED', 'CANCELLED', 'PENDING']) {
        reset(); localStatus = status(terminal); verifyStatuses = Array.from({ length: 3 }, () => localStatus);
        await mount(); await new Promise(resolve => setTimeout(resolve, 15)); tree = render();
        assert.equal(button(tree, 'Pay with KakaoPay').props.disabled, true);
        assert(!requests.some(row => row.name === 'PrepareKakaoPayCheckout')); unmount();
    }
    reset(); localStatus = status('READY', { provider: 'PORTONE' }); tree = await mount();
    assert.equal(button(tree, 'Pay with KakaoPay').props.disabled, true); assert.equal(requests.length, 0); unmount();
    reset(); localStatus = paid(); tree = await mount();
    button(tree, 'Cancel payment').props.onClick(); button(tree, 'Cancel payment').props.onClick(); await tick();
    assert.equal(requests.filter(row => row.name === 'CancelKakaoPayPayment').length, 1);
    assert(text(render()).includes('This payment was cancelled.')); assert.equal(redirects.length, 0); unmount();
    reset(); localStatus = paid(); confirmCancellation = false; tree = await mount();
    button(tree, 'Cancel payment').props.onClick(); await tick(); assert.equal(requests.length, 0); unmount();
    reset(); localStatus = { ...paid(), cancellationPending: true }; verifyStatuses = Array.from({ length: 3 }, () => localStatus);
    await mount(); await new Promise(resolve => setTimeout(resolve, 15)); tree = render();
    assert(text(tree).includes('Payment cancellation is pending.')); assert(!button(tree, 'Cancel payment'));
    assert.equal(button(tree, 'Payment cancellation pending').props.disabled, true); unmount();
    console.log('PASS terminal/pending claims blocked, historical PortOne read-only, owner cancellation confirmation, duplicate suppression and uncertain refund handling');


    reset(); localStatus = status('READY'); tree = await mount();
    assert.equal(requests.filter(row => row.name === 'VerifyKakaoPayPayment').length, 0);
    assert.equal(button(tree, 'Pay with KakaoPay').props.disabled, false);
    assert.equal(button(tree, 'Check payment status').props.disabled, false);
    assert(!text(tree).includes('KakaoPay sandbox checkout is available.'));
    assert(!text(tree).includes('KakaoPay test payment is configured.'));
    assert(text(tree).includes('Continue to KakaoPay to request a test payment.')); unmount();
    for (const state of ['PENDING', 'FAILED']) {
        reset(); localStatus = status(state, { preparationRetryable: true, preparationError: 'Register the checkout origin in KakaoPay Developers > Application > Platform > Web > Site domains, then try again' });
        tree = await mount(); assert(text(tree).includes(localStatus.preparationError));
        assert.equal(requests.length, 0); assert.equal(button(tree, 'Pay with KakaoPay').props.disabled, false);
        button(tree, 'Pay with KakaoPay').props.onClick(); button(tree, 'Pay with KakaoPay').props.onClick(); await tick();
        assert.equal(requests.filter(row => row.name === 'PrepareKakaoPayCheckout').length, 1);
        assert.deepEqual(requests.find(row => row.name === 'PrepareKakaoPayCheckout').options.variables, { orderId });
        assert.deepEqual(redirects, [session.nextRedirectPcUrl]); unmount();
    }
    for (const extra of [{}, { cancellationPending: true }]) {
        reset(); localStatus = status('PENDING', extra); await mount(); await new Promise(resolve => setTimeout(resolve, 15)); tree = render();
        assert.equal(requests.filter(row => row.name === 'VerifyKakaoPayPayment').length, 3);
        assert.equal(button(tree, 'Check payment status').props.disabled, false);
        assert(!text(tree).includes('Checking payment status...'));
        assert(text(tree).includes('Payment is still pending. Use Check payment status to check again.')); unmount();
    }
    reset(); localStatus = status('PENDING'); verifyHold = true; requestTimeoutMs = 5;
    await mount(); await new Promise(resolve => setTimeout(resolve, 15)); tree = render();
    assert.equal(button(tree, 'Check payment status').props.disabled, false); assert(!text(tree).includes('Checking payment status...'));
    assert(text(tree).includes('Payment request timed out.')); assert.equal(requests[0].options.context.fetchOptions.signal.aborted, true);
    verifyStatuses = [paid()]; resolveVerify(); await tick(); assert(!text(render()).includes('Payment confirmed by the payment provider.')); unmount();
    reset(); statusHold = true; requestTimeoutMs = 5;
    await mount(); await new Promise(resolve => setTimeout(resolve, 15)); tree = render();
    assert.equal(button(tree, 'Check payment status').props.disabled, false); assert(!text(tree).includes('Checking payment status...'));
    assert.equal(clientQueries[0].context.fetchOptions.signal.aborted, true);
    statusHold = false; localStatus = status('NOT_STARTED'); resolveStatus(); await tick();
    assert.equal(button(render(), 'Pay with KakaoPay').props.disabled, true);
    button(render(), 'Check payment status').props.onClick(); await tick(); assert.equal(button(render(), 'Pay with KakaoPay').props.disabled, false); unmount();
    reset(); prepareHold = true; requestTimeoutMs = 5; tree = await mount();
    button(tree, 'Pay with KakaoPay').props.onClick(); await tick(); await new Promise(resolve => setTimeout(resolve, 15));
    resolvePrepare(); await tick(); assert.deepEqual(redirects, []); assert(!text(render()).includes('Checking payment status...')); unmount();
    let budgetChecks = 0; const budgetStarted = Date.now();
    await assert.rejects(payment.pollKakaoPayVerification({ signal: new AbortController().signal, isCurrent: () => true, maxDurationMs: 5,
        verify: async () => { budgetChecks++; return new Promise(() => {}); }, onStatus: () => assert.fail('late budget result accepted') }), /timed out/);
    assert.equal(budgetChecks, 1); assert(Date.now() - budgetStarted < 500);
    console.log('PASS backend-approved same-order retry, safe preparation errors, READY skips polling, finite pending/cancellation checks, hung requests release manual refresh and late results ignored');

    reset(); router.query = { orderId, paymentId: 'forged', status: 'PAID', verifiedSuccess: 'true' };
    tree = render(OrderProcess); assert.equal(tree.type, 'KakaoPayCheckout'); assert.equal(tree.props.order._id, orderId); assert.equal(requests.length, 0);
    reset(); router.query = { orderId }; localStatus = status('NOT_STARTED', { order: { ...order, memberId: 'other' } });
    assert(text(render(OrderProcess)).includes('This saved order is unavailable for this account.')); assert.equal(requests.length, 0);
    reset(); router.query = { orderId: ['wrong', orderId] }; assert(text(render(OrderProcess)).includes('This saved order is unavailable for this account.'));
    reset(); cart.cartVar([{ product: { _id: 'product', memberId: 'shop', productName: 'Keyboard', productPrice: 50000, currency: 'KRW', productType: 'KEYBOARD', productImages: [] }, itemQuantity: 1 }]);
    tree = render(OrderProcess); await nodes(tree).find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
    assert.equal(router.replaced.query.orderId, orderId); assert.equal(render(OrderProcess).type, 'KakaoPayCheckout');
    assert.equal(requests.filter(row => row.name === 'CreateOrder').length, 1);
    reset(); orders = [order]; assert(text(render(Orders)).includes('View payment / Pay with KakaoPay'));
    reset(); orders = [{ ...order, currency: 'USD' }]; assert(!text(render(Orders)).includes('View payment / Pay with KakaoPay'));
    console.log('PASS saved-order refresh/mobile resume, forged paid flags ignored, foreign/malformed orders rejected, create-order flow and KRW-only payment entry');

    for (const guest of [false, true]) {
        reset(); router.query = { ...query }; router.asPath = '/orders/process?' + new URLSearchParams(query);
        window.location.href = window.location.origin + router.asPath;
        window.history.state = { __N: true, idx: 4, url: router.asPath, as: router.asPath, options: { shallow: true } };
        if (guest) userVar({ ...userVar(), _id: '' });
        tree = await mount(OrderProcess);
        assert(!/pg_token|kakaoState|kakaoReturn/.test(window.location.href));
        assert(!/pg_token|kakaoState|kakaoReturn/.test(JSON.stringify(window.history.state)));
        assert.equal(window.history.state.__N, true); assert.equal(window.history.state.idx, 4);
        assert.deepEqual(window.history.state.options, { shallow: true });
        if (guest) {
            const login = nodes(tree).find(node => node.type === 'Link' && node.props.href?.pathname === '/account/join');
            assert.equal(login.props.href.query.referrer, `/orders/process?orderId=${orderId}`);
        } else assert.equal(tree.props.paymentReturn.pgToken, 'offline-pg-token');
        assert.equal(requests.length, 0); unmount();
    }
    reset(); router.query = { pg_token: 'bad', kakaoReturn: 'approve' }; router.asPath = '/orders/process?pg_token=bad&kakaoReturn=approve';
    window.location.href = window.location.origin + router.asPath;
    tree = await mount(OrderProcess); assert(!nodes(tree).some(node => node.type === 'form')); assert.equal(requests.length, 0);
    const source = fs.readFileSync(path.join(root, 'libs/payment/kakaopay.ts'), 'utf8');
    assert(!source.includes('localStorage')); assert(!source.includes('browser-sdk'));
    assert(!Object.prototype.hasOwnProperty.call(JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).dependencies, '@portone/browser-sdk'));
    console.log('PASS callback URL/Next-history cleanup before guest/loading, ephemeral token handoff, clean login referrer, no orphan order recreation and no SDK dependency');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => { Module._load = originalLoad; });
