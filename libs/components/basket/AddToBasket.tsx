import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useState } from 'react';
import { Alert, Button, Stack, Typography } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { Product } from '../../types/product/product';
import { addToCart } from '../../cart';

export default function AddToBasket({
	product,
	label = 'Add to basket',
	onBuyNow,
}: {
	product: Product;
	label?: string;
	onBuyNow?: () => void;
}) {
	const { t } = useTranslation('common');
	const [message, setMessage] = useState('');
	const [quantity, setQuantity] = useState(1);
	const available =
		product.currency === 'KRW' &&
		Number.isSafeInteger(product.productPrice) &&
		product.productStatus === 'PROCESS' &&
		!product.deletedAt &&
		product.productLeftCount > 0;
	const add = (buy = false) => {
		try {
			addToCart(product, onBuyNow ? quantity : 1);
			setMessage('');
			if (buy) onBuyNow?.();
		} catch (err: any) {
			setMessage(err.message);
		}
	};
	if (onBuyNow)
		return (
			<Stack className="mobile-product-purchase">
				{message && (
					<Alert severity="error" onClose={() => setMessage('')}>
						{translateMessage(message)}
					</Alert>
				)}
				<div className="mobile-purchase-actions">
					<Button variant="outlined" disabled={!available} onClick={() => add()}>
						{t('Add to Cart')}
					</Button>
					<Button variant="contained" disabled={!available} onClick={() => add(true)}>
						{t('Buy Now')}
					</Button>
				</div>
				{available && (
					<div className="mobile-purchase-quantity" role="group" aria-label={t('Quantity')}>
						<Button
							aria-label={t('Decrease quantity for {{name}}', { name: product.productName })}
							disabled={quantity <= 1}
							onClick={() => setQuantity(quantity - 1)}
						>
							−
						</Button>
						<Typography>{quantity}</Typography>
						<Button
							aria-label={t('Increase quantity for {{name}}', { name: product.productName })}
							disabled={quantity >= product.productLeftCount}
							onClick={() => setQuantity(quantity + 1)}
						>
							+
						</Button>
					</div>
				)}
			</Stack>
		);

	return (
		<Stack spacing={1} sx={{ my: 1 }} onClick={(event: any) => event.stopPropagation()}>
			<Button variant="outlined" startIcon={<AddShoppingCartIcon />} disabled={!available} onClick={() => add()}>
				{available ? t(label) : t('Unavailable')}
			</Button>
			{translateMessage(message) && (
				<Alert severity="error" onClose={() => setMessage('')}>
					{translateMessage(message)}
				</Alert>
			)}
		</Stack>
	);
}
