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
	const { t } = useTranslation('common');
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
	const { data, loading, error, refetch } = useQuery(GET_MY_ORDERS, {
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

	const updateOrderHandler = async (order: Order) => {
		try {
			const nextStatus = order.orderStatus === OrderStatus.PAUSE ? OrderStatus.PROCESS : OrderStatus.FINISHED;
			if (!(await sweetConfirmAlert(nextStatus === OrderStatus.PROCESS ? 'Confirm this order?' : 'Mark this order as received?'))) return;
			setMessage('');
			await updateOrder({ variables: { input: { _id: order._id, orderStatus: nextStatus } } });
			await refetch({ input: { page: 1, limit: 10, orderStatus: nextStatus } });
			setStatus(nextStatus);
			setPage(1);
			const profile = await client.query({ query: GET_MEMBER, variables: { input: user._id }, fetchPolicy: 'network-only' });
			userVar({ ...userVar(), ...profile.data.getMember });
		} catch (err: any) {
			setMessage(err.message);
		}
	};

	if (!user._id) return (
		<div id="orders-page"><Alert severity="info"><Link href="/account/join?referrer=/orders">Log in to view your orders.</Link></Alert></div>
	);

	return (
		<div id="orders-page">
			<Stack className={'orders-heading'}>
				<Typography className={'eyebrow'}>YOUR GAMENIX ACCOUNT</Typography>
				<Typography variant="h4">My Orders</Typography>
				<Typography>Review and manage your gaming equipment orders.</Typography>
			</Stack>
			<div className={'orders-layout'}>
				<Stack className={'order-left'} spacing={3}>
					<div className={'order-tabs'} role="tablist" aria-label="Order status">
						{tabs.map(tab => (
							<button key={tab.value} role="tab" aria-selected={status === tab.value} className={status === tab.value ? 'active' : ''} onClick={() => changeStatusHandler(tab.value)}>
								{t(tab.label)}
							</button>
						))}
					</div>
					{message && <Alert severity="error">{message}</Alert>}
					{loading ? <Typography className={'order-empty'}>Loading orders...</Typography> : error ? <Alert severity="error">{error.message}</Alert> : orders.length === 0 ? (
						<EmptyState title="No orders here yet." description="Orders with this status will appear here." actionLabel="Browse products" href="/product" />
					) : orders.map(order => (
						<div className={'order-card'} key={order._id}>
							<div className={'order-summary'}>
								<div><Typography className={'eyebrow'}>ORDER #{order._id.slice(-8).toUpperCase()}</Typography><Typography variant="body2">{formatDate(order.createdAt, router.locale)}</Typography></div>
								<span className={`order-status ${order.orderStatus.toLowerCase()}`}>{t(tabs.find(tab => tab.value === order.orderStatus)?.label ?? order.orderStatus)}</span>
							</div>
							<ol className="order-progress" aria-label={t('Order progress')}>
									{tabs.map((stage, index) => <li key={stage.value} aria-current={stage.value === order.orderStatus ? 'step' : undefined} className={index <= tabs.findIndex(item => item.value === order.orderStatus) ? 'reached' : ''}>
										<span aria-hidden="true">{index + 1}</span>{t(stage.label)}
									</li>)}
								</ol>
								<div className={'order-products'}>
								{order.orderItems?.map(item => {
									const product = order.productData?.find(product => product._id === item.productId);
									return (
										<div className={'order-product'} key={item._id}>
											<img src={imageUrl(product?.productImages[0])} alt={product?.productName ?? 'Product'} />
											<Link href={`/product/detail?id=${item.productId}`}>{product?.productName ?? 'Product'}</Link>
											<div className={'order-line-price'}><Typography>${item.itemPrice.toFixed(2)} × {item.itemQuantity}</Typography><strong>${(item.itemPrice * item.itemQuantity).toFixed(2)}</strong></div>
										</div>
									);
								})}
							</div>
							<Typography variant="body2" className={'order-delivery'}>{order.orderDeliveryType === 'PICKUP' ? 'Pickup at shop' : `Delivery to: ${order.orderAddress ?? ''}`}</Typography>
							<div className={'order-totals'}>
								<div><span>Product price</span><strong>${(order.orderTotal - order.orderDelivery).toFixed(2)}</strong></div>
								<div><span>Delivery</span><strong>{order.orderDelivery ? `$${order.orderDelivery.toFixed(2)}` : 'FREE'}</strong></div>
								<div className={'order-total'}><span>Total</span><strong>${order.orderTotal.toFixed(2)}</strong></div>
							</div>
							{order.orderStatus !== OrderStatus.FINISHED && (
								<div className={'order-actions'}><Button variant="contained" disabled={updating || user.memberStatus !== 'ACTIVE'} onClick={() => updateOrderHandler(order)}>{updating ? 'Updating...' : order.orderStatus === OrderStatus.PAUSE ? 'Confirm order' : 'Mark as received'}</Button></div>
							)}
						</div>
					))}
					<div className={'order-pagination'}><Button disabled={page === 1 || loading} onClick={() => setPage(page - 1)}>Previous</Button><Typography>Page {page}</Typography><Button disabled={loading || orders.length < 10} onClick={() => setPage(page + 1)}>Next</Button></div>
				</Stack>
				<aside className={'order-account'}>
					<img src={imageUrl(user.memberImage)} alt={user.memberNick} />
					<Typography variant="h6">{user.memberNick}</Typography>
					<Typography className={'member-role'}>{user.memberType}</Typography>
					<div className={'account-details'}><Typography>{user.memberAddress || 'No address added'}</Typography><Typography>My points: <strong>{user.memberPoints ?? 0}</strong></Typography></div>
					<Link href="/mypage">My profile</Link>
				</aside>
			</div>
		</div>
	);
};

export default withLayoutBasic(Orders);
