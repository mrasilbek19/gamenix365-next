import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useState } from 'react';
import { Alert, Stack, Box, Typography } from '@mui/material';
import ProductCard from '../product/ProductCard';
import { Product } from '../../types/product/product';
import Link from 'next/link';
import { ProductsInquiry } from '../../types/product/product';
import { useMutation, useQuery } from '@apollo/client';
import { GET_PRODUCTS } from '../../../apollo/user/query';
import { T } from '../../types/common';
import { Message } from '../../enums/common.enum';
import { LIKE_TARGET_PRODUCT } from '../../../apollo/user/mutation';
import { sweetMixinErrorAlert, sweetTopSmallSuccessAlert } from '../../sweetAlert';

interface PopularProductsProps {
	initialInput: ProductsInquiry;
}

const PopularProducts = (props: PopularProductsProps) => {
	const { t } = useTranslation('common');
	const { initialInput } = props;
	const [popularProducts, setPopularProducts] = useState<Product[]>([]);

	/** APOLLO REQUESTS **/
	const [likeTargetProduct] = useMutation(LIKE_TARGET_PRODUCT);
	const {
		loading: getProductsLoading,
		data: getProductsData,
		error: getProductsError,
		refetch: getProductsRefetch,
	} = useQuery(GET_PRODUCTS, {
		fetchPolicy: 'cache-and-network',
		variables: { input: initialInput },
		notifyOnNetworkStatusChange: true,
		onCompleted: (data: T) => {
			setPopularProducts(data?.getProducts?.list ?? []);
		},
	});
	/** HANDLERS **/
	const likeProductHandler = async (user: T, id: string) => {
		try {
			if (!id) return;
			if (!user._id) throw new Error(Message.NOT_AUTHENTICATED);

			await likeTargetProduct({
				variables: { input: id },
			});
			await getProductsRefetch({ input: initialInput });

			await sweetTopSmallSuccessAlert('success', 800);
		} catch (err: any) {
			console.log('ERROR, likeProductHandler:', err.message);
			sweetMixinErrorAlert(err.message).then();
		}
	};

	return (
		<Stack className={'popular-products'}>
			<Stack className={'container'}>
				<Stack className={'info-box'}>
					<Box component={'div'} className={'left'}>
						<span className={'section-label'}>{t("THE COMMUNITY'S MOST EXPLORED")}</span>
						<h2>{t('Popular Products')}</h2>
						<p>{t('Gaming essentials, ranked by real product views.')}</p>
					</Box>
					<Link href={'/product'} className={'view-all'}>
						{t('View All Products →')}{' '}
					</Link>
				</Stack>
				<Stack className={'popular-grid'}>
					{getProductsLoading && popularProducts.length === 0 ? (
						<Typography role={'status'}>{t('Loading products...')}</Typography>
					) : getProductsError ? (
						<Alert severity={'error'}>{translateMessage(getProductsError.message)}</Alert>
					) : popularProducts.length === 0 ? (
						<Typography>{t('No products available yet.')}</Typography>
					) : (
						popularProducts.map((product: Product) => {
							return (
								<ProductCard key={product._id} product={product} likeProductHandler={likeProductHandler} productPage />
							);
						})
					)}
				</Stack>
			</Stack>
		</Stack>
	);
};

PopularProducts.defaultProps = {
	initialInput: {
		page: 1,
		limit: 4,
		sort: 'productViews',
		direction: 'DESC',
		search: {},
	},
};

export default PopularProducts;
