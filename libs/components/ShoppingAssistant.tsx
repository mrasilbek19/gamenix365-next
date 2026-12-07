import { useTranslation } from 'next-i18next';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, CircularProgress, Dialog, IconButton, Stack, TextField, Typography } from '@mui/material';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import Link from 'next/link';
import { useMutation, useReactiveVar } from '@apollo/client';
import { ASK_CHATBOT } from '../../apollo/chatbot';
import { userVar } from '../../apollo/store';
import { formatMoney } from '../money';
import useDeviceDetect from '../hooks/useDeviceDetect';

interface ChatMessage {
	role: 'user' | 'assistant';
	content: string;
	products?: { id: string; name: string; price: number }[];
}

const chatbotErrors = [
	'The shopping assistant is unavailable.',
	'The shopping assistant could not reply. Try again.',
	'Too many chatbot requests. Try again in a minute.',
];

const ShoppingAssistant = () => {
	const { t, i18n } = useTranslation('common');
	const { _id: memberId } = useReactiveVar(userVar);
	const [open, setOpen] = useState(false);
	const mobile = useDeviceDetect() === 'mobile';
	const [viewportHeight, setViewportHeight] = useState<number>();
	const [draft, setDraft] = useState('');
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState('');
	const [askChatbot] = useMutation(ASK_CHATBOT);
	const history = useRef<HTMLDivElement>(null);
	const request = useRef<AbortController | null>(null);

	useEffect(() => {
		setMessages([]);
		setDraft('');
		setPending(false);
		setError('');
		return () => {
			request.current?.abort();
			request.current = null;
		};
	}, [memberId]);

	useEffect(() => {
		const list = history.current;
		if (open && list) list.scrollTop = list.scrollHeight;
	}, [open, messages, pending, error]);

	useEffect(() => {
		if (!open || !mobile || !window.visualViewport) return;
		const viewport = window.visualViewport;
		const resize = () => setViewportHeight(viewport.height);
		resize();
		viewport.addEventListener('resize', resize);
		return () => viewport.removeEventListener('resize', resize);
	}, [open, mobile]);

	const send = async (event: React.FormEvent) => {
		event.preventDefault();
		const content = draft.trim();
		if (!memberId || !content || content.length > 500 || request.current) return;

		const controller = new AbortController();
		request.current = controller;
		const next = [...messages, { role: 'user' as const, content }].slice(-6);
		setPending(true);
		setError('');
		try {
			const { data } = await askChatbot({
				variables: {
					messages: next.map(({ role, content }) => ({
						role,
						content: role === 'user' ? content : Array.from(content).slice(0, 2000).join(''),
					})),
				},
				context: { handleErrorsLocally: true, fetchOptions: { signal: controller.signal } },
			});
			if (controller.signal.aborted || userVar()._id !== memberId) return;
			const { reply, products } = data.askChatbot;
			setMessages([...next, { role: 'assistant' as const, content: reply, products }].slice(-6));
			setDraft('');
		} catch (err) {
			if (controller.signal.aborted || userVar()._id !== memberId) return;
			const message = err instanceof Error ? err.message : '';
			setError(chatbotErrors.includes(message) ? message : 'The shopping assistant could not reply. Try again.');
		} finally {
			if (request.current === controller) {
				request.current = null;
				setPending(false);
			}
		}
	};

	return (
		<>
			<IconButton
				className={'shopping-assistant-button'}
				aria-label={t('Open AI shopping assistant')}
				aria-haspopup={'dialog'}
				aria-expanded={open}
				onClick={() => setOpen(true)}
			>
				<SmartToyOutlinedIcon />
			</IconButton>
			<Dialog
				open={open}
				fullScreen={mobile}
				onClose={() => setOpen(false)}
				disablePortal
				className={'shopping-assistant'}
				PaperProps={{
					className: 'assistant-panel',
					style: mobile && viewportHeight ? { height: viewportHeight, maxHeight: viewportHeight } : undefined,
				}}
				aria-labelledby={'assistant-title'}
			>
				<Stack className={'assistant-header'}>
					<Typography id={'assistant-title'}>{t('Gamenix365 AI Assistant')}</Typography>
					<IconButton aria-label={t('Close AI shopping assistant')} onClick={() => setOpen(false)}>
						<CloseIcon />
					</IconButton>
				</Stack>
				<Stack className={'assistant-messages'} role={'log'} aria-label={t('Assistant messages')} ref={history}>
					{!messages.length && !pending && (
						<>
							<SmartToyOutlinedIcon className={'assistant-icon'} />
							<Typography>
								{t(
									memberId
										? 'Ask about gaming gear, your budget, or delivery.'
										: 'Sign in to use the shopping assistant.',
								)}
							</Typography>
							{mobile && memberId && (
								<Stack className="mobile-assistant-prompts">
									{['Recommend a gaming mouse under ₩50,000', 'How do delivery and pickup work?'].map((question) => (
										<Button key={question} variant="outlined" onClick={() => setDraft(t(question))}>
											{t(question)}
										</Button>
									))}
								</Stack>
							)}
						</>
					)}
					{messages.map(({ role, content, products }, index) => (
						<Stack className={`assistant-message assistant-${role}`} key={index}>
							<Typography>{content}</Typography>
							{products?.map(({ id, name, price }) => (
								<Link key={id} href={{ pathname: '/product/detail', query: { id } }}>
									{name} · {formatMoney(price, 'KRW', i18n.language)}
								</Link>
							))}
						</Stack>
					))}
					{pending && (
						<>
							<Stack className="assistant-message assistant-user">
								<Typography>{draft.trim()}</Typography>
							</Stack>
							<CircularProgress size={20} aria-label={t('Loading...')} />
						</>
					)}
					{error && <Alert severity="warning">{t(error)}</Alert>}
				</Stack>
				{memberId && (
					<Stack className="assistant-compose" component="form" onSubmit={send}>
						<TextField
							label={t('Your budget and needs')}
							placeholder={t('e.g. A gaming mouse under ₩50,000')}
							multiline
							maxRows={3}
							fullWidth
							inputProps={{ maxLength: 500 }}
							value={draft}
							onChange={(event) => setDraft(event.target.value)}
							disabled={pending}
						/>
						<Stack direction="row" justifyContent="space-between" gap={1}>
							<Button
								onClick={() => {
									setMessages([]);
									setDraft('');
									setError('');
								}}
								disabled={pending || !(messages.length || draft || error)}
							>
								{t('Clear conversation')}
							</Button>
							<Button type="submit" variant="contained" endIcon={<SendIcon />} disabled={pending || !draft.trim()}>
								{t('Send')}
							</Button>
						</Stack>
					</Stack>
				)}
			</Dialog>
		</>
	);
};

export default ShoppingAssistant;
