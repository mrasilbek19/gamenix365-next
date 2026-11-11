import { formatMoney } from '../../money';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { DefaultContext, useApolloClient, useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { GET_KAKAOPAY_PAYMENT_STATUS, GET_KAKAOPAY_TEST_AVAILABILITY } from '../../../apollo/user/query';
import { APPROVE_KAKAOPAY_PAYMENT, CANCEL_KAKAOPAY_PAYMENT, PREPARE_KAKAOPAY_CHECKOUT, VERIFY_KAKAOPAY_PAYMENT } from '../../../apollo/user/mutation';
import { userVar } from '../../../apollo/store';
import { DirectKakaoPayReturn, KakaoPayPaymentStatus, directKakaoPayRedirect, isVerifiedKakaoPayPayment, isSettledKakaoPayPayment, isRetryableKakaoPayPreparation, pollKakaoPayVerification, requestKakaoPay } from '../../payment/kakaopay';
import { sweetConfirmAlert } from '../../sweetAlert';
import { Order } from '../../types/order/order';

const KakaoPayCheckout = ({ order, paymentReturn }: { order: Order; paymentReturn?: DirectKakaoPayReturn | null }) => {
	const { t, i18n } = useTranslation('common');
	const client = useApolloClient();
	const user = useReactiveVar(userVar);
	const [prepareCheckout] = useMutation(PREPARE_KAKAOPAY_CHECKOUT, { context: { handleErrorsLocally: true } as DefaultContext });
	const [approvePayment] = useMutation(APPROVE_KAKAOPAY_PAYMENT, { context: { handleErrorsLocally: true } as DefaultContext });
	const [cancelPayment] = useMutation(CANCEL_KAKAOPAY_PAYMENT, { context: { handleErrorsLocally: true } as DefaultContext });
	const [verifyPayment] = useMutation(VERIFY_KAKAOPAY_PAYMENT, { context: { handleErrorsLocally: true } as DefaultContext });
	const [storedPayment, setPayment] = useState<KakaoPayPaymentStatus | null>(null);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const generation = useRef(0);
	const active = useRef(false);
	const polling = useRef<AbortController | null>(null);
	const requests = useRef(new AbortController());
	const renderedScope = useRef('');
	renderedScope.current = `${user._id}:${order._id}`;
	const ownerId = user._id;
	const returned = useRef<(DirectKakaoPayReturn & { ownerId: string; handled: boolean }) | null>(null);
	if (paymentReturn && (!returned.current || returned.current.orderId !== paymentReturn.orderId || returned.current.ownerId !== ownerId || returned.current.state !== paymentReturn.state || returned.current.pgToken !== paymentReturn.pgToken))
		returned.current = { ...paymentReturn, ownerId, handled: false };
	const payment = storedPayment?.orderId === order._id && storedPayment.order?._id === order._id && storedPayment.order.memberId === ownerId ? storedPayment : null;
	const current = (value: number) => generation.current === value && userVar()._id === ownerId && renderedScope.current === `${ownerId}:${order._id}`;
	const accept = (value: KakaoPayPaymentStatus, scope: number) => {
		if (!current(scope)) return;
		if (value?.orderId !== order._id || value.order?._id !== order._id || value.order.memberId !== ownerId || !['DIRECT', 'PORTONE'].includes(value.provider))
			throw new Error('Payment details could not be verified. Please check your saved order.');
		setPayment(value);
		if (isVerifiedKakaoPayPayment(value) || value.status === 'CANCELLED') setMessage('');
	};
	const request = <T,>(run: (signal: AbortSignal) => Promise<T>, signal = requests.current.signal) => requestKakaoPay(run, signal);
	const verify = async (scope: number, signal = requests.current.signal) => {
		const result = await request(signal => verifyPayment({ variables: { orderId: order._id }, context: { handleErrorsLocally: true, fetchOptions: { signal } } }), signal);
		const value = result.data?.verifyKakaoPayPayment;
		if (!value) throw new Error('Payment status could not be checked. Your order is saved; do not place it again.');
		accept(value, scope);
		return value as KakaoPayPaymentStatus;
	};
	const poll = async (scope: number) => {
		polling.current?.abort();
		const controller = new AbortController();
		polling.current = controller;
		const outcome = await pollKakaoPayVerification({ verify: signal => verify(scope, signal), onStatus: value => accept(value, scope),
			isCurrent: () => current(scope), signal: controller.signal });
		if (outcome === 'pending' && current(scope)) setMessage('Payment is still pending. Use Check payment status to check again.');
		return outcome;
	};
	const refreshStatus = async (scope = generation.current, verifySaved = false) => {
		if (active.current || order.memberId !== ownerId) return;
		active.current = true;
		setBusy(true);
		setMessage('');
		try {
			const result = await request(signal => client.query({ query: GET_KAKAOPAY_PAYMENT_STATUS, variables: { orderId: order._id },
				fetchPolicy: 'no-cache', context: { handleErrorsLocally: true, queryDeduplication: false, fetchOptions: { signal } } }));
			if (!current(scope)) return;
			const value = result.data?.getKakaoPayPaymentStatus;
			accept(value, scope);
			if (value.provider !== 'DIRECT') return;
			const callback = returned.current?.ownerId === ownerId && returned.current.orderId === order._id ? returned.current : null;
			if (callback && !callback.handled) {
				if (isVerifiedKakaoPayPayment(value)) callback.handled = true;
				else if (callback.outcome === 'approve') {
					const result = await request(signal => approvePayment({ variables: { orderId: order._id, state: callback.state, pgToken: callback.pgToken }, context: { handleErrorsLocally: true, fetchOptions: { signal } } }));
					if (!current(scope)) return;
					const approved = result.data?.approveKakaoPayPayment;
					accept(approved, scope);
					callback.handled = true;
					if (approved.paymentId && !isSettledKakaoPayPayment(approved) && approved.status !== 'READY' && !isRetryableKakaoPayPreparation(approved)) await poll(scope);
					return;
				} else {
					callback.handled = true;
					setMessage('The payment window did not confirm completion. Check the saved payment status before retrying.');
				}
			} else if (paymentReturn !== undefined && !callback && !isVerifiedKakaoPayPayment(value)) {
				setMessage('The payment return could not be verified. Check your saved payment status.');
			}
			if (value.paymentId && !isRetryableKakaoPayPreparation(value) && value.status !== 'READY' && !isSettledKakaoPayPayment(value)) await poll(scope);
			else if (verifySaved && value.paymentId && !isRetryableKakaoPayPreparation(value)) await verify(scope);
		} catch (error: any) {
			if (current(scope)) setMessage(error.message);
		} finally {
			if (current(scope)) { active.current = false; setBusy(false); }
		}
	};
	useEffect(() => {
		const scope = ++generation.current;
		active.current = false;
		requests.current = new AbortController();
		setPayment(null);
		if (order.memberId === ownerId) void refreshStatus(scope);
		return () => { generation.current++; polling.current?.abort(); requests.current.abort(); };
	}, [client, order._id, ownerId, paymentReturn]);

	const { data, loading, error, refetch } = useQuery(GET_KAKAOPAY_TEST_AVAILABILITY, {
		fetchPolicy: 'no-cache', context: { handleErrorsLocally: true },
	});
	const availability = data?.getKakaoPayTestAvailability;
	const paid = isVerifiedKakaoPayPayment(payment);
	const retryable = isRetryableKakaoPayPreparation(payment);
	const uncertain = !retryable && (payment?.cancellationPending || payment?.status === 'PENDING' || (payment?.status === 'PAID' && !paid));
	const providerMismatch = Boolean(payment && payment.provider !== 'DIRECT');
	const terminalClaim = payment?.status === 'CANCELLED' || payment?.status === 'FAILED' && !retryable;
	const approvalPending = returned.current?.ownerId === ownerId && returned.current.orderId === order._id && returned.current.outcome === 'approve' && !returned.current.handled;
	const pay = async () => {
		if (active.current || !availability?.enabled || availability.provider !== 'DIRECT' || !payment || paid || uncertain || providerMismatch || approvalPending || terminalClaim || order.currency !== 'KRW' || order.memberId !== ownerId || order.orderStatus !== 'PAUSE') return;
		const scope = generation.current;
		active.current = true;
		setBusy(true);
		setMessage('');
		try {
			if (payment.paymentId) {
				const existing = await verify(scope);
				if (!current(scope) || isVerifiedKakaoPayPayment(existing) || existing.status === 'CANCELLED' || existing.status === 'FAILED' && !isRetryableKakaoPayPreparation(existing)) return;
				if (!isRetryableKakaoPayPreparation(existing) && (existing.status === 'PENDING' || existing.status === 'PAID' || existing.cancellationPending)) { await poll(scope); return; }
			}
			const result = await request(signal => prepareCheckout({ variables: { orderId: order._id }, context: { handleErrorsLocally: true, fetchOptions: { signal } } }));
			if (!current(scope)) return;
			const session = result.data?.prepareKakaoPayCheckout;
			if (!session || session.orderId !== order._id) throw new Error('Payment details could not be verified. Please check your saved order.');
			const redirect = directKakaoPayRedirect(session, window.navigator.userAgent);
			accept({ orderId: order._id, provider: 'DIRECT', paymentId: session.paymentId, status: 'READY', verifiedSuccess: false, paidAt: null, cancellationPending: false, preparationRetryable: false, preparationError: null, order }, scope);
			window.location.assign(redirect);
		} catch (error: any) {
			if (current(scope)) setMessage(error.message);
		} finally {
			if (current(scope)) { active.current = false; setBusy(false); }
		}
	};
	const cancel = async () => {
		if (active.current || !payment || payment.provider !== 'DIRECT' || !paid || payment.cancellationPending || order.orderStatus !== 'PAUSE') return;
		const scope = generation.current;
		active.current = true;
		setBusy(true);
		try {
			if (!(await sweetConfirmAlert(t('Cancel this payment?'))) || !current(scope)) return;
			const result = await request(signal => cancelPayment({ variables: { orderId: order._id }, context: { handleErrorsLocally: true, fetchOptions: { signal } } }));
			if (!current(scope)) return;
			accept(result.data?.cancelKakaoPayPayment, scope);
		} catch (error: any) {
			if (current(scope)) setMessage(error.message);
		} finally {
			if (current(scope)) { active.current = false; setBusy(false); }
		}
	};
	if (order.memberId !== ownerId) return null;

	return (
		<div id="order-process-page">
			<Stack component="section" className={'checkout-section kakao-checkout'} spacing={2} aria-labelledby="kakao-title">
				<Typography variant="h5" id="kakao-title">{t('Your order has been created')}</Typography>
				{payment?.cancellationPending ? <Alert severity="warning">{t('Payment cancellation is pending. Check its status before retrying.')}</Alert> : paid ? <Alert severity="success">{t('Payment confirmed by the payment provider.')}</Alert>
					: <Alert severity="info">{t(uncertain ? 'Payment is pending. Check its status before retrying.' : 'Your order is saved. Payment has not been confirmed.')}</Alert>}
				{payment?.status === 'FAILED' && !retryable && <Alert severity="warning">{t('Payment is unavailable for this saved order. Check its status or contact the shop.')}</Alert>}
				{payment?.status === 'CANCELLED' && <Alert severity="warning">{t('This payment was cancelled. Contact the shop before placing a new order.')}</Alert>}
				{busy && <Typography role="status">{t('Checking payment status...')}</Typography>}
				{message && <Alert severity="warning">{t(message)}</Alert>}
				{payment?.preparationError && <Alert severity="warning">{t(payment.preparationError)}</Alert>}
				{providerMismatch && !paid && <Alert severity="warning">{t('Payment is unavailable for this saved order. Check its status or contact the shop.')}</Alert>}
				<Typography>{t('Order number')}: {order._id}</Typography>
				<Typography>{t('Fulfillment')}: {t(order.orderDeliveryType === 'PICKUP' ? 'Pickup' : 'Delivery')}</Typography>
				{order.orderAddress && <Typography>{t('Delivery address')}: {order.orderAddress}</Typography>}
				<div className={'checkout-total-row'}>
					<span>{t('Delivery fee')}</span><strong>{formatMoney(order.orderDelivery, order.currency, i18n.language)}</strong>
				</div>
				<div className={'checkout-total-row checkout-total'}>
					<span>{t('Total payment amount')}</span><strong>{formatMoney(order.orderTotal, order.currency, i18n.language)}</strong>
				</div>
				<Typography variant="h6">{t('KakaoPay test payment')}</Typography>
				{!paid && (loading ? <Typography role="status">{t('Checking payment availability...')}</Typography> : error || !availability ? (
					<Alert severity="warning" action={<Button onClick={() => { void refetch().catch(() => undefined); }}>{t('Retry')}</Button>}>
						{t('Payment availability could not be checked. Your order is saved; do not place it again.')}
					</Alert>
				) : availability.enabled ? <Alert severity="info">{t('Continue to KakaoPay to request a test payment.')}</Alert> : (
					<Alert severity="warning" action={<Button onClick={() => { void refetch().catch(() => undefined); }}>{t('Retry')}</Button>}>
						{t('KakaoPay test payments are unavailable for this store. Your order is saved.')}
					</Alert>
				))}
				<Button variant="contained" disabled={busy || loading || !availability?.enabled || !payment || paid || uncertain || providerMismatch || approvalPending || terminalClaim || order.currency !== 'KRW' || order.orderStatus !== 'PAUSE' || availability?.provider !== 'DIRECT'} onClick={() => { void pay(); }}>
					{t(payment?.cancellationPending ? 'Payment cancellation pending' : paid ? 'Payment confirmed' : availability?.enabled ? 'Pay with KakaoPay' : 'KakaoPay is currently unavailable')}
				</Button>
				{paid && payment?.provider === 'DIRECT' && !payment.cancellationPending && order.orderStatus === 'PAUSE' && <Button disabled={busy} onClick={() => { void cancel(); }}>{t('Cancel payment')}</Button>}
				{(!payment || payment.provider === 'DIRECT') && <Button disabled={busy} onClick={() => { void refreshStatus(generation.current, true); }}>{t('Check payment status')}</Button>}
				<Link href="/orders">{t('View My Orders')}</Link>
			</Stack>
		</div>
	);
};

export default KakaoPayCheckout;
