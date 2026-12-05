import { i18n } from 'next-i18next';
import type { NextRouter } from 'next/router';

export const languages = ['en', 'kr', 'ru'] as const;
export type Language = typeof languages[number];
export const isLanguage = (value: unknown): value is Language => languages.includes(value as Language);
export const intlLocale = (language?: string) => (language === 'kr' ? 'ko-KR' : language === 'ru' ? 'ru-RU' : 'en-US');

export function persistLanguage(language: Language) {
	try {
		localStorage.setItem('locale', language);
	} catch {}
	document.cookie = `NEXT_LOCALE=${language};path=/;max-age=31536000;samesite=lax`;
}

export async function changeLanguage(router: NextRouter, language: Language) {
	// Next's locale navigation preserves the current path, query and hash.
	const changed = await router.push(router.asPath, router.asPath, { locale: language, scroll: false });
	if (changed) persistLanguage(language);
}

/** Imperative alerts use the same instance as appWithTranslation. */
export function translateMessage(message: unknown): string {
	if (!message) return '';
	const key = typeof message === 'string' ? message : 'Something went wrong!';
	return i18n?.t(key, { defaultValue: i18n.t('Something went wrong!') }) ?? key;
}
