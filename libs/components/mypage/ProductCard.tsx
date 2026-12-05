import { formatProductPrice } from '../../money';
import { useTranslation } from 'next-i18next';
import { formatDate } from '../../date';
import { Menu, MenuItem, Stack, Typography } from '@mui/material';
import React, { useState } from 'react';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import IconButton from '@mui/material/IconButton';
import ModeIcon from '@mui/icons-material/Mode';
import DeleteIcon from '@mui/icons-material/Delete';
import { ShopProductsInquiry } from '../../types/product/product';
import { Product } from '../../types/product/product';
import { useRouter } from 'next/router';
import { ProductStatus } from '../../enums/product.enum';

interface ProductCardProps {
	product: Product;
	inquiry?: ShopProductsInquiry;
	deleteProductHandler?: any;
	memberPage?: boolean;
	updateProductHandler?: any;
}

export const ProductCard = (props: ProductCardProps) => {
	const { t, i18n } = useTranslation('common');
	const { product, deleteProductHandler, memberPage, updateProductHandler, inquiry } = props;
	const device = useDeviceDetect();
	const router = useRouter();
	const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
	const open = Boolean(anchorEl);

	/** HANDLERS **/
	const pushEditProduct = async (id: string) => {
		console.log('+pushEditProduct: ', id);
		await router.push({
			pathname: '/mypage',
			query: {
				category: 'addProduct',
				productId: id,
				page: inquiry?.page ?? 1,
				limit: inquiry?.limit ?? 5,
				status: inquiry?.search.productStatus ?? ProductStatus.PROCESS,
			},
		});
	};

	const pushProductDetail = async (id: string) => {
		if (memberPage)
			await router.push({
				pathname: '/product/detail',
				query: { id: id },
			});
		else return;
	};

	const handleClick = (event: any) => {
		setAnchorEl(event.currentTarget);
	};

	const handleClose = () => {
		setAnchorEl(null);
	};

	return (
		<Stack className="product-card-box">
			<Stack className="image-box" onClick={() => pushProductDetail(product?._id)}>
				<img src={`${process.env.REACT_APP_API_URL}/${product.productImages[0]}`} alt="" />
			</Stack>
			<Stack className="information-box" onClick={() => pushProductDetail(product?._id)}>
				<Typography className="name">{product.productName}</Typography>
				<Typography className="address">{t('enum.ProductType.' + product.productType)}</Typography>
				<Typography className="price">
					<strong>{formatProductPrice(product, i18n.language, t('KRW repricing required'))}</strong>
				</Typography>
			</Stack>
			<Stack className="date-box">
				<Typography className="date">
					<span>{formatDate(product.createdAt, router.locale)}</span>
				</Typography>
			</Stack>
			<Stack className="status-box">
				<Stack className="coloured-box" sx={{ background: '#E5F0FD' }} onClick={handleClick}>
					<Typography className="status" sx={{ color: '#3554d1' }}>
						{t('enum.ProductStatus.' + product.productStatus)}
					</Typography>
				</Stack>
			</Stack>
			{!memberPage && !product.deletedAt && product.productStatus !== 'FINISHED' && (
				<Menu
					anchorEl={anchorEl}
					open={open}
					onClose={handleClose}
					PaperProps={{
						elevation: 0,
						sx: {
							width: '110px',
							mt: 1,
							ml: '10px',
							overflow: 'visible',
							filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
						},
						style: {
							padding: 0,
							display: 'flex',
							justifyContent: 'center',
						},
					}}
				>
					<MenuItem
						disableRipple
						onClick={() => {
							handleClose();
							updateProductHandler(
								product.productStatus === ProductStatus.PROCESS ? ProductStatus.PAUSE : ProductStatus.PROCESS,
								product?._id,
							);
						}}
					>
						{product.productStatus === ProductStatus.PROCESS ? t('Pause') : t('Activate')}
					</MenuItem>
					<MenuItem
						onClick={() => {
							handleClose();
							updateProductHandler(ProductStatus.FINISHED, product._id);
						}}
					>
						{t('Finished')}
					</MenuItem>
				</Menu>
			)}

			<Stack className="views-box">
				<Typography className="views">{product.productViews.toLocaleString()}</Typography>
			</Stack>
			{!memberPage && !product.deletedAt && product.productStatus !== ProductStatus.FINISHED && (
				<Stack className="action-box">
					<IconButton className="icon-button" onClick={() => pushEditProduct(product._id)}>
						<ModeIcon className="buttons" />
					</IconButton>
					<IconButton className="icon-button" onClick={() => deleteProductHandler(product._id)}>
						<DeleteIcon className="buttons" />
					</IconButton>
				</Stack>
			)}
		</Stack>
	);
};
