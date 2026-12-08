import { NextRequest, NextResponse } from 'next/server';
import { communityEnabled, isCommunityPage } from './libs/community';

export function middleware(request: NextRequest) {
	const { pathname, searchParams } = request.nextUrl;
	if (communityEnabled || !isCommunityPage(pathname, searchParams.getAll('category'))) return NextResponse.next();

	const home = request.nextUrl.clone();
	// Self-hosted Next.js may use its bind address for the internal URL.
	const host = request.headers.get('host');
	if (host) {
		home.port = '';
		home.host = host;
	}
	home.pathname = '/';
	home.search = '';
	return NextResponse.redirect(home);
}

export const config = {
	matcher: ['/community/:path*', '/mypage', '/member'],
};
