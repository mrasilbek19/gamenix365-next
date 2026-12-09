const { PHASE_PRODUCTION_BUILD } = require('next/constants');
const { i18n } = require('./next-i18next.config');

const endpoints = {
	REACT_APP_API_URL: process.env.REACT_APP_API_URL,
	REACT_APP_API_GRAPHQL_URL: process.env.REACT_APP_API_GRAPHQL_URL,
	REACT_APP_API_WS: process.env.REACT_APP_API_WS,
};

function validateEndpoints() {
	const allowHttp = process.env.GAMENIX_ALLOW_HTTP_ENDPOINTS === 'true';
	for (const [key, value] of Object.entries(endpoints)) {
		let url;
		try {
			url = new URL(value);
		} catch {
			throw new Error(`${key} must be an absolute browser-accessible URL before building the storefront.`);
		}
		if (key === 'REACT_APP_API_GRAPHQL_URL' && (url.pathname !== '/graphql' || url.search || url.hash)) {
			throw new Error('REACT_APP_API_GRAPHQL_URL must end in /graphql for the refresh cookie.');
		}
		const websocket = key === 'REACT_APP_API_WS';
		const secure = websocket ? 'wss:' : 'https:';
		const insecure = websocket ? 'ws:' : 'http:';
		const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
		if (url.username || url.password || (url.protocol !== secure && url.protocol !== insecure)) {
			throw new Error(`${key} must use ${secure} or ${insecure} without embedded credentials.`);
		}
		if (url.protocol === insecure && !local && !allowHttp) {
			throw new Error(
				`${key} must use ${secure}. Set GAMENIX_ALLOW_HTTP_ENDPOINTS=true for temporary HTTP/WS testing.`,
			);
		}
	}
}

const nextConfig = {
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
	env: endpoints,
	i18n,
};

module.exports = (phase) => {
	if (phase === PHASE_PRODUCTION_BUILD) validateEndpoints();
	return nextConfig;
};
