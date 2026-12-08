import Link from 'next/link';
import { useQuery } from '@apollo/client';
import { Alert, Stack, Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { GET_BOARD_ARTICLES, GET_SHOPS } from '../../../apollo/user/query';
import { Member } from '../../types/member/member';
import { BoardArticle } from '../../types/board-article/board-article';
import { imageUrl } from '../../uploads';
import { communityEnabled } from '../../community';

export default function MobileHomeHighlights() {
	const { t } = useTranslation('common');
	const shops = useQuery(GET_SHOPS, {
		variables: { input: { page: 1, limit: 4, sort: 'memberRank', direction: 'DESC', search: {} } },
		context: { handleErrorsLocally: true },
	});
	const articles = useQuery(GET_BOARD_ARTICLES, {
		skip: !communityEnabled,
		variables: { input: { page: 1, limit: 4, sort: 'createdAt', direction: 'DESC', search: {} } },
		context: { handleErrorsLocally: true },
	});

	return (
		<Stack className="mobile-home-highlights" spacing={3}>
			<section aria-labelledby="mobile-home-shops">
				<div className="mobile-highlight-heading">
					<h2 id="mobile-home-shops">{t('Featured shops')}</h2>
					<Link href="/shop">{t('Shops')}</Link>
				</div>
				{shops.loading && <Typography role="status">{t('Loading...')}</Typography>}
				{shops.error && <Alert severity="error">{t('Could not load shops.')}</Alert>}
				<div className="mobile-highlight-list">
					{shops.data?.getShops?.list?.map((shop: Member) => (
						<Link href={{ pathname: '/shop/detail', query: { shopId: shop._id } }} key={shop._id}>
							<img
								src={shop.memberImage ? imageUrl(shop.memberImage) : '/img/profile/defaultUser.svg'}
								alt=""
								loading="lazy"
							/>
							<span>{shop.shopName || shop.memberFullName || shop.memberNick}</span>
						</Link>
					))}
				</div>
			</section>
			{communityEnabled && (
				<section aria-labelledby="mobile-home-community">
					<div className="mobile-highlight-heading">
						<h2 id="mobile-home-community">{t('Community')}</h2>
						<Link href="/community?articleCategory=FREE">{t('Community')}</Link>
					</div>
					{articles.loading && <Typography role="status">{t('Loading...')}</Typography>}
					{articles.error && <Alert severity="error">{t('Could not load articles.')}</Alert>}
					<div className="mobile-highlight-list">
						{articles.data?.getBoardArticles?.list?.map((article: BoardArticle) => (
							<Link href={{ pathname: '/community/detail', query: { id: article._id } }} key={article._id}>
								<span>{article.articleTitle}</span>
							</Link>
						))}
					</div>
				</section>
			)}
		</Stack>
	);
}
