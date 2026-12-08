import { formatKrw } from '../../libs/money';
import { translateMessage } from '../../libs/i18n';
import { useTranslation } from 'next-i18next';
import React, { useEffect, useRef, useState } from 'react';
import { NextPage } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useMutation, useReactiveVar, useQuery } from '@apollo/client';
import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { userVar } from '../../apollo/store';
import { GET_ORDER_PAYMENT, GET_SHIPPING_POLICY } from '../../apollo/user/query';
import { CREATE_ORDER } from '../../apollo/user/mutation';
import { cartVar, clearPurchasedCart, rememberCheckoutCart } from '../../libs/cart';
import { OrderDeliveryType } from '../../libs/enums/order.enum';
import { imageUrl } from '../../libs/uploads';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import PortOneCheckout from '../../libs/components/payment/PortOneCheckout';
import { Order } from '../../libs/types/order/order';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const OrderProcess: NextPage = () => {
	const { t, i18n } = useTranslation('common');
	const user = useReactiveVar(userVar);
	const cart = useReactiveVar(cartVar);
	const router = useRouter();
	const resumeRequested = router.query.orderId !== undefined;
	const resumeOrderId =
		typeof router.query.orderId === 'string' && /^[a-f\d]{24}$/i.test(router.query.orderId) ? router.query.orderId : '';
	const [delivery, setDelivery] = useState(OrderDeliveryType.DELIVERY);
	const [address, setAddress] = useState(user.memberAddress ?? '');
	const [recipientName, setRecipientName] = useState('');
	const [recipientPhone, setRecipientPhone] = useState('');
	const [deliveryInstructions, setDeliveryInstructions] = useState('');
	const checkoutAttempt = useRef<{ fingerprint: string; key: string }>();
	const [message, setMessage] = useState('');
	const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
	const ordering = useRef(false);
	const paymentReturn = router.isReady && Boolean(resumeOrderId) && router.query.paymentId !== undefined;
	const capturedReturn = useRef<string>();
	if (paymentReturn) capturedReturn.current = resumeOrderId;

	const orderItems = cart.map((item) => ({ productId: item.product._id, itemQuantity: item.itemQuantity }));
	const {
		data: shippingData,
		loading: shippingLoading,
		error: shippingError,
	} = useQuery(GET_SHIPPING_POLICY, {
		variables:
			cart.length && !resumeRequested && cart.every((item) => item.product.currency === 'KRW')
				? { input: { orderDeliveryType: delivery, orderItems } }
				: {},
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true },
	});
	const policy = shippingData?.getShippingPolicy;
	const quote = !shippingLoading && !shippingError ? policy?.quote : undefined;
	const subtotal = quote?.orderSubtotal;
	const fee = quote?.orderDelivery;
	const estimatedTotal = quote?.orderTotal;

	/** APOLLO REQUESTS **/
	const [createOrder, { loading }] = useMutation(CREATE_ORDER);
	const {
		data: savedPayment,
		loading: savedLoading,
		error: savedError,
		refetch: reloadSaved,
	} = useQuery(GET_ORDER_PAYMENT, {
		variables: { orderId: resumeOrderId },
		skip: !router.isReady || !resumeOrderId || !user._id,
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true, queryDeduplication: false },
	});

	/** LIFECYCLES **/
	useEffect(() => {
		if (!paymentReturn) return;
		void router
			.replace({ pathname: '/orders/process', query: { orderId: resumeOrderId } }, undefined, { shallow: true })
			.catch(() => undefined);
	}, [paymentReturn, resumeOrderId, router]);

	useEffect(() => {
		setAddress(user.memberAddress ?? '');
	}, [user._id, user.memberAddress]);
	useEffect(() => {
		setCreatedOrder(null);
		setRecipientName('');
		setRecipientPhone('');
		setDeliveryInstructions('');
	}, [user._id]);

	/** HANDLERS **/
	const confirmOrderHandler = async (event: React.FormEvent) => {
		event.preventDefault();
		if (
			ordering.current ||
			createdOrder ||
			resumeRequested ||
			!router.isReady ||
			!cart.length ||
			fee === undefined ||
			cart.some((item) => item.product.currency !== 'KRW')
		)
			return;
		if (!user._id) {
			await router.push({ pathname: '/account/join', query: { referrer: '/orders/process' } });
			return;
		}
		if (user.memberStatus !== 'ACTIVE') {
			setMessage('An active account is required to place an order.');
			return;
		}
		if (delivery === OrderDeliveryType.DELIVERY && !address.trim()) {
			setMessage('Enter your delivery address.');
			return;
		}
		ordering.current = true;
		setMessage('');
		const memberId = user._id;
		let orderCreated = false;
		try {
			const input = {
				orderDeliveryType: delivery,
				...(recipientName.trim() ? { recipientName: recipientName.trim() } : {}),
				...(recipientPhone.trim() ? { recipientPhone: recipientPhone.trim() } : {}),
				...(delivery === OrderDeliveryType.DELIVERY
					? {
							orderAddress: address.trim(),
							...(deliveryInstructions.trim() ? { deliveryInstructions: deliveryInstructions.trim() } : {}),
					  }
					: {}),
				orderItems,
			};
			const bytes = new TextEncoder().encode(JSON.stringify(input));
			const digest = await crypto.subtle.digest('SHA-256', bytes);
			const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
			const storageKey = `gamenix-checkout:${memberId}:${fingerprint}`;
			let key = checkoutAttempt.current?.fingerprint === storageKey ? checkoutAttempt.current.key : undefined;
			try {
				key ??= localStorage.getItem(storageKey) ?? undefined;
			} catch {}
			key ??= crypto.randomUUID();
			checkoutAttempt.current = { fingerprint: storageKey, key };
			try {
				localStorage.setItem(storageKey, key);
			} catch {}
			if (userVar()._id !== memberId) return;
			const { data } = await createOrder({
				variables: {
					input: { ...input, checkoutKey: key },
				},
				update(cache) {
					cache.evict({ id: 'ROOT_QUERY', fieldName: 'getMyOrders' });
					cache.evict({ id: 'ROOT_QUERY', fieldName: 'getOrderCenter' });
					cache.gc();
				},
			});
			orderCreated = true;
			if (userVar()._id !== memberId) return;
			if (!data?.createOrder || data.createOrder.memberId !== memberId) {
				await router.push('/orders');
				return;
			}
			if (data.createOrder.orderTotal === 0) {
				clearPurchasedCart(orderItems, memberId);
				try {
					localStorage.removeItem(storageKey);
				} catch {}
				checkoutAttempt.current = undefined;
			} else {
				rememberCheckoutCart(memberId, data.createOrder._id, { items: orderItems, checkoutKey: key, storageKey });
			}
			setCreatedOrder(data.createOrder);
			void router
				.replace({ pathname: '/orders/process', query: { orderId: data.createOrder._id } }, undefined, {
					shallow: true,
				})
				.catch(() => undefined);
		} catch (err: any) {
			if (userVar()._id === memberId)
				setMessage(orderCreated ? 'Your order was created. Open My Orders to view it.' : err.message);
		} finally {
			ordering.current = false;
		}
	};

	if (!user._id)
		return (
			<div id="order-process-page">
				<Alert severity="info">
					<Link
						href={{
							pathname: '/account/join',
							query: {
								referrer: resumeOrderId
									? `/orders/process?orderId=${encodeURIComponent(resumeOrderId)}`
									: resumeRequested
									? '/orders'
									: '/orders/process',
							},
						}}
					>
						{t('Log in to continue with your order.')}
					</Link>
				</Alert>
			</div>
		);

	if (createdOrder?.memberId === user._id && (!resumeRequested || createdOrder._id === resumeOrderId))
		return (
			<PortOneCheckout
				key={`${user._id}:${createdOrder._id}`}
				order={createdOrder}
				paymentReturn={capturedReturn.current === createdOrder._id}
			/>
		);
	if (!router.isReady || resumeRequested) {
		const savedOrder = savedPayment?.getOrderPayment?.order;
		if (router.isReady && !savedLoading && savedOrder?.memberId === user._id && savedOrder._id === resumeOrderId)
			return (
				<PortOneCheckout
					key={`${user._id}:${savedOrder._id}`}
					order={savedOrder}
					initialPayment={savedPayment?.getOrderPayment}
					paymentReturn={capturedReturn.current === savedOrder._id}
				/>
			);
		return (
			<div id="order-process-page">
				<Stack spacing={2}>
					{!router.isReady || savedLoading ? (
						<Typography role="status">{t('Loading your saved order...')}</Typography>
					) : (
						<Alert severity="warning">
							{t(
								savedError
									? 'Your saved order could not be loaded. Check My Orders before placing another order.'
									: 'This saved order is unavailable for this account.',
							)}
						</Alert>
					)}
					{savedError && (
						<Button
							onClick={() => {
								void reloadSaved().catch(() => undefined);
							}}
						>
							{t('Retry')}
						</Button>
					)}
					<Link href="/orders">{t('View My Orders')}</Link>
				</Stack>
			</div>
		);
	}
	if (cart.some((item) => item.product.currency !== 'KRW'))
		return (
			<div id="order-process-page">
				<Alert severity="warning">{t('Legacy products require approved KRW repricing before checkout.')}</Alert>
			</div>
		);

	if (!cart.length)
		return (
			<div id="order-process-page" className={'checkout-empty'}>
				<Typography variant="h5">{t('Your basket is empty')}</Typography>
				<Typography>{t('Add products before continuing with your order.')}</Typography>
				<Link href="/product">{t('Browse products')}</Link>
			</div>
		);

	return (
		<div id="order-process-page">
			<form className={'checkout-layout'} onSubmit={confirmOrderHandler}>
				<Stack className={'checkout-left'} spacing={3}>
					<section className={'checkout-section'} aria-labelledby="checkout-products-title">
						<Typography variant="h6" id="checkout-products-title">
							{t('Your products')}{' '}
						</Typography>
						<Typography className={'checkout-note'}>
							{t('Use the basket in the header to change quantities or remove products.')}{' '}
						</Typography>
						{cart.map(({ product, itemQuantity }) => (
							<div className={'checkout-product'} key={product._id}>
								<img src={imageUrl(product.productImages[0])} alt={product.productName} />
								<Stack className={'checkout-product-info'}>
									<Link href={{ pathname: '/product/detail', query: { id: product._id } }}>{product.productName}</Link>
									<Typography>
										{t('Quantity:')} {itemQuantity} · {formatKrw(product.productPrice, i18n.language)} {t('each')}{' '}
									</Typography>
								</Stack>
								<strong className={'checkout-line-total'}>
									{formatKrw(product.productPrice * itemQuantity, i18n.language)}
								</strong>
							</div>
						))}
					</section>
					<Stack
						component="section"
						className={'checkout-section'}
						spacing={2}
						aria-labelledby="checkout-fulfillment-title"
					>
						<Typography variant="h6" id="checkout-fulfillment-title">
							{t('Fulfillment')}{' '}
						</Typography>
						<TextField
							select
							label={t('Fulfillment')}
							value={delivery}
							disabled={loading}
							onChange={(event) => setDelivery(event.target.value as OrderDeliveryType)}
						>
							<MenuItem value={OrderDeliveryType.DELIVERY}>{t('Delivery')}</MenuItem>
							<MenuItem value={OrderDeliveryType.PICKUP}>{t('Pickup')}</MenuItem>
						</TextField>
						{delivery === OrderDeliveryType.DELIVERY && (
							<TextField
								required
								fullWidth
								label={t('Delivery address')}
								autoComplete="street-address"
								value={address}
								disabled={loading}
								onChange={(event) => setAddress(event.target.value)}
							/>
						)}
						<TextField
							label={t('Recipient name')}
							autoComplete="name"
							value={recipientName}
							disabled={loading}
							onChange={(event) => setRecipientName(event.target.value)}
							inputProps={{ maxLength: 100 }}
						/>
						<TextField
							label={t('Recipient phone')}
							autoComplete="tel"
							type="tel"
							value={recipientPhone}
							disabled={loading}
							onChange={(event) => setRecipientPhone(event.target.value)}
							inputProps={{ maxLength: 40 }}
						/>
						{delivery === OrderDeliveryType.DELIVERY && (
							<TextField
								multiline
								label={t('Delivery instructions')}
								value={deliveryInstructions}
								disabled={loading}
								onChange={(event) => setDeliveryInstructions(event.target.value)}
								inputProps={{ maxLength: 500 }}
							/>
						)}
						{delivery === OrderDeliveryType.PICKUP && (
							<Typography className={'checkout-note'}>
								{t('Pickup at the shop. No delivery address is needed.')}
							</Typography>
						)}
					</Stack>
					<section className={'checkout-section'} aria-labelledby="checkout-payment-title">
						<Typography variant="h6" id="checkout-payment-title">
							{t('Payment method')}{' '}
						</Typography>
						<div className={'checkout-payment'}>
							<Typography>
								{t(estimatedTotal === 0 ? 'No payment is required for this order.' : 'KakaoPay test payment')}
							</Typography>
							{!(estimatedTotal === 0) && (
								<Typography className={'checkout-note'}>
									{t('Pay with KakaoPay after saving your order. Verified payment confirms the order.')}
								</Typography>
							)}
						</div>
					</section>
				</Stack>
				<Stack
					component="aside"
					className={'checkout-section checkout-summary'}
					spacing={2}
					aria-labelledby="checkout-summary-title"
				>
					<Typography variant="h6" id="checkout-summary-title">
						{t('Order summary')}{' '}
					</Typography>
					{policy && (
						<Typography className={'checkout-note'}>
							{t('Free delivery from {{amount}}', { amount: formatKrw(policy.freeDeliveryThreshold, i18n.language) })}
						</Typography>
					)}
					<div className={'checkout-total-row'}>
						<span>{t('Subtotal')}</span>
						<strong>{subtotal === undefined ? '—' : formatKrw(subtotal, i18n.language)}</strong>
					</div>
					<div className={'checkout-total-row'}>
						<span>{delivery === OrderDeliveryType.PICKUP ? t('Pickup') : t('Delivery fee')}</span>
						<strong>{fee === undefined ? t('Shipping fee unavailable') : formatKrw(fee, i18n.language)}</strong>
					</div>
					<div className={'checkout-total-row checkout-total'}>
						<span>{t('Estimated total')}</span>
						<strong>{estimatedTotal === undefined ? '—' : formatKrw(estimatedTotal, i18n.language)}</strong>
					</div>
					<Typography className={'checkout-note'}>
						{t('Final prices are confirmed when your order is created. Find it in My Orders.')}{' '}
					</Typography>
					{(shippingLoading || shippingError) && (
						<Alert severity="info">
							{shippingError ? translateMessage(shippingError.message) : t('Loading shipping fees...')}
						</Alert>
					)}
					{translateMessage(message) && <Alert severity="error">{translateMessage(message)}</Alert>}
					{user.memberStatus !== 'ACTIVE' && (
						<Alert severity="info">{t('An active account is required to place an order.')}</Alert>
					)}
					<Button
						variant="contained"
						className="checkout-submit"
						type="submit"
						disabled={
							loading ||
							fee === undefined ||
							cart.some((item) => item.product.currency !== 'KRW') ||
							user.memberStatus !== 'ACTIVE' ||
							(delivery === OrderDeliveryType.DELIVERY && !address.trim())
						}
					>
						{loading ? t('Preparing order...') : t('Save order')}
						{estimatedTotal !== undefined && (
							<span className="mobile-checkout-total">{formatKrw(estimatedTotal, i18n.language)}</span>
						)}
					</Button>
					<Link href="/product">{t('Continue shopping')}</Link>
				</Stack>
			</form>
		</div>
	);
};

export default withLayoutBasic(OrderProcess);
