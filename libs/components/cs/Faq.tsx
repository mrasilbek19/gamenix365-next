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

const questions = [
	{
		category: 'Products',
		question: 'How do I find gaming equipment?',
		answer:
			'Search by product name, choose a category and set a price range. On mobile, open Filters to narrow your results.',
	},
	{
		category: 'Products',
		question: 'How do I save a product?',
		answer: 'Log in and select the heart on a product. Your saved products appear in My Favorites.',
	},
	{
		category: 'Orders',
		question: 'Can I buy from different shops in one order?',
		answer:
			'Each basket contains products from one shop. Complete or clear that basket before choosing products from another shop.',
	},
	{
		category: 'Orders',
		question: 'How do delivery and pickup work?',
		answer:
			'Choose delivery or pickup during order processing. Delivery needs an address, and the estimated delivery fee is shown before confirmation.',
	},
	{
		category: 'Orders',
		question: 'Does confirming an order take an online payment?',
		answer:
			'Saving an order does not collect payment. Verified KakaoPay payment confirms an eligible order automatically.',
	},
	{
		category: 'Orders',
		question: 'Where can I see my orders?',
		answer: 'Log in and open Orders to see orders awaiting confirmation, in progress or completed.',
	},
	{
		category: 'Account',
		question: 'What is the difference between Username and Shop Name?',
		answer:
			'Username is used to log in. Shop Name is the public business name shown to customers and can be edited separately after shop approval.',
	},
	{
		category: 'Account',
		question: 'How can I update my profile?',
		answer: 'Open My Page, choose My Profile and update your information or profile photo.',
	},
	{
		category: 'Events',
		question: 'How do I join a gaming event?',
		answer:
			'Log in with an active user account, open a public event and apply for approval. Check My registrations for your application status.',
	},
	{
		category: 'Events',
		question: 'How do shops create events?',
		answer:
			'An active approved SHOP account can open My Events to create and manage events. Events become public after approval.',
	},
	{
		category: 'Support',
		question: 'How can I contact a seller about a product?',
		answer:
			'Open the product detail page and use the phone number listed in the seller information. Keep the product name and order reference ready.',
	},
	{
		category: 'Support',
		question: 'Can I request a refund through this website?',
		answer:
			'Eligible orders can be cancelled and refunded before shipping from My Orders. Contact the shop for help with shipped orders.',
	},
];

const Faq = () => {
	const { t } = useTranslation('common');
	const [category, setCategory] = useState('All questions');
	const [search, setSearch] = useState('');
	const [page, setPage] = useState(1);
	const [expanded, setExpanded] = useState<string | false>(false);
	const categories = ['All questions', 'Products', 'Orders', 'Account', 'Events', 'Support'];
	const { data, loading, error } = useQuery(GET_PUBLIC_SUPPORT, {
		variables: { input: { kind: 'FAQ', page } },
		context: { handleErrorsLocally: true },
	});
	const entries: SupportEntry[] = data?.getPublicSupport?.list ?? [];
	const total = data?.getPublicSupport?.total ?? 0;
	const visible = [
		...entries.map((item) => ({ id: item._id, category: 'Support', question: item.title, answer: item.content })),
		...(page === 1
			? questions.map((item) => ({ ...item, id: item.question, question: t(item.question), answer: t(item.answer) }))
			: []),
	].filter(
		(item) =>
			(category === 'All questions' || item.category === category) &&
			(item.question + ' ' + item.answer).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
	);

	return (
		<Stack className="faq-content" spacing={2}>
			<TextField
				size="small"
				label={t('Search help')}
				value={search}
				onChange={(event) => {
					setSearch(event.target.value);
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
				{visible.map((item) => (
					<Accordion
						key={item.id}
						expanded={expanded === item.id}
						onChange={(_, open) => setExpanded(open ? item.id : false)}
						disableGutters
						elevation={0}
					>
						<AccordionSummary expandIcon={<KeyboardArrowDownRoundedIcon />}>
							<Typography>{item.question}</Typography>
						</AccordionSummary>
						<AccordionDetails>
							<Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.answer}</Typography>
						</AccordionDetails>
					</Accordion>
				))}
				{loading && <Typography role="status">{t('Loading...')}</Typography>}
				{!loading && !visible.length && (
					<EmptyState title={t('No matching questions.')} description={t('Try another keyword or category.')} />
				)}
			</Stack>
			{total > 20 && ['All questions', 'Support'].includes(category) && (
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
