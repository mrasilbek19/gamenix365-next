import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
	Stack,
	Typography,
	OutlinedInput,
	InputAdornment,
	Tooltip,
	IconButton,
	Button,
	Drawer,
	useMediaQuery,
} from '@mui/material';
import { ProductsInquiry } from '../../types/product/product';
import { useRouter } from 'next/router';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import RefreshIcon from '@mui/icons-material/Refresh';
import ProductCategories from './ProductCategories';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded';
import { useTranslation } from 'next-i18next';
import { ProductType } from '../../enums/product.enum';
import { mobileQuery } from '../../hooks/useDeviceDetect';
import { maximumPriceInput, setProductPriceBound } from '../../productPrices';

interface FilterType {
	searchFilter: ProductsInquiry;
	setSearchFilter: (input: ProductsInquiry) => void;
	initialInput: ProductsInquiry;
	updateUrl?: boolean;
}

const Filter = (props: FilterType) => {
	const { searchFilter, setSearchFilter, initialInput, updateUrl = true } = props;
	const router = useRouter();
	const { t } = useTranslation('common');
	const mobile = useMediaQuery(mobileQuery);
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [draft, setDraft] = useState(searchFilter);
	const options = mobile && updateUrl && filtersOpen ? draft : searchFilter;
	const [searchText, setSearchText] = useState<string>('');
	const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	/** LIFECYCLES **/
	useEffect(() => {
		if (updateUrl) setSearchText(searchFilter?.search?.text ?? '');
	}, [searchFilter.search.text, updateUrl]);

	useEffect(() => {
		if (!updateUrl || searchText.trim() === (searchFilter.search.text ?? '')) return;
		searchTimer.current = setTimeout(() => {
			searchHandler(searchText);
		}, 400);
		return () => {
			if (searchTimer.current) clearTimeout(searchTimer.current);
		};
	}, [searchText, searchFilter, updateUrl]);

	/** HANDLERS **/
	const searchHandler = async (text: string) => {
		if (searchTimer.current) clearTimeout(searchTimer.current);
		text = updateUrl ? text.trim() : text;
		setSearchText(text);
		if (updateUrl && text === (searchFilter.search.text ?? '')) return;
		const inputObj = {
			...searchFilter,
			page: updateUrl ? 1 : searchFilter.page,
			search: { ...searchFilter.search, text },
		};
		setSearchText(text);
		setSearchFilter(inputObj);
		if (!updateUrl) return;
		await router.push(`/product?input=${JSON.stringify(inputObj)}`, `/product?input=${JSON.stringify(inputObj)}`, {
			scroll: false,
		});
	};

	const productTypeSelectHandler = useCallback(
		async (e: any) => {
			try {
				const isChecked = e.target.checked;
				const value = e.target.value as ProductType;
				if (mobile && filtersOpen) {
					const types = draft.search.typeList ?? [];
					setDraft({
						...draft,
						search: {
							...draft.search,
							typeList: isChecked ? [...types, value] : types.filter((type) => type !== value),
						},
					});
					return;
				}
				if (isChecked) {
					await router.push(
						`/product?input=${JSON.stringify({
							...searchFilter,
							search: { ...searchFilter.search, typeList: [...(searchFilter?.search?.typeList || []), value] },
						})}`,
						`/product?input=${JSON.stringify({
							...searchFilter,
							search: { ...searchFilter.search, typeList: [...(searchFilter?.search?.typeList || []), value] },
						})}`,
						{ scroll: false },
					);
				} else if (searchFilter?.search?.typeList?.includes(value)) {
					const typeList = searchFilter.search.typeList.filter((item: string) => item !== value);
					await router.push(
						`/product?input=${JSON.stringify({
							...searchFilter,
							search: {
								...searchFilter.search,
								typeList: typeList.length ? typeList : undefined,
							},
						})}`,
						`/product?input=${JSON.stringify({
							...searchFilter,
							search: {
								...searchFilter.search,
								typeList: typeList.length ? typeList : undefined,
							},
						})}`,
						{ scroll: false },
					);
				}
			} catch (err: any) {
				console.log('ERROR, productTypeSelectHandler:', err);
			}
		},
		[searchFilter, mobile, filtersOpen, draft],
	);

	const productTypesChangeHandler = async (types: ProductType[]) => {
		if (mobile && filtersOpen) {
			setDraft({ ...draft, search: { ...draft.search, typeList: types } });
			return;
		}
		if (mobile) {
			await router.push(
				{
					pathname: '/product',
					query: {
						input: JSON.stringify({
							...searchFilter,
							page: 1,
							search: { ...searchFilter.search, typeList: types },
						}),
					},
				},
				undefined,
				{ scroll: false },
			);
			return;
		}
		await router.push(
			`/product?input=${JSON.stringify({
				...searchFilter,
				search: { ...searchFilter.search, typeList: types.length ? types : undefined },
			})}`,
			`/product?input=${JSON.stringify({
				...searchFilter,
				search: { ...searchFilter.search, typeList: types.length ? types : undefined },
			})}`,
			{ scroll: false },
		);
	};

	const productPriceHandler = useCallback(
		async (value: string, type: 'start' | 'end') => {
			if (mobile && updateUrl && filtersOpen) {
				setDraft(setProductPriceBound(draft, type, value));
				return;
			}
			const inputObj = setProductPriceBound(searchFilter, type, value);
			if (inputObj === searchFilter) return;
			setSearchFilter(inputObj);
			if (!updateUrl) return;
			await router.push(
				{ pathname: '/product', query: { ...router.query, input: JSON.stringify(inputObj) } },
				undefined,
				{
					scroll: false,
				},
			);
		},
		[searchFilter, setSearchFilter, updateUrl, router, mobile, filtersOpen, draft],
	);

	const refreshHandler = async () => {
		if (mobile && updateUrl && filtersOpen) {
			setDraft(initialInput);
			return;
		}
		try {
			setSearchText('');
			if (!updateUrl) {
				setSearchFilter(initialInput);
				return;
			}
			await router.push(
				`/product?input=${JSON.stringify(initialInput)}`,
				`/product?input=${JSON.stringify(initialInput)}`,
				{ scroll: false },
			);
		} catch (err: any) {
			console.log('ERROR, refreshHandler:', err);
		}
	};

	const filterOptions = (
		<>
			{updateUrl && (
				<ProductCategories
					layout="sidebar"
					types={options.search.typeList}
					onChange={productTypesChangeHandler}
					onTypeSelect={productTypeSelectHandler}
				/>
			)}
			<Stack className={'find-your-home'}>
				<Typography className={'title'}>{t('Price Range')}</Typography>
				<Stack className="square-year-input">
					<input
						type="number"
						placeholder={t('₩ min')}
						min={0}
						aria-label={t('₩ min')}
						value={options?.search?.pricesRange?.start ?? 0}
						onChange={(e: any) => {
							if (e.target.value >= 0) {
								productPriceHandler(e.target.value, 'start');
							}
						}}
					/>
					<div className="central-divider"></div>
					<input
						type="number"
						placeholder={t('₩ max')}
						aria-label={t('₩ max')}
						value={maximumPriceInput(options)}
						onChange={(e: any) => {
							if (e.target.value >= 0) {
								productPriceHandler(e.target.value, 'end');
							}
						}}
					/>
				</Stack>
			</Stack>
			{updateUrl && (
				<Button className="reset-product-filters" onClick={refreshHandler}>
					{t('Reset filters')}{' '}
				</Button>
			)}
		</>
	);

	return (
		<Stack className={'filter-main'}>
			<Stack className={'find-your-home'} mb={'40px'}>
				<Typography className={'title-main'}>{t('Find Your Equipment')}</Typography>
				<Stack className={'input-box'}>
					<OutlinedInput
						value={searchText}
						type={'text'}
						className={'search-input'}
						placeholder={t('What are you looking for?')}
						inputProps={{ 'aria-label': t('Search products') }}
						startAdornment={
							updateUrl ? (
								<InputAdornment position="start">
									<IconButton size="small" aria-label={t('Search products')} onClick={() => searchHandler(searchText)}>
										<SearchRoundedIcon />
									</IconButton>
								</InputAdornment>
							) : undefined
						}
						onChange={(e: any) => setSearchText(e.target.value)}
						onKeyDown={(event: any) => {
							if (event.key == 'Enter') {
								searchHandler(searchText);
							}
						}}
						endAdornment={
							<InputAdornment position="end">
								<IconButton size="small" aria-label={t('Clear product search')} onClick={() => searchHandler('')}>
									<CancelRoundedIcon fontSize="small" />
								</IconButton>
							</InputAdornment>
						}
					/>
					{!updateUrl && <img src={'/img/icons/search_icon.png'} alt={''} />}
					{!updateUrl && (
						<Tooltip title={t('Reset')}>
							<IconButton onClick={refreshHandler}>
								<RefreshIcon />
							</IconButton>
						</Tooltip>
					)}
				</Stack>
			</Stack>
			{mobile && updateUrl ? (
				<>
					<ProductCategories compact types={searchFilter.search.typeList} onChange={productTypesChangeHandler} />
					<Button
						className="mobile-filter-trigger"
						variant="outlined"
						startIcon={<FilterListRoundedIcon />}
						aria-haspopup="dialog"
						aria-expanded={filtersOpen}
						onClick={() => {
							setDraft(searchFilter);
							setFiltersOpen(true);
						}}
					>
						{t('Filters')}
					</Button>
					<Drawer
						anchor="bottom"
						open={filtersOpen}
						onClose={() => setFiltersOpen(false)}
						disablePortal
						PaperProps={{
							className: 'mobile-product-filters',
							role: 'dialog',
							'aria-labelledby': 'product-filters-title',
						}}
					>
						<Stack className="filter-drawer-heading" direction="row" justifyContent="space-between" alignItems="center">
							<Typography id="product-filters-title">{t('Filters')}</Typography>
							<IconButton aria-label={t('Close filters')} onClick={() => setFiltersOpen(false)}>
								<CloseRoundedIcon />
							</IconButton>
						</Stack>
						{filterOptions}
						<Button
							className="filter-drawer-done"
							variant="contained"
							onClick={async () => {
								setFiltersOpen(false);
								await router.push(
									{ pathname: '/product', query: { input: JSON.stringify({ ...draft, page: 1 }) } },
									undefined,
									{ scroll: false },
								);
							}}
						>
							{t('Show products')}
						</Button>
					</Drawer>
				</>
			) : (
				filterOptions
			)}
		</Stack>
	);
};

export default Filter;
