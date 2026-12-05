import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useEffect, useState } from 'react';
import { NextPage } from 'next';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import Link from 'next/link';
import { Alert, Button, Pagination, Stack, Typography } from '@mui/material';
import CommunityCard from '../common/CommunityCard';
import { useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { userVar } from '../../../apollo/store';
import { T } from '../../types/common';
import { BoardArticle } from '../../types/board-article/board-article';
import { GET_BOARD_ARTICLES } from '../../../apollo/user/query';
import { LIKE_TARGET_BOARD_ARTICLE, UPDATE_BOARD_ARTICLE } from '../../../apollo/user/mutation';
import { Messages } from '../../config';
import { sweetConfirmAlert, sweetMixinErrorAlert, sweetTopSmallSuccessAlert } from '../../sweetAlert';

const MyArticles: NextPage = ({ initialInput, ...props }: T) => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const user = useReactiveVar(userVar);
	const [searchCommunity, setSearchCommunity] = useState({
		...initialInput,
		search: { memberId: user._id },
	});
	const [boardArticles, setBoardArticles] = useState<BoardArticle[]>([]);
	const [totalCount, setTotalCount] = useState<number>(0);

	/** APOLLO REQUESTS **/
	const [updateArticle, { loading: updating }] = useMutation(UPDATE_BOARD_ARTICLE);
	const [likeTargetBoardArticle] = useMutation(LIKE_TARGET_BOARD_ARTICLE);

	const {
		loading: boardArticlesLoading,
		data: boardArticlesData,
		error: getBoardArticlesError,
		refetch: boardArticlesRefetch,
	} = useQuery(GET_BOARD_ARTICLES, {
		skip: !user._id,
		fetchPolicy: 'network-only',
		variables: {
			input: searchCommunity,
		},
		notifyOnNetworkStatusChange: true,
		onCompleted(data: T) {
			setBoardArticles(data?.getBoardArticles?.list);
			setTotalCount(data?.getBoardArticles?.metaCounter[0]?.total);
		},
	});

	useEffect(() => {
		setSearchCommunity((prev: any) => ({ ...prev, page: 1, search: { memberId: user._id } }));
	}, [user._id]);

	/** HANDLERS **/
	const paginationHandler = (e: T, value: number) => {
		setSearchCommunity({ ...searchCommunity, page: value });
	};

	const likeBoArticleHandler = async (e: any, user: any, id: string) => {
		try {
			e.stopPropagation();
			if (!id) return;
			if (!user?._id) throw new Error(Messages.error2);

			await likeTargetBoardArticle({
				variables: {
					input: id,
				},
			});

			await boardArticlesRefetch({ input: searchCommunity });

			await sweetTopSmallSuccessAlert('Success!', 750);
		} catch (err: any) {
			console.log('ERROR, likeBoArticleHandler:', err.message);
			sweetMixinErrorAlert(err.message).then();
		}
	};

	return (
		<div id="my-articles-page">
			<Stack className="main-title-box">
				<Stack className="right-box">
					<Typography className="main-title">{t('Article')}</Typography>
					<Typography className="sub-title">{t('We are glad to see you again!')}</Typography>
				</Stack>
			</Stack>
			{getBoardArticlesError && <Alert severity="error">{translateMessage(getBoardArticlesError.message)}</Alert>}
			{boardArticlesLoading && <Typography role="status">{t('Loading articles...')}</Typography>}
			<Stack className="article-list-box">
				{boardArticles?.length > 0 ? (
					boardArticles?.map((boardArticle: BoardArticle) => {
						return (
							<Stack className="owned-article" key={boardArticle._id} spacing={1}>
								<CommunityCard boardArticle={boardArticle} size="small" likeArticleHandler={likeBoArticleHandler} />
								<Stack direction="row" gap={1}>
									<Button
										component={Link}
										href={`/mypage?category=writeArticle&articleId=${boardArticle._id}`}
										disabled={updating || user.memberStatus !== 'ACTIVE'}
									>
										{t('Edit')}{' '}
									</Button>
									<Button
										color="error"
										disabled={updating || user.memberStatus !== 'ACTIVE'}
										onClick={async () => {
											if (!(await sweetConfirmAlert('Delete this article?'))) return;
											try {
												await updateArticle({
													variables: { input: { _id: boardArticle._id, articleStatus: 'DELETE' } },
												});
												await boardArticlesRefetch();
											} catch (err: any) {
												await sweetMixinErrorAlert(err.message);
											}
										}}
									>
										{t('Delete')}{' '}
									</Button>
								</Stack>
							</Stack>
						);
					})
				) : (
					<div className={'no-data'}>
						<img src="/img/icons/icoAlert.svg" alt="" />
						<p>{t('No Articles found!')}</p>
					</div>
				)}
			</Stack>

			{boardArticles?.length > 0 && (
				<Stack className="pagination-conf">
					<Stack className="pagination-box">
						<Pagination
							count={Math.ceil(totalCount / searchCommunity.limit)}
							page={searchCommunity.page}
							shape="circular"
							color="primary"
							onChange={paginationHandler}
						/>
					</Stack>
					<Stack className="total">
						<Typography>{t('Articles: {{count}}', { count: totalCount ?? 0 })}</Typography>
					</Stack>
				</Stack>
			)}
		</div>
	);
};

MyArticles.defaultProps = {
	initialInput: {
		page: 1,
		limit: 6,
		sort: 'createdAt',
		direction: 'DESC',
		search: {},
	},
};

export default MyArticles;
