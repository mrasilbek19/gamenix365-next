import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useQuery, useReactiveVar } from '@apollo/client';
import {
	Alert,
	Box,
	Button,
	MenuItem,
	Pagination,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	TextField,
	Typography,
} from '@mui/material';
import { useTranslation } from 'next-i18next';
import { userVar } from '../../../apollo/store';
import { GET_MANAGED_ORDER_CENTER } from '../../../apollo/user/order';
import {
	FulfillmentStatus,
	OrderDeliveryType,
	OrderStatus,
	fulfillmentLabels,
	orderLabels,
	paymentLabels,
} from '../../enums/order.enum';
import { Order } from '../../types/order/order';
import { formatMoney } from '../../money';
import { formatDate } from '../../date';
import { translateMessage } from '../../i18n';

const shopFilters = [
	{ label: 'All Orders', filter: {} },
	{ label: 'Newly paid orders', filter: { view: 'newlyPaid' } },
	{ label: 'Preparing', filter: { fulfillmentStatus: FulfillmentStatus.PREPARING } },
	{ label: 'Order packed', filter: { fulfillmentStatus: FulfillmentStatus.PACKED } },
	{ label: 'Shipped', filter: { fulfillmentStatus: FulfillmentStatus.SHIPPED } },
	{ label: 'Out for delivery', filter: { fulfillmentStatus: FulfillmentStatus.OUT_FOR_DELIVERY } },
	{ label: 'Delivered', filter: { fulfillmentStatus: FulfillmentStatus.DELIVERED } },
	{ label: 'Delivery failed', filter: { fulfillmentStatus: FulfillmentStatus.DELIVERY_FAILED } },
	{ label: 'Pickup orders', filter: { orderDeliveryType: OrderDeliveryType.PICKUP } },
	{ label: 'Cancelled', filter: { orderStatus: OrderStatus.CANCELLED } },
];

const initialFilters = {
	orderNumber: '',
	customer: '',
	shop: '',
	orderStatus: '',
	paymentStatus: '',
	fulfillmentStatus: '',
	from: '',
	to: '',
};

