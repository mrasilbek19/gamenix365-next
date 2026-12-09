import { ProductsInquiry } from './types/product/product';
import { parseNumericInput } from './numericInput';

export const MAX_PRODUCT_FILTER_PRICE = 2 ** 31 - 1;

export function productPriceRange(start?: number, end?: number) {
	return start === undefined && end === undefined ? undefined : { start, end };
}

export function setProductPriceBound(input: ProductsInquiry, bound: 'start' | 'end', raw: string): ProductsInquiry {
	const value = raw === '' ? undefined : parseNumericInput(raw);
	if (value !== undefined && (!Number.isInteger(value) || value < 0 || value > MAX_PRODUCT_FILTER_PRICE)) return input;
	if (input.search.pricesRange?.[bound] === value) return input;
	const { pricesRange: previousRange, ...search } = input.search;
	const range = { ...previousRange, [bound]: value };
	const { start, end } = range;
	if (start !== undefined && end !== undefined && start > end) return input;
	const pricesRange = productPriceRange(start, end);
	return { ...input, page: 1, search: { ...search, ...(pricesRange ? { pricesRange } : {}) } };
}

export function productQueryInput(input: ProductsInquiry) {
	const { pricesRange, ...search } = input.search;
	if (!pricesRange || (pricesRange.start === undefined && pricesRange.end === undefined)) return { ...input, search };
	// The API requires both GraphQL Int endpoints when a price range is present.
	return {
		...input,
		search: {
			...search,
			pricesRange: { start: pricesRange.start ?? 0, end: pricesRange.end ?? MAX_PRODUCT_FILTER_PRICE },
		},
	};
}
