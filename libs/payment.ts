import { GET_PAYMENT_STATUS } from '../apollo/user/query';

export interface PaymentStatusResult {
	_id: string;
	orderId: string;
	status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | 'EXPIRED' | 'UNKNOWN';
	verifiedSuccess: boolean;
	environment: string;
	currency: string;
	amountMinor: number;
	reconciliationStatus: string;
}

export interface CheckoutDraft {
	orderId: string;
	idempotencyKey: string;
	buyerCountry: string;
	paymentId?: string;
}

export const paymentIdValid = (value: unknown): value is string =>
	typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);
const storageKey = (memberId: string) => `gamenix:sandbox-checkout:${memberId}`;

// Resume identifiers are navigation data only. They never establish payment success.
export function readCheckoutDraft(memberId: string): CheckoutDraft | null {
	try {
		const draft = JSON.parse(window.sessionStorage.getItem(storageKey(memberId)) ?? 'null');
		return draft &&
			paymentIdValid(draft.orderId) &&
			/^[A-Za-z0-9_-]{16,100}$/.test(draft.idempotencyKey) &&
			/^[A-Z]{2}$/.test(draft.buyerCountry) &&
			(!draft.paymentId || paymentIdValid(draft.paymentId))
			? draft
			: null;
	} catch {
		return null;
	}
}

export function saveCheckoutDraft(memberId: string, draft: CheckoutDraft | null): void {
	try {
		if (draft) window.sessionStorage.setItem(storageKey(memberId), JSON.stringify(draft));
		else window.sessionStorage.removeItem(storageKey(memberId));
	} catch {
		/* The current page can still resume; My Orders retains the created order. */
	}
}

export function checkoutKey(): string {
	return Array.from(window.crypto.getRandomValues(new Uint8Array(16)), (byte) =>
		byte.toString(16).padStart(2, '0'),
	).join('');
}

export function trustedCheckoutUrl(value: unknown): value is string {
	try {
		if (typeof value !== 'string') return false;
		const url = new URL(value);
		return (
			url.protocol === 'https:' && url.hostname === 'checkout.portone.io' && !url.port && !url.username && !url.password
		);
	} catch {
		return false;
	}
}

export function paymentView(payment: PaymentStatusResult | null): 'pending' | 'succeeded' | 'failed' | 'unknown' {
	if (!payment || payment.environment !== 'SANDBOX' || payment.currency !== 'USD') return 'unknown';
	if (payment.status === 'SUCCEEDED') return payment.verifiedSuccess === true ? 'succeeded' : 'unknown';
	if (['FAILED', 'CANCELLED', 'EXPIRED'].includes(payment.status)) return 'failed';
	return payment.status === 'PENDING' ? 'pending' : 'unknown';
}

/** No cache, no overlapping requests, bounded polling, and an ownership check before every delivery. */
export function startPaymentPolling(
	client: { query: (options: any) => Promise<any> },
	memberId: string,
	paymentId: string,
	currentMember: () => string,
	deliver: (payment: PaymentStatusResult | null, stopped: boolean) => void,
) {
	let stopped = false;
	let attempts = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const stop = () => {
		stopped = true;
		if (timer) clearTimeout(timer);
	};
	const tick = async () => {
		if (stopped || currentMember() !== memberId) return stop();
		attempts++;
		let payment: PaymentStatusResult | null = null;
		try {
			const response = await client.query({
				query: GET_PAYMENT_STATUS,
				variables: { paymentId },
				fetchPolicy: 'no-cache',
				context: { queryDeduplication: false },
			});
			if (response.data?.getPaymentStatus?._id === paymentId) payment = response.data.getPaymentStatus;
		} catch {
			/* A network failure is uncertainty, never evidence of a declined/cancelled payment. */
		}
		if (stopped || currentMember() !== memberId) return stop();
		const done = ['succeeded', 'failed'].includes(paymentView(payment)) || attempts >= 40;
		deliver(payment, done);
		if (done) return stop();
		timer = setTimeout(tick, 3000);
	};
	if (paymentIdValid(paymentId)) void tick();
	else deliver(null, true);
	return stop;
}
