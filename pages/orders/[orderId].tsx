import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useReactiveVar, useQuery } from '@apollo/client';
import { Alert, Button, Stack, Typography } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { userVar } from '../../apollo/store';
import { GET_ORDER_DETAILS } from '../../apollo/user/order';
import { formatDateTime } from '../../libs/date';
import { formatMoney } from '../../libs/money';
import { translateMessage } from '../../libs/i18n';
import {
	FulfillmentStatus,
	fulfillmentLabels,
	orderEventLabels,
	orderLabels,
	OrderStatus,
	paymentLabels,
} from '../../libs/enums/order.enum';
import { Order } from '../../libs/types/order/order';
import OrderActions from '../../libs/components/order/OrderActions';
import OrderItems from '../../libs/components/order/OrderItems';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';

export const getStaticPaths = async () => ({ paths: [], fallback: 'blocking' });
export const getStaticProps = async ({ locale }: any) => ({
	props: { ...(await serverSideTranslations(locale, ['common'])) },
});

const stageIcons = {
	PLACED: ReceiptLongOutlinedIcon,
	PAYMENT_RECEIVED: CreditCardOutlinedIcon,
	PREPARING: SettingsOutlinedIcon,
	PACKED: Inventory2OutlinedIcon,
	SHIPPED: LocalShippingOutlinedIcon,
	OUT_FOR_DELIVERY: LocationOnOutlinedIcon,
	DELIVERED: HomeOutlinedIcon,
	READY_FOR_PICKUP: StorefrontOutlinedIcon,
	PICKED_UP: CheckCircleOutlineIcon,
};

