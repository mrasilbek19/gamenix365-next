import { useTranslation } from 'next-i18next';
import React from 'react';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import Head from 'next/head';
import Top from '../Top';
import Footer from '../Footer';
import { Stack } from '@mui/material';
import Link from 'next/link';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import HeaderFilter from '../homepage/HeaderFilter';
import ShoppingAssistant from '../ShoppingAssistant';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

const withLayoutMain = (Component: any) => {
	return (props: any) => {
		const { t } = useTranslation('common');
		const device = useDeviceDetect();

		return (
			<>
				<Head>
					<title>{t('Gamenix365 | Gaming Equipment & Community')}</title>
					<meta name={'title'} content={`Gamenix365`} />
				</Head>
				<Stack id={device === 'mobile' ? 'mobile-wrap' : 'pc-wrap'} className={'public-layout home-layout'}>
					<Stack id={'top'}>
						<Top />
					</Stack>

					{device === 'mobile' ? (
						<section className="mobile-home-promos" aria-label={t('Explore Products')}>
							<Link href="/product" className="mobile-promo">
								<img src="/img/homepage/setup.jpg" alt="" fetchPriority="high" />
								<span>
									{t('Explore Products')} <ArrowForwardIcon />
								</span>
							</Link>
							<Link href="/shop" className="mobile-promo">
								<img src="/img/homepage/components.jpg" alt="" loading="lazy" />
								<span>
									{t('Browse gaming shops')} <ArrowForwardIcon />
								</span>
							</Link>
							<Link href="/events" className="mobile-promo">
								<img src="/img/homepage/keyboard.jpg" alt="" loading="lazy" />
								<span>
									{t('Gaming events')} <ArrowForwardIcon />
								</span>
							</Link>
						</section>
					) : (
						<Stack className={'header-main'}>
							<Stack className={'hero-banner'}>
								<Stack className={'hero-content'}>
									<span className={'hero-label'}>{t('YOUR NEXT LEVEL STARTS HERE')}</span>
									<h1>
										{t('Level up your')}
										<br />
										<span>{t('gaming setup.')}</span>
									</h1>
									<p>{t('Discover gaming equipment from trusted shops.')}</p>
									<Link href={'/product'} className={'hero-button'}>
										{t('Explore Products')} <ArrowForwardIcon />
									</Link>
								</Stack>
								<img
									className={'hero-image'}
									srcSet="https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=800&q=80 800w, https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=1800&q=85 1800w"
									sizes="(max-width: 800px) 800px, 100vw"
									src="https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=1800&q=85"
									alt={t('Gaming setup with a monitor and controllers in purple lighting')}
								/>
							</Stack>
							<Stack className={'container'}>
								<HeaderFilter />
							</Stack>
						</Stack>
					)}

					<Stack id={'main'}>
						<Component {...props} />
					</Stack>

					<ShoppingAssistant />

					<Stack id={'footer'}>
						<Footer />
					</Stack>
				</Stack>
			</>
		);
	};
};

export default withLayoutMain;
