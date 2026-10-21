import { intlLocale } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React from 'react';
import { Stack, Box, Divider, Typography } from '@mui/material';
import IconButton from '@mui/material/IconButton';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import FavoriteIcon from '@mui/icons-material/Favorite';
import { Product } from '../../types/product/product';
import { REACT_APP_API_URL, topProductRank } from '../../config';
import { useReactiveVar } from '@apollo/client';
import { userVar } from '../../../apollo/store';
import { useRouter } from 'next/router';
import RemoveRedEyeIcon from '@mui/icons-material/RemoveRedEye';

interface ProductBigCardProps {
	product: Product;
	likeProductHandler?: any;
}

const ProductBigCard = (props: ProductBigCardProps) => {
	const { t, i18n } = useTranslation('common');
	const { product, likeProductHandler } = props;
	const device = useDeviceDetect();
	const user = useReactiveVar(userVar);
	const router = useRouter();

	/** HANDLERS **/
	const goProductDetatilPage = (productId: string) => {
		router.push(`/product/detail?id=${productId}`);
	};

	return (
		<Stack className="product-big-card-box" onClick={() => goProductDetatilPage(product?._id)}>
			<Box
				component={'div'}
				className={'card-img'}
				style={{ backgroundImage: `url(${REACT_APP_API_URL}/${product?.productImages?.[0]})` }}
			>
				{product && product?.productRank >= topProductRank && (
					<div className={'status'}>
						<img src="/img/icons/electricity.svg" alt="" />
						<span>{t("top")}</span>
					</div>
				)}

				<div className={'price'}>${(product?.productPrice ?? 0).toLocaleString(intlLocale(i18n.language), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
			</Box>
			<Box component={'div'} className={'info'}>
				<strong className={'title'}>{product?.productName}</strong>
				<p className={'desc'}>{product?.productDesc}</p>
				<div className={'options'}>
					<div><span>{t('enum.ProductType.' + product?.productType)}</span></div>
				</div>
				<Divider sx={{ mt: '15px', mb: '17px' }} />
				<div className={'bott'}>
					<div><p>{t('enum.ProductStatus.' + product?.productStatus)}</p></div>
					<div className="buttons-box">
						<IconButton color={'default'}>
							<RemoveRedEyeIcon />
						</IconButton>
						<Typography className="view-cnt">{product?.productViews}</Typography>
						<IconButton
							color={'default'}
							onClick={(e) => {
								e.stopPropagation();
								likeProductHandler(user, product?._id);
							}}
						>
							{product?.meLiked && product?.meLiked[0]?.myFavorite ? (
								<FavoriteIcon style={{ color: 'red' }} />
							) : (
								<FavoriteIcon />
							)}
						</IconButton>
						<Typography className="view-cnt">{product?.productLikes}</Typography>
					</div>
				</div>
			</Box>
		</Stack>
	);
};

export default ProductBigCard;
