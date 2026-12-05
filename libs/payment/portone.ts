/** Both are public values — the console shows them to anyone with the page. */
export const PORTONE_STORE_ID = `${process.env.NEXT_PUBLIC_PORTONE_STORE_ID ?? ''}`;
export const PORTONE_CHANNEL_KEY = `${process.env.NEXT_PUBLIC_PORTONE_CHANNEL_KEY ?? ''}`;

export const portoneConfigured = Boolean(PORTONE_STORE_ID && PORTONE_CHANNEL_KEY);

export const asPhoneNumber = (value?: string) => {
	const digits = (value ?? '').replace(/[^\d]/g, '');
	return digits.length >= 9 && digits.length <= 15 ? digits : undefined;
};

export interface PaymentCheckout {
	paymentId: string;
	orderName: string;
	totalAmount: number;
	storeId: string;
	channelKey: string;
	checkoutToken: string;
}

export const requestKakaoPayment = async (
	checkout: PaymentCheckout,
	redirectUrl: string,
	customer?: { fullName?: string; phoneNumber?: string },
) => {
	if (!portoneConfigured || checkout.storeId !== PORTONE_STORE_ID || checkout.channelKey !== PORTONE_CHANNEL_KEY) {
		throw new Error('Payment is temporarily unavailable.');
	}

	const PortOne = await import('@portone/browser-sdk/v2');
	return PortOne.requestPayment({
		storeId: PORTONE_STORE_ID,
		channelKey: PORTONE_CHANNEL_KEY,
		paymentId: checkout.paymentId,
		orderName: checkout.orderName,
		totalAmount: checkout.totalAmount,
		currency: 'KRW',
		payMethod: 'EASY_PAY',
		customer,
		customData: { checkoutToken: checkout.checkoutToken },
		redirectUrl,
	});
};
