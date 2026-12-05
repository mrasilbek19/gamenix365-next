import { intlLocale } from './i18n';

export function formatKrw(amount: number, language?: string): string {
	if (!Number.isSafeInteger(amount) || amount < 0) return '—';
	return `₩${new Intl.NumberFormat(intlLocale(language), { maximumFractionDigits: 0 }).format(amount)}`;
}

/** Missing currency belongs to historical USD records; never infer KRW. */
export function formatMoney(amount: number, currency?: string, language?: string): string {
	if (currency === 'KRW') return formatKrw(amount, language);
	return new Intl.NumberFormat(intlLocale(language), {
		style: 'currency',
		currency: 'USD',
		currencyDisplay: 'code',
	}).format(amount);
}

export function formatProductPrice(
	product: { productPrice: number; currency?: string } | undefined | null,
	language: string,
	legacyLabel: string,
): string {
	return product?.currency === 'KRW' ? formatKrw(product.productPrice, language) : legacyLabel;
}
