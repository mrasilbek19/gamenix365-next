import { formatDate } from '../../date';
import React from 'react';
import { useRouter } from 'next/router';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import { Stack, Typography } from '@mui/material';
import { BoardArticle } from '../../types/board-article/board-article';
import { REACT_APP_API_URL } from '../../config';
import { useReactiveVar } from '@apollo/client';
import { userVar } from '../../../apollo/store';
import IconButton from '@mui/material/IconButton';
import RemoveRedEyeIcon from '@mui/icons-material/RemoveRedEye';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { MemberType } from '../../enums/member.enum';

interface CommunityCardProps {
	boardArticle: BoardArticle;
	size?: string;
	likeArticleHandler: any;
}

const CommunityCard = (props: CommunityCardProps) => {
	const { boardArticle, size = 'normal', likeArticleHandler } = props;
	const device = useDeviceDetect();
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const imagePath: string = boardArticle?.articleImage
		? `${REACT_APP_API_URL}/${boardArticle?.articleImage}`
		: '/img/community/communityImg.png';

	/** HANDLERS **/
	const chooseArticleHandler = (e: React.SyntheticEvent, boardArticle: BoardArticle) => {
		router.push(
			{
				pathname: '/community/detail',
				query: { articleCategory: boardArticle?.articleCategory, id: boardArticle?._id },
			},
			undefined,
			{ shallow: true },
		);
	};

	const goMemberPage = (id: string) => {
		if (id === user?._id) router.push('/mypage');
		else router.push(`/member?memberId=${id}`);
	};

	return (
		<Stack
			sx={{ width: size === 'small' ? '285px' : '317px' }}
			className="community-general-card-config"
			onClick={(e: any) => chooseArticleHandler(e, boardArticle)}
		>
			<Stack className="image-box">
				<img src={imagePath} alt="" className="card-img" />
			</Stack>
			<Stack className="desc-box" sx={{ marginTop: '-20px' }}>
				<Stack>
					<Typography
						className="desc"
						onClick={(e: any) => {
							e.stopPropagation();
							goMemberPage(boardArticle?.memberData?._id as string);
						}}
					>
						{boardArticle?.memberData?.memberType === MemberType.SHOP
							? boardArticle.memberData.shopName || boardArticle.memberData.memberNick
							: boardArticle?.memberData?.memberNick}
					</Typography>
					<Typography className="title">{boardArticle?.articleTitle}</Typography>
				</Stack>
				<Stack className={'buttons'}>
					<IconButton color={'default'}>
						<RemoveRedEyeIcon />
					</IconButton>
					<Typography className="view-cnt">{boardArticle?.articleViews}</Typography>
					<IconButton color={'default'} onClick={(e: any) => likeArticleHandler(e, user, boardArticle?._id)}>
						{boardArticle?.meLiked && boardArticle?.meLiked[0]?.myFavorite ? (
							<FavoriteIcon color={'primary'} />
						) : (
							<FavoriteBorderIcon />
						)}
					</IconButton>
					<Typography className="view-cnt">{boardArticle?.articleLikes}</Typography>
				</Stack>
			</Stack>
			<Stack className="date-box">
				<span className="month">{formatDate(boardArticle?.createdAt, router.locale, { month: 'long' })}</span>
				<Typography className="day">
					<span>{formatDate(boardArticle?.createdAt, router.locale, { day: '2-digit' })}</span>
				</Typography>
			</Stack>
		</Stack>
	);
};

export default CommunityCard;
