import { useEffect } from 'react';
import { useApolloClient, useReactiveVar } from '@apollo/client';
import { useRouter } from 'next/router';
import { getJwtToken, logOut } from '../auth';
import { socketVar, userVar } from '../../apollo/store';
import { GET_MEMBER } from '../../apollo/user/query';

export default function Session() {
	const client = useApolloClient();
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const token = getJwtToken();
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
		let disposed = false;
		let socket: WebSocket;
		let timer: ReturnType<typeof setTimeout>;
		const connect = () => {
			const socketUrl = process.env.REACT_APP_API_WS;
			if (!socketUrl) return;
			const url = new URL(socketUrl);
			if (window.location.protocol === 'https:' && url.protocol !== 'wss:') return;
			socket = new WebSocket(url);
			socket.addEventListener('open', () => {
				if (token) socket.send(JSON.stringify({ event: 'authenticate', data: token }));
			});
			socketVar(socket);
			socket.addEventListener('close', () => {
				if (!disposed) timer = setTimeout(connect, 5000);
			});
		};
		connect();
		return () => {
			disposed = true;
			clearTimeout(timer);
			socket?.close();
			socketVar(undefined);
		};
	}, [token]);
	return null;
}
