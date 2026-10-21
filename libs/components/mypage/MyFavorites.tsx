import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import EmptyState from '../common/EmptyState';
import React, { useState } from 'react';
import { NextPage } from 'next';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import { Pagination, Stack, Typography, Alert } from '@mui/material';
import ProductCard from '../product/ProductCard';
import { Product } from '../../types/product/product';
import { T } from '../../types/common';
import { useMutation, useQuery } from '@apollo/client';
import { LIKE_TARGET_PRODUCT } from '../../../apollo/user/mutation';
import { GET_FAVORITES } from '../../../apollo/user/query';
import { Messages } from '../../config';
import { sweetMixinErrorAlert } from '../../sweetAlert';

const MyFavorites: NextPage = () => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const [myFavorites, setMyFavorites] = useState<Product[]>([]);
	const [total, setTotal] = useState<number>(0);
	const [searchFavorites, setSearchFavorites] = useState<T>({ page: 1, limit: 6 });

	/** APOLLO REQUESTS **/
	const [likeTargetProduct] = useMutation(LIKE_TARGET_PRODUCT);

	const {
		loading: getFavoritesLoading,
		data: getFavoritesData,
		error: getFavoritesError,
		refetch: getFavoritesRefetch,
	} = useQuery(GET_FAVORITES, {
		fetchPolicy: 'network-only',
		variables: {
			input: searchFavorites,
		},
		notifyOnNetworkStatusChange: true,
		onCompleted(data: T) {
			setMyFavorites(data.getFavorites?.list ?? []);
			setTotal(data.getFavorites?.metaCounter?.[0]?.total || 0);
		},
	});

	/** HANDLERS **/
	const paginationHandler = (e: T, value: number) => {
		setSearchFavorites({ ...searchFavorites, page: value });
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

			await getFavoritesRefetch({ input: searchFavorites });
		} catch (err: any) {
			console.log('ERROR, likeProductHandler:', err.message);
			sweetMixinErrorAlert(err.message).then();
		}
	};

	return (
		<div id="my-favorites-page">
			<Stack className="main-title-box">
				<Stack className="right-box">
					<Typography className="main-title">{t("My Favorites")}</Typography>
					<Typography className="sub-title">{t("We are glad to see you again!")}</Typography>
				</Stack>
			</Stack>
			<Stack className="favorites-list-box">
				{getFavoritesLoading ? (
					<Typography role="status">{t("Loading products...")}</Typography>
				) : getFavoritesError ? (
					<Alert severity="error">{translateMessage(getFavoritesError.message)}</Alert>
				) : myFavorites?.length ? (
					myFavorites?.map((product: Product) => {
						return (
							<ProductCard
								key={product._id}
								product={product}
								likeProductHandler={likeProductHandler}
								myFavorites={true}
							/>
						);
					})
				) : (
					<EmptyState
						title={t("No favorites yet.")}
						description={t("Save products you like to find them here.")}
						actionLabel={t("Browse products")}
						href="/product"
					/>
				)}
			</Stack>
			{myFavorites?.length ? (
				<Stack className="pagination-config">
					<Stack className="pagination-box">
						<Pagination
							count={Math.ceil(total / searchFavorites.limit)}
							page={searchFavorites.page}
							shape="circular"
							color="primary"
							onChange={paginationHandler}
						/>
					</Stack>
					<Stack className="total-result">
						<Typography>{t('Favorite products: {{count}}', { count: total })}
						</Typography>
					</Stack>
				</Stack>
			) : null}
		</div>
	);
};

export default MyFavorites;
