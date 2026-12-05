import { useTranslation } from 'next-i18next';
import React from 'react';
import { Stack, Box } from '@mui/material';
import Link from 'next/link';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { ProductType } from '../../enums/product.enum';
import { PRODUCT_GROUPS } from '../../productCategories';

const categories = [
	{
		title: 'Keyboards',
		description: 'Find your next daily driver',
		types: [ProductType.KEYBOARD],
		image: 'keyboard.jpg',
	},
	{ title: 'Gaming Mice', description: 'Precision in every move', types: [ProductType.MOUSE], image: 'mouse.jpg' },
	{
		title: 'Headphones',
		description: 'Get closer to the game',
		types: [ProductType.HEADPHONES],
		image: 'headphones.jpg',
	},
	{
		title: 'PC Components',
		description: 'CPU · GPU · RAM',
		types: PRODUCT_GROUPS.find((group) => group.id === 'components')!.types,
		image: 'components.jpg',
	},
];

const ShopByCategory = () => {
	const { t } = useTranslation('common');
	return (
		<Stack className={'shop-by-category'}>
			<Stack className={'container'}>
				<Stack className={'info-box'}>
					<Box component={'div'} className={'left'}>
						<span className={'section-label'}>{t('FIND YOUR NEXT UPGRADE')}</span>
						<h2>{t('Shop by Category')}</h2>
						<p>{t('Start with the equipment that matters to your setup.')}</p>
					</Box>
					<Link href={'/product'} className={'view-all'}>
						{t('All Categories →')}{' '}
					</Link>
				</Stack>
				<Stack className={'category-grid'}>
					{categories.map((category) => {
						return (
							<Link
								key={category.title}
								className={'category-tile'}
								href={{
									pathname: '/product',
									query: {
										input: JSON.stringify({
											page: 1,
											limit: 9,
											sort: 'createdAt',
											direction: 'DESC',
											search: { typeList: category.types },
										}),
									},
								}}
							>
								<img src={`/img/homepage/${category.image}`} alt={t(category.title)} loading={'lazy'} />
								<Stack className={'category-copy'}>
									<h3>{t(category.title)}</h3>
									<p>{t(category.description)}</p>
								</Stack>
								<ArrowForwardIcon />
							</Link>
						);
					})}
				</Stack>
			</Stack>
		</Stack>
	);
};

export default ShopByCategory;
