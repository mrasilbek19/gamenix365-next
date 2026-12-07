import { formatProductPrice } from '../../money';
import { useTranslation } from 'next-i18next';
import React from 'react';
import { Stack, Typography, Box } from '@mui/material';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { Product } from '../../types/product/product';
import Link from 'next/link';
import { REACT_APP_API_URL, topProductRank } from '../../config';
import { useReactiveVar } from '@apollo/client';
import { userVar } from '../../../apollo/store';
import IconButton from '@mui/material/IconButton';
import RemoveRedEyeIcon from '@mui/icons-material/RemoveRedEye';
import { MemberType } from '../../enums/member.enum';

import AddToBasket from '../basket/AddToBasket';

interface ProductCardType {
	product: Product;
	likeProductHandler?: any;
	myFavorites?: boolean;
	recentlyVisited?: boolean;
	productPage?: boolean;
}

const ProductCard = (props: ProductCardType) => {
	const { t, i18n } = useTranslation('common');
	const { product, likeProductHandler, myFavorites, recentlyVisited, productPage } = props;
	const device = useDeviceDetect();
	const user = useReactiveVar(userVar);
	const imagePath: string = product?.productImages[0]
		? `${REACT_APP_API_URL}/${product?.productImages[0]}`
		: '/img/banner/header1.svg';

	if (productPage) {
		return (
			<Stack className="card-config product-card">
				<Stack className="top">
					<Link
						href={{
							pathname: '/product/detail',
							query: { id: product?._id },
						}}
					>
						<img src={imagePath} alt={product.productName} loading={device === 'mobile' ? 'lazy' : undefined} />
					</Link>
				</Stack>
				<Stack className="bottom">
					{device === 'mobile' && (
						<Typography className="mobile-product-badge">
							{t(product.productLeftCount > 0 ? 'enum.ProductType.' + product.productType : 'Unavailable')}
						</Typography>
					)}
					<Stack className="name-address">
						<Stack className="name">
							<Link
								href={{
									pathname: '/product/detail',
									query: { id: product?._id },
								}}
							>
								<Typography title={product.productName}>{product.productName}</Typography>
							</Link>
						</Stack>
						<Typography className="shop-name">
							{product?.memberData?.memberType === MemberType.SHOP
								? product.memberData.shopName || product.memberData.memberFullName || product.memberData.memberNick
								: ''}
						</Typography>
					</Stack>
					<Typography className="product-price">
						{formatProductPrice(product, i18n.language, t('KRW repricing required'))}
					</Typography>
					<Stack className="type-buttons">
						<Stack className="buttons">
							<IconButton color={'default'} aria-label={t('Product views')}>
								<RemoveRedEyeIcon />
							</IconButton>
							<Typography className="view-cnt">{product?.productViews}</Typography>
							<IconButton
								color={'default'}
								aria-label={t('Like product')}
								className="product-favorite"
								aria-pressed={Boolean(product?.meLiked?.[0]?.myFavorite)}
								onClick={() => likeProductHandler(user, product?._id)}
							>
								{product?.meLiked && product?.meLiked[0]?.myFavorite ? (
									<FavoriteIcon color="primary" />
								) : (
									<FavoriteBorderIcon />
								)}
							</IconButton>
							<Typography className="view-cnt">{product?.productLikes}</Typography>
						</Stack>
					</Stack>
					<Stack className="cart-button">
						<AddToBasket product={product} label={t('Add to Cart')} />
					</Stack>
				</Stack>
			</Stack>
		);
	}

	return (
		<Stack className="card-config" style={{ height: 'auto', minHeight: 413 }}>
			<Stack className="top">
				<Link
					href={{
						pathname: '/product/detail',
						query: { id: product?._id },
					}}
				>
					<img src={imagePath} alt="" />
				</Link>
				{product && product?.productRank > topProductRank && (
					<Box component={'div'} className={'top-badge'}>
						<img src="/img/icons/electricity.svg" alt="" />
						<Typography>{t('TOP')}</Typography>
					</Box>
				)}
				<Box component={'div'} className={'price-box'}>
					<Typography>{formatProductPrice(product, i18n.language, t('KRW repricing required'))}</Typography>
				</Box>
			</Stack>
			<Stack className="bottom" style={{ height: 'auto' }}>
				<Stack className="name-address">
					<Stack className="name">
						<Link
							href={{
								pathname: '/product/detail',
								query: { id: product?._id },
							}}
						>
							<Typography>{product.productName}</Typography>
						</Link>
					</Stack>
					<Stack className="address">
						<Typography>{t('enum.ProductType.' + product.productType)}</Typography>
					</Stack>
				</Stack>
				<AddToBasket product={product} />
				<Stack className="divider"></Stack>
				<Stack className="type-buttons">
					<Stack className="type">
						<Typography sx={{ fontWeight: 500, fontSize: '13px' }}>
							{t('enum.ProductStatus.' + product.productStatus)}
						</Typography>
					</Stack>
					{!recentlyVisited && (
						<Stack className="buttons">
							<IconButton color={'default'}>
								<RemoveRedEyeIcon />
							</IconButton>
							<Typography className="view-cnt">{product?.productViews}</Typography>
							<IconButton color={'default'} onClick={() => likeProductHandler(user, product?._id)}>
								{myFavorites ? (
									<FavoriteIcon color="primary" />
								) : product?.meLiked && product?.meLiked[0]?.myFavorite ? (
									<FavoriteIcon color="primary" />
								) : (
									<FavoriteBorderIcon />
								)}
							</IconButton>
							<Typography className="view-cnt">{product?.productLikes}</Typography>
						</Stack>
					)}
				</Stack>
			</Stack>
		</Stack>
	);
};

export default ProductCard;
