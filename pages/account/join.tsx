import React from 'react';
import { NextPage } from 'next';
import { useRouter } from 'next/router';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import AuthForm from '../../libs/components/account/AuthForm';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const Join: NextPage = () => {
	const router = useRouter();
	return (
		<div className={'auth-page'}>
			<AuthForm
				onComplete={async () => {
					const referrer = router.query.referrer;
					await router.push(
						typeof referrer === 'string' && referrer.startsWith('/') && !referrer.startsWith('//') ? referrer : '/',
					);
				}}
			/>
		</div>
	);
};

export default withLayoutBasic(Join);
