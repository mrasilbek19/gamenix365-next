import decodeJWT from 'jwt-decode';
import { initializeApollo } from '../../apollo/client';
import { accessTokenVar, guestUser, sessionReadyVar, userVar } from '../../apollo/store';
import { CustomJwtPayload } from '../types/customJwtPayload';
import { LOGIN, LOGIN_WITH_GOOGLE, SIGN_UP } from '../../apollo/user/mutation';
import { cartVar, clearCart, restoreCart } from '../cart';

export const sessionEventKey = 'gamenix365.session';
let refreshRequest: Promise<string> | undefined;
let sessionRevision = 0;

export const getJwtToken = () => accessTokenVar();
export const getSessionRevision = () => sessionRevision;

export async function withSessionLock<T>(action: () => Promise<T>): Promise<T> {
	return typeof navigator !== 'undefined' && navigator.locks
		? await navigator.locks.request(sessionEventKey, action)
		: action();
}

function readSessionEvent(): string {
	try {
		return window.localStorage.getItem(sessionEventKey) ?? '';
	} catch {
		return '';
	}
}

function announceSession(event: 'login' | 'logout' | 'ended') {
	try {
		window.localStorage.setItem(sessionEventKey, `${event}:${Date.now()}`);
	} catch {}
}

async function clearSession(clearBasket: boolean) {
	const signedIn = Boolean(userVar()._id);
	sessionRevision++;
	accessTokenVar('');
	userVar(guestUser);
	if (signedIn && clearBasket) clearCart();
	else if (signedIn) cartVar([]);
	if (signedIn)
		await initializeApollo()
			.clearStore()
			.catch(() => undefined);
}

export function updateUserInfo(token: string): boolean {
	let claims: CustomJwtPayload;
	try {
		claims = decodeJWT<CustomJwtPayload>(token);
		if (!claims._id || !claims.sessionId || !claims.sessionExpiresAt || !claims.exp || claims.exp * 1000 <= Date.now())
			return false;
	} catch {
		return false;
	}
	if (claims._id !== userVar()._id) restoreCart(claims._id, !userVar()._id);
	userVar({
		_id: claims._id ?? '',
		memberType: claims.memberType ?? '',
		memberStatus: claims.memberStatus ?? '',
		memberAuthType: claims.memberAuthType,
		memberPhone: claims.memberPhone ?? '',
		memberNick: claims.memberNick ?? '',
		shopName: claims.shopName ?? '',
		memberFullName: claims.memberFullName ?? '',
		memberImage:
			claims.memberImage === null || claims.memberImage === undefined
				? '/img/profile/defaultUser.svg'
				: `${claims.memberImage}`,
		memberAddress: claims.memberAddress ?? '',
		memberDesc: claims.memberDesc ?? '',
		memberProducts: claims.memberProducts,
		memberRank: claims.memberRank,
		memberArticles: claims.memberArticles,
		memberPoints: claims.memberPoints,
		memberLikes: claims.memberLikes,
		memberViews: claims.memberViews,
		memberWarnings: claims.memberWarnings,
		memberBlocks: claims.memberBlocks,
	});
	accessTokenVar(token);
	sessionReadyVar(true);
	return true;
}

async function requestSession(operation: 'refreshAccessToken' | 'logout', token = '') {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 8000);
	try {
		const response = await fetch(process.env.REACT_APP_API_GRAPHQL_URL!, {
			method: 'POST',
			credentials: 'include',
			cache: 'no-store',
			headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
			body: JSON.stringify({ query: `mutation { ${operation} }` }),
			signal: controller.signal,
		});
		const body = await response.json();
		return {
			value: body.data?.[operation],
			denied: body.errors?.some((error: any) => error.extensions?.code === 'UNAUTHENTICATED'),
		};
	} finally {
		clearTimeout(timer);
	}
}

export function refreshAccessToken(failedToken = getJwtToken()): Promise<string> {
	const current = getJwtToken();
	if (current && current !== failedToken) return Promise.resolve(current);
	if (refreshRequest) return refreshRequest;

	const revision = sessionRevision;
	const sessionEvent = readSessionEvent();
	refreshRequest = withSessionLock(async () => {
		if (revision !== sessionRevision || readSessionEvent() !== sessionEvent || sessionEvent.startsWith('logout:'))
			return '';
		if (current && accessTokenExpiry(current).sessionEndsAt <= Date.now()) {
			await clearSession(true);
			announceSession('ended');
			return '';
		}
		const { value, denied } = await requestSession('refreshAccessToken');
		if (revision !== sessionRevision || readSessionEvent() !== sessionEvent) return '';
		if (typeof value === 'string' && updateUserInfo(value)) return value;
		if (denied && current) {
			await clearSession(true);
			announceSession('ended');
		}
		return '';
	})
		.catch(() => '')
		.finally(() => {
			refreshRequest = undefined;
		});
	return refreshRequest;
}

