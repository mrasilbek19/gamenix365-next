import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useState } from 'react';
import { Alert, Button, Stack } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { Product } from '../../types/product/product';
import { addToCart } from '../../cart';

export default function AddToBasket({ product, label = 'Add to basket' }: { product: Product; label?: string }) {
	const { t } = useTranslation('common');
	const [message, setMessage] = useState('');
	const available =
		product.currency === 'KRW' &&
		Number.isSafeInteger(product.productPrice) &&
		product.productStatus === 'PROCESS' &&
		!product.deletedAt &&
		product.productLeftCount > 0;
	return (
		<Stack spacing={1} sx={{ my: 1 }} onClick={(event: any) => event.stopPropagation()}>
			<Button
				variant="outlined"
				startIcon={<AddShoppingCartIcon />}
				disabled={!available}
				onClick={() => {
					try {
						addToCart(product);
						setMessage('');
					} catch (err: any) {
						setMessage(err.message);
					}
				}}
			>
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
