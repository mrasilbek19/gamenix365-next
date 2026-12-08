import React, { useEffect } from 'react';
import { useState } from 'react';
import { useRouter, withRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { logOut } from '../auth';
import { Stack, Box, Drawer, Typography } from '@mui/material';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { MemberType } from '../enums/member.enum';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import { alpha, styled } from '@mui/material/styles';
import Menu, { MenuProps } from '@mui/material/Menu';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import { CaretDown } from 'phosphor-react';
import useDeviceDetect from '../hooks/useDeviceDetect';
import Link from 'next/link';
import NotificationBell from './notifications/NotificationBell';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { useReactiveVar } from '@apollo/client';
import { themeVar, toggleTheme, userVar } from '../../apollo/store';
import { Logout } from '@mui/icons-material';
import { REACT_APP_API_URL } from '../config';
import { communityEnabled } from '../community';

import Basket from './basket/Basket';
import AuthDialog from './account/AuthDialog';
import { changeLanguage, isLanguage } from '../i18n';

const Top = () => {
	const device = useDeviceDetect();
	const user = useReactiveVar(userVar);
	const mode = useReactiveVar(themeVar);
	const { t } = useTranslation('common');
	const router = useRouter();
	const [anchorEl2, setAnchorEl2] = useState<null | HTMLElement>(null);
	const lang = router.locale ?? 'en';
	const drop = Boolean(anchorEl2);
	const [logoutAnchor, setLogoutAnchor] = React.useState<null | HTMLElement>(null);
	const logoutOpen = Boolean(logoutAnchor);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [authOpen, setAuthOpen] = useState(false);
	const [mobileSearch, setMobileSearch] = useState('');

	/** LIFECYCLES **/

	useEffect(() => {
		setMobileMenuOpen(false);
	}, [router.asPath, user._id]);

	/** HANDLERS **/

	const langClick = (e: any) => {
		setAnchorEl2(e.currentTarget);
	};

	const langClose = () => {
		setAnchorEl2(null);
	};

	const langChoice = async (event: React.MouseEvent<HTMLElement>) => {
		const locale = event.currentTarget.id;
		setAnchorEl2(null);
		if (isLanguage(locale)) await changeLanguage(router, locale);
	};

	const StyledMenu = styled((props: MenuProps) => (
		<Menu
			elevation={0}
			anchorOrigin={{
				vertical: 'bottom',
				horizontal: 'right',
			}}
			transformOrigin={{
				vertical: 'top',
				horizontal: 'right',
			}}
			{...props}
		/>
	))(({ theme }) => ({
		'& .MuiPaper-root': {
			top: '109px',
			borderRadius: 6,
			marginTop: theme.spacing(1),
			minWidth: 160,
			color: theme.palette.mode === 'light' ? 'rgb(55, 65, 81)' : theme.palette.grey[300],
			boxShadow:
				'rgb(255, 255, 255) 0px 0px 0px 0px, rgba(0, 0, 0, 0.05) 0px 0px 0px 1px, rgba(0, 0, 0, 0.1) 0px 10px 15px -3px, rgba(0, 0, 0, 0.05) 0px 4px 6px -2px',
			'& .MuiMenu-list': {
				padding: '4px 0',
			},
			'& .MuiMenuItem-root': {
				'& .MuiSvgIcon-root': {
					fontSize: 18,
					color: theme.palette.text.secondary,
					marginRight: theme.spacing(1.5),
				},
				'&:active': {
					backgroundColor: alpha(theme.palette.primary.main, theme.palette.action.selectedOpacity),
				},
			},
		},
	}));

	const languageControls = (
		<div className={'lan-box'}>
			{device !== 'mobile' && <NotificationBell />}
			<Tooltip title={t(mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode')}>
				<IconButton
					className={'theme-toggle'}
					aria-label={t(mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode')}
					aria-pressed={mode === 'dark'}
					onClick={toggleTheme}
				>
					{mode === 'light' ? <DarkModeOutlinedIcon /> : <LightModeOutlinedIcon />}
				</IconButton>
			</Tooltip>
			<Button
				disableRipple
				className="btn-lang"
				aria-label={t('Change language')}
				onClick={langClick}
				endIcon={<CaretDown size={14} color="#616161" weight="fill" />}
			>
				<Box component={'div'} className={'flag'}>
					<img
						src={`/img/flag/lang${lang}.png`}
						alt={t(lang === 'kr' ? 'Korean' : lang === 'ru' ? 'Russian' : 'English')}
					/>
				</Box>
			</Button>

			<StyledMenu anchorEl={anchorEl2} open={drop} onClose={langClose} sx={{ position: 'absolute' }}>
				<MenuItem disableRipple onClick={langChoice} id="en">
					<img className="img-flag" src={'/img/flag/langen.png'} alt={t('English')} />
					{t('English')}
				</MenuItem>
				<MenuItem disableRipple onClick={langChoice} id="kr">
					<img className="img-flag" src={'/img/flag/langkr.png'} alt={t('Korean')} />
					{t('Korean')}
				</MenuItem>
				<MenuItem disableRipple onClick={langChoice} id="ru">
					<img className="img-flag" src={'/img/flag/langru.png'} alt={t('Russian')} />
					{t('Russian')}
				</MenuItem>
			</StyledMenu>
		</div>
	);

	const navigation = (
		<>
			<Link href={'/'} aria-current={router.pathname === '/' ? 'page' : undefined}>
				<div>{t('Home')}</div>
			</Link>
			<Link href={'/product'} aria-current={router.pathname === '/product' ? 'page' : undefined}>
				<div>{t('Products')}</div>
			</Link>
			<Link href={'/shop'} aria-current={router.pathname === '/shop' ? 'page' : undefined}>
				<div> {t('Shops')} </div>
			</Link>
			{user?._id && (
				<Link href={'/orders'} aria-current={router.pathname === '/orders' ? 'page' : undefined}>
					<div>{t('Orders')}</div>
				</Link>
			)}
			<Link href={'/events'} aria-current={router.pathname === '/events' ? 'page' : undefined}>
				<div>{t('Events')}</div>
			</Link>
			{communityEnabled && (
				<Link
					href={'/community?articleCategory=FREE'}
					aria-current={router.pathname === '/community' ? 'page' : undefined}
				>
					<div> {t('Community')} </div>
				</Link>
			)}
			{user?._id && (
				<Link href={'/mypage'} aria-current={router.pathname === '/mypage' ? 'page' : undefined}>
					<div> {t('My Page')} </div>
				</Link>
			)}
			<Link href={'/cs'} aria-current={router.pathname === '/cs' ? 'page' : undefined}>
				<div> {t('CS')} </div>
			</Link>
		</>
	);

	if (device === 'mobile') {
		const path = router.pathname;
		const checkout = path === '/orders/process';
		const back = (
			{
				'/product/detail': '/product',
				'/shop/detail': '/shop',
				'/orders/process': '/orders',
				'/orders/[orderId]': '/orders',
				'/events/detail': '/events',
				'/events/manage': '/mypage',
				'/events/registrations': '/mypage',
				'/community/detail': '/community',
				'/account/join': '/',
				'/member': communityEnabled ? '/community' : '/',
				'/about': '/',
				'/cs': '/',
			} as Record<string, string>
		)[path];
		const links = [
			{ href: '/', label: 'Home', Icon: HomeOutlinedIcon, active: path === '/' },
			{
				href: '/product',
				label: 'Shop',
				Icon: StorefrontOutlinedIcon,
				active: path.startsWith('/product') || path.startsWith('/shop'),
			},
			{ href: '/orders', label: 'Orders', Icon: ReceiptLongOutlinedIcon, active: path.startsWith('/orders') },
			{
				href: user._id ? '/mypage' : '/account/join?referrer=/mypage',
				label: 'My Page',
				Icon: AccountCircleOutlinedIcon,
				active: path === '/mypage' || path === '/account/join',
			},
		];

		return (
			<Stack className="mobile-header">
				<AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
				<Box className="mobile-brand">
					<Stack className="mobile-brand-start">
						{back && (
							<IconButton component={Link} href={back} aria-label={t('Back')}>
								<ArrowBackRoundedIcon />
							</IconButton>
						)}
						<Link href="/" className="brand-name">
							GAMENIX<span>365</span>
						</Link>
					</Stack>
					<Stack className="mobile-actions">
						{checkout && <Basket mobile checkout />}
						<NotificationBell />
						<IconButton
							className="mobile-menu-toggle"
							aria-label={t('Open menu')}
							aria-expanded={mobileMenuOpen}
							aria-haspopup="dialog"
							onClick={() => setMobileMenuOpen(true)}
						>
							<MenuRoundedIcon />
						</IconButton>
					</Stack>
				</Box>
				{path === '/' && (
					<form
						className="mobile-search"
						role="search"
						onSubmit={(event) => {
							event.preventDefault();
							void router.push({
								pathname: '/product',
								query: {
									input: JSON.stringify({
										page: 1,
										limit: 9,
										sort: 'createdAt',
										direction: 'DESC',
										search: { text: mobileSearch.trim() },
									}),
								},
							});
						}}
					>
						<input
							type="search"
							aria-label={t('Search products')}
							placeholder={t('Search products')}
							value={mobileSearch}
							onChange={(event) => setMobileSearch(event.target.value)}
						/>
						<IconButton type="submit" aria-label={t('Search products')}>
							<SearchRoundedIcon />
						</IconButton>
					</form>
				)}
				{!checkout && path !== '/product/detail' && (
					<nav className="mobile-bottom-navigation" aria-label={String(t('Main navigation'))}>
						{links.map(({ href, label, Icon, active }, index) => (
							<React.Fragment key={label}>
								{index === 2 && <Basket mobile />}
								<Link href={href} aria-current={active ? 'page' : undefined}>
									<Icon />
									<span>{t(label)}</span>
								</Link>
							</React.Fragment>
						))}
					</nav>
				)}

				<Drawer
					anchor="right"
					open={mobileMenuOpen}
					onClose={() => setMobileMenuOpen(false)}
					PaperProps={{ className: 'gamenix-mobile-nav', role: 'dialog', 'aria-labelledby': 'mobile-menu-title' }}
				>
					<Stack className="mobile-nav-heading" direction="row" alignItems="center" justifyContent="space-between">
						<Typography id="mobile-menu-title">{t('Menu')}</Typography>
						<IconButton aria-label={t('Close menu')} onClick={() => setMobileMenuOpen(false)}>
							<CloseRoundedIcon />
						</IconButton>
					</Stack>
					<Stack
						component="nav"
						aria-label={String(t('Main navigation'))}
						onClick={(event: React.MouseEvent<HTMLElement>) => {
							if ((event.target as HTMLElement).closest('a')) setMobileMenuOpen(false);
						}}
					>
						{navigation}
						{user.memberType === MemberType.SHOP && (
							<>
								<Link href="/mypage?category=myProducts">{t('My Products')}</Link>
								<Link href="/events/manage">{t('My Events')}</Link>
							</>
						)}
						{user.memberType === MemberType.USER && <Link href="/events/registrations">{t('My registrations')}</Link>}
						{user.memberType === MemberType.ADMIN && <Link href="/_admin/users">{t('Administration')}</Link>}
						{!user._id && (
							<Button
								className="auth-trigger"
								onClick={() => {
									setMobileMenuOpen(false);
									setAuthOpen(true);
								}}
							>
								{t('Login/Signup')}
							</Button>
						)}
					</Stack>
					<div className="mobile-preferences">{languageControls}</div>
					{user._id && (
						<Button className="mobile-nav-logout" onClick={() => logOut()} startIcon={<Logout />}>
							{t('Logout')}
						</Button>
					)}
				</Drawer>
			</Stack>
		);
	} else {
		return (
			<Stack className={'navbar'}>
				<AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
				<div className={'announcement-bar'}>{t('Your setup. Your community. Gamenix365.')}</div>
				<Stack className="navbar-main">
					<Stack className={'container'}>
						<Box component={'div'} className={'logo-box'}>
							<Link href={'/'} aria-current={router.pathname === '/' ? 'page' : undefined}>
								<span className={'brand-name'}>
									GAMENIX<span>365</span>
								</span>
							</Link>
						</Box>
						<Box component={'div'} className={'router-box'}>
							{navigation}
						</Box>
						<Box component={'div'} className={'user-box'}>
							<Basket light />
							{user?._id ? (
								<>
									<div className={'login-user'} onClick={(event: any) => setLogoutAnchor(event.currentTarget)}>
										<img
											src={
												user?.memberImage ? `${REACT_APP_API_URL}/${user?.memberImage}` : '/img/profile/defaultUser.svg'
											}
											alt=""
										/>
									</div>

									<Menu
										id="basic-menu"
										anchorEl={logoutAnchor}
										open={logoutOpen}
										onClose={() => {
											setLogoutAnchor(null);
										}}
										sx={{ mt: '5px' }}
									>
										<MenuItem onClick={() => logOut()}>
											<Logout fontSize="small" style={{ color: 'blue', marginRight: '10px' }} />
											{t('Logout')}
										</MenuItem>
									</Menu>
								</>
							) : (
								<Link
									href={'/account/join'}
									aria-haspopup="dialog"
									onClick={(event) => {
										event.preventDefault();
										setAuthOpen(true);
									}}
								>
									<div className={'join-box'}>
										<AccountCircleOutlinedIcon />
										<span>
											{t('Login')} / {t('Register')}
										</span>
									</div>
								</Link>
							)}

							{languageControls}
						</Box>
					</Stack>
				</Stack>
			</Stack>
		);
	}
};

export default withRouter(Top);