const ManagedOrders = ({ admin = false }: { admin?: boolean }) => {
	const { t, i18n } = useTranslation('common');
	const { locale } = useRouter();
	const user = useReactiveVar(userVar);
	const [page, setPage] = useState(1);
	const [shopFilter, setShopFilter] = useState(0);
	const [draft, setDraft] = useState(initialFilters);
	const [filters, setFilters] = useState(initialFilters);
	const input = admin
		? Object.fromEntries(
				Object.entries(filters)
					.filter(([, value]) => value.trim())
					.map(([field, value]) => [
						field,
						field === 'from'
							? new Date(value + 'T00:00:00').toISOString()
							: field === 'to'
							? new Date(value + 'T23:59:59.999').toISOString()
							: value.trim(),
					]),
		  )
		: shopFilters[shopFilter].filter;
	const { data, loading, error } = useQuery(GET_MANAGED_ORDER_CENTER, {
		variables: { input: { page, limit: 10, ...input } },
		skip: !user._id || user.memberType !== (admin ? 'ADMIN' : 'SHOP'),
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true, queryDeduplication: false },
	});
	const orders: Order[] = data?.getOrderCenter?.list ?? [];
	const fields = [
		{ key: 'orderNumber', label: 'Order number' },
		{ key: 'customer', label: 'Customer' },
		{ key: 'shop', label: 'Shop' },
		{ key: 'from', label: 'From date', type: 'date' },
		{ key: 'to', label: 'To date', type: 'date' },
	] as const;
	const statusFields = [
		{
			key: 'orderStatus',
			label: 'Order status',
			values: [OrderStatus.PLACED, OrderStatus.CONFIRMED, OrderStatus.COMPLETED, OrderStatus.CANCELLED].map((value) => [
				value,
				orderLabels[value],
			]),
		},
		{ key: 'paymentStatus', label: 'Payment status', values: Object.entries(paymentLabels) },
		{ key: 'fulfillmentStatus', label: 'Fulfillment status', values: Object.entries(fulfillmentLabels) },
	] as const;

	return (
		<Stack className="managed-orders" spacing={2} sx={{ minWidth: 0, width: '100%' }}>
			<Typography variant="h5">{t(admin ? 'Order Management' : 'Shop Orders')}</Typography>
			{admin ? (
				<Box
					component="form"
					className="order-form-grid"
					onSubmit={(event: React.FormEvent) => {
						event.preventDefault();
						setPage(1);
						setFilters(draft);
					}}
				>
					{fields.map(({ key, label, ...field }) => (
						<TextField
							key={key}
							size="small"
							label={t(label)}
							type={'type' in field ? field.type : 'text'}
							InputLabelProps={'type' in field ? { shrink: true } : undefined}
							value={draft[key]}
							onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
						/>
					))}
					{statusFields.map(({ key, label, values }) => (
						<TextField
							key={key}
							select
							size="small"
							label={t(label)}
							value={draft[key]}
							onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
						>
							<MenuItem value="">{t('All')}</MenuItem>
							{values.map(([value, text]) => (
								<MenuItem key={value} value={value}>
									{t(text)}
								</MenuItem>
							))}
						</TextField>
					))}
					<Button type="submit" variant="contained">
						{t('Apply filters')}
					</Button>
					<Button
						onClick={() => {
							setDraft(initialFilters);
							setFilters(initialFilters);
							setPage(1);
						}}
					>
						{t('Clear filters')}
					</Button>
				</Box>
			) : (
				<TextField
					select
					size="small"
					label={t('Order filter')}
					value={shopFilter}
					onChange={(event) => {
						setShopFilter(Number(event.target.value));
						setPage(1);
					}}
				>
					{shopFilters.map(({ label }, index) => (
						<MenuItem key={label} value={index}>
							{t(label)}
						</MenuItem>
					))}
				</TextField>
			)}
			{loading && <Typography role="status">{t('Loading orders...')}</Typography>}
			{error && <Alert severity="error">{translateMessage(error.message)}</Alert>}
			{!loading && !error && !orders.length && <Typography>{t('No orders here yet.')}</Typography>}
			{!loading && !error && orders.length > 0 && (
				<TableContainer>
					<Table size="small">
						<TableHead>
							<TableRow>
								{[
									'Order number',
									'Customer',
									...(admin ? ['Shop'] : []),
									'Order status',
									'Payment status',
									'Fulfillment',
									'Total',
								].map((label) => (
									<TableCell key={label}>{t(label)}</TableCell>
								))}
							</TableRow>
						</TableHead>
						<TableBody>
							{orders.map((order) => (
								<TableRow key={order._id}>
									<TableCell>
										<Link href={`${admin ? '/_admin' : ''}/orders/${order._id}${admin ? '' : '?manage=1'}`}>
											{order.orderNumber}
										</Link>
										<Typography variant="body2">{formatDate(order.createdAt, locale)}</Typography>
									</TableCell>
									<TableCell>{order.customerName ?? '—'}</TableCell>
									{admin && <TableCell>{order.shopName ?? '—'}</TableCell>}
									<TableCell>{t(orderLabels[order.lifecycleStatus ?? order.orderStatus])}</TableCell>
									<TableCell>
										{t(order.paymentStatus ? paymentLabels[order.paymentStatus] : 'Payment status unavailable')}
									</TableCell>
									<TableCell>
										{t(
											order.fulfillmentStatus
												? fulfillmentLabels[order.fulfillmentStatus]
												: 'Fulfillment status unavailable',
										)}
									</TableCell>
									<TableCell>{formatMoney(order.orderTotal, order.currency, i18n.language)}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>
			)}
			{!loading && (data?.getOrderCenter?.total ?? 0) > 10 && (
				<Pagination
					page={page}
					count={Math.ceil(data.getOrderCenter.total / 10)}
					onChange={(_, value) => setPage(value)}
				/>
			)}
		</Stack>
	);
};

export default ManagedOrders;
