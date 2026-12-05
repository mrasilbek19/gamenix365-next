import { formatMoney } from '../../libs/money';
import { translateMessage } from '../../libs/i18n';
import { formatDate } from '../../libs/date';
import { useRouter } from 'next/router';
import EmptyState from '../../libs/components/common/EmptyState';
import { useTranslation } from 'next-i18next';
import React, { useState } from 'react';
import { NextPage } from 'next';
import Link from 'next/link';
import { useMutation, useQuery, useReactiveVar, useApolloClient } from '@apollo/client';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { userVar } from '../../apollo/store';
import { GET_MY_ORDERS, GET_MEMBER } from '../../apollo/user/query';
import { UPDATE_ORDER } from '../../apollo/user/mutation';
import { OrderStatus } from '../../libs/enums/order.enum';
import { Order } from '../../libs/types/order/order';
import { imageUrl } from '../../libs/uploads';
import { sweetConfirmAlert } from '../../libs/sweetAlert';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const Orders: NextPage = () => {
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const client = useApolloClient();
	const { t, i18n } = useTranslation('common');
	const [page, setPage] = useState(1);
	const [status, setStatus] = useState(OrderStatus.PAUSE);
	const [message, setMessage] = useState('');
	const tabs = [
		{ value: OrderStatus.PAUSE, label: 'Awaiting Confirmation' },
		{ value: OrderStatus.PROCESS, label: 'In Progress' },
		{ value: OrderStatus.FINISHED, label: 'Completed' },
	];

	/** APOLLO REQUESTS **/
	const [updateOrder, { loading: updating }] = useMutation(UPDATE_ORDER);
	const { data, loading, error } = useQuery(GET_MY_ORDERS, {
		variables: { input: { page, limit: 10, orderStatus: status } },
		skip: !user._id,
		fetchPolicy: 'network-only',
	});
	const orders: Order[] = data?.getMyOrders ?? [];

	/** HANDLERS **/
	const changeStatusHandler = (value: OrderStatus) => {
		setStatus(value);
		setPage(1);
		setMessage('');
	};

	const waitingForPayment = (order: Order) =>
		order.orderStatus === OrderStatus.PAUSE &&
		order.currency === 'KRW' &&
		order.orderTotal !== 0 &&
		order.canConfirmOrder !== true;

	const updateOrderHandler = async (order: Order) => {
		if (waitingForPayment(order)) return;
		const memberId = user._id;
		const nextStatus = order.orderStatus === OrderStatus.PAUSE ? OrderStatus.PROCESS : OrderStatus.FINISHED;
		try {
			if (
				!(await sweetConfirmAlert(
					nextStatus === OrderStatus.PROCESS ? 'Confirm this order?' : 'Mark this order as received?',
				))
			)
				return;
			if (userVar()._id !== memberId) return;
			setMessage('');
			await updateOrder({ variables: { input: { _id: order._id, orderStatus: nextStatus } } });
		} catch (err: any) {
			if (userVar()._id === memberId) setMessage(err.message);
			return;
		}

		if (userVar()._id !== memberId) return;
		setStatus(nextStatus);
		setPage(1);
		if (nextStatus !== OrderStatus.PROCESS) return;

		try {
			const { data } = await client.query({
				query: GET_MEMBER,
				variables: { input: memberId },
				fetchPolicy: 'no-cache',
				context: { handleErrorsLocally: true },
			});
			const member = data?.getMember;
			const current = userVar();
			if (current._id === memberId && member?._id === memberId && typeof member.memberPoints === 'number') {
				userVar({ ...current, memberPoints: member.memberPoints });
			}
		} catch {
			// Session refresh can update points later if this request fails.
		}
	};

	if (!user._id)
		return (
			<div id="orders-page">
				<Alert severity="info">
					<Link href="/account/join?referrer=/orders">{t('Log in to view your orders.')}</Link>
				</Alert>
			</div>
		);

	return (
		<div id="orders-page">
			<Stack className={'orders-heading'}>
				<Typography className={'eyebrow'}>{t('YOUR GAMENIX ACCOUNT')}</Typography>
				<Typography variant="h4">{t('My Orders')}</Typography>
				<Typography>{t('Review and manage your gaming equipment orders.')}</Typography>
			</Stack>
			<div className={'orders-layout'}>
				<Stack className={'order-left'} spacing={3}>
					<div className={'order-tabs'} role="tablist" aria-label={t('Order status')}>
						{tabs.map((tab) => (
							<button
								key={tab.value}
								role="tab"
								aria-selected={status === tab.value}
								className={status === tab.value ? 'active' : ''}
								onClick={() => changeStatusHandler(tab.value)}
							>
								{t(tab.label)}
							</button>
						))}
					</div>
					{translateMessage(message) && <Alert severity="error">{translateMessage(message)}</Alert>}
					{loading ? (
						<Typography className={'order-empty'}>{t('Loading orders...')}</Typography>
					) : error ? (
						<Alert severity="error">{translateMessage(error.message)}</Alert>
					) : orders.length === 0 ? (
						<EmptyState
							title={t('No orders here yet.')}
							description={t('Orders with this status will appear here.')}
							actionLabel={t('Browse products')}
							href="/product"
						/>
					) : (
						orders.map((order) => (
							<div className={'order-card'} key={order._id}>
								<div className={'order-summary'}>
									<div>
										<Typography className={'eyebrow'}>
											{t('ORDER #')}
											{order._id.slice(-8).toUpperCase()}
										</Typography>
										<Typography variant="body2">{formatDate(order.createdAt, router.locale)}</Typography>
									</div>
									<span className={`order-status ${order.orderStatus.toLowerCase()}`}>
										{t(tabs.find((tab) => tab.value === order.orderStatus)?.label ?? order.orderStatus)}
									</span>
								</div>
								<ol className="order-progress" aria-label={t('Order progress')}>
									{tabs.map((stage, index) => (
										<li
											key={stage.value}
											aria-current={stage.value === order.orderStatus ? 'step' : undefined}
											className={index <= tabs.findIndex((item) => item.value === order.orderStatus) ? 'reached' : ''}
										>
											<span aria-hidden="true">{index + 1}</span>
											{t(stage.label)}
										</li>
									))}
								</ol>
								<div className={'order-products'}>
									{order.orderItems?.map((item) => {
										const product = order.productData?.find((product) => product._id === item.productId);
										return (
											<div className={'order-product'} key={item._id}>
												<img src={imageUrl(product?.productImages[0])} alt={product?.productName ?? t('Product')} />
												<Link href={`/product/detail?id=${item.productId}`}>
													{product?.productName ?? t('Product')}
												</Link>
												<div className={'order-line-price'}>
													<Typography>
														{formatMoney(item.itemPrice, order.currency, i18n.language)} × {item.itemQuantity}
													</Typography>
													<strong>
														{formatMoney(item.itemPrice * item.itemQuantity, order.currency, i18n.language)}
													</strong>
												</div>
											</div>
										);
									})}
								</div>
								{order.currency !== 'KRW' && (
									<Typography>{t('Historical order — original USD amounts retained')}</Typography>
								)}
								<Typography variant="body2" className={'order-delivery'}>
									{order.orderDeliveryType === 'PICKUP'
										? t('Pickup at shop')
										: t('Delivery to: {{address}}', { address: order.orderAddress ?? '' })}
								</Typography>
								<div className={'order-totals'}>
									<div>
										<span>{t('Product price')}</span>
										<strong>
											{formatMoney(order.orderTotal - order.orderDelivery, order.currency, i18n.language)}
										</strong>
									</div>
									<div>
										<span>{t('Delivery')}</span>
										<strong>
											{order.orderDelivery
												? formatMoney(order.orderDelivery, order.currency, i18n.language)
												: t('FREE')}
										</strong>
									</div>
									<div className={'order-total'}>
										<span>{t('Total')}</span>
										<strong>{formatMoney(order.orderTotal, order.currency, i18n.language)}</strong>
									</div>
								</div>
								{order.currency === 'KRW' && order.orderTotal !== 0 && order.orderStatus === OrderStatus.PAUSE && (
									<Link href={{ pathname: '/orders/process', query: { orderId: order._id } }}>
										{t('View payment / Pay with KakaoPay')}
									</Link>
								)}
								{waitingForPayment(order) && (
									<Typography variant="body2">
										{t('Verify your KakaoPay payment before confirming this order.')}
									</Typography>
								)}
								{order.orderStatus !== OrderStatus.FINISHED && !waitingForPayment(order) && (
									<div className={'order-actions'}>
										<Button
											variant="contained"
											disabled={updating || user.memberStatus !== 'ACTIVE'}
											onClick={() => updateOrderHandler(order)}
										>
											{updating
												? t('Updating...')
												: order.orderStatus === OrderStatus.PAUSE
												? t('Confirm order')
												: t('Mark as received')}
										</Button>
									</div>
								)}
							</div>
						))
					)}
					<div className={'order-pagination'}>
						<Button disabled={page === 1 || loading} onClick={() => setPage(page - 1)}>
							{t('Previous')}
						</Button>
						<Typography>
							{t('Page')} {page}
						</Typography>
						<Button disabled={loading || orders.length < 10} onClick={() => setPage(page + 1)}>
							{t('Next')}
						</Button>
					</div>
				</Stack>
				<aside className={'order-account'}>
					<img src={imageUrl(user.memberImage)} alt={user.memberNick} />
					<Typography variant="h6">{user.memberNick}</Typography>
					<Typography className={'member-role'}>{t('enum.MemberType.' + user.memberType)}</Typography>
					<div className={'account-details'}>
						<Typography>{user.memberAddress || t('No address added')}</Typography>
						<Typography>
							{t('My points:')} <strong>{user.memberPoints ?? 0}</strong>
						</Typography>
					</div>
					<Link href="/mypage">{t('My profile')}</Link>
				</aside>
			</div>
		</div>
	);
};

export default withLayoutBasic(Orders);
