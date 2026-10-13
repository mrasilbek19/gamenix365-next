import React, { useState } from 'react';
import { Alert, Button, Stack } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { Product } from '../../types/product/product';
import { addToCart } from '../../cart';

export default function AddToBasket({ product, label = 'Add to basket' }: { product: Product; label?: string }) {
	const [message, setMessage] = useState('');
	const available = product.productStatus === 'PROCESS' && !product.deletedAt && product.productLeftCount > 0;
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
				{available ? label : 'Unavailable'}
			</Button>
			{message && (
				<Alert severity="error" onClose={() => setMessage('')}>
					{message}
				</Alert>
			)}
		</Stack>
	);
}
