import React, { useState } from 'react';
import Link from 'next/link';
import { NextPage } from 'next';
import { useRouter } from 'next/router';
import { useQuery, useReactiveVar } from '@apollo/client';
import { Alert, Avatar, Button, Stack, Typography } from '@mui/material';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { userVar } from '../../apollo/store';
import { GET_ORDER_CENTER } from '../../apollo/user/order';
import { formatMoney } from '../../libs/money';
import { translateMessage } from '../../libs/i18n';
import { formatDate } from '../../libs/date';
import { imageUrl } from '../../libs/uploads';
import {
	FulfillmentStatus,
	fulfillmentLabels,
	orderLabels,
	paymentLabels,
	OrderStatus,
} from '../../libs/enums/order.enum';
import { Order } from '../../libs/types/order/order';
import EmptyState from '../../libs/components/common/EmptyState';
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
			<div className="orders-layout order-list-layout">
				<Stack className="order-left" spacing={2}>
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
						orders.map((order) => {
							const items = order.orderItems ?? [];
							const itemCount = items.reduce((count, item) => count + item.itemQuantity, 0);
							const orderStatus = order.lifecycleStatus ?? order.orderStatus;
							const fulfillment = order.fulfillmentStatus;
							const status =
								orderStatus !== OrderStatus.CANCELLED && fulfillment && fulfillment !== FulfillmentStatus.UNFULFILLED
									? fulfillmentLabels[fulfillment]
									: orderLabels[orderStatus];
							const payment = order.paymentStatus
								? paymentLabels[order.paymentStatus]
								: order.orderTotal === 0
								? 'No payment required'
								: 'Payment status unavailable';
							const href = `/orders/${order._id}`;
							const canReview =
								(fulfillment === FulfillmentStatus.DELIVERED || fulfillment === FulfillmentStatus.PICKED_UP) &&
								items.some((item) =>
									order.productData?.some(
										(product) => product._id === item.productId && product.productStatus === 'PROCESS',
									),
								);

							return (
								<article className="order-card order-ticket" key={order._id} aria-labelledby={`order-${order._id}`}>
									<div className="ticket-products">
										{items.slice(0, 3).map((item) => {
											const product = order.productData?.find((entry) => entry._id === item.productId);
											const image = item.itemImage ?? product?.productImages?.[0];
											const name = item.itemName ?? product?.productName ?? t('Product');

											return (
												<Avatar
													key={item._id}
													variant="rounded"
													src={image ? imageUrl(image) : undefined}
													alt={name}
													title={name}
													imgProps={{ loading: 'lazy' }}
												>
													<Inventory2OutlinedIcon fontSize="small" />
												</Avatar>
											);
										})}
										{items.length > 3 && (
											<span className="ticket-more">
												<span aria-hidden="true">+{items.length - 3}</span>
												<span className="ticket-more-label">
													{t('More products: {{count}}', { count: items.length - 3 })}
												</span>
											</span>
										)}
									</div>
									<div className="ticket-summary">
										<Typography component="h2" id={`order-${order._id}`} className="ticket-number">
											<Link href={href}>{order.orderNumber ?? order._id}</Link>
										</Typography>
										<Typography className="ticket-meta">
											<time dateTime={order.createdAt}>{formatDate(order.createdAt, locale)}</time>
											<span>{t('Items: {{count}}', { count: itemCount })}</span>
										</Typography>
										<Typography className="ticket-shop">{order.shopName || t('Shop unavailable.')}</Typography>
										<div className="ticket-status">
											<Typography component="span" className="ticket-badge">
												{t(status)}
											</Typography>
											<Typography component="span" className="ticket-payment">
												{t(payment)}
											</Typography>
										</div>
									</div>
									<div className="ticket-controls">
										<Typography className="ticket-total">
											<span>{t('Total')}</span>
											<strong>{formatMoney(order.orderTotal, order.currency, i18n.language)}</strong>
										</Typography>
										<Button
											className="track-order-button"
											component={Link}
											href={`${href}#tracking`}
											variant="contained"
											disableElevation
											startIcon={<LocalShippingOutlinedIcon />}
										>
											{t('Track Order')}
										</Button>
										<div className="ticket-links">
											<Link href={href}>{t('View Order')}</Link>
											{order.shopPhone && <a href={`tel:${order.shopPhone}`}>{t('Contact Shop')}</a>}
											{canReview && <Link href={`${href}#order-products`}>{t('Write Review')}</Link>}
										</div>
										{(order.canPay ||
											order.canConfirmOrder ||
											order.canConfirmReceipt ||
											order.canCancel ||
											order.refundPending) && <OrderActions order={order} refresh={refetch} />}
									</div>
								</article>
							);
						})}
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
