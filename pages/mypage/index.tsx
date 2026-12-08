import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { NextPage } from 'next';
import { getJwtToken } from '../../libs/auth';
import { Alert, Stack } from '@mui/material';
import useDeviceDetect from '../../libs/hooks/useDeviceDetect';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import MyProducts from '../../libs/components/mypage/MyProducts';
import MyFavorites from '../../libs/components/mypage/MyFavorites';
import RecentlyVisited from '../../libs/components/mypage/RecentlyVisited';
import AddProduct from '../../libs/components/mypage/AddNewProduct';
import { Notifications } from '../../libs/components/notifications/NotificationBell';
import MyProfile from '../../libs/components/mypage/MyProfile';
import MyArticles from '../../libs/components/mypage/MyArticles';
import { useMutation, useReactiveVar } from '@apollo/client';
import { userVar } from '../../apollo/store';
import ManagedOrders from '../../libs/components/order/ManagedOrders';
import MyMenu from '../../libs/components/mypage/MyMenu';
import WriteArticle from '../../libs/components/mypage/WriteArticle';
import MemberFollowers from '../../libs/components/member/MemberFollowers';
import { sweetErrorHandling, sweetMixinErrorAlert, sweetTopSmallSuccessAlert } from '../../libs/sweetAlert';
import MemberFollowings from '../../libs/components/member/MemberFollowings';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { LIKE_TARGET_MEMBER, SUBSCRIBE, UNSUBSCRIBE } from '../../apollo/user/mutation';
import { Messages } from '../../libs/config';
import { communityEnabled, isCommunityPage } from '../../libs/community';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const MyPage: NextPage = () => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const user = useReactiveVar(userVar);
	const router = useRouter();
	const category = router.query.category ?? 'myProfile';
	const communityHidden =
		!communityEnabled && isCommunityPage(router.pathname, Array.isArray(category) ? category : [category]);
	const accountOverview = device === 'mobile' && !router.query.category;
	const [isReady, setIsReady] = useState(false);

	/** APOLLO REQUESTS **/
	const [subscribe] = useMutation(SUBSCRIBE);
	const [unsubscribe] = useMutation(UNSUBSCRIBE);
	const [likeTargetMember] = useMutation(LIKE_TARGET_MEMBER);

	/** LIFECYCLES **/
	useEffect(() => {
		const frame = requestAnimationFrame(() => setIsReady(true));
		return () => cancelAnimationFrame(frame);
	}, []);

	useEffect(() => {
		if (!router.isReady) return;
		if (communityHidden) void router.replace('/');
		else if (!user._id && !getJwtToken()) void router.push('/account/join?referrer=/mypage');
	}, [user._id, router, communityHidden]);

	/** HANDLERS **/
	const subscribeHandler = async (id: string, refetch: any, query: any) => {
		try {
			console.log('id: ', id);
			if (!id) throw new Error(Messages.error1);
			if (!user._id) throw new Error(Messages.error2);
			if (user.memberType !== 'USER' || user._id === id) return;

			await subscribe({
				variables: {
					input: id,
				},
			});

			await sweetTopSmallSuccessAlert('Subscribed!', 800);
			await refetch({ input: query });
		} catch (err: any) {
			sweetErrorHandling(err).then();
		}
	};

	const unsubscribeHandler = async (id: string, refetch: any, query: any) => {
		try {
			if (!id) throw new Error(Messages.error1);
			if (!user._id) throw new Error(Messages.error2);
			if (user.memberType !== 'USER' || user._id === id) return;

			await unsubscribe({
				variables: {
					input: id,
				},
			});

			await sweetTopSmallSuccessAlert('Unsubscribed!', 800);
			await refetch({ input: query });
		} catch (err: any) {
			sweetErrorHandling(err).then();
		}
	};

	const likeMemberHandler = async (id: string, refetch: any, query: any) => {
		try {
			if (!id) return;
			if (!user._id) throw new Error(Messages.error2);

			await likeTargetMember({
				variables: {
					input: id,
				},
			});

			await sweetTopSmallSuccessAlert('Success!', 800);
			await refetch({ input: query });
		} catch (err: any) {
			console.log('ERROR, likeMemberHandler:', err.message);
			sweetMixinErrorAlert(err.message).then();
		}
	};

	const redirectToMemberPageHandler = async (memberId: string) => {
		try {
			if (memberId === user?._id) await router.push(`/mypage?memberId=${memberId}`);
			else await router.push(`/member?memberId=${memberId}`);
		} catch (error) {
			await sweetErrorHandling(error);
		}
	};

	if (communityHidden) return null;

	return (
		<div
			id="my-page"
			className={user.memberType === 'SHOP' ? 'shop-account' : undefined}
			aria-busy={!isReady || !user._id || !router.isReady}
			style={{ position: 'relative' }}
		>
			<div className="container">
				<Stack className={'my-page'}>
					<Stack className={'back-frame'}>
						{device === 'desktop' && (
							<Stack className={'left-config'}>
								<MyMenu />
							</Stack>
						)}
						{accountOverview && user._id && <MyMenu />}
						{!accountOverview && (
							<Stack className="main-config" mb={'76px'}>
								<Stack className={'list-config'}>
									{device === 'mobile' && (
										<Link className="mobile-back-account" href="/mypage">
											← {t('My account')}
										</Link>
									)}
									{user.memberType === 'SHOP' && user.memberStatus === 'PENDING' && (
										<Alert severity="info">
											{t(
												'Your shop is awaiting administrator approval. Product and event management unlock after approval.',
											)}{' '}
										</Alert>
									)}
									{category === 'addProduct' && user.memberStatus === 'ACTIVE' && <AddProduct />}
									{category === 'myProducts' && user.memberStatus === 'ACTIVE' && <MyProducts />}
									{category === 'shopOrders' && user.memberType === 'SHOP' && user.memberStatus === 'ACTIVE' && (
										<ManagedOrders />
									)}
									{category === 'myFavorites' && <MyFavorites />}
									{category === 'recentlyVisited' && <RecentlyVisited />}
									{communityEnabled && category === 'myArticles' && <MyArticles />}
									{communityEnabled && category === 'writeArticle' && <WriteArticle />}
									{category === 'myProfile' && <MyProfile key={user._id} />}
									{category === 'notifications' && <Notifications />}
									{category === 'followers' && (
										<MemberFollowers
											subscribeHandler={subscribeHandler}
											unsubscribeHandler={unsubscribeHandler}
											likeMemberHandler={likeMemberHandler}
											redirectToMemberPageHandler={redirectToMemberPageHandler}
										/>
									)}
									{category === 'followings' && (
										<MemberFollowings
											subscribeHandler={subscribeHandler}
											unsubscribeHandler={unsubscribeHandler}
											likeMemberHandler={likeMemberHandler}
											redirectToMemberPageHandler={redirectToMemberPageHandler}
										/>
									)}
								</Stack>
							</Stack>
						)}
					</Stack>
				</Stack>
			</div>
		</div>
	);
};

export default withLayoutBasic(MyPage);
