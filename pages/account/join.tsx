import React from 'react';
import { NextPage } from 'next';
import { useRouter } from 'next/router';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import Head from 'next/head';
import { useTranslation } from 'next-i18next';
import { userVar } from '../../apollo/store';
import AuthForm from '../../libs/components/account/AuthForm';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const Join: NextPage = () => {
	const router = useRouter();
	const { t } = useTranslation('common');
	return (
		<main className="auth-page">
			<Head>
				<title>{t('Sign in to Gamenix365')}</title>
			</Head>
			<AuthForm
				onComplete={async () => {
					const { memberType, memberAuthType, memberPhone, memberStatus } = userVar();
					const referrer = router.query.referrer;
					if (memberType === 'SHOP' && memberStatus === 'PENDING') {
						await router.replace('/mypage?category=myProfile');
						return;
					}
					if (typeof referrer === 'string' && /^\/(?![/\\])/.test(referrer)) {
						const destination = new URL(referrer, window.location.origin);
						if (destination.origin === window.location.origin && destination.pathname !== '/account/join') {
							await router.replace(destination.pathname + destination.search + destination.hash);
							return;
						}
					}
					await router.replace(
						memberType === 'ADMIN'
							? '/_admin/users'
							: memberType === 'SHOP' || (memberAuthType === 'GOOGLE' && !memberPhone)
							? '/mypage'
							: '/',
					);
				}}
			/>
		</main>
	);
};

export default withLayoutBasic(Join);
