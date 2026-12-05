import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useReactiveVar, useQuery } from '@apollo/client';
import { Alert, Button, Stack, Typography } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { userVar } from '../../apollo/store';
import { GET_ORDER_DETAILS } from '../../apollo/user/order';
import { formatDateTime } from '../../libs/date';
import { formatMoney } from '../../libs/money';
import { translateMessage } from '../../libs/i18n';
import { fulfillmentLabels, orderEventLabels, orderLabels, paymentLabels } from '../../libs/enums/order.enum';
import { Order } from '../../libs/types/order/order';
import OrderActions from '../../libs/components/order/OrderActions';
import OrderItems from '../../libs/components/order/OrderItems';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';

export const getStaticPaths = async () => ({ paths: [], fallback: 'blocking' });
export const getStaticProps = async ({ locale }: any) => ({
	props: { ...(await serverSideTranslations(locale, ['common'])) },
});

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
	const stages = [
		'PLACED',
		...(order.orderTotal > 0 && (order.currency === 'KRW' || order.paidAt) ? ['PAYMENT_RECEIVED'] : []),
		'PREPARING',
		...(pickup ? ['READY_FOR_PICKUP', 'PICKED_UP'] : ['PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED']),
	];
	const history = [...(order.history ?? [])].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
	const latestStage =
		order.fulfillmentStatus && stages.includes(order.fulfillmentStatus)
			? order.fulfillmentStatus
			: [...history].reverse().find((event) => stages.includes(event.type))?.type ??
			  (order.paidAt ? 'PAYMENT_RECEIVED' : 'PLACED');
	const ended = order.lifecycleStatus === 'CANCELLED' || order.fulfillmentStatus === 'DELIVERY_FAILED';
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
				<Stack spacing={3} className="order-left">
					<section className="order-card" id="tracking">
						<Typography variant="h6">{t(pickup ? 'Pickup progress' : 'Order tracking')}</Typography>
						{ended && (
							<Alert severity={order.lifecycleStatus === 'CANCELLED' ? 'info' : 'warning'}>
								{order.lifecycleStatus === 'CANCELLED' ? orderStatus : fulfillment}
							</Alert>
						)}
						{!order.fulfillmentStatus && (
							<Alert severity="info">{t('Tracking history is unavailable for this historical order.')}</Alert>
						)}
						<ol className="order-timeline">
							{stages.map((stage) => {
								const at =
									[...history].reverse().find((event) => event.type === stage)?.at ??
									(stage === 'PLACED' ? order.createdAt : stage === 'PAYMENT_RECEIVED' ? order.paidAt : undefined);
								const current = !ended && latestStage === stage;
								return (
									<li key={stage} aria-current={current ? 'step' : undefined} className={at ? 'reached' : ''}>
										{at ? <CheckCircleOutlineIcon aria-hidden /> : <RadioButtonUncheckedIcon aria-hidden />}
										<div>
											<Typography>{t(orderEventLabels[stage])}</Typography>
											{at && (
												<Typography variant="body2" component="time" dateTime={at}>
													{formatDateTime(at, router.locale)}
												</Typography>
											)}
										</div>
									</li>
								);
							})}
						</ol>
						{(order.carrierName || order.trackingNumber || order.trackingUrl || order.estimatedDeliveryAt) && (
							<Stack spacing={1}>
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
					<section className="order-card">
						<Typography variant="h6">{t('Your products')}</Typography>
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
