import { formatKrw, formatProductPrice } from '../../money';
import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import EmptyState from '../common/EmptyState';
import React, { useState } from 'react';
import { Alert, Badge, Button, Divider, IconButton, Menu, Drawer, Stack, Typography } from '@mui/material';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { useQuery, useReactiveVar } from '@apollo/client';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { userVar } from '../../../apollo/store';
import useBasket from '../../hooks/useBasket';
import { imageUrl } from '../../uploads';
import { GET_SHIPPING_POLICY } from '../../../apollo/user/query';
import CloseIcon from '@mui/icons-material/Close';

export default function Basket({
	light = false,
	mobile = false,
	checkout = false,
}: {
	light?: boolean;
	mobile?: boolean;
	checkout?: boolean;
}) {
	const { t, i18n } = useTranslation('common');
	const { cartItems, onAdd, onRemove, onDelete, onDeleteAll } = useBasket();
	const user = useReactiveVar(userVar);
	const router = useRouter();
	const [anchor, setAnchor] = useState<HTMLElement | null>(null);
	const [message, setMessage] = useState('');
	const subtotal = cartItems.reduce((total, item) => total + item.product.productPrice * item.itemQuantity, 0);
	const legacyPrices = cartItems.some((item) => item.product.currency !== 'KRW');
	const { data, loading, error } = useQuery(GET_SHIPPING_POLICY, {
		skip: !mobile || checkout || !anchor || !cartItems.length || legacyPrices,
		variables: {
			input: {
				orderDeliveryType: 'DELIVERY',
				orderItems: cartItems.map(({ product, itemQuantity }) => ({
					productId: product._id,
					itemQuantity,
				})),
			},
		},
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true },
	});
	const quote = !loading && !error ? data?.getShippingPolicy?.quote : undefined;

	const handleOrder = async () => {
		if (!cartItems.length || legacyPrices) return;
		if (!user._id) {
			setAnchor(null);
			await router.push({ pathname: '/account/join', query: { referrer: '/orders/process' } });
			return;
		}
		if (user.memberStatus !== 'ACTIVE') {
			setMessage('An active account is required to place an order.');
			return;
		}
		setAnchor(null);
		await router.push('/orders/process');
	};
	const Summary = mobile ? MobileBasketSummary : React.Fragment;
	const content = (
		<Stack
			role={mobile ? undefined : 'dialog'}
			aria-label={mobile ? undefined : String(t('Shopping basket'))}
			className={mobile ? 'mobile-basket-content' : undefined}
			spacing={2}
			sx={{ p: 2 }}
		>
			<Stack direction="row" alignItems="center" justifyContent="space-between">
				<Typography variant="h6" id={mobile ? 'mobile-basket-title' : undefined}>
					{t('Your basket')}
				</Typography>
				{mobile && (
					<IconButton aria-label={t('Close')} onClick={() => setAnchor(null)}>
						<CloseIcon />
					</IconButton>
				)}
				{!!cartItems.length && (
					<IconButton aria-label={t('Clear basket')} onClick={onDeleteAll}>
						<DeleteOutlineIcon />
					</IconButton>
				)}
			</Stack>
			{translateMessage(message) && <Alert severity="error">{translateMessage(message)}</Alert>}
			{legacyPrices && (
				<Alert severity="warning">{t('Legacy products require approved KRW repricing before checkout.')}</Alert>
			)}
			{!cartItems.length ? (
				<EmptyState
					title={t('Your basket is empty.')}
					actionLabel={t('Browse products')}
					href="/product"
					onAction={() => setAnchor(null)}
				/>
			) : (
				<>
					{mobile && cartItems[0]?.product.memberData && (
						<Typography variant="subtitle2">
							{cartItems[0].product.memberData.shopName || cartItems[0].product.memberData.memberNick}
						</Typography>
					)}
					<Stack
						spacing={2}
						className={mobile ? 'mobile-basket-items' : undefined}
						sx={mobile ? undefined : { maxHeight: 300, overflowY: 'auto' }}
					>
						{cartItems.map(({ product, itemQuantity }) => (
							<Stack key={product._id} direction="row" spacing={1} alignItems="center">
								<img
									src={imageUrl(product.productImages[0])}
									alt={product.productName}
									style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 4 }}
								/>
								<Stack sx={{ flex: 1, minWidth: 0 }}>
									<Link
										href={{ pathname: '/product/detail', query: { id: product._id } }}
										onClick={() => setAnchor(null)}
									>
										{product.productName}
									</Link>
									<Typography variant="body2">
										{formatProductPrice(product, i18n.language, t('KRW repricing required'))} × {itemQuantity}
									</Typography>
									<Stack direction="row" alignItems="center">
										<IconButton
											size="small"
											aria-label={t('Decrease quantity for {{name}}', { name: product.productName })}
											onClick={() => onRemove(product._id)}
										>
											<RemoveIcon />
										</IconButton>
										<Typography>{itemQuantity}</Typography>
										<IconButton
											size="small"
											aria-label={t('Increase quantity for {{name}}', { name: product.productName })}
											onClick={() => {
												try {
													onAdd(product);
													setMessage('');
												} catch (err: any) {
													setMessage(err.message);
												}
											}}
										>
											<AddIcon />
										</IconButton>
									</Stack>
								</Stack>
								<IconButton
									aria-label={t('Remove {{name}}', { name: product.productName })}
									onClick={() => onDelete(product._id)}
								>
									<DeleteOutlineIcon />
								</IconButton>
							</Stack>
						))}
					</Stack>
					<Summary>
						<Divider />
						<Stack direction="row" justifyContent="space-between">
							<Typography>{t('Subtotal')}</Typography>
							<Typography>{legacyPrices ? '—' : formatKrw(subtotal, i18n.language)}</Typography>
						</Stack>
						{mobile && !checkout && (
							<>
								<Stack direction="row" justifyContent="space-between">
									<Typography>{t('Estimated delivery')}</Typography>
									<Typography>{quote ? formatKrw(quote.orderDelivery, i18n.language) : '—'}</Typography>
								</Stack>
								<Stack direction="row" justifyContent="space-between">
									<Typography>{t('Estimated total')}</Typography>
									<Typography>{quote ? formatKrw(quote.orderTotal, i18n.language) : '—'}</Typography>
								</Stack>
							</>
						)}
						{!checkout && (
							<Button variant="contained" disabled={legacyPrices} onClick={handleOrder}>
								{t('Place order')}{' '}
							</Button>
						)}
					</Summary>
				</>
			)}
		</Stack>
	);
	if (mobile)
		return (
			<>
				<button
					type="button"
					className="mobile-basket-tab"
					aria-label={t('Cart')}
					aria-haspopup="dialog"
					aria-expanded={Boolean(anchor)}
					onClick={(event) => {
						setMessage('');
						setAnchor(event.currentTarget);
					}}
				>
					<Badge badgeContent={cartItems.reduce((total, item) => total + item.itemQuantity, 0)} color="secondary">
						<ShoppingCartOutlinedIcon />
					</Badge>
					<span>{t('Cart')}</span>
				</button>
				<Drawer
					anchor="bottom"
					open={Boolean(anchor)}
					onClose={() => setAnchor(null)}
					PaperProps={{
						className: 'mobile-basket-sheet',
						role: 'dialog',
						'aria-labelledby': 'mobile-basket-title',
					}}
				>
					{content}
				</Drawer>
			</>
		);

	return (
		<div className="basket-menu" style={{ display: 'flex', alignItems: 'center', color: light ? '#fff' : undefined }}>
			<IconButton
				aria-label={t('Open shopping basket')}
				aria-haspopup="dialog"
				aria-expanded={Boolean(anchor)}
				onClick={(event: any) => {
					setMessage('');
					setAnchor(event.currentTarget);
				}}
				sx={{ color: 'inherit' }}
			>
				<Badge badgeContent={cartItems.length} color="secondary">
					<ShoppingCartOutlinedIcon />
				</Badge>
			</IconButton>
			<Menu
				anchorEl={anchor}
				open={Boolean(anchor)}
				onClose={() => {
					setAnchor(null);
				}}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
				transformOrigin={{ vertical: 'top', horizontal: 'right' }}
				PaperProps={{ sx: { width: 400, maxWidth: 'calc(100vw - 24px)', mt: 1 } }}
				MenuListProps={{ role: 'presentation', className: 'basket-content' }}
			>
				{content}
			</Menu>
		</div>
	);
}

const MobileBasketSummary = ({ children }: React.PropsWithChildren) => (
	<Stack className="mobile-basket-summary" spacing={1}>
		{children}
	</Stack>
);
