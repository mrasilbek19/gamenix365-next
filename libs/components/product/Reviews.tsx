import { intlLocale, translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useReactiveVar } from '@apollo/client';
import {
	Alert,
	Avatar,
	Button,
	Card,
	LinearProgress,
	MenuItem,
	Pagination,
	Rating,
	Skeleton,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import { userVar } from '../../../apollo/store';
import { GET_REVIEWS } from '../../../apollo/user/query';
import { CREATE_NEW_REVIEW, UPDATE_REVIEW } from '../../../apollo/user/mutation';
import { UPDATE_REVIEW_BY_ADMIN, REMOVE_REVIEW_BY_ADMIN } from '../../../apollo/admin/mutation';
import { ReviewGroup, ReviewStatus } from '../../enums/review.enum';
import { imageUrl } from '../../uploads';
import { sweetConfirmAlert } from '../../sweetAlert';

const reviewLimit = 1000;

interface Review {
	_id: string;
	memberId: string;
	reviewRating: number;
	reviewMessage?: string;
	reviewImages?: string[];
	createdAt: string;
	memberData?: { memberType: string; memberNick: string; shopName?: string; memberImage?: string };
}

export default function Reviews({
	targetId,
	group,
	ownerId,
}: {
	targetId: string;
	group: ReviewGroup;
	ownerId?: string;
}) {
	const { t, i18n } = useTranslation('common');
	const user = useReactiveVar(userVar);
	const formRef = useRef<HTMLFormElement>(null);
	const reviewFieldId = useId();
	const [page, setPage] = useState(1);
	const [sort, setSort] = useState('createdAt');
	const [rating, setRating] = useState<number | null>(0);
	const [text, setText] = useState('');
	const [editing, setEditing] = useState('');
	const [message, setMessage] = useState('');
	const [moderating, setModerating] = useState(false);
	const [success, setSuccess] = useState('');
	const { data, loading, error, refetch } = useQuery(GET_REVIEWS, {
		variables: {
			input: { page, limit: 5, sort, direction: 'DESC', search: { reviewRefId: targetId, reviewGroup: group } },
		},
		skip: !targetId,
		fetchPolicy: 'cache-and-network',
		notifyOnNetworkStatusChange: true,
	});
	const [create, { loading: creating }] = useMutation(CREATE_NEW_REVIEW, { context: { handleErrorsLocally: true } });
	const [update, { loading: updating }] = useMutation(UPDATE_REVIEW, { context: { handleErrorsLocally: true } });
	const [moderate] = useMutation(UPDATE_REVIEW_BY_ADMIN);
	const [remove] = useMutation(REMOVE_REVIEW_BY_ADMIN);
	const reviews: Review[] = data?.getReviews?.list ?? [];
	const stats = data?.getReviews?.stats;
	const busy = creating || updating || moderating;
	const ownReview = reviews.find((item) => item.memberId === user._id);
	const eligible = !!user._id && user.memberStatus === 'ACTIVE' && ownerId !== user._id;
	const showForm = eligible && (!ownReview || Boolean(editing));
	useEffect(() => {
		if (editing) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}, [editing]);
	const clear = () => {
		setEditing('');
		setText('');
		setRating(0);
	};
	const save = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!rating || busy) return;
		setMessage('');
		setSuccess('');
		try {
			if (editing)
				await update({ variables: { input: { reviewId: editing, reviewRating: rating, reviewMessage: text.trim() } } });
			else
				await create({
					variables: {
						input: { reviewRefId: targetId, reviewGroup: group, reviewRating: rating, reviewMessage: text.trim() },
					},
				});
			clear();
			setSuccess('Your review has been saved.');
			await refetch();
		} catch (err: any) {
			setMessage(err.message);
		}
	};
	const moderateReview = async (reviewId: string, permanent: boolean) => {
		if (!(await sweetConfirmAlert(permanent ? 'Permanently remove this review?' : 'Hide this review from the public?')))
			return;
		setModerating(true);
		setMessage('');
		try {
			await moderate({
				variables: { input: { reviewId, reviewStatus: permanent ? ReviewStatus.DELETE : ReviewStatus.HIDE } },
			});
			if (permanent) await remove({ variables: { reviewId } });
			await refetch();
		} catch (err: any) {
			setMessage(err.message);
		} finally {
			setModerating(false);
		}
	};
	return (
		<Stack className="rating-panel" spacing={3}>
			<Stack direction="row" alignItems="center" justifyContent="space-between" gap={2}>
				<Typography variant="h5">
					{group === ReviewGroup.PRODUCT ? t('Product') : t('Shop')} {t('ratings & reviews')}
				</Typography>
				<TextField
					select
					size="small"
					label={t('Sort reviews')}
					value={sort}
					onChange={(e) => {
						setSort(e.target.value);
						setPage(1);
					}}
					sx={{ minWidth: 140 }}
				>
					<MenuItem value="createdAt">{t('Newest')}</MenuItem>
					<MenuItem value="reviewRating">{t('Highest rating')}</MenuItem>
				</TextField>
			</Stack>
			{(error || (!showForm && message)) && (
				<Alert severity="error">{translateMessage(error?.message || message)}</Alert>
			)}
			{t(success) && (
				<Alert severity="success" onClose={() => setSuccess('')}>
					{t(success)}
				</Alert>
			)}
			{loading && !data ? (
				<Skeleton height={120} />
			) : (
				<Stack className="rating-summary" direction={{ xs: 'column', sm: 'row' }} gap={4}>
					<Stack alignItems="center" justifyContent="center" spacing={1}>
						<Typography variant="h3">{(stats?.averageRating ?? 0).toFixed(1)}</Typography>
						<Rating readOnly precision={0.1} value={stats?.averageRating ?? 0} />
						<Typography variant="body2">{t('Reviews: {{count}}', { count: stats?.totalReviews ?? 0 })}</Typography>
					</Stack>
					<Stack spacing={1} flex={1}>
						{[5, 4, 3, 2, 1].map((star) => {
							const row = stats?.ratingDistribution?.find((item: { star: number }) => item.star === star);
							return (
								<Stack direction="row" alignItems="center" gap={1} key={star}>
									<Typography variant="caption" sx={{ minWidth: 34 }}>
										{t('Stars: {{count}}', { count: star })}
									</Typography>
									<LinearProgress
										variant="determinate"
										value={row?.percentage ?? 0}
										sx={{ flex: 1, height: 6, borderRadius: 3 }}
									/>
									<Typography variant="caption" sx={{ minWidth: 24 }}>
										{row?.count ?? 0}
									</Typography>
								</Stack>
							);
						})}
					</Stack>
				</Stack>
			)}
			{showForm && (
				<Stack component="form" ref={formRef} onSubmit={save} className="rating-form">
					<Typography component="h3" className="rating-form-heading">
						{editing ? t('Edit your review') : t('Write a review')}
					</Typography>
					<Rating
						name={'review-rating-' + targetId}
						value={rating}
						onChange={(_, value) => setRating(value)}
						disabled={busy}
					/>
					<div className="review-field">
						<label className="form-field-label" htmlFor={reviewFieldId}>
							{t('Share your experience (optional)')}
						</label>
						<TextField
							id={reviewFieldId}
							fullWidth
							multiline
							minRows={4}
							value={text}
							onChange={(e) => setText(e.target.value)}
							inputProps={{ maxLength: reviewLimit, 'aria-describedby': reviewFieldId + '-count' }}
							disabled={busy}
						/>
						<Typography component="p" id={reviewFieldId + '-count'} className="review-counter">
							{text.length}/{reviewLimit}
						</Typography>
					</div>
					{message && <Alert severity="error">{translateMessage(message)}</Alert>}
					<div className="writing-actions review-actions">
						{editing && (
							<Button variant="outlined" onClick={clear} disabled={busy}>
								{t('Cancel')}
							</Button>
						)}
						<Button variant="contained" type="submit" disabled={!rating || busy}>
							{busy ? t('Saving...') : editing ? t('Save changes') : t('Submit review')}
						</Button>
					</div>
				</Stack>
			)}
			{!user._id && (
				<Typography>
					<Link href="/account/join">{t('Log in')}</Link> {t('to leave a rating.')}{' '}
				</Typography>
			)}
			{!loading && !reviews.length && !error && (
				<div className="integration-empty">
					<Typography>{t('No reviews yet. Be the first to share your experience.')}</Typography>
				</div>
			)}
			{reviews.map((item) => (
				<Card key={item._id} className="rating-card" variant="outlined">
					<Stack spacing={1}>
						<Stack direction="row" gap={1} alignItems="center">
							<Avatar src={imageUrl(item.memberData?.memberImage)} />
							<Stack>
								<Typography fontWeight={600}>
									{item.memberData?.memberType === 'SHOP'
										? item.memberData.shopName || item.memberData.memberNick
										: item.memberData?.memberNick ?? t('Member')}
								</Typography>
								<Typography variant="caption" color="text.secondary">
									{new Date(item.createdAt).toLocaleDateString(intlLocale(i18n.language))}
								</Typography>
							</Stack>
						</Stack>
						<Rating readOnly value={item.reviewRating} size="small" />
						<Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.reviewMessage}</Typography>
						{!!item.reviewImages?.length && (
							<Stack direction="row" gap={1} flexWrap="wrap">
								{item.reviewImages.map((src, index) => (
									<a key={`${src}-${index}`} href={imageUrl(src)} target="_blank" rel="noreferrer">
										<img
											className="rating-image"
											src={imageUrl(src)}
											alt={t('Review photo {{count}}', { count: index + 1 })}
										/>
									</a>
								))}
							</Stack>
						)}
						<Stack direction="row" gap={1}>
							{eligible && item.memberId === user._id && (
								<Button
									disabled={busy}
									onClick={() => {
										setEditing(item._id);
										setText(item.reviewMessage ?? '');
										setRating(item.reviewRating);
										setSuccess('');
									}}
								>
									{t('Edit your review')}{' '}
								</Button>
							)}
							{user.memberType === 'ADMIN' && user.memberStatus === 'ACTIVE' && (
								<>
									<Button disabled={busy} onClick={() => void moderateReview(item._id, false)}>
										{t('Hide')}{' '}
									</Button>
									<Button color="error" disabled={busy} onClick={() => void moderateReview(item._id, true)}>
										{t('Remove')}{' '}
									</Button>
								</>
							)}
						</Stack>
					</Stack>
				</Card>
			))}
			<Pagination
				page={page}
				count={Math.max(1, Math.ceil((data?.getReviews?.metaCounter?.[0]?.total ?? 0) / 5))}
				onChange={(_, value) => {
					setPage(value);
					clear();
				}}
			/>
		</Stack>
	);
}
