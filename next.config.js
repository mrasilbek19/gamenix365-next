const { i18n } = require('./next-i18next.config');

const apiUrl = process.env.REACT_APP_API_URL?.replace(/\/+$/, '');

/** @type {import('next').NextConfig} */
module.exports = {
	reactStrictMode: true,
	async headers() {
		return [
			{
				source: '/orders/process',
				headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
			},
		];
	},
	async redirects() {
		return [
			{ source: '/agent', destination: '/shop', permanent: false },
			{ source: '/agent/detail', destination: '/shop/detail', permanent: false },
		];
	},
	env: {
		REACT_APP_API_URL: apiUrl,
		REACT_APP_API_GRAPHQL_URL: process.env.REACT_APP_API_GRAPHQL_URL ?? (apiUrl && `${apiUrl}/graphql`),
		REACT_APP_API_WS: process.env.REACT_APP_API_WS ?? apiUrl?.replace(/^http/, 'ws'),
	},
	i18n,
};