export function accessTokenExpiry(token: string) {
	const { exp, iat, sessionExpiresAt } = decodeJWT<CustomJwtPayload>(token);
	return {
		expiresAt: (exp ?? 0) * 1000,
		issuedAt: (iat ?? 0) * 1000,
		sessionEndsAt: (sessionExpiresAt ?? 0) * 1000,
		final: exp === sessionExpiresAt,
	};
}

export async function getValidAccessToken(): Promise<string> {
	const token = getJwtToken();
	return token && accessTokenExpiry(token).expiresAt <= Date.now() ? refreshAccessToken(token) : token;
}

export async function restoreSession() {
	if (getJwtToken()) return;
	const event = readSessionEvent();
	if (event.startsWith('logout:')) {
		await withSessionLock(async () => {
			if (readSessionEvent() === event && (await requestSession('logout')).value) announceSession('ended');
		}).catch(() => undefined);
	} else {
		await refreshAccessToken();
	}
	sessionReadyVar(true);
}

export async function syncSession(event: string | null) {
	if ((event ?? '') !== readSessionEvent()) return;
	sessionReadyVar(false);
	const pending = refreshRequest;
	await clearSession(false);
	await pending;
	if (event?.startsWith('login:')) await restoreSession();
	else sessionReadyVar(true);
}

export async function logOut() {
	await withSessionLock(async () => {
		const token = getJwtToken();
		announceSession('logout');
		await clearSession(true);
		const result = await requestSession('logout', token).catch(() => null);
		if (result?.value) announceSession('ended');
	});
}

export function adoptLogin(token: string) {
	if (!updateUserInfo(token)) throw new Error('Unable to start a session. Please try again.');
	sessionRevision++;
	announceSession('login');
}

const loginContext = { handleErrorsLocally: true, anonymousAuth: true };

export const logIn = (nick: string, password: string): Promise<void> =>
	withSessionLock(async () => {
		const { data } = await initializeApollo().mutate({
			mutation: LOGIN,
			context: loginContext,
			fetchPolicy: 'no-cache',
			variables: { input: { memberNick: nick.trim(), memberPassword: password } },
		});
		const token = data?.login?.accessToken;
		if (!token) throw new Error('Unable to log in. Please try again.');
		if (userVar()._id) await clearSession(true);
		adoptLogin(token);
	});

export const loginWithGoogle = (idToken: string, acceptPolicies = false): Promise<void> =>
	withSessionLock(async () => {
		const { data } = await initializeApollo().mutate({
			mutation: LOGIN_WITH_GOOGLE,
			context: loginContext,
			fetchPolicy: 'no-cache',
			variables: { input: { idToken, acceptPolicies } },
		});
		const token = data?.loginAndSignupWithGoogle?.accessToken;
		if (!token) throw new Error('Google sign-in failed. Please try again.');
		if (userVar()._id) await clearSession(true);
		adoptLogin(token);
	});

export const signUp = (
	nick: string,
	password: string,
	phone: string,
	type: string,
	shopName?: string,
	memberEmail?: string,
	acceptPolicies = false,
): Promise<void> =>
	withSessionLock(async () => {
		const { data } = await initializeApollo().mutate({
			mutation: SIGN_UP,
			context: loginContext,
			fetchPolicy: 'no-cache',
			variables: {
				input: {
					memberNick: nick.trim(),
					memberPassword: password,
					memberPhone: phone.trim(),
					memberType: type,
					acceptPolicies,
					...(type === 'SHOP' && shopName !== undefined ? { shopName: shopName.trim() } : {}),
					...(memberEmail?.trim() ? { memberEmail: memberEmail.trim().toLowerCase() } : {}),
				},
			},
		});
		const token = data?.signup?.accessToken;
		if (!token) throw new Error('Unable to register. Please try again.');
		if (userVar()._id) await clearSession(true);
		adoptLogin(token);
	});