export const OrderDetails = ({ admin = false }: { admin?: boolean }) => {
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const { t, i18n } = useTranslation('common');
	const orderId = typeof router.query.orderId === 'string' ? router.query.orderId : '';
	const requestedManagement = admin || router.query.manage === '1';
	const [fallback, setFallback] = useState(false);
	useEffect(() => setFallback(false), [user._id, orderId, requestedManagement]);
	const manage = requestedManagement && !fallback;
	const { data, loading, error, refetch } = useQuery(GET_ORDER_DETAILS, {
		variables: { orderId, manage },
		skip: !router.isReady || !user._id || !/^[a-f\d]{24}$/i.test(orderId),
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true, queryDeduplication: false },
	});
	useEffect(() => {
		if (error && manage && user.memberType === 'SHOP' && error.message === 'Order not found') setFallback(true);
	}, [error, manage, user.memberType]);
	const order: Order | undefined = data?.getOrderDetails;
	const showDetails = !!order && !loading && !error;
	useEffect(() => {
		if (!showDetails) return;
		const anchor = router.asPath.split('#')[1];
		if (anchor !== 'tracking' && anchor !== 'order-products') return;
		const section = document.getElementById(anchor);
		if (!section) return;
		const header = document.getElementById('top');
		if (header) section.style.scrollMarginTop = `${header.offsetHeight + 16}px`;
		section.focus({ preventScroll: true });
		section.scrollIntoView();
	}, [router.asPath, showDetails]);
	const back = manage ? (user.memberType === 'ADMIN' ? '/_admin/orders' : '/mypage?category=shopOrders') : '/orders';

	if (!user._id)
		return (
			<div id="orders-page">
				<Alert severity="info">
					<Link href={{ pathname: '/account/join', query: { referrer: router.asPath } }}>
						{t('Log in to view your orders.')}
					</Link>
				</Alert>
			</div>
		);

	if (!order || loading || error)
		return (
			<div id="orders-page">
				{loading || !router.isReady ? (
					<Typography role="status">{t('Loading orders...')}</Typography>
				) : (
					<Alert severity="warning">{translateMessage(error?.message) || t('Order not found')}</Alert>
				)}
				<Link href={back}>{t('Back to orders')}</Link>
				{error && manage && user.memberType === 'SHOP' && (
					<Button onClick={() => setFallback(true)}>{t('Open as customer')}</Button>
				)}
			</div>
		);

	const pickup = order.orderDeliveryType === 'PICKUP';
	const history = [...(order.history ?? [])].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
	const eventDates = new Map(history.map((event) => [event.type, event.at]));
	const recordedDates: Partial<Record<keyof typeof stageIcons, string>> = {
		PLACED: order.createdAt,
		PAYMENT_RECEIVED: order.paidAt,
		SHIPPED: order.shippedAt,
		DELIVERED: order.deliveredAt,
	};
	const stages = [
		'PLACED',
		...(order.orderTotal > 0 && (order.currency === 'KRW' || order.paidAt || eventDates.has('PAYMENT_RECEIVED'))
			? (['PAYMENT_RECEIVED'] as const)
			: []),
		'PREPARING',
		...(pickup
			? (['READY_FOR_PICKUP', 'PICKED_UP'] as const)
			: (['PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'] as const)),
	] as const;
	const progress = stages.map((stage) => {
		const at = eventDates.get(stage) ?? recordedDates[stage];
		return { stage, at, timestamp: formatDateTime(at, router.locale) };
	});
	const latestStage = stages.some((stage) => stage === order.fulfillmentStatus)
		? order.fulfillmentStatus
		: [...progress].reverse().find(({ timestamp }) => timestamp)?.stage ?? 'PLACED';
	const cancelled =
		(order.lifecycleStatus ?? order.orderStatus) === OrderStatus.CANCELLED ||
		order.fulfillmentStatus === FulfillmentStatus.CANCELLED;
	const ended = cancelled || order.fulfillmentStatus === FulfillmentStatus.DELIVERY_FAILED;
	const money = (amount: number) => formatMoney(amount, order.currency, i18n.language);
	const showReview = !manage && (order.fulfillmentStatus === 'DELIVERED' || order.fulfillmentStatus === 'PICKED_UP');
	const orderStatus = t(orderLabels[order.lifecycleStatus ?? order.orderStatus]);
	const paymentStatus = t(
		order.paymentStatus
			? paymentLabels[order.paymentStatus]
			: order.orderTotal === 0
			? 'No payment required'
			: 'Payment status unavailable',
	);
	const fulfillment = t(
		order.fulfillmentStatus ? fulfillmentLabels[order.fulfillmentStatus] : 'Fulfillment status unavailable',
	);

	return (
		<div id="orders-page" className="order-detail-page">
			<Stack className="orders-heading" spacing={1}>
				<Link href={back}>{t('Back to orders')}</Link>
				<Typography variant="h4">{order.orderNumber}</Typography>
				<Typography>
					{orderStatus} · {fulfillment}
				</Typography>
				{order.shopName && <Link href={`/shop/detail?shopId=${order.shopId}`}>{order.shopName}</Link>}
			</Stack>
			<div className="orders-layout">
				<section className="order-card" id="tracking" aria-labelledby="tracking-title" tabIndex={-1}>
					<Typography variant="h6" component="h2" id="tracking-title">
						{t(pickup ? 'Pickup progress' : 'Order tracking')}
					</Typography>
					{ended && (
						<Alert severity={cancelled ? 'info' : 'warning'}>
							{cancelled ? t(orderLabels[OrderStatus.CANCELLED]) : fulfillment}
						</Alert>
					)}
					{!order.fulfillmentStatus && (
						<Alert severity="info">{t('Tracking history is unavailable for this historical order.')}</Alert>
					)}
					<ol className="order-timeline" role="list">
						{progress.map(({ stage, at, timestamp }, index) => {
							const Icon = stageIcons[stage];
							const current = !ended && latestStage === stage;

							return (
								<li
									key={stage}
									aria-current={current ? 'step' : undefined}
									className={timestamp ? 'reached' : undefined}
									data-connected={timestamp && progress[index + 1]?.timestamp ? true : undefined}
								>
									<span className="timeline-icon">
										<Icon aria-hidden="true" />
									</span>
									<div className="timeline-label">
										<Typography>{t(orderEventLabels[stage])}</Typography>
										{timestamp && (
											<Typography component="time" dateTime={at}>
												{timestamp}
											</Typography>
										)}
									</div>
								</li>
							);
						})}
					</ol>
					{(order.carrierName || order.trackingNumber || order.trackingUrl || order.estimatedDeliveryAt) && (
						<Stack className="tracking-carrier" spacing={1}>
							<Typography>
								<LocalShippingOutlinedIcon fontSize="small" /> {t('Tracking entered by the shop or an administrator')}
							</Typography>
							{order.carrierName && (
								<Typography>
									{t('Carrier')}: {order.carrierName}
								</Typography>
							)}
							{order.trackingNumber && (
								<Typography>
									{t('Tracking number')}: {order.trackingNumber}
								</Typography>
							)}
							{order.estimatedDeliveryAt && (
								<Typography>
									{t('Estimated delivery')}: {formatDateTime(order.estimatedDeliveryAt, router.locale)}
								</Typography>
							)}
							{order.trackingUrl && (
								<a href={order.trackingUrl} target="_blank" rel="noopener noreferrer">
									{t('Open carrier tracking')}
								</a>
							)}
						</Stack>
					)}
				</section>
				<Stack spacing={3} className="order-left">
					<section className="order-card" id="order-products" aria-labelledby="order-products-title" tabIndex={-1}>
						<Typography variant="h6" component="h2" id="order-products-title">
							{t('Your products')}
						</Typography>
						<OrderItems order={order} reviews={showReview} />
					</section>
					{history.length > 0 && (
						<section className="order-card">
							<Typography variant="h6">{t('Order history')}</Typography>
							<ul className="order-history">
								{history.map((event, index) => (
									<li key={`${event.type}:${event.at}:${index}`}>
										<span>
											{t(orderEventLabels[event.type] ?? event.type)}
											{event.actorRole && ` · ${t('enum.MemberType.' + event.actorRole)}`}
											{manage && event.actorId && ` (${event.actorId})`}
										</span>
										<time dateTime={event.at}>{formatDateTime(event.at, router.locale)}</time>
									</li>
								))}
							</ul>
						</section>
					)}
				</Stack>
				<Stack spacing={3} className="order-detail-side">
					<section className="order-card">
						<Typography variant="h6">{t('Payment summary')}</Typography>
						<Typography>{paymentStatus}</Typography>
						{order.paymentMethod && (
							<Typography>
								{t('Payment method')}: {t('enum.PaymentMethod.' + order.paymentMethod)}
							</Typography>
						)}
						{order.paymentReference && (
							<Typography>
								{t('Payment reference')}: {order.paymentReference}
							</Typography>
						)}
						<div className="order-totals">
							<div>
								<span>{t('Subtotal')}</span>
								<strong>{money(order.orderSubtotal ?? order.orderTotal - order.orderDelivery)}</strong>
							</div>
							<div>
								<span>{t('Delivery fee')}</span>
								<strong>{money(order.orderDelivery)}</strong>
							</div>
							<div className="order-total">
								<span>{t('Total')}</span>
								<strong>{money(order.orderTotal)}</strong>
							</div>
							{order.paymentStatus === 'PAID' && (
								<div>
									<span>{t('Total paid')}</span>
									<strong>{money(order.orderTotal)}</strong>
								</div>
							)}
							{order.paymentStatus === 'REFUNDED' && (
								<div>
									<span>{t('Total refunded')}</span>
									<strong>{money(order.orderTotal)}</strong>
								</div>
							)}
						</div>
					</section>
					<section className="order-card">
						<Typography variant="h6">{t(pickup ? 'Pickup' : 'Delivery address')}</Typography>
						{manage && order.customerName && (
							<Typography>
								{t('Customer')}: {order.customerName}
							</Typography>
						)}
						{order.recipientName && <Typography>{order.recipientName}</Typography>}
						{order.recipientPhone && <Typography>{order.recipientPhone}</Typography>}
						<Typography>{pickup ? t('Pickup at shop') : order.orderAddress ?? t('No address added')}</Typography>
						{order.deliveryInstructions && <Typography>{order.deliveryInstructions}</Typography>}
						{!manage && order.shopPhone && <Button href={`tel:${order.shopPhone}`}>{t('Contact Shop')}</Button>}
					</section>
					<section className="order-card">
						<OrderActions key={`${user._id}:${order._id}:${manage}`} order={order} manage={manage} refresh={refetch} />
					</section>
				</Stack>
			</div>
		</div>
	);
};

export default withLayoutBasic(OrderDetails);
