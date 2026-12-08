import React, { useState } from 'react';
import Link from 'next/link';
import { NextPage } from 'next';
import { useRouter } from 'next/router';
import { useQuery, useReactiveVar } from '@apollo/client';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { userVar } from '../../apollo/store';
import { GET_ORDER_CENTER } from '../../apollo/user/order';
import { translateMessage } from '../../libs/i18n';
import { imageUrl } from '../../libs/uploads';
import { Order } from '../../libs/types/order/order';
import EmptyState from '../../libs/components/common/EmptyState';
import OrderCard from '../../libs/components/order/OrderCard';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';

export const getStaticProps = async ({ locale }: any) => ({
	props: { ...(await serverSideTranslations(locale, ['common'])) },
});

const Orders: NextPage = () => {
	const { locale } = useRouter();
	const user = useReactiveVar(userVar);
	const { t } = useTranslation('common');
	const [page, setPage] = useState(1);
	const { data, loading, error, refetch } = useQuery(GET_ORDER_CENTER, {
		variables: { input: { page, limit: 10 }, manage: false },
		skip: !user._id,
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true, queryDeduplication: false },
	});
	const orders: Order[] = data?.getOrderCenter?.list ?? [];

	if (!user._id)
		return (
			<div id="orders-page">
				<Alert severity="info">
					<Link href="/account/join?referrer=/orders">{t('Log in to view your orders.')}</Link>
				</Alert>
			</div>
		);

	return (
		<div id="orders-page">
			<div className="orders-layout order-list-layout">
				<Stack className="order-left" spacing={2.5}>
					<Typography component="h1" variant="h5">
						{t('All Orders')}
					</Typography>
					{loading && <Typography role="status">{t('Loading orders...')}</Typography>}
					{error && <Alert severity="error">{translateMessage(error.message)}</Alert>}
					{!loading && !error && !orders.length && (
						<EmptyState title={t('No orders here yet.')} actionLabel={t('Browse products')} href="/product" />
					)}
					{!loading &&
						!error &&
						orders.map((order) => <OrderCard key={order._id} order={order} locale={locale} refresh={refetch} />)}
					<div className="order-pagination">
						<Button disabled={page === 1 || loading} onClick={() => setPage(page - 1)}>
							{t('Previous')}
						</Button>
						<Typography>
							{t('Page')} {page}
						</Typography>
						<Button
							disabled={loading || page * 10 >= (data?.getOrderCenter?.total ?? 0)}
							onClick={() => setPage(page + 1)}
						>
							{t('Next')}
						</Button>
					</div>
				</Stack>
				<aside className="order-account">
					<img src={imageUrl(user.memberImage)} alt={user.memberNick} />
					<Typography variant="h6">{user.memberNick}</Typography>
					<Typography className="member-role">{t('enum.MemberType.' + user.memberType)}</Typography>
					<div className="account-details">
						<Typography>{user.memberAddress || t('No address added')}</Typography>
						<Typography>
							{t('My points:')} <strong>{user.memberPoints ?? 0}</strong>
						</Typography>
					</div>
					<Link href="/mypage">{t('My profile')}</Link>
				</aside>
			</div>
		</div>
	);
};

export default withLayoutBasic(Orders);
