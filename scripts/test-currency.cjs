const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
for (const ext of ['.ts', '.tsx']) {
	require.extensions[ext] = (module, file) =>
		module._compile(
			ts.transpileModule(fs.readFileSync(file, 'utf8'), {
				compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
			}).outputText,
			file,
		);
}
const { formatKrw, formatMoney, formatProductPrice } = require('../libs/money.ts');
for (const language of ['en', 'kr', 'ru']) {
	for (const amount of [0, 50, 70, 49999, 50000, 75000, 120000]) {
		const formatted = formatKrw(amount, language);
		assert(formatted.startsWith('₩'));
		assert.equal(formatted.replace(/\D/g, ''), String(amount));
		assert(!formatted.includes('$') && !formatted.includes('USD'));
	}
	assert(formatMoney(25.5, undefined, language).includes('USD'));
	assert(!formatMoney(25.5, undefined, language).includes('₩'));
	assert.equal(formatProductPrice({ productPrice: 50000 }, language, 'Repricing required'), 'Repricing required');
	assert.equal(formatProductPrice({ productPrice: 50000, currency: 'KRW' }, language, ''), formatKrw(50000, language));
}
assert.equal(formatKrw(50000, 'en'), '₩50,000');
assert.equal(formatKrw(120000, 'kr'), '₩120,000');
assert.equal(formatKrw(1.5, 'en'), '—');
assert.equal(formatKrw(Number.MAX_SAFE_INTEGER + 1, 'en'), '—');
assert.equal(formatKrw(-1, 'en'), '—');
const cart = require('../libs/cart.ts');
const product = {
	_id: 'product',
	memberId: 'shop',
	productName: 'Keyboard',
	productType: 'KEYBOARD',
	productStatus: 'PROCESS',
	productPrice: 25000,
	productLeftCount: 10,
	productImages: [],
	currency: 'KRW',
};
const legacySnapshot = JSON.stringify({
	memberId: '',
	items: [{ product: { ...product, currency: undefined }, itemQuantity: 1 }],
});
let storageWrites = 0;
global.window = {
	localStorage: { getItem: () => legacySnapshot, setItem: () => storageWrites++, removeItem: () => storageWrites++ },
};
cart.restoreCart();
assert.deepEqual(cart.cartVar(), []);
assert.equal(storageWrites, 0);
delete global.window;
assert.throws(() => cart.addToCart({ ...product, currency: undefined }), /approved KRW repricing/);
assert.throws(() => cart.addToCart({ ...product, currency: 'USD' }), /approved KRW repricing/);
assert.throws(() => cart.addToCart({ ...product, productPrice: 25.5 }), /approved KRW repricing/);
cart.cartVar([{ product: { ...product, currency: 'USD' }, itemQuantity: 1 }]);
assert.throws(() => cart.addToCart(product), /approved KRW repricing/);
cart.clearCart();
cart.addToCart(product, 2);
assert.equal(cart.cartVar()[0].itemQuantity, 2);
assert.equal(cart.cartVar()[0].product.currency, 'KRW');
cart.clearCart();
console.log(
	'PASS KRW formatting across en/kr/ru, integer safeguards, legacy USD display/repricing protection, and native-KRW basket quantities.',
);
