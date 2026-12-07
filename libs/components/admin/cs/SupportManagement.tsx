import React, { useState } from 'react';
import {
	Alert,
	Box,
	Button,
	Card,
	Checkbox,
	FormControlLabel,
	Pagination,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import { GET_SUPPORT_BY_ADMIN, REPLY_SUPPORT_INQUIRY, SAVE_SUPPORT_CONTENT } from '../../../../apollo/support';
import { formatDate } from '../../../date';
import { translateMessage } from '../../../i18n';
import { SupportEntry, SupportKind } from '../../../types/support/support';

const emptyForm = { _id: undefined as string | undefined, title: '', content: '', published: false, reply: '' };

const SupportManagement = ({ kind, heading }: { kind: SupportKind; heading: string }) => {
	const { t, i18n } = useTranslation('common');
	const [page, setPage] = useState(1);
	const [form, setForm] = useState<typeof emptyForm | null>(null);
	const [message, setMessage] = useState('');
	const inquiry = kind === 'INQUIRY';
	const { data, loading, error, refetch } = useQuery(GET_SUPPORT_BY_ADMIN, {
		variables: { input: { kind, page } },
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true },
	});
	const [saveContent, { loading: saving }] = useMutation(SAVE_SUPPORT_CONTENT, {
		context: { handleErrorsLocally: true },
	});
	const [reply, { loading: replying }] = useMutation(REPLY_SUPPORT_INQUIRY, {
		context: { handleErrorsLocally: true },
	});
	const entries: SupportEntry[] = data?.getSupportByAdmin?.list ?? [];
	const total = data?.getSupportByAdmin?.total ?? 0;

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!form) return;
		const { _id, title, content, published } = form;
		setMessage('');
		try {
			if (inquiry) await reply({ variables: { input: { _id, reply: form.reply.trim() } } });
			else
				await saveContent({
					variables: { input: { _id, kind, title: title.trim(), content: content.trim(), published } },
				});
			setForm(null);
			await refetch();
		} catch (err) {
			setMessage(translateMessage(err instanceof Error ? err.message : undefined));
		}
	};

	return (
		<Box className="content admin-faq-page">
			<Box className="title flex_space">
				<Typography variant="h2">{t(heading)}</Typography>
				{!inquiry && (
					<Button
						variant="contained"
						onClick={() => {
							setMessage('');
							setForm(emptyForm);
						}}
					>
						{t('ADD')}
					</Button>
				)}
			</Box>
			<Stack className="table-wrap" spacing={2} sx={{ p: 2 }}>
				{(message || error) && <Alert severity="error">{message || translateMessage(error?.message)}</Alert>}
				{form && (
					<Stack component="form" spacing={2} onSubmit={submit}>
						{inquiry ? (
							<>
								<Typography fontWeight={600}>{form.title}</Typography>
								<Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{form.content}</Typography>
								<TextField
									label={t('Reply')}
									multiline
									required
									value={form.reply}
									inputProps={{ maxLength: 4000 }}
									onChange={(event) => setForm({ ...form, reply: event.target.value })}
								/>
							</>
						) : (
							<>
								<TextField
									label={t('Title')}
									required
									value={form.title}
									inputProps={{ maxLength: 120 }}
									onChange={(event) => setForm({ ...form, title: event.target.value })}
								/>
								<TextField
									label={t('Support message')}
									multiline
									required
									value={form.content}
									inputProps={{ maxLength: 4000 }}
									onChange={(event) => setForm({ ...form, content: event.target.value })}
								/>
								<FormControlLabel
									label={t('Published')}
									control={
										<Checkbox
											checked={form.published}
											onChange={(event) => setForm({ ...form, published: event.target.checked })}
										/>
									}
								/>
							</>
						)}
						<Stack direction="row" gap={1}>
							<Button
								variant="contained"
								type="submit"
								disabled={
									saving || replying || !(inquiry ? form.reply.trim() : form.title.trim() && form.content.trim())
								}
							>
								{t('Save')}
							</Button>
							<Button onClick={() => setForm(null)} disabled={saving || replying}>
								{t('Cancel')}
							</Button>
						</Stack>
					</Stack>
				)}
				{loading && <Typography role="status">{t('Loading...')}</Typography>}
				{!loading && !error && !entries.length && <Typography>{t('No support entries.')}</Typography>}
				{entries.map((entry) => (
					<Card key={entry._id} variant="outlined" sx={{ p: 2, overflowWrap: 'anywhere' }}>
						<Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
							<div>
								<Typography fontWeight={600}>{entry.title}</Typography>
								<Typography variant="body2">
									{entry.createdAt && `${formatDate(entry.createdAt, i18n.language)} · `}
									{t(
										inquiry
											? entry.reply
												? 'Replied'
												: 'Awaiting reply'
											: entry.published
											? 'Published'
											: 'Unpublished',
									)}
								</Typography>
							</div>
							<Button
								disabled={!!form}
								onClick={() => {
									setMessage('');
									setForm({ ...entry, reply: entry.reply ?? '' });
								}}
							>
								{t(inquiry ? 'Reply' : 'Edit')}
							</Button>
						</Stack>
						<Typography sx={{ whiteSpace: 'pre-wrap', mt: 1 }}>{entry.content}</Typography>
						{entry.reply && (
							<Typography sx={{ whiteSpace: 'pre-wrap', mt: 1 }}>
								{t('Reply')}: {entry.reply}
							</Typography>
						)}
					</Card>
				))}
				{total > 20 && <Pagination page={page} count={Math.ceil(total / 20)} onChange={(_, next) => setPage(next)} />}
			</Stack>
		</Box>
	);
};

export default SupportManagement;
