import React, { useState } from 'react';
import { Alert, Button, Card, Pagination, Stack, TextField, Typography } from '@mui/material';
import Link from 'next/link';
import { useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import { CREATE_SUPPORT_INQUIRY, GET_MY_SUPPORT_INQUIRIES } from '../../../apollo/support';
import { userVar } from '../../../apollo/store';
import { formatDate } from '../../date';
import { translateMessage } from '../../i18n';
import { SupportEntry } from '../../types/support/support';

const Inquiry = () => {
	const { t, i18n } = useTranslation('common');
	const user = useReactiveVar(userVar);
	const canSubmit = Boolean(user._id) && user.memberStatus === 'ACTIVE' && ['USER', 'SHOP'].includes(user.memberType);
	const [page, setPage] = useState(1);
	const [title, setTitle] = useState('');
	const [content, setContent] = useState('');
	const [message, setMessage] = useState('');
	const { data, loading, error, refetch } = useQuery(GET_MY_SUPPORT_INQUIRIES, {
		variables: { input: { page } },
		skip: !canSubmit,
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true, queryDeduplication: false },
	});
	const [createInquiry, { loading: sending }] = useMutation(CREATE_SUPPORT_INQUIRY, {
		context: { handleErrorsLocally: true },
	});
	const entries: SupportEntry[] = data?.getMySupportInquiries?.list ?? [];
	const total = data?.getMySupportInquiries?.total ?? 0;

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		setMessage('');
		try {
			await createInquiry({ variables: { input: { title: title.trim(), content: content.trim() } } });
			setTitle('');
			setContent('');
			if (page === 1) await refetch();
			else setPage(1);
		} catch (err) {
			setMessage(translateMessage(err instanceof Error ? err.message : undefined));
		}
	};

	return (
		<Stack className="support-contact" spacing={2}>
			<Typography variant="h6">{t('Contact and account help')}</Typography>
			<Typography>
				{t(
					'Open the product detail page and use the phone number listed in the seller information. Keep the product name and order reference ready.',
				)}
			</Typography>
			<Stack direction="row" flexWrap="wrap" gap={1}>
				<Button component={Link} href="/product">
					{t('Browse products')}
				</Button>
				<Button component={Link} href="/orders">
					{t('My Orders')}
				</Button>
				<Button component={Link} href="/mypage">
					{t('My account')}
				</Button>
				<Button component={Link} href="/cs?tab=faq">
					{t('Browse help topics')}
				</Button>
			</Stack>
			{!user._id && (
				<Button component={Link} href="/account/join?referrer=%2Fcs%3Ftab%3Dcontact">
					{t('Log in to send an inquiry')}
				</Button>
			)}
			{canSubmit && (
				<>
					<Stack component="form" spacing={2} onSubmit={submit}>
						<TextField
							label={t('Title')}
							value={title}
							required
							inputProps={{ maxLength: 120 }}
							onChange={(event) => setTitle(event.target.value)}
						/>
						<TextField
							label={t('Support message')}
							value={content}
							multiline
							required
							inputProps={{ maxLength: 4000 }}
							onChange={(event) => setContent(event.target.value)}
						/>
						<Button variant="contained" type="submit" disabled={sending || !title.trim() || !content.trim()}>
							{t('Send inquiry')}
						</Button>
					</Stack>
					<Typography variant="h6">{t('My inquiries')}</Typography>
					{(message || error) && <Alert severity="error">{message || translateMessage(error?.message)}</Alert>}
					{loading && <Typography role="status">{t('Loading...')}</Typography>}
					{!loading && !error && !entries.length && <Typography>{t('No support entries.')}</Typography>}
					{entries.map((entry) => (
						<Card key={entry._id} variant="outlined" sx={{ p: 2, overflowWrap: 'anywhere' }}>
							<Typography fontWeight={600}>{entry.title}</Typography>
							<Typography variant="body2">{formatDate(entry.createdAt, i18n.language)}</Typography>
							<Typography sx={{ whiteSpace: 'pre-wrap', my: 1 }}>{entry.content}</Typography>
							<Typography sx={{ whiteSpace: 'pre-wrap' }}>
								{entry.reply ? `${t('Reply')}: ${entry.reply}` : t('Awaiting reply')}
							</Typography>
						</Card>
					))}
					{total > 20 && <Pagination page={page} count={Math.ceil(total / 20)} onChange={(_, next) => setPage(next)} />}
				</>
			)}
		</Stack>
	);
};

export default Inquiry;
