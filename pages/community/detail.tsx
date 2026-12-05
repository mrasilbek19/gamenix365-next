import { useTranslation } from 'next-i18next';
import { REMOVE_COMMENT_BY_ADMIN } from '../../apollo/admin/mutation';
import { formatDateTime } from '../../libs/date';
import React, { useEffect, useState } from 'react';
import { NextPage } from 'next';
import { useRouter } from 'next/router';
import useDeviceDetect from '../../libs/hooks/useDeviceDetect';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import Chat from '../../libs/components/Chat';
import { Button, Stack, Typography, Tab, Tabs, IconButton, Backdrop, Pagination } from '@mui/material';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import { useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { userVar } from '../../apollo/store';
import ThumbUpOffAltIcon from '@mui/icons-material/ThumbUpOffAlt';
import ThumbUpAltIcon from '@mui/icons-material/ThumbUpAlt';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ChatIcon from '@mui/icons-material/Chat';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import { CommentInput, CommentsInquiry } from '../../libs/types/comment/comment.input';
import { Comment } from '../../libs/types/comment/comment';
import dynamic from 'next/dynamic';
import { CommentGroup, CommentStatus } from '../../libs/enums/comment.enum';
import { T } from '../../libs/types/common';
import EditIcon from '@mui/icons-material/Edit';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { BoardArticle } from '../../libs/types/board-article/board-article';
import { CREATE_COMMENT, LIKE_TARGET_BOARD_ARTICLE, UPDATE_COMMENT } from '../../apollo/user/mutation';
import { GET_BOARD_ARTICLE, GET_COMMENTS } from '../../apollo/user/query';
import { Messages } from '../../libs/config';
import {
	sweetConfirmAlert,
	sweetMixinErrorAlert,
	sweetMixinSuccessAlert,
	sweetTopSmallSuccessAlert,
} from '../../libs/sweetAlert';
import { CommentUpdate } from '../../libs/types/comment/comment.update';
import { MemberType } from '../../libs/enums/member.enum';
const ToastViewerComponent = dynamic(() => import('../../libs/components/community/TViewer'), { ssr: false });

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const CommunityDetail: NextPage = ({ initialInput, ...props }: T) => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const router = useRouter();
	const [chatOpen, setChatOpen] = useState<boolean>(false);
	const { query } = router;

	const articleId = query?.id as string;
	const articleCategory = query?.articleCategory as string;

	const [comment, setComment] = useState<string>('');
	const [wordsCnt, setWordsCnt] = useState<number>(0);
	const [updatedCommentWordsCnt, setUpdatedCommentWordsCnt] = useState<number>(0);
	const user = useReactiveVar(userVar);
	const [comments, setComments] = useState<Comment[]>([]);
	const [total, setTotal] = useState<number>(0);
	const [searchFilter, setSearchFilter] = useState<CommentsInquiry>({
		...initialInput,
	});
	const [memberImage, setMemberImage] = useState<string>('/img/community/articleImg.png');
	const [anchorEl, setAnchorEl] = useState<any | null>(null);
	const open = Boolean(anchorEl);
	const id = open ? 'simple-popover' : undefined;
	const [openBackdrop, setOpenBackdrop] = useState<boolean>(false);
	const [updatedComment, setUpdatedComment] = useState<string>('');
	const [updatedCommentId, setUpdatedCommentId] = useState<string>('');
	const [likeLoading, setLikeLoading] = useState<boolean>(false);
	const [boardArticle, setBoardArticle] = useState<BoardArticle>();

	/** APOLLO REQUESTS **/
	const [likeTargetBoardArticle] = useMutation(LIKE_TARGET_BOARD_ARTICLE);
	const [createComment] = useMutation(CREATE_COMMENT);
	const [removeComment, { loading: removing }] = useMutation(REMOVE_COMMENT_BY_ADMIN);
	const [updateComment] = useMutation(UPDATE_COMMENT);

	const {
		loading: boardArticleLoading,
		data: boardArticleData,
		error: boardArticleError,
		refetch: boardArticleRefetch,
	} = useQuery(GET_BOARD_ARTICLE, {
		skip: !articleId,
		fetchPolicy: 'network-only',
		variables: {
			input: articleId,
		},
		notifyOnNetworkStatusChange: true,
		onCompleted(data: any) {
			setBoardArticle(data?.getBoardArticle);

			if (data?.getBoardArticle?.memberData?.memberImage) {
				setMemberImage(`${process.env.REACT_APP_API_URL}/${data?.getBoardArticle?.memberData?.memberImage}`);
			}
		},
	});

	const {
		loading: getCommentsLoading,
		data: getCommentsData,
		error: getCommentsError,
		refetch: getCommentsRefetch,
	} = useQuery(GET_COMMENTS, {
		skip: !searchFilter.search.commentRefId,
		fetchPolicy: 'cache-and-network',
		variables: {
			input: searchFilter,
		},
		notifyOnNetworkStatusChange: true,
		onCompleted: (data: any) => {
			setComments(data.getComments.list);
			setTotal(data.getComments?.metaCounter?.[0]?.total || 0);
		},
	});

	/** LIFECYCLES **/
	useEffect(() => {
		if (articleId) setSearchFilter({ ...searchFilter, search: { commentRefId: articleId } });
	}, [articleId]);

	/** HANDLERS **/
	const tabChangeHandler = (event: React.SyntheticEvent, value: string) => {
		router.replace(
			{
				pathname: '/community',
				query: { articleCategory: value },
			},
			'/community',
			{ shallow: true },
		);
	};

	const likeBoArticleHandler = async (user: any, id: any) => {
		try {
			if (likeLoading) return;
			if (!id) return;
			if (!user._id) throw new Error(Messages.error2);

			setLikeLoading(true);

			await likeTargetBoardArticle({
				variables: {
					input: id,
				},
			});

			await boardArticleRefetch({ input: articleId });
			await sweetTopSmallSuccessAlert('Success!', 800);
		} catch (err: any) {
			console.log('ERROR, likeBoArticleHandler:', err.message);
			sweetMixinErrorAlert(err.message).then();
		} finally {
			setLikeLoading(false);
		}
	};

	const creteCommentHandler = async () => {
		if (!comment) return;

		try {
			if (!user?._id) throw new Error(Messages.error2);

			const commentInput: CommentInput = {
				commentGroup: CommentGroup.ARTICLE,
				commentRefId: articleId,
				commentContent: comment,
			};

			await createComment({
				variables: {
					input: commentInput,
				},
			});

			await getCommentsRefetch({ input: searchFilter });
			await boardArticleRefetch({ input: articleId });

			setComment('');
			await sweetMixinSuccessAlert('Successfully commented!');
		} catch (error: any) {
			await sweetMixinErrorAlert(error.message);
		}
	};

	const updateButtonHandler = async (commentId: string, commentStatus?: CommentStatus.DELETE) => {
		try {
			if (!user?._id) throw new Error(Messages.error2);
			if (!commentId) throw new Error('Select a comment to update!');
			if (updatedComment === comments?.find((comment) => comment?._id === commentId)?.commentContent) return;

			const updateData: CommentUpdate = {
				_id: commentId,
				...(commentStatus && { commentStatus: commentStatus }),
				...(updatedComment && { commentContent: updatedComment }),
			};

			if (!updateData?.commentContent && !updateData?.commentStatus)
				throw new Error('Provide data to update your comment!');

			if (commentStatus) {
				if (await sweetConfirmAlert('Do you want to delete the comment?')) {
					await updateComment({
						variables: {
							input: updateData,
						},
					});
					await sweetMixinSuccessAlert('Successfully deleted!');
				} else return;
			} else {
				await updateComment({
					variables: {
						input: updateData,
					},
				});
				await sweetMixinSuccessAlert('Successfully updated!');
			}

			await getCommentsRefetch({ input: searchFilter });
		} catch (error: any) {
			await sweetMixinErrorAlert(error.message);
		} finally {
			setOpenBackdrop(false);
			setUpdatedComment('');
			setUpdatedCommentWordsCnt(0);
			setUpdatedCommentId('');
		}
	};

	const getCommentMemberImage = (imageUrl: string | undefined) => {
		if (imageUrl) return `${process.env.REACT_APP_API_URL}/${imageUrl}`;
		else return '/img/community/articleImg.png';
	};

	const goMemberPage = (id: any) => {
		if (id === user?._id) router.push('/mypage');
		else router.push(`/member?memberId=${id}`);
	};

	const cancelButtonHandler = () => {
		setOpenBackdrop(false);
		setUpdatedComment('');
		setUpdatedCommentWordsCnt(0);
	};

	const updateCommentInputHandler = (value: string) => {
		if (value.length > 100) return;
		setUpdatedCommentWordsCnt(value.length);
		setUpdatedComment(value);
	};

	const paginationHandler = (e: T, value: number) => {
		setSearchFilter({ ...searchFilter, page: value });
	};

	return (
		<div id="community-detail-page">
			<div className="container">
				<Stack className="main-box">
					<Stack className="left-config">
						<Stack className={'image-info'}>
							<span className={'community-mark'}>G365</span>
							<Stack className={'community-name'}>
								<Typography className={'name'}>{t('Community Board Article')}</Typography>
							</Stack>
						</Stack>
						<Stack>
							<Tabs
								orientation="vertical"
								aria-label={t('lab API tabs example')}
								TabIndicatorProps={{
									style: { display: 'none' },
								}}
								onChange={tabChangeHandler}
								value={articleCategory}
							>
								<Tab
									value={'FREE'}
									label={t('Free Board')}
									className={`tab-button ${articleCategory === 'FREE' ? 'active' : ''}`}
								/>
								<Tab
									value={'RECOMMEND'}
									label={t('Recommendation')}
									className={`tab-button ${articleCategory === 'RECOMMEND' ? 'active' : ''}`}
								/>
								<Tab
									value={'NEWS'}
									label={t('News')}
									className={`tab-button ${articleCategory === 'NEWS' ? 'active' : ''}`}
								/>
								<Tab
									value={'HUMOR'}
									label={t('Humor')}
									className={`tab-button ${articleCategory === 'HUMOR' ? 'active' : ''}`}
								/>
							</Tabs>
							<Button className={'tab-button'} onClick={() => setChatOpen(true)} aria-haspopup={'dialog'}>
								{t('Open Chatting')}{' '}
							</Button>
						</Stack>
					</Stack>
					<div className="community-detail-config">
						<Stack className="title-box">
							<Stack className="left">
								<Typography className="title">
									{t(articleCategory)} {t('BOARD')}
								</Typography>
								<Typography className="sub-title">
									{t('Express your opinions freely here without content restrictions')}{' '}
								</Typography>
							</Stack>
							<Button
								onClick={() =>
									router.push({
										pathname: '/mypage',
										query: {
											category: 'writeArticle',
										},
									})
								}
								className="right"
							>
								{t('Write')}{' '}
							</Button>
						</Stack>
						<div className="config">
							<Stack className="first-box-config">
								<Stack className="content-and-info">
									<Stack className="content">
										<Typography className="content-data">{boardArticle?.articleTitle}</Typography>
										<Stack className="member-info">
											<img
												src={memberImage}
												alt=""
												className="member-img"
												onClick={() => goMemberPage(boardArticle?.memberData?._id)}
											/>
											<Typography className="member-nick" onClick={() => goMemberPage(boardArticle?.memberData?._id)}>
												{boardArticle?.memberData?.memberType === MemberType.SHOP
													? boardArticle.memberData.shopName || boardArticle.memberData.memberNick
													: boardArticle?.memberData?.memberNick}
											</Typography>
											<Stack className="divider"></Stack>
											<span className={'time-added'}>{formatDateTime(boardArticle?.createdAt, router.locale)}</span>
										</Stack>
									</Stack>
									<Stack className="info">
										<Stack className="icon-info">
											{boardArticle?.meLiked?.[0]?.myFavorite ? (
												<ThumbUpAltIcon onClick={() => likeBoArticleHandler(user, boardArticle?._id)} />
											) : (
												<ThumbUpOffAltIcon onClick={() => likeBoArticleHandler(user, boardArticle?._id)} />
											)}

											<Typography className="text">{boardArticle?.articleLikes}</Typography>
										</Stack>
										<Stack className="divider"></Stack>
										<Stack className="icon-info">
											<VisibilityIcon />
											<Typography className="text">{boardArticle?.articleViews}</Typography>
										</Stack>
										<Stack className="divider"></Stack>
										<Stack className="icon-info">
											{total > 0 ? <ChatIcon /> : <ChatBubbleOutlineRoundedIcon />}
											<Typography className="text">{total}</Typography>
										</Stack>
									</Stack>
								</Stack>
								<Stack>
									<ToastViewerComponent markdown={boardArticle?.articleContent} className={'ytb_play'} />
								</Stack>
								<Stack className="like-and-dislike">
									<Stack className="top">
										<Button>
											{boardArticle?.meLiked?.[0]?.myFavorite ? (
												<ThumbUpAltIcon onClick={() => likeBoArticleHandler(user, boardArticle?._id)} />
											) : (
												<ThumbUpOffAltIcon onClick={() => likeBoArticleHandler(user, boardArticle?._id)} />
											)}
											<Typography className="text">{boardArticle?.articleLikes}</Typography>
										</Button>
									</Stack>
								</Stack>
							</Stack>
							<Stack
								className="second-box-config"
								sx={{ borderBottom: total > 0 ? 'none' : '1px solid #d4d7da', border: '1px solid #d4d7da' }}
							>
								<Typography className="title-text">{t('Comments ({{count}})', { count: total })}</Typography>
								<Stack className="leave-comment">
									<input
										type="text"
										placeholder={t('Leave a comment')}
										value={comment}
										onChange={(e) => {
											if (e.target.value.length > 100) return;
											setWordsCnt(e.target.value.length);
											setComment(e.target.value);
										}}
									/>
									<Stack className="button-box">
										<Typography>{wordsCnt}/100</Typography>
										<Button onClick={creteCommentHandler}>{t('comment')}</Button>
									</Stack>
								</Stack>
							</Stack>
							{total > 0 && (
								<Stack className="comments">
									<Typography className="comments-title">{t('Comments')}</Typography>
								</Stack>
							)}
							{comments?.map((commentData, index) => {
								return (
									<Stack className="comments-box" key={commentData?._id}>
										<Stack className="main-comment">
											<Stack className="member-info">
												<Stack
													className="name-date"
													onClick={() => goMemberPage(commentData?.memberData?._id as string)}
												>
													<img src={getCommentMemberImage(commentData?.memberData?.memberImage)} alt="" />
													<Stack className="name-date-column">
														<Typography className="name">
															{commentData?.memberData?.memberType === MemberType.SHOP
																? commentData.memberData.shopName || commentData.memberData.memberNick
																: commentData?.memberData?.memberNick}
														</Typography>
														<Typography className="date">
															<span className={'time-added'}>
																{formatDateTime(commentData?.createdAt, router.locale)}
															</span>
														</Typography>
													</Stack>
												</Stack>
												{user.memberType === 'ADMIN' && user.memberStatus === 'ACTIVE' && (
													<Button
														color="error"
														disabled={removing}
														onClick={async () => {
															if (!(await sweetConfirmAlert('Permanently remove this comment?'))) return;
															try {
																await removeComment({ variables: { input: commentData._id } });
																await getCommentsRefetch();
															} catch (err: any) {
																await sweetMixinErrorAlert(err.message);
															}
														}}
													>
														{t('Remove')}{' '}
													</Button>
												)}
												{commentData?.memberId === user?._id && (
													<Stack className="buttons">
														<IconButton
															onClick={() => {
																setUpdatedCommentId(commentData?._id);
																updateButtonHandler(commentData?._id, CommentStatus.DELETE);
															}}
														>
															<DeleteForeverIcon sx={{ color: '#757575', cursor: 'pointer' }} />
														</IconButton>
														<IconButton
															onClick={(e: any) => {
																setUpdatedComment(commentData?.commentContent);
																setUpdatedCommentWordsCnt(commentData?.commentContent?.length);
																setUpdatedCommentId(commentData?._id);
																setOpenBackdrop(true);
															}}
														>
															<EditIcon sx={{ color: '#757575' }} />
														</IconButton>
														<Backdrop
															sx={{
																top: '40%',
																right: '25%',
																left: '25%',
																width: '1000px',
																height: 'fit-content',
																borderRadius: '10px',
																color: 'var(--color-text, #202124)',
																zIndex: 999,
															}}
															open={openBackdrop}
														>
															<Stack
																sx={{
																	width: '100%',
																	height: '100%',
																	background: 'white',
																	border: '1px solid #b9b9b9',
																	padding: '15px',
																	gap: '10px',
																	borderRadius: '10px',
																	boxShadow: 'rgba(99, 99, 99, 0.2) 0px 2px 8px 0px',
																}}
															>
																<Typography variant="h4" color={'var(--color-muted, #62666b)'}>
																	{t('Update comment')}{' '}
																</Typography>
																<Stack gap={'20px'}>
																	<input
																		autoFocus
																		value={updatedComment}
																		onChange={(e) => updateCommentInputHandler(e.target.value)}
																		type="text"
																		style={{
																			border: '1px solid #b9b9b9',
																			outline: 'none',
																			height: '40px',
																			padding: '0px 10px',
																			borderRadius: '5px',
																		}}
																	/>
																	<Stack width={'100%'} flexDirection={'row'} justifyContent={'space-between'}>
																		<Typography variant="subtitle1" color={'var(--color-muted, #62666b)'}>
																			{updatedCommentWordsCnt}/100
																		</Typography>
																		<Stack sx={{ flexDirection: 'row', alignSelf: 'flex-end', gap: '10px' }}>
																			<Button variant="outlined" color="inherit" onClick={() => cancelButtonHandler()}>
																				{t('Cancel')}{' '}
																			</Button>
																			<Button
																				variant="contained"
																				color="inherit"
																				onClick={() => updateButtonHandler(updatedCommentId, undefined)}
																			>
																				{t('Update')}{' '}
																			</Button>
																		</Stack>
																	</Stack>
																</Stack>
															</Stack>
														</Backdrop>
													</Stack>
												)}
											</Stack>
											<Stack className="content">
												<Typography>{commentData?.commentContent}</Typography>
											</Stack>
										</Stack>
									</Stack>
								);
							})}
							{total > 0 && (
								<Stack className="pagination-box">
									<Pagination
										count={Math.ceil(total / searchFilter.limit) || 1}
										page={searchFilter.page}
										shape="circular"
										color="primary"
										onChange={paginationHandler}
									/>
								</Stack>
							)}
						</div>
					</div>
				</Stack>
			</div>
			<Chat open={chatOpen} onClose={() => setChatOpen(false)} />
		</div>
	);
};
CommunityDetail.defaultProps = {
	initialInput: {
		page: 1,
		limit: 5,
		sort: 'createdAt',
		direction: 'DESC',
		search: { commentRefId: '' },
	},
};

export default withLayoutBasic(CommunityDetail);
