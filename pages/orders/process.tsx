import React, { useEffect, useRef, useState } from 'react';
import { NextPage } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useApolloClient, useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { userVar } from '../../apollo/store';
import { CREATE_ORDER, CREATE_TEST_CHECKOUT_SESSION } from '../../apollo/user/mutation';
import { GET_TEST_CHECKOUT_AVAILABILITY } from '../../apollo/user/query';
import {
	CheckoutDraft,
	PaymentStatusResult,
	checkoutKey,
	paymentIdValid,
	paymentView,
	readCheckoutDraft,
	saveCheckoutDraft,
	startPaymentPolling,
	trustedCheckoutUrl,
} from '../../libs/payment';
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

export const PaymentReturn = ({ memberId, paymentId }: { memberId: string; paymentId: string }) => {
	const client = useApolloClient();
	const [payment, setPayment] = useState<PaymentStatusResult | null>(null);
	const [stopped, setStopped] = useState(false);
	const [refresh, setRefresh] = useState(0);
	useEffect(() => {
		setPayment(null);
		setStopped(false);
		return startPaymentPolling(
			client,
			memberId,
			paymentId,
			() => userVar()._id,
			(result, done) => {
				setPayment(result);
				setStopped(done);
				if (['succeeded', 'failed'].includes(paymentView(result))) saveCheckoutDraft(memberId, null);
			},
		);
	}, [client, memberId, paymentId, refresh]);
	const view = paymentView(payment);
	const labels = {
		pending: 'Sandbox payment pending',
		succeeded: 'Sandbox payment confirmed',
		failed: 'Sandbox payment did not complete',
		unknown: 'Payment outcome not confirmed',
	};
	return (
		<div id="order-process-page">
			<Stack className="checkout-section" spacing={2}>
				<Typography variant="h5">{labels[view]}</Typography>
				<Alert severity={view === 'succeeded' ? 'success' : view === 'failed' ? 'warning' : 'info'}>
					{view === 'succeeded'
						? 'The backend verified this sandbox payment. Order processing is separate.'
						: view === 'failed'
						? 'The backend reports a declined, cancelled or expired payment. Your order remains in My Orders.'
						: 'Awaiting backend verification. Closing this page does not cancel a payment. Do not start another payment while this outcome is uncertain.'}
				</Alert>
				{payment && (
					<Typography>
						Order {payment.orderId} · {payment.currency} {(payment.amountMinor / 100).toFixed(2)}
					</Typography>
				)}
				{payment?.reconciliationStatus === 'REQUIRED' && (
					<Alert severity="warning">This payment requires manual reconciliation.</Alert>
				)}
				{stopped && view !== 'succeeded' && (
					<Button onClick={() => setRefresh((value) => value + 1)}>Check payment again</Button>
				)}
				<Link href="/orders">View My Orders</Link>
			</Stack>
		</div>
	);
};

