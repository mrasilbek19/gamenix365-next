export const communityEnabled = process.env.NEXT_PUBLIC_COMMUNITY_ENABLED === 'true';

export function isCommunityPage(pathname: string, categories: readonly string[]): boolean {
	return (
		pathname === '/community' ||
		pathname.startsWith('/community/') ||
		(pathname === '/mypage' &&
			categories.some((category) => category === 'myArticles' || category === 'writeArticle')) ||
		(pathname === '/member' && categories.includes('articles'))
	);
}
