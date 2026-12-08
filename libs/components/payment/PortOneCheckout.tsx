import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useApolloClient, useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { CANCEL_ORDER_PAYMENT, PREPARE_ORDER_PAYMENT, VERIFY_ORDER_PAYMENT } from '../../../apollo/user/mutation';
import { GET_ORDER_PAYMENT } from '../../../apollo/user/query';
import { userVar } from '../../../apollo/store';
import { formatMoney } from '../../money';
import { asPhoneNumber, portoneConfigured, requestKakaoPayment } from '../../payment/portone';
import { sweetConfirmAlert, sweetTopSmallSuccessAlert } from '../../sweetAlert';
import { finishCheckoutCart } from '../../cart';
import { translateMessage } from '../../i18n';
import { refreshOrderPoints } from '../../order';
import { Order } from '../../types/order/order';

interface OrderPayment {
	order: Order;
	status: string;
	verifiedSuccess: boolean;
	cancellationPending: boolean;
	checkoutAvailable: boolean;
}

const PortOneCheckout = ({
	order,
	initialPayment,
	paymentReturn,
}: {
	order: Order;
	initialPayment?: OrderPayment;
	paymentReturn?: boolean;
}) => {
	const { t, i18n } = useTranslation('common');
	const client = useApolloClient();
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const [updated, setUpdated] = useState<OrderPayment>();
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const active = useRef(false);
	const handledReturn = useRef(false);
	const redirected = useRef(false);
	const freeOrder = order.currency === 'KRW' && order.orderTotal === 0;
	const variables = { orderId: order._id };
	const context = { handleErrorsLocally: true };
	const { data, loading } = useQuery(GET_ORDER_PAYMENT, {
		variables,
		context,
		fetchPolicy: 'no-cache',
		skip: freeOrder || Boolean(initialPayment) || order.memberId !== user._id,
	});
	const [prepare] = useMutation(PREPARE_ORDER_PAYMENT, { context });
	const [verify] = useMutation(VERIFY_ORDER_PAYMENT, { context });
	const [cancel] = useMutation(CANCEL_ORDER_PAYMENT, { context });
	const payment: OrderPayment | undefined = updated ?? initialPayment ?? data?.getOrderPayment;

	const paid = payment?.status === 'PAID' && payment.verifiedSuccess;
	const cancelled = payment?.order.orderStatus === 'CANCELLED';
	const confirmed =
		paid &&
		!payment.cancellationPending &&
		['CONFIRMED', 'PROCESS', 'COMPLETED', 'FINISHED'].includes(payment.order.orderStatus);

	useEffect(() => {
		if (
			payment?.order._id !== order._id ||
			payment.order.memberId !== order.memberId ||
			userVar()._id !== order.memberId
		)
			return;
		if (cancelled) finishCheckoutCart(order.memberId, order._id, false);
		if (!confirmed || redirected.current) return;
		redirected.current = true;
		finishCheckoutCart(order.memberId, order._id, true);
		void router
			.replace('/orders')
			.then((navigated) => {
				if (navigated && userVar()._id === order.memberId)
					void sweetTopSmallSuccessAlert('Payment successful! Your order has been placed.');
			})
			.catch(() => undefined);
	}, [cancelled, confirmed, order._id, order.memberId, payment, router]);

	const stillOwner = () => userVar()._id === order.memberId;
	const accept = (result: OrderPayment | undefined) => {
		if (stillOwner() && result?.order._id === order._id && result.order.memberId === order.memberId) {
			setUpdated(result);
			if (result.order.orderStatus === 'CONFIRMED' || result.order.orderStatus === 'CANCELLED')
				void refreshOrderPoints(client, order.memberId);
			return result;
		}
	};

	const check = async () => accept((await verify({ variables })).data?.verifyOrderPayment);

	const run = async (work: () => Promise<unknown>) => {
		if (active.current || !stillOwner()) return;
		active.current = true;
		setBusy(true);
		setMessage('');
		try {
			await work();
		} catch (error) {
			if (stillOwner())
				setMessage(error instanceof Error ? error.message : 'Payment could not be checked. Please try again.');
		} finally {
			active.current = false;
			if (stillOwner()) setBusy(false);
		}
	};

	useEffect(() => {
		if (
			freeOrder ||
			confirmed ||
			handledReturn.current ||
			(!paymentReturn &&
				initialPayment?.status !== 'READY' &&
				initialPayment?.status !== 'PENDING' &&
				!(initialPayment?.verifiedSuccess && ['PLACED', 'PAUSE'].includes(initialPayment.order.orderStatus)))
		)
			return;
		handledReturn.current = true;
		void run(check);
	}, [confirmed, freeOrder, paymentReturn, initialPayment?.status]);

	const pay = () =>
		run(async () => {
			if (paid || !payment?.checkoutAvailable || !portoneConfigured) return;
			const prepared = (await prepare({ variables })).data?.prepareOrderPayment;
			if (!stillOwner() || !prepared) return;
			const locale = router.locale && router.locale !== router.defaultLocale ? `/${router.locale}` : '';
			const redirectUrl = new URL(`${router.basePath ?? ''}${locale}/orders/process`, window.location.origin);
			redirectUrl.searchParams.set('orderId', order._id);
			const result = await requestKakaoPayment(prepared, redirectUrl.toString(), {
				fullName: user.memberFullName || undefined,
				phoneNumber: asPhoneNumber(user.memberPhone),
			});
			if (!stillOwner()) return;
			const verified = await check();
			if (result?.code && !verified?.verifiedSuccess) setMessage('Payment was not completed.');
		});

	const cancelPayment = () =>
		run(async () => {
			if (!(await sweetConfirmAlert(t('Cancel this payment?'))) || !stillOwner()) return;
			accept((await cancel({ variables })).data?.cancelOrderPayment);
		});

	if (user._id !== order.memberId) return null;
	const saved = payment?.order ?? order;
	const statusMessage =
		saved.orderStatus === 'CANCELLED'
			? 'Order cancelled'
			: freeOrder
			? 'No payment is required for this order.'
			: payment?.cancellationPending
			? 'Payment cancellation pending'
			: payment?.verifiedSuccess
			? 'Payment confirmed by the payment provider.'
			: payment?.status === 'CANCELLED'
			? 'Payment cancelled.'
			: payment?.status === 'REVIEW_REQUIRED'
			? 'This saved payment requires assistance. Contact support before paying again.'
			: payment?.status === 'PENDING'
			? 'Payment is still pending. Use Check payment status to check again.'
			: payment?.status === 'FAILED'
			? 'Payment failed'
			: !payment?.checkoutAvailable || !portoneConfigured
			? 'Payment is temporarily unavailable.'
			: 'Your order is saved. Payment has not been confirmed.';

	return (
		<div id="order-process-page">
			<Stack component="section" className="checkout-section kakao-checkout" spacing={2} aria-labelledby="kakao-title">
				<Typography variant="h5" id="kakao-title">
					{t('Your order has been created')}
				</Typography>
				<Alert severity={payment?.verifiedSuccess && !payment.cancellationPending ? 'success' : 'info'}>
					{t(loading ? 'Checking payment status...' : statusMessage)}
				</Alert>
				{message && <Alert severity="warning">{translateMessage(message)}</Alert>}
				<Typography>
					{t('Order number')}: {saved.orderNumber ?? 'GX-' + saved._id.toUpperCase()}
				</Typography>
				<Typography>
					{t('Fulfillment')}: {t(order.orderDeliveryType === 'PICKUP' ? 'Pickup' : 'Delivery')}
				</Typography>
				{order.orderAddress && (
					<Typography>
						{t('Delivery address')}: {order.orderAddress}
					</Typography>
				)}
				<div className="checkout-total-row">
					<span>{t('Delivery fee')}</span>
					<strong>{formatMoney(order.orderDelivery, order.currency, i18n.language)}</strong>
				</div>
				<div className="checkout-total-row checkout-total">
					<span>{t('Total payment amount')}</span>
					<strong>{formatMoney(order.orderTotal, order.currency, i18n.language)}</strong>
				</div>
				{!freeOrder && !paid && payment?.checkoutAvailable && portoneConfigured && (
					<Button
						variant="contained"
						disabled={busy}
						onClick={() => {
							void pay();
						}}
					>
						{t('Pay with KakaoPay')}
					</Button>
				)}
				{!freeOrder &&
					payment?.verifiedSuccess &&
					!payment.cancellationPending &&
					['PLACED', 'PAUSE'].includes(payment.order.orderStatus) && (
						<Button
							disabled={busy}
							onClick={() => {
								void cancelPayment();
							}}
						>
							{t('Cancel payment')}
						</Button>
					)}
				{!freeOrder && !confirmed && payment?.status !== 'REVIEW_REQUIRED' && (
					<Button
						disabled={busy || loading}
						onClick={() => {
							void run(check);
						}}
					>
						{t('Check payment status')}
					</Button>
				)}
				<Link href={`/orders/${order._id}`}>{t('View Order')}</Link>
				<Link href="/orders">{t('View My Orders')}</Link>
			</Stack>
		</div>
	);
};

export default PortOneCheckout;
