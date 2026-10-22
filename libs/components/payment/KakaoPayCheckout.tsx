import { formatMoney } from '../../money';
import React from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { GET_KAKAOPAY_TEST_AVAILABILITY } from '../../../apollo/user/query';
import { Order } from '../../types/order/order';

const KakaoPayCheckout = ({ order }: { order: Order }) => {
	const { t, i18n } = useTranslation('common');
	const { data, loading, error, refetch } = useQuery(GET_KAKAOPAY_TEST_AVAILABILITY, {
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true },
	});
	const availability = data?.getKakaoPayTestAvailability;

	return (
		<div id="order-process-page">
			<Stack component="section" className={'checkout-section kakao-checkout'} spacing={2} aria-labelledby="kakao-title">
				<Typography variant="h5" id="kakao-title">{t('Your order has been created')}</Typography>
				<Alert severity="info">{t('Awaiting confirmation. No payment has been collected.')}</Alert>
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
				{loading ? <Typography role="status">{t('Checking payment availability...')}</Typography> : error || !availability ? (
					<Alert severity="warning" action={<Button onClick={() => { void refetch().catch(() => undefined); }}>{t('Retry')}</Button>}>
						{t('Payment availability could not be checked. Your order is saved; do not place it again.')}
					</Alert>
				) : (
					<Alert severity="warning">
						{t('KakaoPay test checkout is not connected yet. Your order is saved and unpaid.')}
						{availability.blockers.includes('TEST_CHANNEL_NOT_CONFIGURED') && (
							<> {t('A verified KakaoPay test channel is also required.')}</>
						)}
					</Alert>
				)}
				<Button variant="contained" disabled>{t('KakaoPay is currently unavailable')}</Button>
				<Link href="/orders">{t('View My Orders')}</Link>
			</Stack>
		</div>
	);
};

export default KakaoPayCheckout;
