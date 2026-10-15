import React from 'react';
import { useTranslation } from 'next-i18next';
import Inquiry from '../../libs/components/cs/Inquiry';
import { NextPage } from 'next';
import { useRouter } from 'next/router';
import { Box, Stack, Tabs, Tab } from '@mui/material';
import useDeviceDetect from '../../libs/hooks/useDeviceDetect';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import Notice from '../../libs/components/cs/Notice';
import Faq from '../../libs/components/cs/Faq';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const CS: NextPage = () => {
	const device = useDeviceDetect();
	const router = useRouter();
	const { t } = useTranslation('common');

	/** HANDLERS **/
	const changeTabHandler = (tab: string) => {
		router.push(
			{
				pathname: '/cs',
				query: { tab: tab },
			},
			undefined,
			{ scroll: false },
		);
	};
	const tab = ['notice', 'faq', 'contact'].includes(String(router.query.tab)) ? String(router.query.tab) : 'notice';

	return (
		<Stack className={'cs-page'}>
			<Stack className={'container'}>
				<Box component={'div'} className={'cs-main-info'}>
					<Box component={'div'} className={'info'}>
						<span>{t('Help and Support')}</span>
						<p>{t('Help with gaming equipment, orders, accounts and events.')}</p>
					</Box>
					<Tabs
						className="support-tabs"
						value={tab}
						onChange={(_, value) => changeTabHandler(value)}
						aria-label={t('Support sections')}
						variant="scrollable"
						scrollButtons="auto"
					>
						<Tab value="notice" label={t('Announcements')} id="support-tab-notice" aria-controls="support-panel" />
						<Tab value="faq" label={t('FAQ')} id="support-tab-faq" aria-controls="support-panel" />
						<Tab
							value="contact"
							label={t('Contact and account help')}
							id="support-tab-contact"
							aria-controls="support-panel"
						/>
					</Tabs>
				</Box>

				<Box
					component={'div'}
					className={'cs-content'}
					role="tabpanel"
					id="support-panel"
					aria-labelledby={`support-tab-${tab}`}
				>
					{tab === 'notice' && <Notice />}

					{tab === 'faq' && <Faq />}
					{tab === 'contact' && <Inquiry />}
				</Box>
			</Stack>
		</Stack>
	);
};

export default withLayoutBasic(CS);
