import { ProductsInquiry } from './types/product/product';

// PricesRange currently requires both GraphQL Int endpoints. Use its protocol
// maximum for a minimum-only filter; omit the range when no bound is selected.
export const MAX_PRODUCT_FILTER_PRICE = 2 ** 31 - 1;

export function productPriceRange(start = 0, end = MAX_PRODUCT_FILTER_PRICE) {
	return start === 0 && end === MAX_PRODUCT_FILTER_PRICE ? undefined : { start, end };
}

export function maximumPriceInput(input: ProductsInquiry) {
	const end = input.search.pricesRange?.end;
	return end === undefined || end === MAX_PRODUCT_FILTER_PRICE ? '' : end;
}

export function setProductPriceBound(input: ProductsInquiry, bound: 'start' | 'end', raw: string): ProductsInquiry {
	const value = raw.trim() === '' ? (bound === 'start' ? 0 : MAX_PRODUCT_FILTER_PRICE) : Number(raw);
	if (!Number.isInteger(value) || value < 0 || value > MAX_PRODUCT_FILTER_PRICE) return input;
	const range = { start: 0, end: MAX_PRODUCT_FILTER_PRICE, ...input.search.pricesRange, [bound]: value };
	if (range.start > range.end) return input;
	const { pricesRange: previousRange, ...search } = input.search;
	const pricesRange = productPriceRange(range.start, range.end);
	return { ...input, page: 1, search: { ...search, ...(pricesRange ? { pricesRange } : {}) } };
}
