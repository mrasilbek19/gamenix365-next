import { intlLocale } from '../../i18n';
import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useApolloClient, useMutation, useQuery, useReactiveVar } from '@apollo/client';
import {
	Alert,
	Badge,
	Button,
	Chip,
	FormControlLabel,
	IconButton,
	Menu,
	Pagination,
	Skeleton,
	Stack,
	Switch,
	TextField,
	MenuItem,
	Typography,
} from '@mui/material';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import { socketVar, userVar } from '../../../apollo/store';
import { GET_NOTIFICATIONS, GET_UNREAD_NOTIFICATIONS_COUNT } from '../../../apollo/user/query';
import { MARK_ALL_NOTIFICATIONS_READ, UPDATE_NOTIFICATION } from '../../../apollo/user/mutation';
import { NotificationGroup, NotificationStatus } from '../../enums/notification.enum';
import { communityEnabled } from '../../community';

const notificationVariables = { excludeCommunity: !communityEnabled };

interface Notification {
	_id: string;
	notificationTitle: string;
	notificationDesc?: string;
	notificationStatus: NotificationStatus;
	notificationGroup: NotificationGroup;
	createdAt: string;
	productId?: string;
	articleId?: string;
	eventId?: string;
	orderId?: string;
}

// Share the same read controls and presentation between Petora-style preview and account inbox.
export function Notifications({ preview = false, onSelect }: { preview?: boolean; onSelect?: () => void }) {
	const { t, i18n } = useTranslation('common');
	const user = useReactiveVar(userVar);
	const [page, setPage] = useState(1);
	const [unread, setUnread] = useState(false);
	const [group, setGroup] = useState('');
	const [message, setMessage] = useState('');
	const [pending, setPending] = useState('');
	const limit = preview ? 5 : 8;
	const { data, loading, error, refetch } = useQuery(GET_NOTIFICATIONS, {
		variables: {
			...notificationVariables,
			input: {
				page,
				limit,
				sort: 'createdAt',
				direction: 'DESC',
				search: {
					...(unread ? { notificationStatus: NotificationStatus.WAIT } : {}),
					...(group ? { notificationGroup: group } : {}),
				},
			},
		},
		skip: !user._id,
		fetchPolicy: 'cache-and-network',
		notifyOnNetworkStatusChange: true,
	});
	const refresh = {
		refetchQueries: [{ query: GET_UNREAD_NOTIFICATIONS_COUNT, variables: notificationVariables }],
		awaitRefetchQueries: true,
	};
	const [update] = useMutation(UPDATE_NOTIFICATION, refresh);
	const [markAll, { loading: marking }] = useMutation(MARK_ALL_NOTIFICATIONS_READ, refresh);
	const items: Notification[] = data?.getNotifications?.list ?? [];
	const markRead = async (item: Notification) => {
		if (item.notificationStatus === NotificationStatus.READ || pending) return;
		setPending(item._id);
		setMessage('');
		try {
			await update({ variables: { input: { notificationId: item._id, notificationStatus: NotificationStatus.READ } } });
			await refetch();
		} catch (err: any) {
			setMessage(err.message);
		} finally {
			setPending('');
		}
	};
	const destination = (item: Notification) => {
		if (communityEnabled && item.articleId) return `/community/detail?id=${item.articleId}`;
		if (item.productId) return `/product/detail?id=${item.productId}`;
		if (item.eventId)
			return user.memberType === 'ADMIN'
				? '/_admin/events'
				: user.memberType === 'SHOP'
				? '/events/manage'
				: '/events/registrations';
		if (item.orderId) {
			if (user.memberType === 'ADMIN') return '/_admin/orders/' + item.orderId;
			return '/orders/' + item.orderId + (user.memberType === 'SHOP' ? '?manage=1' : '');
		}
		if (item.notificationGroup === NotificationGroup.SHOP || item.notificationGroup === NotificationGroup.ACCOUNT)
			return '/mypage';
		return '';
	};
	return (
		<Stack className="notification-panel" spacing={2} sx={{ width: '100%', p: preview ? 2 : 0 }}>
			<Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
				<Typography variant={preview ? 'h6' : 'h5'}>{t('Notifications')}</Typography>
				<Button
					size="small"
					startIcon={<DoneAllIcon />}
					disabled={marking || !user._id}
					onClick={async () => {
						setMessage('');
						try {
							await markAll({ variables: notificationVariables });
							await refetch();
						} catch (err: any) {
							setMessage(err.message);
						}
					}}
				>
					{t('Read all')}{' '}
				</Button>
			</Stack>
			{!preview && (
				<Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems="center">
					<FormControlLabel
						label={t('Unread only')}
						control={
							<Switch
								checked={unread}
								onChange={(_, value) => {
									setUnread(value);
									setPage(1);
								}}
							/>
						}
					/>
					<TextField
						size="small"
						select
						label={t('Category')}
						value={group}
						onChange={(e) => {
							setGroup(e.target.value);
							setPage(1);
						}}
						sx={{ minWidth: 180 }}
					>
						<MenuItem value="">{t('All notifications')}</MenuItem>
						{Object.values(NotificationGroup)
							.filter((value) => communityEnabled || value !== NotificationGroup.ARTICLE)
							.map((value) => (
								<MenuItem key={value} value={value}>
									{t('enum.NotificationGroup.' + value)}
								</MenuItem>
							))}
					</TextField>
				</Stack>
			)}
			{(translateMessage(message) || error) && (
				<Alert severity="error" action={<Button onClick={() => void refetch().catch(() => {})}>{t('Retry')}</Button>}>
					{translateMessage(message || error?.message)}
				</Alert>
			)}
			{loading && !data ? (
				<>
					<Skeleton height={72} />
					<Skeleton height={72} />
				</>
			) : !items.length && !error ? (
				<div className="integration-empty">
					<NotificationsOutlinedIcon />
					<Typography>{t(unread ? 'No unread notifications.' : 'No notifications yet.')}</Typography>
				</div>
			) : (
				items.map((item) => (
					<div
						key={item._id}
						className={`notification-item ${item.notificationStatus === NotificationStatus.WAIT ? 'unread' : ''}`}
					>
						<Stack direction="row" gap={1} alignItems="center">
							<Typography fontWeight={600}>
								{item.orderId ? t(item.notificationTitle) : item.notificationTitle}
							</Typography>
							{item.notificationStatus === NotificationStatus.WAIT && (
								<Chip label={t('New')} size="small" color="primary" />
							)}
						</Stack>
						{item.notificationDesc && (
							<Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
								{item.notificationDesc}
							</Typography>
						)}
						<Typography variant="caption" color="text.secondary">
							{new Date(item.createdAt).toLocaleString(intlLocale(i18n.language))}
						</Typography>
						<Stack direction="row" gap={1}>
							{destination(item) && (
								<Link
									href={destination(item)}
									onClick={() => {
										void markRead(item);
										onSelect?.();
									}}
								>
									{t('View details')}{' '}
								</Link>
							)}
							{item.notificationStatus === NotificationStatus.WAIT && (
								<Button size="small" disabled={!!pending} onClick={() => void markRead(item)}>
									{t('Mark read')}{' '}
								</Button>
							)}
						</Stack>
					</div>
				))
			)}
			{preview ? (
				<Link href="/mypage?category=notifications" onClick={onSelect}>
					{t('See all notifications')}{' '}
				</Link>
			) : (
				<Pagination
					page={page}
					count={Math.max(1, Math.ceil((data?.getNotifications?.metaCounter?.[0]?.total ?? 0) / limit))}
					onChange={(_, value) => setPage(value)}
				/>
			)}
		</Stack>
	);
}

