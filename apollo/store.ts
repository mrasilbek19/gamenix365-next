import { makeVar } from '@apollo/client';

import { CustomJwtPayload } from '../libs/types/customJwtPayload';
export const themeVar = makeVar<'light' | 'dark'>('light');

export function toggleTheme() {
	const mode = themeVar() === 'light' ? 'dark' : 'light';
	themeVar(mode);
	document.documentElement.dataset.theme = mode;
	try {
		localStorage.setItem('gamenix365.theme', mode);
	} catch {}
}

export const guestUser: CustomJwtPayload = {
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
};

export const userVar = makeVar(guestUser);
export const accessTokenVar = makeVar('');
export const sessionReadyVar = makeVar(false);

// @ts-ignore
export const socketVar = makeVar<WebSocket | undefined>(undefined);
