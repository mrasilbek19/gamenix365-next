import { useTranslation } from 'next-i18next';
import React, { useEffect, useState } from 'react';
import { Button, Checkbox, Collapse, FormControlLabel, Stack, Tab, Tabs } from '@mui/material';
import KeyboardOutlined from '@mui/icons-material/KeyboardOutlined';
import MonitorOutlined from '@mui/icons-material/MonitorOutlined';
import MouseOutlined from '@mui/icons-material/MouseOutlined';
import HeadphonesOutlined from '@mui/icons-material/HeadphonesOutlined';
import DevicesOtherOutlined from '@mui/icons-material/DevicesOtherOutlined';
import PhoneAndroidOutlined from '@mui/icons-material/PhoneAndroidOutlined';
import SportsEsportsOutlined from '@mui/icons-material/SportsEsportsOutlined';
import VideogameAssetOutlined from '@mui/icons-material/VideogameAssetOutlined';
import MemoryOutlined from '@mui/icons-material/MemoryOutlined';
import DeveloperBoardOutlined from '@mui/icons-material/DeveloperBoardOutlined';
import ViewArrayOutlined from '@mui/icons-material/ViewArrayOutlined';
import ChairOutlined from '@mui/icons-material/ChairOutlined';
import TableRestaurantOutlined from '@mui/icons-material/TableRestaurantOutlined';
import { ProductType } from '../../enums/product.enum';
import { PRODUCT_GROUPS, PRODUCT_TYPE_LABELS, getProductGroup } from '../../productCategories';

const ICONS = {
	[ProductType.KEYBOARD]: KeyboardOutlined,
	[ProductType.MONITOR]: MonitorOutlined,
	[ProductType.MOUSE]: MouseOutlined,
	[ProductType.HEADPHONES]: HeadphonesOutlined,
	[ProductType.ACCESSORY]: DevicesOtherOutlined,
	[ProductType.GAMING_PHONE]: PhoneAndroidOutlined,
	[ProductType.PLAYSTATION]: SportsEsportsOutlined,
	[ProductType.CONTROLLER]: VideogameAssetOutlined,
	[ProductType.CPU]: MemoryOutlined,
	[ProductType.GPU]: DeveloperBoardOutlined,
	[ProductType.RAM]: ViewArrayOutlined,
	[ProductType.CHAIR]: ChairOutlined,
	[ProductType.DESK]: TableRestaurantOutlined,
};

