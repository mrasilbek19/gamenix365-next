import React, { useState } from 'react';
import {
	Accordion,
	AccordionDetails,
	AccordionSummary,
	Alert,
	Button,
	Pagination,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import { useTranslation } from 'next-i18next';
import EmptyState from '../common/EmptyState';
import { useQuery } from '@apollo/client';
import { GET_PUBLIC_SUPPORT } from '../../../apollo/support';
import { translateMessage } from '../../i18n';
import { SupportEntry } from '../../types/support/support';

const Faq = () => {
	const { t, i18n } = useTranslation('common');
	const [category, setCategory] = useState('All questions');
	const [search, setSearch] = useState('');
	const [page, setPage] = useState(1);
	const [expanded, setExpanded] = useState<string | false>(false);
	const categories = ['All questions', 'Products', 'Orders', 'Account', 'Events', 'Support'];
	const { data, loading, error } = useQuery(GET_PUBLIC_SUPPORT, {
		variables: {
			input: {
				kind: 'FAQ',
				page,
				search: search.trim() || undefined,
				category: category === 'All questions' ? undefined : category,
				locale: ['kr', 'ru'].includes(i18n.language) ? i18n.language : 'en',
			},
		},
		context: { handleErrorsLocally: true },
	});
	const entries: SupportEntry[] = data?.getPublicSupport?.list ?? [];
	const total = data?.getPublicSupport?.total ?? 0;

	return (
		<Stack className="faq-content" spacing={2}>
			<TextField
				size="small"
				label={t('Search help')}
				value={search}
				inputProps={{ maxLength: 120 }}
				onChange={(event) => {
					setSearch(event.target.value);
					setPage(1);
					setExpanded(false);
				}}
			/>
			<Stack className="categories" direction="row" flexWrap="wrap" gap={1}>
				{categories.map((value) => (
					<Button
						key={value}
						className={category === value ? 'active' : ''}
						aria-pressed={category === value}
						onClick={() => {
							setCategory(value);
							setPage(1);
							setExpanded(false);
						}}
					>
						{t(value)}
					</Button>
				))}
			</Stack>
			{error && <Alert severity="error">{translateMessage(error.message)}</Alert>}
			<Stack className="faq-questions">
				{entries.map((item) => (
					<Accordion
						key={item._id}
						expanded={expanded === item._id}
						onChange={(_, open) => setExpanded(open ? item._id : false)}
						disableGutters
						elevation={0}
					>
						<AccordionSummary expandIcon={<KeyboardArrowDownRoundedIcon />}>
							<Typography>{item.title}</Typography>
						</AccordionSummary>
						<AccordionDetails>
							<Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.content}</Typography>
						</AccordionDetails>
					</Accordion>
				))}
				{loading && <Typography role="status">{t('Loading...')}</Typography>}
				{!loading && !entries.length && (
					<EmptyState title={t('No matching questions.')} description={t('Try another keyword or category.')} />
				)}
			</Stack>
			{total > 20 && (
				<Pagination
					page={page}
					count={Math.ceil(total / 20)}
					onChange={(_, next) => {
						setExpanded(false);
						setPage(next);
					}}
				/>
			)}
		</Stack>
	);
};

export default Faq;
