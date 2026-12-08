import { useTranslation } from 'next-i18next';
import FacebookOutlinedIcon from '@mui/icons-material/FacebookOutlined';
import InstagramIcon from '@mui/icons-material/Instagram';
import TelegramIcon from '@mui/icons-material/Telegram';
import TwitterIcon from '@mui/icons-material/Twitter';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Stack, Box } from '@mui/material';
import Link from 'next/link';
import moment from 'moment';
import { communityEnabled } from '../community';

const Footer = () => {
	const { t } = useTranslation('common');
	return (
		<>
			<Stack className={'footer-connect'}>
				<div className={'container'}>
					<p>
						{t('Your next setup starts here.')} <br />
						{t('Make every game your own.')}{' '}
					</p>
					<Link href={'/product'}>
						{t('Explore gaming equipment')} <ArrowForwardIcon />
					</Link>
					{communityEnabled && <span>{t('Equipment. Shops. Community.')}</span>}
				</div>
			</Stack>
			<Stack className={'footer-container'}>
				<Stack className={'main'}>
					<Box component={'div'} className={'footer-column'}>
						<strong>{t('Explore the store')}</strong>
						<Link href={'/product'}>{t('Gaming equipment')}</Link>
						<Link href={'/shop'}>{t('Independent shops')}</Link>
					</Box>
					<Box component={'div'} className={'footer-column'}>
						<strong>{t(communityEnabled ? 'Gaming community' : 'Events')}</strong>
						{communityEnabled && <Link href={'/community?articleCategory=FREE'}>{t('Community boards')}</Link>}
						<Link href={'/events'}>{t('Tournaments & giveaways')}</Link>
					</Box>
					<Box component={'div'} className={'footer-column'}>
						<strong>{t('Support')}</strong>
						<Link href={'/cs'}>{t('Customer support')}</Link>
						<Link href={'/about'}>{t('About Gamenix365')}</Link>
						<a href="tel:+821048672909">+82 10 4867 2909</a>
					</Box>
					<Box component={'div'} className={'footer-brand'}>
						<Link href={'/'} className={'brand-name'}>
							GAMENIX<span>365</span>
						</Link>
						<p>{t('Great equipment. Independent shops. One gaming community.')}</p>
						<p>{t('Find your next setup and connect with people who share your passion for gaming.')}</p>
						<div className={'media-box'}>
							<FacebookOutlinedIcon />
							<TelegramIcon />
							<InstagramIcon />
							<TwitterIcon />
						</div>
					</Box>
				</Stack>
				<Stack className={'second'}>
					<span>
						© {moment().year()} {t('Gamenix365. All rights reserved.')}
					</span>
					<span>{t('Built for your next level.')}</span>
				</Stack>
				<Link href={'/'} className={'footer-wordmark'} aria-label={t('Gamenix365 home')}>
					GAMENIX<span>365</span>
				</Link>
			</Stack>
		</>
	);
};

export default Footer;
