type DateValue = Date | string | null | undefined;

const dateLocale = (locale = 'en') => ({ en: 'en-US', kr: 'ko-KR', ko: 'ko-KR', ru: 'ru-RU' }[locale] ?? 'en-US');

export function formatDate(
	value: DateValue,
	locale?: string,
	options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' },
): string {
	if (!value) return '';
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return '';
	return new Intl.DateTimeFormat(dateLocale(locale), options).format(date);
}

export function formatDateTime(value: DateValue, locale?: string): string {
	return formatDate(value, locale, {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: '2-digit',
	});
}

export function formatRelativeDate(value: DateValue, locale?: string, now = Date.now()): string {
	if (!value) return '';
	const difference = new Date(value).getTime() - now;
	if (Number.isNaN(difference)) return '';
	const seconds = difference / 1000;
	const units: [Intl.RelativeTimeFormatUnit, number][] = [
		['year', 31536000],
		['month', 2592000],
		['day', 86400],
		['hour', 3600],
		['minute', 60],
		['second', 1],
	];
	const [unit, size] = units.find(([, size]) => Math.abs(seconds) >= size) ?? units[units.length - 1];
	return new Intl.RelativeTimeFormat(dateLocale(locale), { numeric: 'auto' }).format(Math.round(seconds / size), unit);
}
