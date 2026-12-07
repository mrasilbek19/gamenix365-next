import decodeJWT from 'jwt-decode';
import { initializeApollo } from '../../apollo/client';
import { userVar } from '../../apollo/store';
import { CustomJwtPayload } from '../types/customJwtPayload';
import { LOGIN, LOGIN_WITH_GOOGLE, REVOKE_SESSIONS, SIGN_UP } from '../../apollo/user/mutation';
import { clearCart, restoreCart } from '../cart';

export function getJwtToken(): any {
	if (typeof window !== 'undefined') {
		try {
			return localStorage.getItem('accessToken') ?? '';
		} catch {
			return '';
		}
	}
}

export function setJwtToken(token: string) {
	localStorage.setItem('accessToken', token);
}

export const logIn = async (nick: string, password: string): Promise<void> => {
	const { data } = await initializeApollo().mutate({
		mutation: LOGIN,
		context: { handleErrorsLocally: true },
		variables: { input: { memberNick: nick.trim(), memberPassword: password } },
	});
	const jwtToken = data?.login?.accessToken;
	if (!jwtToken) throw new Error('Unable to log in. Please try again.');
	updateStorage({ jwtToken });
	updateUserInfo(jwtToken);
};

export const loginWithGoogle = async (idToken: string): Promise<void> => {
	const { data } = await initializeApollo().mutate({
		mutation: LOGIN_WITH_GOOGLE,
		context: { handleErrorsLocally: true },
		variables: { input: { idToken } },
	});
	const jwtToken = data?.loginAndSignupWithGoogle?.accessToken;
	if (!jwtToken) throw new Error('Google sign-in failed. Please try again.');
	updateStorage({ jwtToken });
	updateUserInfo(jwtToken);
};

export const signUp = async (
	nick: string,
	password: string,
	phone: string,
	type: string,
	shopName?: string,
	memberEmail?: string,
): Promise<void> => {
	const { data } = await initializeApollo().mutate({
		mutation: SIGN_UP,
		context: { handleErrorsLocally: true },
		variables: {
			input: {
				memberNick: nick.trim(),
				memberPassword: password,
				memberPhone: phone.trim(),
				memberType: type,
				...(type === 'SHOP' && shopName !== undefined ? { shopName: shopName.trim() } : {}),
				...(memberEmail?.trim() ? { memberEmail: memberEmail.trim().toLowerCase() } : {}),
			},
		},
	});
	const jwtToken = data?.signup?.accessToken;
	if (!jwtToken) throw new Error('Unable to register. Please try again.');
	updateStorage({ jwtToken });
	updateUserInfo(jwtToken);
};

export const updateStorage = ({ jwtToken }: { jwtToken: any }) => {
	setJwtToken(jwtToken);
	window.localStorage.setItem('login', Date.now().toString());
};

export const updateUserInfo = (jwtToken: any) => {
	if (!jwtToken) return false;

	let claims: CustomJwtPayload;
	try {
		claims = decodeJWT<CustomJwtPayload>(jwtToken);
		if (!claims._id || (claims.exp && claims.exp * 1000 <= Date.now())) throw new Error('Session expired');
	} catch {
		deleteStorage();
		deleteUserInfo();
		return false;
	}
	if (claims._id !== userVar()._id) {
		if (userVar()._id) clearCart();
		restoreCart(claims._id ?? '', !userVar()._id);
	}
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
};

export const logOut = async () => {
	const token = getJwtToken();
	if (token) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 3000);
		try {
			await initializeApollo().mutate({
				mutation: REVOKE_SESSIONS,
				context: { handleErrorsLocally: true, fetchOptions: { signal: controller.signal } },
			});
		} catch {
			// Clear this device even when an expired session or an offline API cannot revoke it.
		} finally {
			clearTimeout(timer);
		}
		if (token !== getJwtToken()) return;
	}
	if (userVar()._id) clearCart();
	deleteStorage();
	deleteUserInfo();
	window.location.reload();
};

const deleteStorage = () => {
	localStorage.removeItem('accessToken');
	window.localStorage.setItem('logout', Date.now().toString());
};

const deleteUserInfo = () => {
	userVar({
		_id: '',
		memberType: '',
		memberStatus: '',
		memberAuthType: '',
		memberPhone: '',
		memberNick: '',
		shopName: '',
		memberFullName: '',
		memberImage: '',
		memberAddress: '',
		memberDesc: '',
		memberProducts: 0,
		memberRank: 0,
		memberArticles: 0,
		memberPoints: 0,
		memberLikes: 0,
		memberViews: 0,
		memberWarnings: 0,
		memberBlocks: 0,
	});
};
