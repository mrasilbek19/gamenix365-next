/** @type {import('next-i18next').UserConfig} */
module.exports = {
	i18n: {
		defaultLocale: 'en',
		locales: ['en', 'kr', 'ru'],
		localeDetection: false,
	},
	defaultNS: 'common',
	ns: ['common'],
	keySeparator: false,
	nsSeparator: false,
	interpolation: { escapeValue: false },
	reloadOnPrerender: process.env.NODE_ENV === 'development',
	trailingSlash: true,
};