export default function ProductCategories({
	types = [],
	onChange,
	onTypeSelect,
	layout = 'horizontal',
	compact = false,
}: {
	types?: ProductType[];
	onChange: (types: ProductType[]) => void;
	onTypeSelect?: (e: React.ChangeEvent<HTMLInputElement>) => void;
	layout?: 'horizontal' | 'sidebar';
	compact?: boolean;
}) {
	const { t } = useTranslation('common');
	const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
	const group = getProductGroup(types);
	const displayedTypes = group?.types ?? PRODUCT_GROUPS.flatMap((item) => item.types);

	/** LIFECYCLES **/
	useEffect(() => {
		if (layout === 'sidebar' && types.length) {
			const categories = PRODUCT_GROUPS.filter((item) => item.types.some((type) => types.includes(type)));
			setExpandedCategories((prev) => [
				...prev,
				...categories.filter((item) => !prev.includes(item.id)).map((item) => item.id),
			]);
		}
	}, [types]);

	/** HANDLERS **/
	const categoryExpandHandler = (id: string) => {
		if (expandedCategories.includes(id)) {
			setExpandedCategories(expandedCategories.filter((category) => category !== id));
			const category = PRODUCT_GROUPS.find((item) => item.id === id);
			if (category && category.types.some((type) => types.includes(type))) {
				onChange(types.filter((type) => !category.types.includes(type)));
			}
		} else {
			setExpandedCategories([...expandedCategories, id]);
		}
	};

	const productTypeSelectHandler = (type: ProductType) => {
		if (types.includes(type)) {
			onChange(types.filter((value) => value !== type));
		} else {
			onChange([...types, type]);
		}
	};

	if (layout === 'sidebar') {
		return (
			<nav className="product-category-sidebar" aria-label={t('Product categories')}>
				<h2>{t('Categories')}</h2>
				{PRODUCT_GROUPS.map((item) => {
					const expanded = expandedCategories.includes(item.id);
					return (
						<div className="category-section" key={item.id}>
							<FormControlLabel
								label={t(item.label)}
								labelPlacement="start"
								className={`category-option category-toggle ${expanded ? 'selected' : ''}`}
								control={
									<Checkbox
										checked={expanded}
										inputProps={{ 'aria-expanded': expanded }}
										onChange={() => categoryExpandHandler(item.id)}
									/>
								}
							/>
							<Collapse in={expanded} timeout={300} easing={'ease-in-out'} unmountOnExit>
								<div
									className="subcategory-list"
									role="group"
									aria-label={t('Subcategories of {{category}}', { category: t(item.label) })}
								>
									{item.types.map((type) => (
										<FormControlLabel
											key={type}
											label={t(PRODUCT_TYPE_LABELS[type])}
											labelPlacement="start"
											className={`subcategory-option category-toggle ${types.includes(type) ? 'selected' : ''}`}
											control={
												<Checkbox
													value={type}
													checked={types.includes(type)}
													onChange={onTypeSelect || (() => productTypeSelectHandler(type))}
												/>
											}
										/>
									))}
								</div>
							</Collapse>
						</div>
					);
				})}
			</nav>
		);
	}
	return (
		<div
			className="product-categories"
			style={{
				width: '100%',
				minWidth: 0,
				boxSizing: 'border-box',
				marginBottom: 24,
				padding: 16,
				background: 'var(--color-surface-soft, #f7f7f8)',
				border: '1px solid #d4d7da',
				borderRadius: 12,
			}}
		>
			<Tabs
				value={group?.id ?? (compact && !types.length ? 'all' : false)}
				variant="scrollable"
				scrollButtons="auto"
				allowScrollButtonsMobile
				aria-label={t('Product categories')}
				onChange={(_, id) => onChange(PRODUCT_GROUPS.find((item) => item.id === id)?.types ?? [])}
				sx={{
					'& .MuiTab-root': {
						color: 'var(--color-muted, #62666b)',
						textTransform: 'none',
						fontWeight: 600,
						minWidth: 90,
					},
					'& .Mui-selected': { color: 'var(--color-text, #202124) !important' },
					'& .MuiTabs-indicator': { bgcolor: '#00b8ee' },
				}}
			>
				{compact && <Tab value="all" label={t('All products')} />}
				{PRODUCT_GROUPS.map((item) => (
					<Tab key={item.id} value={item.id} label={t(item.label)} />
				))}
			</Tabs>
			{!compact && (
				<>
					<Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
						<Button
							size="small"
							onClick={() => onChange(group?.types ?? [])}
							aria-pressed={group ? types.length === group.types.length : types.length === 0}
							sx={{ color: 'var(--color-text, #202124)', textTransform: 'none' }}
						>
							{group ? t('All in this category') : t('All products')}
						</Button>
						{group && (
							<Button
								size="small"
								onClick={() => onChange([])}
								sx={{ color: 'var(--color-muted, #62666b)', textTransform: 'none' }}
							>
								{t('All products')}{' '}
							</Button>
						)}
					</Stack>
					<div
						role="group"
						aria-label={t('Product types')}
						style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}
					>
						{displayedTypes.map((type) => {
							const Icon = ICONS[type];
							const selected = types.length === 1 && types[0] === type;
							return (
								<Button
									key={type}
									aria-pressed={selected}
									onClick={() => onChange([type])}
									sx={{
										flexDirection: 'column',
										gap: 1,
										minWidth: { xs: 88, md: 105 },
										minHeight: 82,
										border: '1px solid',
										borderColor: selected ? '#00b8ee' : '#c8ccd0',
										borderRadius: 2,
										bgcolor: selected ? 'var(--color-accent-soft, #dff6fc)' : '#eceeef',
										color: selected ? 'var(--color-text, #202124)' : 'var(--color-muted, #62666b)',
										textTransform: 'none',
										'&:hover': { bgcolor: 'var(--color-accent-soft, #dff6fc)', borderColor: '#00b8ee' },
										'&.Mui-focusVisible': { outline: '2px solid #00b8ee', outlineOffset: 2 },
									}}
								>
									<Icon aria-hidden="true" fontSize="medium" />
									{t(PRODUCT_TYPE_LABELS[type])}
								</Button>
							);
						})}
					</div>
				</>
			)}
		</div>
	);
}
