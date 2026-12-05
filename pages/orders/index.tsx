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
import { formatMoney } from '../../libs/money';
import { translateMessage } from '../../libs/i18n';
import { formatDate } from '../../libs/date';
import { imageUrl } from '../../libs/uploads';
import { fulfillmentLabels, orderLabels, paymentLabels, OrderStatus } from '../../libs/enums/order.enum';
import { Order } from '../../libs/types/order/order';
import EmptyState from '../../libs/components/common/EmptyState';
import OrderItems from '../../libs/components/order/OrderItems';
import OrderActions from '../../libs/components/order/OrderActions';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';

export const getStaticProps = async ({ locale }: any) => ({
	props: { ...(await serverSideTranslations(locale, ['common'])) },
});

const tabs = [
	{ label: 'All Orders', filter: {} },
	{ label: 'Awaiting Payment', filter: { view: 'awaitingPayment' } },
	{ label: 'Preparing', filter: { view: 'preparing' } },
	{ label: 'Shipped', filter: { view: 'shipping' } },
	{ label: 'Delivered', filter: { view: 'delivered' } },
	{ label: 'Cancelled', filter: { orderStatus: OrderStatus.CANCELLED } },
];

const Orders: NextPage = () => {
	const { locale } = useRouter();
	const user = useReactiveVar(userVar);
	const { t, i18n } = useTranslation('common');
	const [page, setPage] = useState(1);
	const [tab, setTab] = useState(0);
	const { data, loading, error, refetch } = useQuery(GET_ORDER_CENTER, {
		variables: { input: { page, limit: 10, ...tabs[tab].filter }, manage: false },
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
			<Stack className="orders-heading">
				<Typography className="eyebrow">{t('YOUR GAMENIX ACCOUNT')}</Typography>
				<Typography variant="h4">{t('My Orders')}</Typography>
				<Typography>{t('Review and manage your gaming equipment orders.')}</Typography>
			</Stack>
			<div className="orders-layout">
				<Stack className="order-left" spacing={3}>
					<div className="order-tabs" aria-label={t('Order status')}>
						{tabs.map(({ label }, index) => (
							<button
								key={label}
								aria-pressed={tab === index}
								className={tab === index ? 'active' : ''}
								onClick={() => {
									setTab(index);
									setPage(1);
								}}
							>
								{t(label)}
							</button>
						))}
					</div>
					{loading && <Typography role="status">{t('Loading orders...')}</Typography>}
					{error && <Alert severity="error">{translateMessage(error.message)}</Alert>}
					{!loading && !error && !orders.length && (
						<EmptyState
							title={t('No orders here yet.')}
							description={t('Orders with this status will appear here.')}
							actionLabel={t('Browse products')}
							href="/product"
						/>
					)}
					{!loading &&
						!error &&
						orders.map((order) => (
							<article className="order-card" key={order._id}>
								<div className="order-summary">
									<div>
										<Typography className="eyebrow">{order.orderNumber}</Typography>
										<Typography variant="body2">
											{formatDate(order.createdAt, locale)}
											{order.shopName && ` · ${order.shopName}`}
										</Typography>
									</div>
									<Stack alignItems="flex-end">
										<Typography className="order-status">
											{t(orderLabels[order.lifecycleStatus ?? order.orderStatus])}
										</Typography>
										<Typography variant="body2">
											{t(
												order.paymentStatus
													? paymentLabels[order.paymentStatus]
													: order.orderTotal === 0
													? 'No payment required'
													: 'Payment status unavailable',
											)}
										</Typography>
										<Typography variant="body2">
											{t(
												order.fulfillmentStatus
													? fulfillmentLabels[order.fulfillmentStatus]
													: 'Fulfillment status unavailable',
											)}
										</Typography>
									</Stack>
								</div>
								<OrderItems
									order={order}
									reviews={order.fulfillmentStatus === 'DELIVERED' || order.fulfillmentStatus === 'PICKED_UP'}
								/>
								<div className="order-totals">
									<div className="order-total">
										<span>{t('Total')}</span>
										<strong>{formatMoney(order.orderTotal, order.currency, i18n.language)}</strong>
									</div>
								</div>
								<div className="order-actions">
									<Button component={Link} href={`/orders/${order._id}`}>
										{t('View Order')}
									</Button>
									<Button component={Link} href={`/orders/${order._id}#tracking`}>
										{t('Track Order')}
									</Button>
									{order.shopPhone && <Button href={`tel:${order.shopPhone}`}>{t('Contact Shop')}</Button>}
								</div>
								<OrderActions order={order} refresh={refetch} />
							</article>
						))}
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
