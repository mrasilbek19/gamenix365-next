import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import EmptyState from '../common/EmptyState';
import React, { useState } from 'react';
import { NextPage } from 'next';
import { Pagination, Stack, Typography, Alert } from '@mui/material';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import { ProductCard } from './ProductCard';
import { useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { Product } from '../../types/product/product';
import { ShopProductsInquiry } from '../../types/product/product';
import { T } from '../../types/common';
import { ProductStatus } from '../../enums/product.enum';
import { userVar } from '../../../apollo/store';
import { useRouter } from 'next/router';
import { UPDATE_PRODUCT } from '../../../apollo/user/mutation';
import { GET_SHOP_PRODUCTS } from '../../../apollo/user/query';
import { sweetConfirmAlert, sweetErrorHandling } from '../../sweetAlert';

const MyProducts: NextPage = ({ initialInput, ...props }: any) => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const [searchFilter, setSearchFilter] = useState<ShopProductsInquiry>(initialInput);
	const [shopProducts, setShopProducts] = useState<Product[]>([]);
	const [total, setTotal] = useState<number>(0);
	const user = useReactiveVar(userVar);
	const router = useRouter();

	/** APOLLO REQUESTS **/
	const [updateProduct] = useMutation(UPDATE_PRODUCT);

	const {
		loading: getShopProductsLoading,
		data: getShopProductsData,
		error: getShopProductsError,
		refetch: getShopProductsRefetch,
	} = useQuery(GET_SHOP_PRODUCTS, {
		fetchPolicy: 'network-only',
		variables: { input: searchFilter },
		skip: user.memberType !== 'SHOP',
		notifyOnNetworkStatusChange: true,
		onCompleted: (data: T) => {
			setShopProducts(data?.getShopProducts?.list ?? []);
			setTotal(data?.getShopProducts?.metaCounter?.[0]?.total ?? 0);
		},
	});
	/** HANDLERS **/
	const paginationHandler = (e: T, value: number) => {
		setSearchFilter({ ...searchFilter, page: value });
	};

	const changeStatusHandler = (value: ProductStatus) => {
		setSearchFilter({ ...searchFilter, page: 1, search: { productStatus: value } });
	};

	const deleteProductHandler = async (id: string) => {
		try {
			if (await sweetConfirmAlert('are you sure to delete this product?')) {
				await updateProduct({
					variables: {
						input: {
							_id: id,
							deletedAt: new Date().toISOString(),
						},
					},
				});

				await getShopProductsRefetch({ input: searchFilter });
			}
		} catch (err: any) {
			await sweetErrorHandling(err);
		}
	};

	const updateProductHandler = async (status: string, id: string) => {
		try {
			if (await sweetConfirmAlert(`are you sure change to ${status} status?`)) {
				await updateProduct({
					variables: {
						input: {
							_id: id,
							productStatus: status,
						},
					},
				});

				await getShopProductsRefetch({ input: searchFilter });
			}
		} catch (err: any) {
			await sweetErrorHandling(err);
		}
	};

	if (user?.memberType !== 'SHOP') return null;

	return (
		<div id="my-product-page">
			<Stack className="main-title-box">
				<Stack className="right-box">
					<Typography className="main-title">{t('My Products')}</Typography>
					<Typography className="sub-title">{t('We are glad to see you again!')}</Typography>
				</Stack>
			</Stack>
			<Stack className="product-list-box">
				<Stack className="tab-name-box">
					<Typography
						onClick={() => changeStatusHandler(ProductStatus.PAUSE)}
						className={searchFilter.search.productStatus === 'PAUSE' ? 'active-tab-name' : 'tab-name'}
					>
						{t('Paused')}{' '}
					</Typography>
					<Typography
						onClick={() => changeStatusHandler(ProductStatus.PROCESS)}
						className={searchFilter.search.productStatus === 'PROCESS' ? 'active-tab-name' : 'tab-name'}
					>
						{t('On Sale')}{' '}
					</Typography>
					<Typography
						onClick={() => changeStatusHandler(ProductStatus.FINISHED)}
						className={searchFilter.search.productStatus === 'FINISHED' ? 'active-tab-name' : 'tab-name'}
					>
						{t('On Sold')}{' '}
					</Typography>
				</Stack>
				<Stack className="list-box">
					<Stack className="listing-title-box">
						<Typography className="title-text">{t('Listing title')}</Typography>
						<Typography className="title-text">{t('Date Published')}</Typography>
						<Typography className="title-text">{t('Status')}</Typography>
						<Typography className="title-text">{t('View')}</Typography>
						{searchFilter.search.productStatus !== 'FINISHED' && (
							<Typography className="title-text">{t('Action')}</Typography>
						)}
					</Stack>

					{getShopProductsLoading ? (
						<Typography role="status">{t('Loading products...')}</Typography>
					) : getShopProductsError ? (
						<Alert severity="error">{translateMessage(getShopProductsError.message)}</Alert>
					) : shopProducts?.length === 0 ? (
						<EmptyState
							title={t('No shop products found.')}
							description={t('Add a product or choose another status.')}
							actionLabel={t('Add product')}
							href="/mypage?category=addProduct"
						/>
					) : (
						shopProducts.map((product: Product) => {
							return (
								<ProductCard
									product={product}
									inquiry={searchFilter}
									key={product._id}
									deleteProductHandler={deleteProductHandler}
									updateProductHandler={updateProductHandler}
								/>
							);
						})
					)}

					{shopProducts.length !== 0 && (
						<Stack className="pagination-config">
							<Stack className="pagination-box">
								<Pagination
									count={Math.ceil(total / searchFilter.limit)}
									page={searchFilter.page}
									shape="circular"
									color="primary"
									onChange={paginationHandler}
								/>
							</Stack>
							<Stack className="total-result">
								<Typography>{t('Products: {{count}}', { count: total })}</Typography>
							</Stack>
						</Stack>
					)}
				</Stack>
			</Stack>
		</div>
	);
};

MyProducts.defaultProps = {
	initialInput: {
		page: 1,
		limit: 5,
		sort: 'createdAt',
		search: {
			productStatus: 'PROCESS',
		},
	},
};

export default MyProducts;
