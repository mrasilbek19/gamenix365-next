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
import { GET_SHIPPING_POLICY } from '../../apollo/user/query';
import { CREATE_ORDER } from '../../apollo/user/mutation';
import { cartVar, clearPurchasedCart } from '../../libs/cart';
import { OrderDeliveryType } from '../../libs/enums/order.enum';
import { imageUrl } from '../../libs/uploads';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import KakaoPayCheckout from '../../libs/components/payment/KakaoPayCheckout';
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
	const [delivery, setDelivery] = useState(OrderDeliveryType.DELIVERY);
	const [address, setAddress] = useState(user.memberAddress ?? '');
	const [message, setMessage] = useState('');
	const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
	const ordering = useRef(false);
	const subtotal = cart.reduce((total, item) => total + item.product.productPrice * item.itemQuantity, 0);
	const { data: shippingData, loading: shippingLoading, error: shippingError } = useQuery(GET_SHIPPING_POLICY, {
		fetchPolicy: 'network-only', context: { handleErrorsLocally: true },
	});
	const policy = shippingData?.getShippingPolicy;
	const fee = delivery === OrderDeliveryType.PICKUP ? 0 : policy?.currency === 'KRW'
		? subtotal >= policy.freeDeliveryThreshold ? 0
		: cart.some((item) => ['CHAIR', 'DESK'].includes(item.product.productType)) ? policy.furnitureDeliveryFee : policy.standardDeliveryFee
		: undefined;

	/** APOLLO REQUESTS **/
	const [createOrder, { loading }] = useMutation(CREATE_ORDER);

	/** LIFECYCLES **/
	useEffect(() => {
		setAddress(user.memberAddress ?? '');
	}, [user._id, user.memberAddress]);
	useEffect(() => {
		setCreatedOrder(null);
	}, [user._id]);

	/** HANDLERS **/
	const confirmOrderHandler = async (event: React.FormEvent) => {
		event.preventDefault();
		if (ordering.current || createdOrder || !cart.length || fee === undefined || cart.some((item) => item.product.currency !== 'KRW')) return;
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
		const orderedItems = [...cart];
		const memberId = user._id;
		let orderCreated = false;
		try {
			const { data } = await createOrder({
				variables: {
					input: {
						orderDeliveryType: delivery,
						...(delivery === OrderDeliveryType.DELIVERY ? { orderAddress: address.trim() } : {}),
						orderItems: orderedItems.map((item) => ({ productId: item.product._id, itemQuantity: item.itemQuantity })),
					},
				},
				update(cache) {
					cache.evict({ id: 'ROOT_QUERY', fieldName: 'getMyOrders' });
					cache.gc();
				},
			});
			orderCreated = true;
			clearPurchasedCart(orderedItems, memberId);
			if (userVar()._id !== memberId) return;
			if (!data?.createOrder || data.createOrder.memberId !== memberId) {
				await router.push('/orders');
				return;
			}
			setCreatedOrder(data.createOrder);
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
					<Link href="/account/join?referrer=/orders/process">{t("Log in to continue with your order.")}</Link>
				</Alert>
			</div>
		);

	if (createdOrder?.memberId === user._id) return <KakaoPayCheckout order={createdOrder} />;
	if (cart.some((item) => item.product.currency !== 'KRW'))
		return <div id="order-process-page"><Alert severity="warning">{t('Legacy products require approved KRW repricing before checkout.')}</Alert></div>;

	if (!cart.length)
		return (
			<div id="order-process-page" className={'checkout-empty'}>
				<Typography variant="h5">{t("Your basket is empty")}</Typography>
				<Typography>{t("Add products before continuing with your order.")}</Typography>
				<Link href="/product">{t("Browse products")}</Link>
			</div>
		);

	return (
		<div id="order-process-page">
			<form className={'checkout-layout'} onSubmit={confirmOrderHandler}>
				<Stack className={'checkout-left'} spacing={3}>
					<section className={'checkout-section'} aria-labelledby="checkout-products-title">
						<Typography variant="h6" id="checkout-products-title">{t("Your products")}{' '}</Typography>
						<Typography className={'checkout-note'}>{t("Use the basket in the header to change quantities or remove products.")}{' '}</Typography>
						{cart.map(({ product, itemQuantity }) => (
							<div className={'checkout-product'} key={product._id}>
								<img src={imageUrl(product.productImages[0])} alt={product.productName} />
								<Stack className={'checkout-product-info'}>
									<Link href={{ pathname: '/product/detail', query: { id: product._id } }}>{product.productName}</Link>
									<Typography>{t("Quantity:")}{' '}{itemQuantity} · {formatKrw(product.productPrice, i18n.language)}{' '}{t("each")}{' '}</Typography>
								</Stack>
								<strong className={'checkout-line-total'}>{formatKrw((product.productPrice * itemQuantity), i18n.language)}</strong>
							</div>
						))}
					</section>
					<Stack
						component="section"
						className={'checkout-section'}
						spacing={2}
						aria-labelledby="checkout-fulfillment-title"
					>
						<Typography variant="h6" id="checkout-fulfillment-title">{t("Fulfillment")}{' '}</Typography>
						<TextField
							select
							label={t("Fulfillment")}
							value={delivery}
							disabled={loading}
							onChange={(event) => setDelivery(event.target.value as OrderDeliveryType)}
						>
							<MenuItem value={OrderDeliveryType.DELIVERY}>{t("Delivery")}</MenuItem>
							<MenuItem value={OrderDeliveryType.PICKUP}>{t("Pickup")}</MenuItem>
						</TextField>
						{delivery === OrderDeliveryType.DELIVERY && (
							<TextField
								required
								fullWidth
								label={t("Delivery address")}
								autoComplete="street-address"
								value={address}
								disabled={loading}
								onChange={(event) => setAddress(event.target.value)}
							/>
						)}
						{delivery === OrderDeliveryType.PICKUP && (
							<Typography className={'checkout-note'}>{t("Pickup at the shop. No delivery address is needed.")}</Typography>
						)}
					</Stack>
					<section className={'checkout-section'} aria-labelledby="checkout-payment-title">
						<Typography variant="h6" id="checkout-payment-title">{t("Payment method")}{' '}</Typography>
						<div className={'checkout-payment'}>
							<Typography>{t("Pay later")}</Typography>
							<Typography className={'checkout-note'}>{t("Online payment is not integrated. No payment is collected when you confirm this order.")}{' '}</Typography>
						</div>
					</section>
				</Stack>
				<Stack
					component="aside"
					className={'checkout-section checkout-summary'}
					spacing={2}
					aria-labelledby="checkout-summary-title"
				>
					<Typography variant="h6" id="checkout-summary-title">{t("Order summary")}{' '}</Typography>
					{policy && <Typography className={'checkout-note'}>{t('Free delivery from {{amount}}', { amount: formatKrw(policy.freeDeliveryThreshold, i18n.language) })}</Typography>}
					<div className={'checkout-total-row'}>
						<span>{t("Subtotal")}</span>
						<strong>{formatKrw(subtotal, i18n.language)}</strong>
					</div>
					<div className={'checkout-total-row'}>
						<span>{delivery === OrderDeliveryType.PICKUP ? t("Pickup") : t("Delivery fee")}</span>
						<strong>{fee === undefined ? t("Shipping fee unavailable") : formatKrw(fee, i18n.language)}</strong>
					</div>
					<div className={'checkout-total-row checkout-total'}>
						<span>{t("Estimated total")}</span>
						<strong>{fee === undefined ? '—' : formatKrw(subtotal + fee, i18n.language)}</strong>
					</div>
					<Typography className={'checkout-note'}>{t("Final prices are confirmed when your order is created. It will appear in My Orders under Awaiting confirmation.")}{' '}</Typography>
					{(shippingLoading || shippingError) && <Alert severity="info">{t(shippingLoading ? 'Loading shipping fees...' : 'Shipping fee unavailable')}</Alert>}
					{translateMessage(message) && <Alert severity="error">{translateMessage(message)}</Alert>}
					{user.memberStatus !== 'ACTIVE' && (
						<Alert severity="info">{t("An active account is required to place an order.")}</Alert>
					)}
					<Button
						variant="contained"
						type="submit"
						disabled={
							loading || fee === undefined || cart.some((item) => item.product.currency !== 'KRW') || user.memberStatus !== 'ACTIVE' || (delivery === OrderDeliveryType.DELIVERY && !address.trim())
						}
					>
						{loading ? t("Preparing order...") : t("Confirm order")}
					</Button>
					<Link href="/product">{t("Continue shopping")}</Link>
				</Stack>
			</form>
		</div>
	);
};

export default withLayoutBasic(OrderProcess);
