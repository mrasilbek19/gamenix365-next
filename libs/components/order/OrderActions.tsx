import React, { useState } from 'react';
import Link from 'next/link';
import { useApolloClient, useMutation } from '@apollo/client';
import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { CANCEL_ORDER, CONFIRM_RECEIPT, UPDATE_FULFILLMENT } from '../../../apollo/user/order';
import { userVar } from '../../../apollo/store';
import { refreshOrderPoints } from '../../order';
import { UPDATE_ORDER } from '../../../apollo/user/mutation';
import { FulfillmentStatus, OrderStatus } from '../../enums/order.enum';
import { Order } from '../../types/order/order';
import { translateMessage } from '../../i18n';
import { sweetConfirmAlert } from '../../sweetAlert';

const actionLabels: Partial<Record<FulfillmentStatus, string>> = {
	PREPARING: 'Start preparing',
	PACKED: 'Mark as packed',
	SHIPPED: 'Register shipment',
	OUT_FOR_DELIVERY: 'Mark out for delivery',
	DELIVERED: 'Mark delivered',
	READY_FOR_PICKUP: 'Mark ready for pickup',
	PICKED_UP: 'Confirm pickup',
	DELIVERY_FAILED: 'Record delivery failure',
};

const OrderActions = ({
	order,
	manage = false,
	refresh,
	orderCard = false,
}: {
	order: Order;
	manage?: boolean;
	refresh: () => Promise<unknown>;
	orderCard?: boolean;
}) => {
	const { t } = useTranslation('common');
	const client = useApolloClient();
	const [message, setMessage] = useState('');
	const [busy, setBusy] = useState(false);
	const [status, setStatus] = useState<FulfillmentStatus | ''>('');
	const [carrierName, setCarrierName] = useState('');
	const [trackingNumber, setTrackingNumber] = useState('');
	const [trackingUrl, setTrackingUrl] = useState('');
	const [eta, setEta] = useState('');
	const [cancel] = useMutation(CANCEL_ORDER, { context: { handleErrorsLocally: true } });
	const [receipt] = useMutation(CONFIRM_RECEIPT, { context: { handleErrorsLocally: true } });
	const [fulfill] = useMutation(UPDATE_FULFILLMENT, { context: { handleErrorsLocally: true } });
	const [legacyConfirm] = useMutation(UPDATE_ORDER, { context: { handleErrorsLocally: true } });
	const shipment = status === FulfillmentStatus.SHIPPED;

	const run = async (action: () => Promise<unknown>, prompt?: string) => {
		if (busy) return;
		setMessage('');
		setBusy(true);
		try {
			if (prompt && !(await sweetConfirmAlert(prompt))) return;
			const memberId = userVar()._id;
			await action();
			if (!manage) void refreshOrderPoints(client, memberId);
			await refresh();
			setStatus('');
		} catch (err) {
			setMessage(err instanceof Error ? err.message : 'Something went wrong!');
			await refresh().catch(() => undefined);
		} finally {
			setBusy(false);
		}
	};

	return (
		<Stack spacing={2}>
			{message && <Alert severity="error">{translateMessage(message)}</Alert>}
			{order.refundPending && (
				<Alert severity="info">{t('Cancellation requested. Refund verification is pending.')}</Alert>
			)}
			<div className="order-actions">
				{order.canPay && (
					<Button
						component={Link}
						href={`/orders/process?orderId=${order._id}`}
						variant={orderCard ? 'outlined' : 'contained'}
					>
						{t(
							order.paymentStatus === 'PAID' || order.paymentStatus === 'PENDING'
								? 'Check payment status'
								: orderCard
								? 'Pay now'
								: 'Complete Payment',
						)}
					</Button>
				)}
				{order.canConfirmOrder && (
					<Button
						variant={orderCard ? 'outlined' : 'contained'}
						disabled={busy}
						onClick={() =>
							void run(
								() => legacyConfirm({ variables: { input: { _id: order._id, orderStatus: OrderStatus.PROCESS } } }),
								'Confirm this order?',
							)
						}
					>
						{t('Confirm order')}
					</Button>
				)}
				{order.canConfirmReceipt && (
					<Button
						variant={orderCard ? 'outlined' : 'contained'}
						disabled={busy}
						onClick={() =>
							void run(() => receipt({ variables: { orderId: order._id } }), 'Mark this order as received?')
						}
					>
						{t('Mark as received')}
					</Button>
				)}
				{order.canCancel && (
					<Button
						variant="outlined"
						disabled={busy}
						onClick={() =>
							void run(
								() => cancel({ variables: { orderId: order._id, manage } }),
								order.refundPending ? undefined : 'Cancel this order?',
							)
						}
					>
						{t(order.refundPending ? 'Check refund status' : 'Cancel Order')}
					</Button>
				)}
			</div>
			{manage && Boolean(order.fulfillmentActions?.length) && (
				<Stack
					component="form"
					spacing={2}
					onSubmit={(event: React.FormEvent) => {
						event.preventDefault();
						if (!status || !order.fulfillmentActions?.includes(status)) return;
						void run(() =>
							fulfill({
								variables: {
									input: {
										orderId: order._id,
										status,
										...(shipment
											? {
													carrierName: carrierName.trim(),
													trackingNumber: trackingNumber.trim(),
													trackingUrl: trackingUrl.trim() || undefined,
													estimatedDeliveryAt: eta ? new Date(eta).toISOString() : undefined,
											  }
											: {}),
									},
								},
							}),
						);
					}}
				>
					<TextField
						select
						label={t('Fulfillment action')}
						value={status}
						onChange={(event) => setStatus(event.target.value as FulfillmentStatus)}
					>
						<MenuItem value="">{t('Select an action')}</MenuItem>
						{order.fulfillmentActions?.map((value) => (
							<MenuItem key={value} value={value}>
								{t(actionLabels[value] ?? value)}
							</MenuItem>
						))}
					</TextField>
					{shipment && (
						<div className="order-form-grid">
							<TextField
								required
								label={t('Carrier')}
								value={carrierName}
								onChange={(event) => setCarrierName(event.target.value)}
								inputProps={{ maxLength: 100 }}
							/>
							<TextField
								required
								label={t('Tracking number')}
								value={trackingNumber}
								onChange={(event) => setTrackingNumber(event.target.value)}
								inputProps={{ maxLength: 100 }}
							/>
							<TextField
								type="url"
								label={t('Carrier tracking URL')}
								value={trackingUrl}
								onChange={(event) => setTrackingUrl(event.target.value)}
								inputProps={{ maxLength: 500 }}
							/>
							<TextField
								type="datetime-local"
								label={t('Estimated delivery')}
								InputLabelProps={{ shrink: true }}
								value={eta}
								onChange={(event) => setEta(event.target.value)}
							/>
						</div>
					)}
					<Button type="submit" variant="contained" disabled={busy || !status}>
						{t('Save fulfillment update')}
					</Button>
				</Stack>
			)}
		</Stack>
	);
};

export default OrderActions;
