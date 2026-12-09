import React from 'react';
import { useRouter } from 'next/router';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import Head from 'next/head';
import Top from '../Top';
import Footer from '../Footer';
import ShoppingAssistant from '../ShoppingAssistant';
import { Stack } from '@mui/material';
import { useTranslation } from 'next-i18next';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

const withLayoutBasic = (Component: any) => {
	return (props: any) => {
		const router = useRouter();
		const { t } = useTranslation('common');
		const device = useDeviceDetect();
		const authPage = router.pathname === '/account/join';
		let title = '';
		let desc = '';

		switch (router.pathname) {
			case '/product':
				title = 'Gaming equipment';
				desc = 'We are glad to see you again!';
				break;
			case '/shop':
				title = 'Shops';
				desc = 'Browse gaming shops';
				break;
			case '/shop/detail':
				title = 'Shop Profile';
				desc = 'Explore this shop and its products';
				break;
			case '/orders':
				title = 'My Orders';
				desc = 'Review and manage your orders';
				break;
			case '/orders/[orderId]':
				title = 'Order details';
				break;
			case '/orders/process':
				title = 'Order Processing';
				desc = 'Review your products and choose delivery or pickup';
				break;
			case '/mypage':
				title = 'My account';
				desc = 'Your gaming community';
				break;
			case '/community':
				title = 'Community';
				desc = 'Stories, setups and conversations';
				break;
			case '/community/detail':
				title = 'Community Detail';
				desc = 'Connect with the gaming community';
				break;
			case '/cs':
				title = 'Support';
				desc = 'We are glad to see you again!';
				break;
			case '/member':
				title = 'Member Page';
				desc = 'Connect with the gaming community';
				break;
			case '/about':
				title = 'About Gamenix365';
				desc = 'Equipment, independent shops and a shared passion for gaming';
				break;
			case '/events':
			case '/events/detail':
			case '/events/manage':
			case '/events/registrations':
				title = 'Gaming events';
				desc = 'Tournaments, giveaways and your gaming community';
				break;
			default:
				break;
		}

		return (
			<>
				<Head>
					<title>Gamenix365</title>
					<meta name={'title'} content={`Gamenix365`} />
				</Head>
				<Stack
					id={device === 'mobile' ? 'mobile-wrap' : 'pc-wrap'}
					className={`public-layout basic-layout${authPage ? ' auth-layout' : ''}`}
				>
					<Stack id={'top'}>
						<Top />
					</Stack>

					{!authPage && (
						<Stack className="header-basic">
							<Stack className={'container'}>
								<strong>{t(title)}</strong>
								<span>{t(desc)}</span>
							</Stack>
						</Stack>
					)}

					<Stack id={'main'}>
						<Component {...props} />
					</Stack>

					{!authPage && (
						<>
							<ShoppingAssistant />
							<Stack id={'footer'}>
								<Footer />
							</Stack>
						</>
					)}
				</Stack>
			</>
		);
	};
};

export default withLayoutBasic;
