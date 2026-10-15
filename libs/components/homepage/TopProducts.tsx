import React, { useState } from 'react';
import { Alert, Stack, Box, Typography, IconButton } from '@mui/material';
import Link from 'next/link';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import WestIcon from '@mui/icons-material/West';
import EastIcon from '@mui/icons-material/East';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper';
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
}

const TopProducts = (props: TopProductsProps) => {
	const { initialInput } = props;
	const device = useDeviceDetect();
	const [topProducts, setTopProducts] = useState<Product[]>([]);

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
			setTopProducts(data?.getProducts?.list ?? []);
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
		<Stack className={'top-products'}>
			<Stack className={'container'}>
				<Stack className={'info-box'}>
					<Box component={'div'} className={'left'}>
						<span className={'section-label'}>READY TO GAME</span>
						<h2>Top products</h2>
						{device !== 'mobile' && <p>Check out our Top Products</p>}
					</Box>
					<Box component={'div'} className={'right'}>
						<Link href={'/product'} className={'view-all'}>
							View All Products →
						</Link>
						{device !== 'mobile' && (
							<div className={'pagination-box'}>
								<IconButton className={'swiper-top-prev'} aria-label="Previous top products">
									<WestIcon />
								</IconButton>
								<div className={'swiper-top-pagination'}></div>
								<IconButton className={'swiper-top-next'} aria-label="Next top products">
									<EastIcon />
								</IconButton>
							</div>
						)}
					</Box>
				</Stack>
				<Stack className={'card-box'}>
					{getProductsLoading && topProducts.length === 0 ? (
						<Typography role={'status'}>Loading top products...</Typography>
					) : getProductsError ? (
						<Alert severity={'error'}>{getProductsError.message}</Alert>
					) : topProducts.length === 0 ? (
						<Typography>No top products available yet.</Typography>
					) : (
						<Swiper
							className={'top-product-swiper'}
							slidesPerView={'auto'}
							centeredSlides={device === 'mobile'}
							spaceBetween={15}
							modules={[Autoplay, Navigation, Pagination]}
							navigation={{ nextEl: '.swiper-top-next', prevEl: '.swiper-top-prev' }}
							pagination={{ el: '.swiper-top-pagination' }}
						>
							{topProducts.map((product: Product) => {
								return (
									<SwiperSlide className={'top-product-slide'} key={product._id}>
										<ProductCard product={product} likeProductHandler={likeProductHandler} productPage />
									</SwiperSlide>
								);
							})}
						</Swiper>
					)}
				</Stack>
			</Stack>
		</Stack>
	);
};

TopProducts.defaultProps = {
	initialInput: {
		page: 1,
		limit: 8,
		sort: 'productRank',
		direction: 'DESC',
		search: {},
	},
};

export default TopProducts;
