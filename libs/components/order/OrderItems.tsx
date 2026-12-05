import React from 'react';
import Link from 'next/link';
import { Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { imageUrl } from '../../uploads';
import { formatMoney } from '../../money';
import { Order } from '../../types/order/order';

const OrderItems = ({ order, reviews = false }: { order: Order; reviews?: boolean }) => {
	const { t, i18n } = useTranslation('common');

	return (
		<div className="order-products">
			{order.orderItems?.map((item) => {
				const product = order.productData?.find((entry) => entry._id === item.productId);
				const name = item.itemName ?? product?.productName ?? t('Product');
				const active = product?.productStatus === 'PROCESS';
				const href = { pathname: '/product/detail', query: { id: item.productId } };
				return (
					<div className="order-product" key={item._id}>
						<img src={imageUrl(item.itemImage ?? product?.productImages?.[0])} alt={name} />
						<div>
							{active ? <Link href={href}>{name}</Link> : <Typography>{name}</Typography>}
							{reviews && active && (
								<Typography variant="body2">
									<Link href={{ ...href, hash: 'product-reviews' }}>{t('Write Review')}</Link>
								</Typography>
							)}
						</div>
						<div className="order-line-price">
							<Typography>
								{formatMoney(item.itemPrice, item.currency ?? order.currency, i18n.language)} × {item.itemQuantity}
							</Typography>
						</div>
					</div>
				);
			})}
		</div>
	);
};

export default OrderItems;
