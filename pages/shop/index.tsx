import { translateMessage } from '../../libs/i18n';
import { useTranslation } from 'next-i18next';
import React, { ChangeEvent, MouseEvent, useEffect, useState } from 'react';
import { NextPage } from 'next';
import useDeviceDetect from '../../libs/hooks/useDeviceDetect';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import { Stack, Box, Button, Pagination, Alert, Typography } from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { Menu, MenuItem } from '@mui/material';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import ShopCard from '../../libs/components/common/ShopCard';
import { useRouter } from 'next/router';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { Member } from '../../libs/types/member/member';
import { useMutation, useQuery } from '@apollo/client';
import { LIKE_TARGET_MEMBER } from '../../apollo/user/mutation';
import { GET_SHOPS } from '../../apollo/user/query';
import { T } from '../../libs/types/common';
import { Messages } from '../../libs/config';
import { sweetMixinErrorAlert, sweetTopSmallSuccessAlert } from '../../libs/sweetAlert';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const ShopList: NextPage = ({ initialInput, ...props }: any) => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const router = useRouter();
	const [anchorEl2, setAnchorEl2] = useState<null | HTMLElement>(null);
	const [filterSortName, setFilterSortName] = useState('Recent');
	const [sortingOpen, setSortingOpen] = useState(false);
	const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
	const [searchFilter, setSearchFilter] = useState<any>(
		router?.query?.input ? JSON.parse(router?.query?.input as string) : initialInput,
	);
	const [shops, setShops] = useState<Member[]>([]);
	const [total, setTotal] = useState<number>(0);
	const [currentPage, setCurrentPage] = useState<number>(1);
	const [searchText, setSearchText] = useState<string>('');

	/** APOLLO REQUESTS **/
	const [likeTargetMember] = useMutation(LIKE_TARGET_MEMBER);

	const {
		loading: getShopsLoading,
		data: getShopsData,
		error: getShopsError,
		refetch: getShopsRefetch,
	} = useQuery(GET_SHOPS, {
		fetchPolicy: 'network-only',
		variables: { input: searchFilter },
		notifyOnNetworkStatusChange: true,
		onCompleted: (data: T) => {
			setShops(data?.getShops?.list);
			setTotal(data?.getShops?.metaCounter[0]?.total);
		},
	});
	/** LIFECYCLES **/
	useEffect(() => {
		if (router.query.input) {
			const input_obj = JSON.parse(router?.query?.input as string);
			setSearchFilter(input_obj);
		} else router.replace(`/shop?input=${JSON.stringify(searchFilter)}`, `/shop?input=${JSON.stringify(searchFilter)}`);

		setCurrentPage(searchFilter.page === undefined ? 1 : searchFilter.page);
	}, [router]);

	/** HANDLERS **/
	const sortingClickHandler = (e: MouseEvent<HTMLElement>) => {
		setAnchorEl(e.currentTarget);
		setSortingOpen(true);
	};

	const sortingCloseHandler = () => {
		setSortingOpen(false);
		setAnchorEl(null);
	};

	const sortingHandler = (e: React.MouseEvent<HTMLLIElement>) => {
		switch (e.currentTarget.id) {
			case 'recent':
				setSearchFilter({ ...searchFilter, page: 1, sort: 'createdAt', direction: 'DESC' });
				setFilterSortName('Recent');
				break;
			case 'old':
				setSearchFilter({ ...searchFilter, page: 1, sort: 'createdAt', direction: 'ASC' });
				setFilterSortName('Oldest order');
				break;
			case 'likes':
				setSearchFilter({ ...searchFilter, page: 1, sort: 'memberLikes', direction: 'DESC' });
				setFilterSortName('Likes');
				break;
			case 'views':
				setSearchFilter({ ...searchFilter, page: 1, sort: 'memberViews', direction: 'DESC' });
				setFilterSortName('Views');
				break;
		}
		setCurrentPage(1);
		setSortingOpen(false);
		setAnchorEl2(null);
	};

	const paginationChangeHandler = async (event: ChangeEvent<unknown>, value: number) => {
		searchFilter.page = value;
		await router.push(`/shop?input=${JSON.stringify(searchFilter)}`, `/shop?input=${JSON.stringify(searchFilter)}`, {
			scroll: false,
		});
		setCurrentPage(value);
	};

	const likeMemberHandler = async (user: any, id: string) => {
		try {
			if (!id) return;
			if (!user._id) throw new Error(Messages.error2);

			await likeTargetMember({
				variables: {
					input: id,
				},
			});

			await getShopsRefetch({ input: searchFilter });
			await sweetTopSmallSuccessAlert('success', 800);
		} catch (err: any) {
			console.log('ERROR, likeProductHandler:', err.message);
			sweetMixinErrorAlert(err.message).then();
		}
	};

	return (
		<Stack className={'shop-list-page'}>
			<Stack className={'container'}>
				<Stack className={'filter'}>
					<Box component={'div'} className={'left'}>
						<SearchRoundedIcon />
						<input
							type="text"
							placeholder={t('Search shops...')}
							aria-label={t('Search shops')}
							value={searchText}
							onChange={(e: any) => setSearchText(e.target.value)}
							onKeyDown={(event: any) => {
								if (event.key == 'Enter') {
									setSearchFilter({
										...searchFilter,
										page: 1,
										search: { ...searchFilter.search, text: searchText },
									});
									setCurrentPage(1);
								}
							}}
						/>
					</Box>
					<Box component={'div'} className={'right'}>
						<span>{t('Sort by')}</span>
						<div>
							<Button onClick={sortingClickHandler} endIcon={<KeyboardArrowDownRoundedIcon />}>
								{t(filterSortName)}
							</Button>
							<Menu anchorEl={anchorEl} open={sortingOpen} onClose={sortingCloseHandler} sx={{ paddingTop: '5px' }}>
								<MenuItem onClick={sortingHandler} id={'recent'} disableRipple>
									{t('Recent')}{' '}
								</MenuItem>
								<MenuItem onClick={sortingHandler} id={'old'} disableRipple>
									{t('Oldest')}{' '}
								</MenuItem>
								<MenuItem onClick={sortingHandler} id={'likes'} disableRipple>
									{t('Likes')}{' '}
								</MenuItem>
								<MenuItem onClick={sortingHandler} id={'views'} disableRipple>
									{t('Views')}{' '}
								</MenuItem>
							</Menu>
						</div>
					</Box>
				</Stack>
				{getShopsError && <Alert severity={'error'}>{translateMessage(getShopsError.message)}</Alert>}
				<Stack className={'card-wrap'} aria-busy={getShopsLoading}>
					{getShopsLoading && !shops.length ? (
						<Typography className={'shop-list-message'} role={'status'}>
							{t('Loading shops...')}{' '}
						</Typography>
					) : !getShopsError && shops?.length === 0 ? (
						<div className={'no-data'}>
							<img src="/img/icons/icoAlert.svg" alt="" />
							<Typography component={'h2'}>{t('No shops found')}</Typography>
							<Typography>{t('Try another search to find a gaming shop.')}</Typography>
						</div>
					) : (
						shops.map((shop: Member) => {
							return <ShopCard shop={shop} key={shop._id} likeMemberHandler={likeMemberHandler} />;
						})
					)}
				</Stack>
				<Stack className={'pagination'}>
					<Stack className="pagination-box">
						{shops.length !== 0 && Math.ceil(total / searchFilter.limit) > 1 && (
							<Stack className="pagination-box">
								<Pagination
									page={currentPage}
									count={Math.ceil(total / searchFilter.limit)}
									onChange={paginationChangeHandler}
									shape="circular"
									color="primary"
								/>
							</Stack>
						)}
					</Stack>

					{shops.length !== 0 && <span>{t('Shops: {{count}}', { count: total })}</span>}
				</Stack>
			</Stack>
		</Stack>
	);
};

ShopList.defaultProps = {
	initialInput: {
		page: 1,
		limit: 10,
		sort: 'createdAt',
		direction: 'DESC',
		search: {},
	},
};

export default withLayoutBasic(ShopList);
