import { Html, Head, Main, NextScript, DocumentProps } from 'next/document';
import { intlLocale } from '../libs/i18n';

const descriptions = {
	'en-US':
		'Shop gaming gear from independent shops in South Korea and discover gaming events and the Gamenix365 community.',
	'ko-KR': 'Gamenix365에서 국내 독립 매장의 게이밍 장비를 구매하고 게임 이벤트와 커뮤니티를 만나보세요.',
	'ru-RU':
		'Покупайте игровое оборудование у независимых магазинов в Южной Корее и узнавайте о событиях сообщества Gamenix365.',
};

export default function Document({ locale }: DocumentProps) {
	const language = intlLocale(locale);

	return (
		<Html lang={language}>
			<Head>
				<script
					dangerouslySetInnerHTML={{
						__html:
							"try{document.documentElement.dataset.theme=localStorage.getItem('gamenix365.theme')==='dark'?'dark':'light'}catch(e){}",
					}}
				/>
				<meta name="robots" content="index,follow" />
				<link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="/favicon.ico" />
				<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
				<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
				<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
				<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg" />
				<link rel="apple-touch-icon" type="image/png" sizes="180x180" href="/apple-touch-icon.png" />
				<meta name="description" content={descriptions[language]} />
			</Head>
			<body>
				<Main />
				<NextScript />
			</body>
		</Html>
	);
}
