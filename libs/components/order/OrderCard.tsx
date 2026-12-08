import React, { useState } from 'react';
import Link from 'next/link';
import { Avatar, Button, IconButton, Menu, MenuItem, Typography } from '@mui/material';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import LocalShippingOutlined from '@mui/icons-material/LocalShippingOutlined';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import { useTranslation } from 'next-i18next';
import { userVar } from '../../../apollo/store';
import { formatDate } from '../../date';
import { FulfillmentStatus, fulfillmentLabels, orderLabels, OrderStatus, paymentLabels } from '../../enums/order.enum';
import { formatMoney } from '../../money';
import { imageUrl } from '../../uploads';
import { Order } from '../../types/order/order';
import OrderActions from './OrderActions';

const OrderCard = ({ order, locale, refresh }: { order: Order; locale?: string; refresh: () => Promise<unknown> }) => {
	const { t, i18n } = useTranslation('common');
	const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
	const items = order.orderItems ?? [];
	const orderStatus = order.lifecycleStatus ?? order.orderStatus;
	const fulfillment = order.fulfillmentStatus;
	const cancelled = orderStatus === OrderStatus.CANCELLED;
	const delivered = fulfillment === FulfillmentStatus.DELIVERED;
	const pickup = order.orderDeliveryType === 'PICKUP';
	const awaitingPayment = orderStatus === OrderStatus.PLACED && order.orderTotal > 0 && order.paymentStatus !== 'PAID';
	const status = cancelled
		? orderLabels[OrderStatus.CANCELLED]
		: fulfillment === FulfillmentStatus.PREPARING
		? 'Preparing shipment'
		: fulfillment && fulfillment !== FulfillmentStatus.UNFULFILLED
		? fulfillmentLabels[fulfillment]
		: awaitingPayment
		? order.paymentStatus === 'PENDING'
			? 'Payment pending'
			: order.paymentStatus === 'FAILED'
			? paymentLabels.FAILED
			: paymentLabels.UNPAID
		: orderLabels[orderStatus];
	const deliveryDate = delivered ? formatDate(order.deliveredAt, locale) : '';
	const eta = !cancelled && !delivered && !pickup ? formatDate(order.estimatedDeliveryAt, locale) : '';
	const href = `/orders/${order._id}`;
	const reviewItems =
		!cancelled && (delivered || fulfillment === FulfillmentStatus.PICKED_UP) && userVar().memberStatus === 'ACTIVE'
			? items.filter((item) =>
					order.productData?.some((product) => product._id === item.productId && product.productStatus === 'PROCESS'),
			  )
			: [];
	const reviewHref = (productId: string) => `/product/detail?id=${encodeURIComponent(productId)}#product-reviews`;
	const hasOrderActions =
		!cancelled &&
		(order.canPay || order.canConfirmOrder || order.canConfirmReceipt || order.canCancel || order.refundPending);
	const canTrack = !cancelled && !awaitingPayment;

	return (
		<article className="order-card order-receipt" aria-labelledby={`order-${order._id}`}>
			<header className="order-card-header">
				<Typography component="h2" id={`order-${order._id}`}>
					<time dateTime={order.createdAt}>{formatDate(order.createdAt, locale)}</time>
				</Typography>
				<Typography className="order-card-number">{order.orderNumber ?? order._id}</Typography>
			</header>
			<div className={`order-card-body${canTrack || hasOrderActions || reviewItems.length ? ' has-actions' : ''}`}>
				<div className="order-card-main">
					<div className="order-card-status">
						<span className={`order-card-status-icon${delivered && !cancelled ? ' is-delivered' : ''}`}>
							{delivered && !cancelled ? (
								<CheckCircleOutlineRounded fontSize="small" />
							) : (
								<Inventory2Outlined fontSize="small" />
							)}
						</span>
						<div className="order-card-status-text">
							<Typography component="h3">{t(status)}</Typography>
							{!cancelled && deliveryDate ? (
								<time className="order-card-delivered" dateTime={order.deliveredAt}>
									{deliveryDate}
								</time>
							) : eta ? (
								<time dateTime={order.estimatedDeliveryAt}>{t('Estimated arrival {{date}}', { date: eta })}</time>
							) : order.paymentStatus === 'PAID' && !cancelled ? (
								<Typography component="span">{t(paymentLabels.PAID)}</Typography>
							) : null}
						</div>
						{!cancelled && (order.shopId || reviewItems.length > 0) && (
							<>
								<IconButton
									aria-label={t('More order actions')}
									aria-haspopup="menu"
									aria-expanded={Boolean(menuAnchor)}
									onClick={(event) => setMenuAnchor(event.currentTarget)}
								>
									<MoreHorizRounded />
								</IconButton>
								<Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
									{order.shopId && (
										<MenuItem
											component={Link}
											href={{ pathname: '/shop/detail', query: { shopId: order.shopId } }}
											onClick={() => setMenuAnchor(null)}
										>
											<StorefrontOutlined fontSize="small" sx={{ mr: 1 }} />
											{t('Visit shop')}
										</MenuItem>
									)}
									{reviewItems.map((item) => (
										<MenuItem
											component={Link}
											key={item._id}
											href={reviewHref(item.productId)}
											onClick={() => setMenuAnchor(null)}
										>
											{reviewItems.length > 1
												? t('View reviews for {{product}}', {
														product:
															item.itemName ??
															order.productData?.find((product) => product._id === item.productId)?.productName ??
															t('Product'),
												  })
												: t('View reviews')}
										</MenuItem>
									))}
								</Menu>
							</>
						)}
					</div>
					{items.map((item) => {
						const product = order.productData?.find((entry) => entry._id === item.productId);
						const image = item.itemImage ?? product?.productImages?.[0];
						const name = item.itemName ?? product?.productName ?? t('Product');
						return (
							<div className="order-card-product" key={item._id}>
								<Avatar
									variant="rounded"
									src={image ? imageUrl(image) : undefined}
									alt={name}
									imgProps={{ loading: 'lazy' }}
								>
									<Inventory2Outlined fontSize="small" />
								</Avatar>
								<div className="order-card-product-info">
									<Typography className="order-card-shop">{order.shopName || t('Shop unavailable.')}</Typography>
									<Typography className="order-card-product-name">{name}</Typography>
									<Typography className="order-card-price">
										<strong>{formatMoney(item.itemPrice, item.currency ?? order.currency, i18n.language)}</strong>
										<span>{t('Qty: {{count}}', { count: item.itemQuantity })}</span>
									</Typography>
								</div>
							</div>
						);
					})}
				</div>
				{(canTrack || hasOrderActions || reviewItems.length > 0) && (
					<div className="order-card-actions">
						{canTrack && (
							<Button
								className="track-order-button"
								component={Link}
								href={`${href}#tracking`}
								variant="outlined"
								startIcon={<LocalShippingOutlined />}
							>
								{t(pickup ? 'View pickup details' : 'Track Order')}
							</Button>
						)}
						{hasOrderActions && <OrderActions order={order} refresh={refresh} orderCard />}
						{reviewItems.length > 0 && (
							<Button
								component={Link}
								href={reviewItems.length === 1 ? reviewHref(reviewItems[0].productId) : `${href}#order-products`}
								variant="outlined"
							>
								{t('Write Review')}
							</Button>
						)}
					</div>
				)}
			</div>
		</article>
	);
};

export default OrderCard;
