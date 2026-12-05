const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { GraphQLInt } = require('graphql');
for (const extension of ['.ts', '.tsx']) {
	require.extensions[extension] = (module, file) =>
		module._compile(
			ts.transpileModule(fs.readFileSync(file, 'utf8'), {
				compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
			}).outputText,
			file,
		);
}
const { MAX_PRODUCT_FILTER_PRICE, maximumPriceInput, setProductPriceBound } = require('../libs/productPrices.ts');
const { readProductUrl, productUrlQuery } = require('../libs/hooks/useProductBrowse.ts');

// Read the real catalog defaults without mounting its page or fetching data.
const pageFile = path.resolve(__dirname, '../pages/product/index.tsx');
const pageModule = { exports: {} };
const pageCode = ts.transpileModule(fs.readFileSync(pageFile, 'utf8'), {
	compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
}).outputText;
vm.runInNewContext(pageCode, {
	exports: pageModule.exports,
	require: (name) =>
		name.endsWith('/layout/LayoutBasic') ? { __esModule: true, default: (component) => component } : {},
});
const initial = JSON.parse(JSON.stringify(pageModule.exports.default.defaultProps.initialInput));
assert.equal(initial.search.pricesRange, undefined);
assert.equal(maximumPriceInput(initial), '');
const restored = readProductUrl({}, initial);
assert.equal(restored.input.search.pricesRange, undefined);
assert.equal(readProductUrl({ q: 'monitor' }, initial).input.search.pricesRange, undefined);
assert.equal(readProductUrl({ category: 'FURNITURE' }, initial).input.search.pricesRange, undefined);

const minimumOnly = setProductPriceBound(initial, 'start', '3000000');
assert.deepEqual(minimumOnly.search.pricesRange, { start: 3000000, end: MAX_PRODUCT_FILTER_PRICE });
assert.equal(maximumPriceInput(minimumOnly), '');
assert.equal(GraphQLInt.parseValue(minimumOnly.search.pricesRange.end), MAX_PRODUCT_FILTER_PRICE);
assert.throws(() => GraphQLInt.parseValue(Number.MAX_SAFE_INTEGER));
const convertedMonitorPrice = 4293940;
assert(
	convertedMonitorPrice >= minimumOnly.search.pricesRange.start &&
		convertedMonitorPrice <= minimumOnly.search.pricesRange.end,
);
const minimumUrl = productUrlQuery({}, minimumOnly, restored.selection, initial);
assert.equal(minimumUrl.minPrice, '3000000');
assert.equal(minimumUrl.maxPrice, undefined);
assert.deepEqual(readProductUrl(minimumUrl, initial).input.search.pricesRange, minimumOnly.search.pricesRange);

const explicitCap = setProductPriceBound(initial, 'end', '2000000');
assert.deepEqual(explicitCap.search.pricesRange, { start: 0, end: 2000000 });
assert.equal(maximumPriceInput(explicitCap), 2000000);
const capUrl = productUrlQuery({}, explicitCap, restored.selection, initial);
assert.equal(capUrl.maxPrice, '2000000');
assert.deepEqual(readProductUrl(capUrl, initial).input.search.pricesRange, explicitCap.search.pricesRange);
assert.deepEqual(
	readProductUrl({ input: JSON.stringify(explicitCap) }, initial).input.search.pricesRange,
	explicitCap.search.pricesRange,
);

const preserved = {
	...explicitCap,
	page: 4,
	sort: 'productPrice',
	direction: 'ASC',
	search: {
		...explicitCap.search,
		text: 'gaming',
		memberId: 'shop-id',
		typeList: ['MONITOR'],
	},
};
const cleared = setProductPriceBound(preserved, 'end', '');
assert.equal(cleared.search.pricesRange, undefined);
assert.equal(cleared.page, 1);
assert.deepEqual(cleared.search, { text: 'gaming', memberId: 'shop-id', typeList: ['MONITOR'] });
assert.equal(cleared.sort, 'productPrice');
assert.equal(setProductPriceBound(minimumOnly, 'start', '').search.pricesRange, undefined);
assert.equal(setProductPriceBound(explicitCap, 'end', '1.5'), explicitCap);
assert.equal(setProductPriceBound(explicitCap, 'end', '-1'), explicitCap);
assert.equal(setProductPriceBound(explicitCap, 'end', String(MAX_PRODUCT_FILTER_PRICE + 1)), explicitCap);
assert.equal(setProductPriceBound(explicitCap, 'start', '3000000'), explicitCap);
console.log(
	'PASS uncapped catalog defaults, KRW prices above two million, minimum-only GraphQL Int filters, explicit/legacy URL ranges, clearing bounds and preserved filters.',
);
