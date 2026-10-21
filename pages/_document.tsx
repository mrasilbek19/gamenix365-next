import { Html, Head, Main, NextScript, DocumentProps } from 'next/document';
import { intlLocale } from '../libs/i18n';

export default function Document({ locale }: DocumentProps) {
	return (
		<Html lang={intlLocale(locale)}>
			<Head>
				<script
					dangerouslySetInnerHTML={{
						__html:
							"try{document.documentElement.dataset.theme=localStorage.getItem('gamenix365.theme')==='dark'?'dark':'light'}catch(e){}",
					}}
				/>
				<meta name="robots" content="index,follow" />
				<link rel="icon" type="image/png" href="/img/logo/favicon.svg" />

				{/* SEO */}
				<meta name="keyword" content={'nestar, nestar.uz, devex mern, mern nestjs fullstack'} />
				<meta
					name={'description'}
					content={
						'Buy and sell products anywhere anytime in South Korea. Best Products at Best prices on nestar.uz | ' +
						'Покупайте и продавайте недвижимость в любой точке Южной Кореи в любое время. Лучшая недвижимость по лучшим ценам на nestar.uz | ' +
						'대한민국 언제 어디서나 부동산을 사고팔 수 있습니다. Nestar.uz에서 최적의 가격으로 최고의 부동산을 만나보세요'
					}
				/>
			</Head>
			<body>
				<Main />
				<NextScript />
			</body>
		</Html>
	);
}
