import type { AppProps } from 'next/app';
import { ThemeProvider, ThemeOptions, createTheme } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import React, { useEffect, useMemo } from 'react';
import { light, dark } from '../scss/MaterialTheme';
import { ApolloProvider, useReactiveVar } from '@apollo/client';
import { useApollo } from '../apollo/client';
import { appWithTranslation } from 'next-i18next';
import { themeVar, userVar } from '../apollo/store';
import { getJwtToken, updateUserInfo } from '../libs/auth';
import { basketStorageKey, restoreCart } from '../libs/cart';
import Session from '../libs/components/Session';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { changeLanguage, intlLocale, isLanguage, persistLanguage } from '../libs/i18n';
import i18nConfig from '../next-i18next.config';
import en from '../public/locales/en/common.json';
import kr from '../public/locales/kr/common.json';
import ru from '../public/locales/ru/common.json';
import { enUS as muiEn, koKR as muiKr, ruRU as muiRu } from '@mui/material/locale';
import { refreshLocalizedAlerts } from '../libs/sweetAlert';
import '../scss/app.scss';
import '../scss/pc/main.scss';
import '../scss/mobile/main.scss';
import '../scss/theme.scss';

const App = ({ Component, pageProps }: AppProps) => {
	const router = useRouter();
	const { t, i18n } = useTranslation('common');
	const mode = useReactiveVar(themeVar);
	const theme = useMemo(
		() =>
			createTheme(
				(mode === 'dark' ? dark : light) as ThemeOptions,
				router.locale === 'kr' ? muiKr : router.locale === 'ru' ? muiRu : muiEn,
			),
		[mode, router.locale],
	);
	const client = useApollo(pageProps.initialApolloState);
	const languageRestored = React.useRef(false);

	useEffect(() => {
		if (!router.isReady) return;
		const language = isLanguage(router.locale) ? router.locale : 'en';
		if (!languageRestored.current) {
			languageRestored.current = true;
			// Explicit localized links take precedence over an earlier saved choice.
			const explicit = /^\/(en|kr|ru)(\/|$)/.test(window.location.pathname);
			let saved: unknown;
			try {
				saved = localStorage.getItem('locale');
			} catch {}
			if (!explicit && isLanguage(saved) && saved !== language) {
				void changeLanguage(router, saved);
				return;
			}
		}
		persistLanguage(language);
		document.documentElement.lang = intlLocale(language);
		if (i18n.language !== language) void i18n.changeLanguage(language);
		refreshLocalizedAlerts();
	}, [router.isReady, router.locale, i18n]);

	useEffect(() => {
		const localizeValidation = (event: Event) => {
			const input = event.target;
			if (
				!(
					input instanceof HTMLInputElement ||
					input instanceof HTMLTextAreaElement ||
					input instanceof HTMLSelectElement
				)
			)
				return;
			input.setCustomValidity('');
			if (!input.validity.valid) {
				input.dataset.localizedValidation = 'true';
				input.setCustomValidity(
					t(
						input.validity.valueMissing
							? 'Required field'
							: input instanceof HTMLInputElement && input.type === 'email' && input.validity.typeMismatch
							? 'Enter a valid email address.'
							: 'Enter a valid value',
					),
				);
			}
		};
		const clearValidation = (event: Event) => {
			const input = event.target as HTMLInputElement;
			if (input?.dataset?.localizedValidation) {
				input.setCustomValidity('');
				delete input.dataset.localizedValidation;
			}
		};
		document
			.querySelectorAll('[data-localized-validation]')
			.forEach((input) => localizeValidation({ target: input } as unknown as Event));
		document.addEventListener('invalid', localizeValidation, true);
		document.addEventListener('input', clearValidation, true);
		return () => {
			document.removeEventListener('invalid', localizeValidation, true);
			document.removeEventListener('input', clearValidation, true);
		};
	}, [t]);

	/** LIFECYCLES **/
	useEffect(() => {
		const jwt = getJwtToken();
		if (jwt) updateUserInfo(jwt);
		restoreCart();

		const storageHandler = (event: StorageEvent) => {
			if (event.key === null || ['accessToken', 'login', 'logout'].includes(event.key)) {
				window.removeEventListener('storage', storageHandler);
				window.location.reload();
			} else if (event.key === basketStorageKey) {
				restoreCart(userVar()._id);
			} else if (event.key === 'gamenix365.theme') {
				const nextMode = event.newValue === 'dark' ? 'dark' : 'light';
				themeVar(nextMode);
				document.documentElement.dataset.theme = nextMode;
			}
		};
		window.addEventListener('storage', storageHandler);
		return () => window.removeEventListener('storage', storageHandler);
	}, []);

	useEffect(() => {
		let savedMode: 'light' | 'dark' = 'light';
		try {
			if (localStorage.getItem('gamenix365.theme') === 'dark') savedMode = 'dark';
		} catch {}
		themeVar(savedMode);
		document.documentElement.dataset.theme = savedMode;
	}, []);

	return (
		<ApolloProvider client={client}>
			<ThemeProvider theme={theme}>
				<CssBaseline />
				<Head>
					<meta
						name="viewport"
						content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"
					/>
				</Head>
				<Session />
				<Component {...pageProps} />
			</ThemeProvider>
		</ApolloProvider>
	);
};

// Include resources for every route, including admin and Next's error pages,
// which do not all export serverSideTranslations.
export default appWithTranslation(App, {
	...i18nConfig,
	resources: {
		en: { common: en },
		kr: { common: kr },
		ru: { common: ru },
	},
});
