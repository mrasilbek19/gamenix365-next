import { useTranslation } from 'next-i18next';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Dialog, IconButton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import AutoAwesomeRounded from '@mui/icons-material/AutoAwesomeRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import ArrowUpwardRounded from '@mui/icons-material/ArrowUpwardRounded';
import RestartAltRounded from '@mui/icons-material/RestartAltRounded';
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

const prompts = [
	'Gaming mouse under ₩50,000',
	'Recommend a gaming monitor',
	'Best GPU for my budget',
	'How does delivery work?',
];
const inputPrompt = 'Ask anything about gaming gear...';
const replyError = 'I couldn’t reply just now. Please try again.';
const chatbotErrors = [
	'I’m offline for now. Please try again later.',
	replyError,
	'Please wait a minute before sending another message.',
	'You’ve reached today’s chat limit. Please try again later.',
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

	const send = async (question: string) => {
		const content = question.trim();
		if (!memberId || !content || content.length > 500 || request.current) return;

		const controller = new AbortController();
		request.current = controller;
		const next = [...messages, { role: 'user' as const, content }].slice(-6);
		setDraft(content);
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
			const { reply, products } = data?.askChatbot ?? {};
			if (!reply) throw new Error(replyError);
			setMessages([...next, { role: 'assistant' as const, content: reply, products }].slice(-6));
			setDraft('');
		} catch (err) {
			if (controller.signal.aborted || userVar()._id !== memberId) return;
			const message = err instanceof Error ? err.message : '';
			setError(chatbotErrors.includes(message) ? message : replyError);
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
				className="shopping-assistant-button"
				aria-label={t('Open AI shopping assistant')}
				aria-haspopup="dialog"
				aria-expanded={open}
				onClick={() => setOpen(true)}
			>
				<AutoAwesomeRounded />
			</IconButton>
			<Dialog
				open={open}
				fullScreen={mobile}
				onClose={() => setOpen(false)}
				disablePortal
				className="shopping-assistant"
				PaperProps={{
					className: 'assistant-panel',
					style: mobile && viewportHeight ? { height: viewportHeight, maxHeight: viewportHeight } : undefined,
				}}
				aria-labelledby="assistant-title"
			>
				<Stack className="assistant-header">
					<span className="assistant-icon">
						<AutoAwesomeRounded />
					</span>
					<Typography component="h2" id="assistant-title">
						{t('Gamenix365 AI Assistant')}
					</Typography>
					{memberId && (messages.length > 0 || draft || error) && (
						<Tooltip title={t('Clear conversation')}>
							<span>
								<IconButton
									aria-label={t('Clear conversation')}
									disabled={pending}
									onClick={() => {
										setMessages([]);
										setDraft('');
										setError('');
									}}
								>
									<RestartAltRounded fontSize="small" />
								</IconButton>
							</span>
						</Tooltip>
					)}
					<IconButton aria-label={t('Close AI shopping assistant')} onClick={() => setOpen(false)}>
						<CloseRounded fontSize="small" />
					</IconButton>
				</Stack>
				<Stack className="assistant-messages" role="log" aria-label={String(t('Assistant messages'))} ref={history}>
					{!messages.length && !pending && (
						<>
							<Stack className="assistant-row">
								<span className="assistant-icon">
									<AutoAwesomeRounded />
								</span>
								<Stack className="assistant-message">
									<Typography>
										{t("Hi! I'm your Gamenix365 AI assistant. Let me help you find the perfect gaming gear.")}
									</Typography>
									{!memberId && (
										<Typography className="assistant-sign-in">{t('Sign in to use the shopping assistant.')}</Typography>
									)}
								</Stack>
							</Stack>
							{memberId && !error && (
								<Stack className="assistant-prompts">
									{prompts.map((question) => (
										<Button key={question} variant="outlined" onClick={() => void send(t(question))}>
											{t(question)}
										</Button>
									))}
								</Stack>
							)}
						</>
					)}
					{messages.map(({ role, content, products }, index) => (
						<Stack className={`assistant-row assistant-${role}`} key={index}>
							{role === 'assistant' && (
								<span className="assistant-icon">
									<AutoAwesomeRounded />
								</span>
							)}
							<Stack className="assistant-message">
								<Typography>{content}</Typography>
								{products?.map(({ id, name, price }) => (
									<Link key={id} href={{ pathname: '/product/detail', query: { id } }} onClick={() => setOpen(false)}>
										<span>{name}</span>
										<strong>{formatMoney(price, 'KRW', i18n.language)}</strong>
									</Link>
								))}
							</Stack>
						</Stack>
					))}
					{pending && (
						<>
							<Stack className="assistant-row assistant-user">
								<Stack className="assistant-message">
									<Typography>{draft}</Typography>
								</Stack>
							</Stack>
							<Stack className="assistant-row">
								<span className="assistant-icon">
									<AutoAwesomeRounded />
								</span>
								<span className="assistant-typing" role="status" aria-label={t('Loading...')}>
									<span />
									<span />
									<span />
								</span>
							</Stack>
						</>
					)}
					{error && (
						<Alert className="assistant-error" severity="warning">
							{t(error)}
						</Alert>
					)}
				</Stack>
				{memberId && (
					<Stack
						className="assistant-compose"
						component="form"
						onSubmit={(event: React.FormEvent) => {
							event.preventDefault();
							void send(draft);
						}}
					>
						<TextField
							placeholder={t(inputPrompt)}
							multiline
							maxRows={3}
							fullWidth
							inputProps={{ 'aria-label': t(inputPrompt), maxLength: 500 }}
							value={draft}
							onChange={(event) => setDraft(event.target.value)}
							onKeyDown={(event) => {
								if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
									event.preventDefault();
									void send(draft);
								}
							}}
							InputProps={{ readOnly: pending }}
						/>
						<IconButton
							className="assistant-send"
							type="submit"
							aria-label={t('Send')}
							disabled={pending || !draft.trim()}
						>
							<ArrowUpwardRounded fontSize="small" />
						</IconButton>
					</Stack>
				)}
			</Dialog>
		</>
	);
};

export default ShoppingAssistant;
