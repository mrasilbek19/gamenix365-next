import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { Alert, Button, Card, Pagination, Stack, TextField, Typography } from '@mui/material';
import { REMOVE_COMMENT_BY_ADMIN } from '../../../apollo/admin/mutation';
import { GET_COMMENTS } from '../../../apollo/user/query';
import { CREATE_COMMENT, UPDATE_COMMENT } from '../../../apollo/user/mutation';
import { userVar } from '../../../apollo/store';
import { sweetConfirmAlert } from '../../sweetAlert';
import { MemberType } from '../../enums/member.enum';

export default function Comments({
	targetId,
	group,
	moderationOnly = false,
}: {
	targetId: string;
	group: 'PRODUCT' | 'ARTICLE' | 'MEMBER';
	moderationOnly?: boolean;
}) {
	const { t } = useTranslation('common');
	const user = useReactiveVar(userVar);
	const [page, setPage] = useState(1);
	const [text, setText] = useState('');
	const [editing, setEditing] = useState('');
	const [editText, setEditText] = useState('');
	const [message, setMessage] = useState('');
	const [removeByAdmin, { loading: removing }] = useMutation(REMOVE_COMMENT_BY_ADMIN);
	const [create, { loading: creating }] = useMutation(CREATE_COMMENT);
	const [update, { loading: updating }] = useMutation(UPDATE_COMMENT);
	const { data, error, loading, refetch } = useQuery(GET_COMMENTS, {
		variables: { input: { page, limit: 10, sort: 'createdAt', direction: 'DESC', search: { commentRefId: targetId } } },
		skip: !targetId,
		fetchPolicy: 'network-only',
	});
	const edit = async (input: any) => {
		try {
			setMessage('');
			await update({ variables: { input } });
			setEditing('');
			await refetch();
		} catch (err: any) {
			setMessage(err.message);
		}
	};
	return (
		<Stack spacing={2} sx={{ width: '100%' }}>
			<Typography variant="h5">{t('Comments')}</Typography>
			{(translateMessage(message) || error) && (
				<Alert severity="error">{translateMessage(message || error?.message)}</Alert>
			)}
			{loading && <Typography>{t('Loading comments…')}</Typography>}
			{!moderationOnly && user._id && user.memberStatus === 'ACTIVE' && (
				<Stack
					component="form"
					spacing={1}
					onSubmit={async (e: React.FormEvent) => {
						e.preventDefault();
						try {
							setMessage('');
							await create({
								variables: { input: { commentRefId: targetId, commentGroup: group, commentContent: text.trim() } },
							});
							setText('');
							setPage(1);
							await refetch();
						} catch (err: any) {
							setMessage(err.message);
						}
					}}
				>
					<TextField
						label={t('Comment')}
						value={text}
						inputProps={{ minLength: 3, maxLength: 100 }}
						onChange={(e) => setText(e.target.value)}
					/>
					<Button type="submit" disabled={creating || text.trim().length < 3}>
						{t('Post comment')}{' '}
					</Button>
				</Stack>
			)}
			{!loading && !error && !data?.getComments?.list?.length && (
				<Typography color="text.secondary">{t('No comments yet. Start the conversation.')}</Typography>
			)}
			{data?.getComments?.list.map((comment: any) => (
				<Card key={comment._id} sx={{ p: 2 }}>
					<Stack spacing={1}>
						<Link href={`/member?memberId=${comment.memberId}`}>
							{comment.memberData?.memberType === MemberType.SHOP
								? comment.memberData.shopName || comment.memberData.memberNick
								: comment.memberData?.memberNick ?? t('Member')}
						</Link>
						{editing === comment._id ? (
							<>
								<TextField
									value={editText}
									inputProps={{ minLength: 3, maxLength: 100 }}
									onChange={(e) => setEditText(e.target.value)}
								/>
								<Button
									disabled={updating || editText.trim().length < 3}
									onClick={() => edit({ _id: comment._id, commentContent: editText.trim() })}
								>
									{t('Save comment')}{' '}
								</Button>
								<Button onClick={() => setEditing('')}>{t('Cancel')}</Button>
							</>
						) : (
							<Typography>{comment.commentContent}</Typography>
						)}
						{user.memberType === 'ADMIN' && user.memberStatus === 'ACTIVE' && (
							<Button
								color="error"
								disabled={removing}
								onClick={async () => {
									if (!(await sweetConfirmAlert('Permanently remove this comment?'))) return;
									try {
										await removeByAdmin({ variables: { input: comment._id } });
										await refetch();
									} catch (err: any) {
										setMessage(err.message);
									}
								}}
							>
								{t('Remove as ADMIN')}{' '}
							</Button>
						)}
						{!moderationOnly && comment.memberId === user._id && user.memberStatus === 'ACTIVE' && (
							<Stack direction="row">
								<Button
									onClick={() => {
										setEditing(comment._id);
										setEditText(comment.commentContent);
									}}
								>
									{t('Edit')}{' '}
								</Button>
								<Button
									color="error"
									disabled={updating}
									onClick={async () => {
										if (await sweetConfirmAlert('Delete this comment?'))
											void edit({ _id: comment._id, commentStatus: 'DELETE' });
									}}
								>
									{t('Delete')}{' '}
								</Button>
							</Stack>
						)}
					</Stack>
				</Card>
			))}
			<Pagination
				page={page}
				count={Math.max(1, Math.ceil((data?.getComments?.metaCounter?.[0]?.total ?? 0) / 10))}
				onChange={(_, value) => setPage(value)}
			/>
		</Stack>
	);
}
