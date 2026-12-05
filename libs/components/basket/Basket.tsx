import { formatKrw, formatProductPrice } from '../../money';
import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import EmptyState from '../common/EmptyState';
import React, { useState } from 'react';
import { Alert, Badge, Button, Divider, IconButton, Menu, Stack, Typography } from '@mui/material';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { useReactiveVar } from '@apollo/client';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { userVar } from '../../../apollo/store';
import useBasket from '../../hooks/useBasket';
import { imageUrl } from '../../uploads';

export default function Basket({ light = false }: { light?: boolean }) {
	const { t, i18n } = useTranslation('common');
	const { cartItems, onAdd, onRemove, onDelete, onDeleteAll } = useBasket();
	const user = useReactiveVar(userVar);
	const router = useRouter();
	const [anchor, setAnchor] = useState<HTMLElement | null>(null);
	const [message, setMessage] = useState('');
	const subtotal = cartItems.reduce((total, item) => total + item.product.productPrice * item.itemQuantity, 0);
	const legacyPrices = cartItems.some((item) => item.product.currency !== 'KRW');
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
				<Stack role="dialog" aria-label={t('Shopping basket')} spacing={2} sx={{ p: 2 }}>
					<Stack direction="row" alignItems="center" justifyContent="space-between">
						<Typography variant="h6">{t('Your basket')}</Typography>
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
							<Stack spacing={2} sx={{ maxHeight: 300, overflowY: 'auto' }}>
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
							<Divider />
							<Stack direction="row" justifyContent="space-between">
								<Typography>{t('Subtotal')}</Typography>
								<Typography>{legacyPrices ? '—' : formatKrw(subtotal, i18n.language)}</Typography>
							</Stack>
							<Button variant="contained" disabled={legacyPrices} onClick={handleOrder}>
								{t('Place order')}{' '}
							</Button>
						</>
					)}
				</Stack>
			</Menu>
		</div>
	);
}
