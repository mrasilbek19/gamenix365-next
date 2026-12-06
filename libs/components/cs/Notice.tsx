import React, { useState } from 'react';
import { Alert, Card, Pagination, Stack, Typography } from '@mui/material';
import { useQuery } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import EmptyState from '../common/EmptyState';
import { GET_PUBLIC_SUPPORT } from '../../../apollo/support';
import { formatDate } from '../../date';
import { translateMessage } from '../../i18n';
import { SupportEntry } from '../../types/support/support';

const Notice = () => {
	const { t, i18n } = useTranslation('common');
	const [page, setPage] = useState(1);
	const { data, loading, error } = useQuery(GET_PUBLIC_SUPPORT, {
		variables: { input: { kind: 'NOTICE', page } },
		context: { handleErrorsLocally: true },
	});
	const entries: SupportEntry[] = data?.getPublicSupport?.list ?? [];
	const total = data?.getPublicSupport?.total ?? 0;
	if (loading) return <Typography role="status">{t('Loading...')}</Typography>;
	if (error) return <Alert severity="error">{translateMessage(error.message)}</Alert>;
	if (!entries.length)
		return <EmptyState title="No announcements to show." actionLabel="Browse help topics" href="/cs?tab=faq" />;

	return (
		<Stack spacing={2}>
			{entries.map((entry) => (
				<Card key={entry._id} variant="outlined" sx={{ p: 2, overflowWrap: 'anywhere' }}>
					<Typography variant="h6">{entry.title}</Typography>
					<Typography variant="body2">{formatDate(entry.createdAt, i18n.language)}</Typography>
					<Typography sx={{ whiteSpace: 'pre-wrap', mt: 1 }}>{entry.content}</Typography>
				</Card>
			))}
			{total > 20 && <Pagination page={page} count={Math.ceil(total / 20)} onChange={(_, next) => setPage(next)} />}
		</Stack>
	);
};

export default Notice;
