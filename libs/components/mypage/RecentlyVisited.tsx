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
import { GET_VISITED } from '../../../apollo/user/query';
import { useQuery } from '@apollo/client';

const RecentlyVisited: NextPage = () => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const [recentlyVisited, setRecentlyVisited] = useState<Product[]>([]);
	const [total, setTotal] = useState<number>(0);
	const [searchVisited, setSearchVisited] = useState<T>({ page: 1, limit: 6 });

	/** APOLLO REQUESTS **/
	const {
		loading: getVisitedLoading,
		data: getVisitedData,
		error: getVisitedError,
		refetch: getVisitedRefetch,
	} = useQuery(GET_VISITED, {
		fetchPolicy: 'network-only',
		notifyOnNetworkStatusChange: true,
		variables: {
			input: searchVisited,
		},
		onCompleted(data: T) {
			setRecentlyVisited(data.getVisited?.list ?? []);
			setTotal(data.getVisited?.metaCounter?.[0]?.total || 0);
		},
	});
	/** HANDLERS **/
	const paginationHandler = (e: T, value: number) => {
		setSearchVisited({ ...searchVisited, page: value });
	};

	return (
		<div id="my-favorites-page">
			<Stack className="main-title-box">
				<Stack className="right-box">
					<Typography className="main-title">{t("Recently Visited")}</Typography>
					<Typography className="sub-title">{t("We are glad to see you again!")}</Typography>
				</Stack>
			</Stack>
			<Stack className="favorites-list-box">
				{getVisitedLoading ? (
					<Typography role="status">{t("Loading products...")}</Typography>
				) : getVisitedError ? (
					<Alert severity="error">{translateMessage(getVisitedError.message)}</Alert>
				) : recentlyVisited?.length ? (
					recentlyVisited?.map((product: Product) => {
						return <ProductCard key={product._id} product={product} recentlyVisited={true} />;
					})
				) : (
					<EmptyState
						title={t("No recently viewed products.")}
						description={t("Products you open will appear here.")}
						actionLabel={t("Browse products")}
						href="/product"
					/>
				)}
			</Stack>
			{recentlyVisited?.length ? (
				<Stack className="pagination-config">
					<Stack className="pagination-box">
						<Pagination
							count={Math.ceil(total / searchVisited.limit)}
							page={searchVisited.page}
							shape="circular"
							color="primary"
							onChange={paginationHandler}
						/>
					</Stack>
					<Stack className="total-result">
						<Typography>{t('Recently viewed products: {{count}}', { count: total })}
						</Typography>
					</Stack>
				</Stack>
			) : null}
		</div>
	);
};

export default RecentlyVisited;
