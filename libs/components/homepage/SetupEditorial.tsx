import { useTranslation } from 'next-i18next';
import React from 'react';
import { Stack, Box } from '@mui/material';
import Link from 'next/link';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

const SetupEditorial = () => {
	const { t } = useTranslation('common');
	return (
		<Stack className={'setup-editorial'}>
			<Stack className={'container'}>
				<Box component={'div'} className={'setup-image'}>
					<img
						src={'/img/homepage/setup.jpg'}
						alt={t('Gaming setup with a monitor and controllers in purple lighting')}
						loading={'lazy'}
					/>
					<Stack className={'setup-copy'}>
						<span className={'section-label'}>{t('BUILD YOUR SPACE')}</span>
						<h2>
							{t('LEVEL UP')} <br />
							{t('YOUR SETUP.')}{' '}
						</h2>
						<p>{t('Find the equipment that makes every session yours.')}</p>
						<Link href={'/product'}>
							{t('Explore Equipment')} <ArrowForwardIcon />
						</Link>
					</Stack>
				</Box>
			</Stack>
		</Stack>
	);
};

export default SetupEditorial;
