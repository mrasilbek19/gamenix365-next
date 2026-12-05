import { translateMessage } from '../../libs/i18n';
import { useTranslation } from 'next-i18next';
import EmptyState from '../../libs/components/common/EmptyState';
import React, { ChangeEvent, useEffect, useState } from 'react';
import { NextPage } from 'next';
import useDeviceDetect from '../../libs/hooks/useDeviceDetect';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import ProductBigCard from '../../libs/components/common/ProductBigCard';
import Reviews from '../../libs/components/product/Reviews';
import Comments from '../../libs/components/product/Comments';
import { ReviewGroup } from '../../libs/enums/review.enum';
import { Box, Button, Pagination, Stack, Typography, Alert } from '@mui/material';
import { useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { useRouter } from 'next/router';
import { Product } from '../../libs/types/product/product';
import { Member } from '../../libs/types/member/member';
import { sweetErrorHandling, sweetMixinErrorAlert, sweetTopSmallSuccessAlert } from '../../libs/sweetAlert';
import { userVar } from '../../apollo/store';
import { ProductsInquiry } from '../../libs/types/product/product';
import { Messages, REACT_APP_API_URL } from '../../libs/config';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { LIKE_TARGET_PRODUCT } from '../../apollo/user/mutation';
import { GET_MEMBER, GET_PRODUCTS } from '../../apollo/user/query';
import { T } from '../../libs/types/common';
import ProductCategories from '../../libs/components/product/ProductCategories';
import useProductBrowse from '../../libs/hooks/useProductBrowse';
import { selectProductTypes } from '../../libs/productCategories';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const ShopDetail: NextPage = ({ initialInput, ...props }: any) => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const [shopId, setShopId] = useState<string | null>(null);
	const [shop, setShop] = useState<Member | null>(null);
	const [searchFilter, setSearchFilter] = useProductBrowse(initialInput, shopId ?? undefined);
	const [shopProducts, setShopProducts] = useState<Product[]>([]);
	const [productTotal, setProductTotal] = useState<number>(0);

	/** APOLLO REQUESTS **/
	const [likeTargetProduct] = useMutation(LIKE_TARGET_PRODUCT);

	const {
		loading: getMemberLoading,
		data: getMemberData,
		error: getMemberError,
		refetch: getMemberRefetch,
	} = useQuery(GET_MEMBER, {
		fetchPolicy: 'network-only',
		variables: { input: shopId },
		skip: !shopId,
		onCompleted: (data: T) => {
			setShop(data?.getMember);
		},
	});

	const {
		loading: getProductsLoading,
		data: getProductsData,
		error: getProductsError,
		refetch: getProductsRefetch,
	} = useQuery(GET_PRODUCTS, {
		fetchPolicy: 'network-only',
		variables: { input: searchFilter },
		skip: !shopId || !searchFilter.search.memberId,
		notifyOnNetworkStatusChange: true,
		onCompleted: (data: T) => {
			setShopProducts(data?.getProducts?.list ?? []);
			setProductTotal(data?.getProducts?.metaCounter?.[0]?.total ?? 0);
		},
	});

	/** LIFECYCLES **/
	useEffect(() => {
		const id = router.query.shopId ?? router.query.agentId;
		if (id) setShopId(id as string);
	}, [router]);

	useEffect(() => {
		if (searchFilter.search.memberId) {
			getProductsRefetch({ input: searchFilter }).then();
		}
	}, [searchFilter]);

	/** HANDLERS **/
	const productPaginationChangeHandler = async (event: ChangeEvent<unknown>, value: number) => {
		setSearchFilter({ ...searchFilter, page: value });
	};

	const likeProductHandler = async (user: any, id: string) => {
		try {
			if (!id) return;
			if (!user._id) throw new Error(Messages.error2);

			await likeTargetProduct({
				variables: {
					input: id,
				},
			});

			await getProductsRefetch({ input: searchFilter });
			await sweetTopSmallSuccessAlert('success', 800);
		} catch (err: any) {
			console.log('ERROR, likeProductHandler:', err.message);
			sweetMixinErrorAlert(err.message).then();
		}
	};

	if (getMemberError) return <Alert severity="error">{translateMessage(getMemberError.message)}</Alert>;
	if (shop && shop.memberType !== 'SHOP') return <Typography>{t('Shop unavailable.')}</Typography>;

	return (
		<Stack className={'shop-detail-page'}>
			<Stack className={'container'}>
				<Stack className={'shop-info'}>
					<img
						src={shop?.memberImage ? `${REACT_APP_API_URL}/${shop?.memberImage}` : '/img/profile/defaultUser.svg'}
						alt=""
					/>
					<Box component={'div'} className={'info'}>
						<strong>{shop?.shopName || shop?.memberFullName || shop?.memberNick}</strong>
						<Typography sx={{ whiteSpace: 'pre-wrap', maxWidth: 750 }}>{shop?.memberDesc}</Typography>
						<Typography>
							{shop?.memberProducts ?? 0} {t('products')}
						</Typography>
					</Box>
				</Stack>
				<Stack className={'shop-home-list'}>
					<ProductCategories
						types={searchFilter.search.typeList}
						onChange={(types) => setSearchFilter(selectProductTypes(searchFilter, types))}
					/>
					<Stack className={'card-wrap'}>
						{getProductsLoading ? (
							<Typography role="status">{t('Loading products...')}</Typography>
						) : getProductsError ? (
							<Alert severity="error">{translateMessage(getProductsError.message)}</Alert>
						) : (
							!shopProducts.length && (
								<EmptyState
									title={t('No shop products found.')}
									description={t('Try another category or explore other shops.')}
									actionLabel={t('Browse shops')}
									href="/shop"
								/>
							)
						)}
						{!getProductsLoading &&
							!getProductsError &&
							shopProducts.map((product: Product) => {
								return (
									<div className={'wrap-main'} key={product?._id}>
										<ProductBigCard product={product} likeProductHandler={likeProductHandler} key={product?._id} />
									</div>
								);
							})}
					</Stack>
					<Stack className={'pagination'}>
						{productTotal ? (
							<>
								<Stack className="pagination-box">
									<Pagination
										page={searchFilter.page}
										count={Math.ceil(productTotal / searchFilter.limit) || 1}
										onChange={productPaginationChangeHandler}
										shape="circular"
										color="primary"
									/>
								</Stack>
								<span>{t('Products: {{count}}', { count: productTotal })}</span>
							</>
						) : (
							<div className={'no-data'}>
								<img src="/img/icons/icoAlert.svg" alt="" />
								<p>{t('No products found!')}</p>
							</div>
						)}
					</Stack>
				</Stack>
				<Stack className={'review-box'} spacing={4}>
					<Reviews key={shopId} targetId={shopId ?? ''} group={ReviewGroup.SHOP} ownerId={shopId ?? ''} />
					<Comments key={`comments-${shopId}`} targetId={shopId ?? ''} group="MEMBER" />
				</Stack>
			</Stack>
		</Stack>
	);
};

ShopDetail.defaultProps = {
	initialInput: {
		page: 1,
		limit: 9,
		search: {
			memberId: '',
		},
	},
};

export default withLayoutBasic(ShopDetail);