const OrderProcess: NextPage = () => {
	const user = useReactiveVar(userVar);
	const cart = useReactiveVar(cartVar);
	const router = useRouter();
	const [delivery, setDelivery] = useState(OrderDeliveryType.DELIVERY);
	const [address, setAddress] = useState(user.memberAddress ?? '');
	const [message, setMessage] = useState('');
	const [buyerCountry, setBuyerCountry] = useState('');
	const [storedDraft, setDraft] = useState<CheckoutDraft | null>(null);
	const [draftOwner, setDraftOwner] = useState(user._id);
	const draft = draftOwner === user._id ? storedDraft : null;
	const [startingPayment, setStartingPayment] = useState(false);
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
	const [createSession] = useMutation(CREATE_TEST_CHECKOUT_SESSION);
	const { data: availabilityData } = useQuery(GET_TEST_CHECKOUT_AVAILABILITY, {
		skip: !user._id,
		fetchPolicy: 'no-cache',
		context: { queryDeduplication: false },
	});
	const availability = availabilityData?.getTestCheckoutAvailability;
	const checkoutEnabled = availability?.enabled === true;
	const countries: string[] = availability?.buyerCountries ?? [];

	/** LIFECYCLES **/
	useEffect(() => {
		setAddress(user.memberAddress ?? '');
	}, [user._id, user.memberAddress]);
	useEffect(() => {
		setDraftOwner(user._id);
		setDraft(user._id ? readCheckoutDraft(user._id) : null);
		setBuyerCountry('');
		setMessage('');
	}, [user._id]);

	const continuePayment = async (saved: CheckoutDraft, memberId: string) => {
		const response = await createSession({
			variables: {
				input: {
					orderId: saved.orderId,
					idempotencyKey: saved.idempotencyKey,
					buyerCountry: saved.buyerCountry,
				},
			},
		});
		if (userVar()._id !== memberId) return;
		const session = response.data?.createTestCheckoutSession;
		if (
			!session ||
			!paymentIdValid(session.paymentId) ||
			session.environment !== 'SANDBOX' ||
			session.currency !== 'USD'
		) {
			throw new Error('Sandbox checkout could not be confirmed. Your existing order is preserved.');
		}
		const next = { ...saved, paymentId: session.paymentId };
		saveCheckoutDraft(memberId, next);
		setDraft(next);
		if (session.checkoutUrl) {
			if (!trustedCheckoutUrl(session.checkoutUrl)) throw new Error('The checkout address could not be verified.');
			window.location.assign(session.checkoutUrl);
		} else await router.push({ pathname: '/orders/process', query: { paymentId: session.paymentId } });
	};
	const retryPayment = async () => {
		if (!draft || ordering.current || !checkoutEnabled) return;
		ordering.current = true;
		setStartingPayment(true);
		setMessage('');
		try {
			await continuePayment(draft, user._id);
		} catch {
			if (userVar()._id === user._id)
				setMessage('Checkout could not be confirmed. Retry uses the same order and payment request.');
		} finally {
			ordering.current = false;
			setStartingPayment(false);
		}
	};

	/** HANDLERS **/
	const confirmOrderHandler = async (event: React.FormEvent) => {
		event.preventDefault();
		if (ordering.current || draft || !cart.length) return;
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
		if (checkoutEnabled && !countries.includes(buyerCountry)) {
			setMessage('Select the buyer country for sandbox checkout.');
			return;
		}
		ordering.current = true;
		setMessage('');
		const orderedItems = [...cart];
		const memberId = user._id;
		let orderCreated = false;
		try {
			const requestKey = checkoutEnabled ? checkoutKey() : '';
			const response = await createOrder({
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
			if (checkoutEnabled) {
				const saved = { orderId: response.data.createOrder._id, idempotencyKey: requestKey, buyerCountry };
				saveCheckoutDraft(memberId, saved);
				setDraft(saved);
				setStartingPayment(true);
				await continuePayment(saved, memberId);
			} else await router.push('/orders');
		} catch (err: any) {
			if (userVar()._id === memberId)
				setMessage(
					orderCreated
						? 'Your order was created, but checkout could not be confirmed. Resume below or open My Orders.'
						: err.message,
				);
		} finally {
			ordering.current = false;
			setStartingPayment(false);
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

	const returnId = typeof router.query?.paymentId === 'string' ? router.query.paymentId : draft?.paymentId;
	if (returnId) return <PaymentReturn key={`${user._id}:${returnId}`} memberId={user._id} paymentId={returnId} />;
	if (draft)
		return (
			<div id="order-process-page">
				<Stack className="checkout-section" spacing={2}>
					<Typography variant="h5">Your order has been created</Typography>
					<Typography>Resume the same sandbox payment request without creating another order.</Typography>
					{message && <Alert severity="warning">{message}</Alert>}
					<Button disabled={!checkoutEnabled || startingPayment} onClick={retryPayment}>
						Resume sandbox checkout
					</Button>
					<Link href="/orders">View My Orders</Link>
				</Stack>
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
							<Typography>
								{checkoutEnabled ? 'PortOne sandbox checkout' : 'Payment integration coming soon'}
							</Typography>
							<Typography className={'checkout-note'}>
								{checkoutEnabled
									? 'Test payments only. The backend must verify payment before confirmation.'
									: 'Online payment is not integrated. No payment is collected when you confirm this order.'}
							</Typography>
						</div>
						{checkoutEnabled && (
							<TextField
								select
								required
								label="Buyer country"
								value={buyerCountry}
								onChange={(event) => setBuyerCountry(event.target.value)}
								disabled={loading || startingPayment}
							>
								{countries.map((country) => (
									<MenuItem key={country} value={country}>
										{country}
									</MenuItem>
								))}
							</TextField>
						)}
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
							loading ||
							startingPayment ||
							user.memberStatus !== 'ACTIVE' ||
							(checkoutEnabled && !countries.includes(buyerCountry)) ||
							(delivery === OrderDeliveryType.DELIVERY && !address.trim())
						}
					>
						{loading || startingPayment
							? 'Preparing order...'
							: checkoutEnabled
							? 'Confirm order and continue to sandbox'
							: 'Confirm order'}
					</Button>
					<Link href="/product">Continue shopping</Link>
				</Stack>
			</form>
		</div>
	);
};

export default withLayoutBasic(OrderProcess);
