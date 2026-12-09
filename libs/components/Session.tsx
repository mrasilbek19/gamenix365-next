import { useEffect } from 'react';
import { useApolloClient, useReactiveVar } from '@apollo/client';
import { useRouter } from 'next/router';
import { accessTokenExpiry, logOut, refreshAccessToken, restoreSession, sessionEventKey, syncSession } from '../auth';
import { accessTokenVar, sessionReadyVar, socketVar, userVar } from '../../apollo/store';
import { GET_MEMBER } from '../../apollo/user/query';
import { communityEnabled } from '../community';

export default function Session() {
	const client = useApolloClient();
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const token = useReactiveVar(accessTokenVar);
	const ready = useReactiveVar(sessionReadyVar);

	useEffect(() => {
		try {
			for (const key of ['accessToken', 'login', 'logout']) localStorage.removeItem(key);
		} catch {}
		void restoreSession();
		const storage = (event: StorageEvent) => {
			if (event.key === sessionEventKey || event.key === null) void syncSession(event.newValue);
		};
		const online = () => void restoreSession();
		window.addEventListener('storage', storage);
		window.addEventListener('online', online);
		return () => {
			window.removeEventListener('storage', storage);
			window.removeEventListener('online', online);
		};
	}, []);

	useEffect(() => {
		const path = router.pathname;
		const requiresLogin =
			path === '/mypage' ||
			path.startsWith('/orders') ||
			path.startsWith('/_admin') ||
			path === '/events/manage' ||
			path === '/events/registrations';
		if (ready && router.isReady && requiresLogin && !user._id) {
			void router.replace({ pathname: '/account/join', query: { referrer: router.asPath } });
		}
	}, [router, ready, user._id]);

	useEffect(() => {
		if (!token) return;
		const { issuedAt, expiresAt, final } = accessTokenExpiry(token);
		const skew = final ? -50 : Math.min(30000, Math.floor((expiresAt - issuedAt) / 10));
		let timer: ReturnType<typeof setTimeout>;
		let cancelled = false;
		const refresh = async () => {
			if (cancelled) return;
			await refreshAccessToken(token);
			if (!cancelled && accessTokenVar() === token) {
				clearTimeout(timer);
				timer = setTimeout(refresh, 5000);
			}
		};
		timer = setTimeout(refresh, Math.max(0, expiresAt - Date.now() - skew));
		const focus = () => {
			if (Date.now() >= expiresAt - skew) {
				clearTimeout(timer);
				void refresh();
			}
		};
		window.addEventListener('focus', focus);
		return () => {
			cancelled = true;
			clearTimeout(timer);
			window.removeEventListener('focus', focus);
		};
	}, [token]);

	useEffect(() => {
		if (!user._id) return;
		let cancelled = false;
		const refresh = async () => {
			try {
				const { data } = await client.query({
					query: GET_MEMBER,
					variables: { input: user._id },
					fetchPolicy: 'network-only',
				});
				if (cancelled || userVar()._id !== user._id || !data?.getMember) return;
				if (['BLOCK', 'DELETE'].includes(data.getMember.memberStatus)) {
					logOut();
					return;
				}
				// Keep owner-only email and token fields out of public reactive member data.
				const next = { ...userVar() };
				Object.keys(next).forEach((key) => {
					if (data.getMember[key] !== undefined) (next as any)[key] = data.getMember[key];
				});
				userVar(next);
			} catch {
				/* Keep the signed session available for a later connectivity retry. */
			}
		};
		void refresh();
		window.addEventListener('focus', refresh);
		return () => {
			cancelled = true;
			window.removeEventListener('focus', refresh);
		};
	}, [client, user._id, router.asPath]);
	useEffect(() => {
		if (!ready || (!token && !communityEnabled)) return;
		let disposed = false;
		let socket: WebSocket;
		let timer: ReturnType<typeof setTimeout>;
		const connect = () => {
			const socketUrl = process.env.REACT_APP_API_WS;
			if (!socketUrl) return;
			try {
				const url = new URL(socketUrl);
				if (window.location.protocol === 'https:' && url.protocol !== 'wss:') return;
				socket = new WebSocket(url);
			} catch {
				return;
			}
			socket.addEventListener('open', () => {
				if (token) socket.send(JSON.stringify({ event: 'authenticate', data: token }));
			});
			socketVar(socket);
			socket.addEventListener('close', (event) => {
				if (disposed) return;
				if (token && event.code === 1008) void refreshAccessToken(token);
				timer = setTimeout(connect, 5000);
			});
		};
		connect();
		return () => {
			disposed = true;
			clearTimeout(timer);
			socket?.close();
			socketVar(undefined);
		};
	}, [token, ready]);
	return null;
}
