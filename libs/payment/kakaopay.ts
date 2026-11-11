import { Order } from '../types/order/order';
import { ParsedUrlQuery } from 'querystring';

export interface KakaoPayCheckoutSession {
    orderId: string;
    paymentId: string;
    nextRedirectPcUrl: string;
    nextRedirectMobileUrl: string;
}

export interface DirectKakaoPayReturn {
    orderId: string;
    state: string;
    pgToken?: string;
    outcome: 'approve' | 'cancel' | 'fail';
}

export function readDirectKakaoPayReturn(query: ParsedUrlQuery, orderId: string): DirectKakaoPayReturn | null {
    if (query.orderId !== orderId || typeof query.kakaoReturn !== 'string' || !['approve', 'cancel', 'fail'].includes(query.kakaoReturn)) return null;
    if (typeof query.kakaoState !== 'string' || !query.kakaoState || query.kakaoState.length > 512) return null;
    if (query.kakaoReturn === 'approve' && (typeof query.pg_token !== 'string' || !query.pg_token.trim() || query.pg_token.length > 2048)) return null;
    return { orderId, state: query.kakaoState, outcome: query.kakaoReturn as DirectKakaoPayReturn['outcome'],
        ...(query.kakaoReturn === 'approve' ? { pgToken: query.pg_token as string } : {}) };
}

export function directKakaoPayRedirect(session: KakaoPayCheckoutSession, userAgent: string) {
    const hosts = ['mockup-pg-web.kakao.com', 'online-pay.kakao.com', 'online-pay.kakaopay.com', 'online-payment.kakaopay.com'];
    const urls = [session.nextRedirectPcUrl, session.nextRedirectMobileUrl].map(value => {
        const url = new URL(value);
        if (url.protocol !== 'https:' || url.username || url.password || url.port || !hosts.includes(url.hostname))
            throw new Error('Payment details could not be verified. Please check your saved order.');
        return url.toString();
    });
    if (!session.orderId || !session.paymentId) throw new Error('Payment details could not be verified. Please check your saved order.');
    return /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent) ? urls[1] : urls[0];
}

export interface KakaoPayPaymentStatus {
    orderId: string;
    provider: 'PORTONE' | 'DIRECT';
    paymentId?: string | null;
    status: 'NOT_STARTED' | 'READY' | 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';
    verifiedSuccess: boolean;
    paidAt?: string | null;
    paymentMethod?: string | null;
    cancellationPending: boolean;
    preparationRetryable: boolean;
    preparationError?: string | null;
    order: Order;
}

export function isVerifiedKakaoPayPayment(status?: KakaoPayPaymentStatus | null) {
    return status?.status === 'PAID' && status.verifiedSuccess === true && Boolean(status.paidAt && Number.isFinite(Date.parse(status.paidAt)));
}

export function isRetryableKakaoPayPreparation(status?: KakaoPayPaymentStatus | null) {
    return status?.provider === 'DIRECT' && status.preparationRetryable === true && ['PENDING', 'FAILED'].includes(status.status)
        && !status.verifiedSuccess && !status.cancellationPending;
}

export function isSettledKakaoPayPayment(status: KakaoPayPaymentStatus) {
    return !status.cancellationPending && (isVerifiedKakaoPayPayment(status) || status.status === 'FAILED' || status.status === 'CANCELLED');
}

export function paymentReturnUrl(orderId: string, origin: string, locale?: string, defaultLocale?: string, basePath = '') {
    const prefix = locale && locale !== defaultLocale ? `/${encodeURIComponent(locale)}` : '';
    const url = new URL(`${basePath}${prefix}/orders/process`, origin);
    url.searchParams.set('orderId', orderId);
    return url.toString();
}

export function cleanPaymentReturnUrl(value: string, origin: string) {
    const url = new URL(value, origin);
    for (const key of ['paymentId', 'code', 'message', 'txId', 'kakaoState', 'kakaoReturn', 'pg_token']) url.searchParams.delete(key);
    return /^https?:\/\//i.test(value) ? url.toString() : `${url.pathname}${url.search}${url.hash}`;
}

function waitForVerification(ms: number, signal: AbortSignal) {
    return new Promise<boolean>(resolve => {
        if (signal.aborted) { resolve(false); return; }
        const finish = (active: boolean) => { clearTimeout(timer); signal.removeEventListener('abort', abort); resolve(active); };
        const abort = () => finish(false);
        const timer = setTimeout(() => finish(true), ms);
        signal.addEventListener('abort', abort, { once: true });
    });
}

export function requestKakaoPay<T>(request: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal, timeoutMs = 20000): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const controller = new AbortController();
        let settled = false;
        const finish = (error?: Error, value?: T) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            if (error) { controller.abort(); reject(error); } else resolve(value as T);
        };
        const abort = () => finish(new Error('Payment status check was interrupted. Please check the saved order again.'));
        const timer = setTimeout(() => finish(new Error('Payment request timed out. Your order is saved. Check payment status before retrying.')), timeoutMs);
        if (signal?.aborted) { abort(); return; }
        signal?.addEventListener('abort', abort, { once: true });
        Promise.resolve().then(() => {
            if (!settled) return request(controller.signal);
        }).then(value => { if (!settled) finish(undefined, value); }, error => finish(error));
    });
}

export async function pollKakaoPayVerification({ verify, onStatus, isCurrent, signal, maxChecks = 10, intervalMs = 3000, maxDurationMs = 45000 }: {
    verify: (signal: AbortSignal) => Promise<KakaoPayPaymentStatus>;
    onStatus: (status: KakaoPayPaymentStatus) => void;
    isCurrent: () => boolean;
    signal: AbortSignal;
    maxChecks?: number;
    intervalMs?: number;
    maxDurationMs?: number;
}) {
    const deadline = Date.now() + maxDurationMs;
    for (let check = 0; check < maxChecks; check++) {
        if (signal.aborted || !isCurrent()) return 'cancelled';
        const remaining = deadline - Date.now();
        if (remaining <= 0) return 'pending';
        let status: KakaoPayPaymentStatus;
        try { status = await requestKakaoPay(verify, signal, Math.min(20000, remaining)); }
        catch (error) { if (signal.aborted || !isCurrent()) return 'cancelled'; throw error; }
        if (signal.aborted || !isCurrent()) return 'cancelled';
        onStatus(status);
        if (status.status === 'READY' || isRetryableKakaoPayPreparation(status)) return 'ready';
        if (isSettledKakaoPayPayment(status) || status.status === 'NOT_STARTED') return 'settled';
        if (Date.now() >= deadline) return 'pending';
        if (check + 1 < maxChecks && !(await waitForVerification(Math.min(intervalMs, deadline - Date.now()), signal))) return 'cancelled';
    }
    return 'pending';
}
