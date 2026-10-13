import React, { useEffect, useRef, useState } from 'react';
import { NextPage } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useMutation, useReactiveVar } from '@apollo/client';
import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { userVar } from '../../apollo/store';
import { CREATE_ORDER } from '../../apollo/user/mutation';
import { cartVar, clearPurchasedCart } from '../../libs/cart';
import { OrderDeliveryType } from '../../libs/enums/order.enum';
import { imageUrl } from '../../libs/uploads';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const OrderProcess: NextPage = () => {
	const user = useReactiveVar(userVar);
	const cart = useReactiveVar(cartVar);
	const router = useRouter();
	const [delivery, setDelivery] = useState(OrderDeliveryType.DELIVERY);
	const [address, setAddress] = useState(user.memberAddress ?? '');
	const [message, setMessage] = useState('');
	const ordering = useRef(false);
	const subtotal = cart.reduce((total, item) => total + item.product.productPrice * item.itemQuantity, 0);
	const fee =
		delivery === OrderDeliveryType.PICKUP
			? 0
			: cart.some((item) => ['CHAIR', 'DESK'].includes(item.product.productType))
			? 15
			: subtotal < 100
			? 5
			: 0;

	/** APOLLO REQUESTS **/
	const [createOrder, { loading }] = useMutation(CREATE_ORDER);

	/** LIFECYCLES **/
	useEffect(() => {
		setAddress(user.memberAddress ?? '');
	}, [user._id, user.memberAddress]);

	/** HANDLERS **/
	const confirmOrderHandler = async (event: React.FormEvent) => {
		event.preventDefault();
		if (ordering.current || !cart.length) return;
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
		try {
			await createOrder({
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
			clearPurchasedCart(orderedItems, memberId);
			if (userVar()._id === memberId) await router.push('/orders');
		} catch (err: any) {
			setMessage(err.message);
		} finally {
			ordering.current = false;
		}
	};

	if (!user._id)
		return (
			<div id="order-process-page">
				<Alert severity="info">
					<Link href="/account/join?referrer=/orders/process">Log in to continue with your order.</Link>
				</Alert>
			</div>
		);

	if (!cart.length)
		return (
			<div id="order-process-page" className={'checkout-empty'}>
				<Typography variant="h5">Your basket is empty</Typography>
				<Typography>Add products before continuing with your order.</Typography>
				<Link href="/product">Browse products</Link>
			</div>
		);

	return (
		<div id="order-process-page">
			<form className={'checkout-layout'} onSubmit={confirmOrderHandler}>
				<Stack className={'checkout-left'} spacing={3}>
					<section className={'checkout-section'} aria-labelledby="checkout-products-title">
						<Typography variant="h6" id="checkout-products-title">
							Your products
						</Typography>
						<Typography className={'checkout-note'}>
							Use the basket in the header to change quantities or remove products.
						</Typography>
						{cart.map(({ product, itemQuantity }) => (
							<div className={'checkout-product'} key={product._id}>
								<img src={imageUrl(product.productImages[0])} alt={product.productName} />
								<Stack className={'checkout-product-info'}>
									<Link href={{ pathname: '/product/detail', query: { id: product._id } }}>{product.productName}</Link>
									<Typography>
										Quantity: {itemQuantity} · ${product.productPrice.toFixed(2)} each
									</Typography>
								</Stack>
								<strong className={'checkout-line-total'}>${(product.productPrice * itemQuantity).toFixed(2)}</strong>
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
							Fulfillment
						</Typography>
						<TextField
							select
							label="Fulfillment"
							value={delivery}
							disabled={loading}
							onChange={(event) => setDelivery(event.target.value as OrderDeliveryType)}
						>
							<MenuItem value={OrderDeliveryType.DELIVERY}>Delivery</MenuItem>
							<MenuItem value={OrderDeliveryType.PICKUP}>Pickup</MenuItem>
						</TextField>
						{delivery === OrderDeliveryType.DELIVERY && (
							<TextField
								required
								fullWidth
								label="Delivery address"
								autoComplete="street-address"
								value={address}
								disabled={loading}
								onChange={(event) => setAddress(event.target.value)}
							/>
						)}
						{delivery === OrderDeliveryType.PICKUP && (
							<Typography className={'checkout-note'}>Pickup at the shop. No delivery address is needed.</Typography>
						)}
					</Stack>
					<section className={'checkout-section'} aria-labelledby="checkout-payment-title">
						<Typography variant="h6" id="checkout-payment-title">
							Payment method
						</Typography>
						<div className={'checkout-payment'}>
							<Typography>Payment integration coming soon</Typography>
							<Typography className={'checkout-note'}>
								Online payment is not integrated. No payment is collected when you confirm this order.
							</Typography>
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
						Order summary
					</Typography>
					<div className={'checkout-total-row'}>
						<span>Subtotal</span>
						<strong>${subtotal.toFixed(2)}</strong>
					</div>
					<div className={'checkout-total-row'}>
						<span>{delivery === OrderDeliveryType.PICKUP ? 'Pickup' : 'Delivery fee'}</span>
						<strong>{fee ? `$${fee.toFixed(2)}` : 'FREE'}</strong>
					</div>
					<div className={'checkout-total-row checkout-total'}>
						<span>Estimated total</span>
						<strong>${(subtotal + fee).toFixed(2)}</strong>
					</div>
					<Typography className={'checkout-note'}>
						Final prices are confirmed when your order is created. It will appear in My Orders under Awaiting
						confirmation.
					</Typography>
					{message && <Alert severity="error">{message}</Alert>}
					{user.memberStatus !== 'ACTIVE' && (
						<Alert severity="info">An active account is required to place an order.</Alert>
					)}
					<Button
						variant="contained"
						type="submit"
						disabled={
							loading || user.memberStatus !== 'ACTIVE' || (delivery === OrderDeliveryType.DELIVERY && !address.trim())
						}
					>
						{loading ? 'Creating order...' : 'Confirm order'}
					</Button>
					<Link href="/product">Continue shopping</Link>
				</Stack>
			</form>
		</div>
	);
};

export default withLayoutBasic(OrderProcess);
