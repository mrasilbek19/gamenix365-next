import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React from 'react';
import { Alert, Stack, Box, Typography } from '@mui/material';
import Link from 'next/link';
import ProductCard from '../product/ProductCard';
import { ProductsInquiry } from '../../types/product/product';
import { Product } from '../../types/product/product';
import { useMutation, useQuery } from '@apollo/client';
import { GET_PRODUCTS } from '../../../apollo/user/query';
import { T } from '../../types/common';
import { Message } from '../../enums/common.enum';
import { LIKE_TARGET_PRODUCT } from '../../../apollo/user/mutation';
import { sweetMixinErrorAlert, sweetTopSmallSuccessAlert } from '../../sweetAlert';

interface TopProductsProps {
	initialInput: ProductsInquiry;
	newArrivals?: boolean;
}

const TopProducts = (props: TopProductsProps) => {
	const { t } = useTranslation('common');
	const { initialInput, newArrivals } = props;

	/** APOLLO REQUESTS **/
	const [likeTargetProduct] = useMutation(LIKE_TARGET_PRODUCT);

	const {
		data,
		loading: getProductsLoading,
		error: getProductsError,
		refetch: getProductsRefetch,
	} = useQuery(GET_PRODUCTS, {
		fetchPolicy: 'cache-and-network',
		variables: { input: initialInput },
		notifyOnNetworkStatusChange: true,
	});
	const topProducts: Product[] = data?.getProducts?.list ?? [];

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
		<Stack className={'top-products'}>
			<Stack className={'container'}>
				<Stack className={'info-box'}>
					<Box component={'div'} className={'left'}>
						{!newArrivals && <span className={'section-label'}>{t('TOP PRODUCTS')}</span>}
						<h2>{t(newArrivals ? 'New arrivals' : "Editor's Picks")}</h2>
						{!newArrivals && <p>{t("A closer look at the marketplace's highest-ranked equipment.")}</p>}
					</Box>
					<Link href={'/product'} className={'view-all'}>
						{t('Explore All Equipment →')}{' '}
					</Link>
				</Stack>
				<Stack className={'picks-grid'}>
					{getProductsLoading && topProducts.length === 0 ? (
						<Typography role={'status'}>{t('Loading top products...')}</Typography>
					) : getProductsError ? (
						<Alert severity={'error'}>{translateMessage(getProductsError.message)}</Alert>
					) : topProducts.length === 0 ? (
						<Typography>{t('No top products available yet.')}</Typography>
					) : (
						topProducts.map((product: Product) => {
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

TopProducts.defaultProps = {
	initialInput: {
		page: 1,
		limit: 3,
		sort: 'productRank',
		direction: 'DESC',
		search: {},
	},
};

export default TopProducts;