export default function NotificationBell() {
	const { t } = useTranslation('common');
	const user = useReactiveVar(userVar);
	const socket = useReactiveVar(socketVar);
	const client = useApolloClient();
	const [anchor, setAnchor] = useState<HTMLElement | null>(null);
	const { data, refetch } = useQuery(GET_UNREAD_NOTIFICATIONS_COUNT, {
		variables: notificationVariables,
		skip: !user._id,
		fetchPolicy: 'cache-and-network',
		pollInterval: user._id ? 60000 : 0,
	});
	const count = data?.getUnreadNotificationsCount ?? 0;
	const previousCount = useRef<number | null>(null);
	const [ringing, setRinging] = useState(false);
	useEffect(() => {
		const changed = previousCount.current !== null && count > previousCount.current;
		previousCount.current = count;
		if (!changed) {
			setRinging(false);
			return;
		}
		setRinging(true);
		const timer = setTimeout(() => setRinging(false), 900);
		return () => clearTimeout(timer);
	}, [count]);
	useEffect(() => {
		if (!user._id) return;
		const refresh = () => {
			void client.refetchQueries({ include: [GET_UNREAD_NOTIFICATIONS_COUNT, GET_NOTIFICATIONS] }).catch(() => {});
		};
		const receive = (event: MessageEvent) => {
			try {
				if (JSON.parse(event.data)?.event === 'notification') refresh();
			} catch {}
		};
		socket?.addEventListener('message', receive);
		socket?.addEventListener('open', refresh);
		window.addEventListener('focus', refresh);
		return () => {
			socket?.removeEventListener('message', receive);
			socket?.removeEventListener('open', refresh);
			window.removeEventListener('focus', refresh);
		};
	}, [client, socket, user._id]);
	if (!user._id) return null;
	return (
		<>
			<IconButton
				className={`notif-bell-btn ${ringing ? 'ringing' : ''}`}
				aria-label={t('Notifications, {{count}} unread', { count })}
				aria-haspopup="menu"
				aria-expanded={!!anchor}
				onClick={(e) => {
					setAnchor(e.currentTarget);
					void refetch().catch(() => {});
				}}
			>
				<Badge badgeContent={count} max={99} color="primary">
					<NotificationsOutlinedIcon />
				</Badge>
			</IconButton>
			<Menu
				anchorEl={anchor}
				open={!!anchor}
				onClose={() => setAnchor(null)}
				anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
				transformOrigin={{ horizontal: 'right', vertical: 'top' }}
				PaperProps={{ sx: { width: 380, maxWidth: 'calc(100vw - 24px)', borderRadius: 3, mt: 1, maxHeight: '75vh' } }}
				MenuListProps={{ component: 'div', sx: { p: 0 } }}
			>
				<Notifications preview onSelect={() => setAnchor(null)} />
			</Menu>
		</>
	);
}
