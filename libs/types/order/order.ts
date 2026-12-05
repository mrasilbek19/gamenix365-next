import { FulfillmentStatus, OrderDeliveryType, OrderPaymentStatus, OrderStatus } from '../../enums/order.enum';
export interface OrderInput {
	orderDeliveryType: OrderDeliveryType;
	orderAddress?: string;
	orderItems: { productId: string; itemQuantity: number }[];
}
export interface Order {
	orderNumber?: string;
	lifecycleStatus?: OrderStatus;
	paymentStatus?: OrderPaymentStatus;
	fulfillmentStatus?: FulfillmentStatus;
	history?: { type: string; at: string; actorId?: string; actorRole?: string }[];
	shopName?: string;
	shopPhone?: string;
	customerName?: string;
	recipientName?: string;
	recipientPhone?: string;
	deliveryInstructions?: string;
	carrierName?: string;
	trackingNumber?: string;
	trackingUrl?: string;
	estimatedDeliveryAt?: string;
	paidAt?: string;
	shippedAt?: string;
	deliveredAt?: string;
	cancelledAt?: string;
	completedAt?: string;
	paymentReference?: string;
	paymentMethod?: string;
	refundPending?: boolean;
	canCancel?: boolean;
	canPay?: boolean;
	canConfirmReceipt?: boolean;
	fulfillmentActions?: FulfillmentStatus[];
	currency?: string;
	orderSubtotal?: number;
	_id: string;
	orderTotal: number;
	orderDelivery: number;
	orderDeliveryType: OrderDeliveryType;
	orderAddress?: string;
	orderStatus: OrderStatus;
	canConfirmOrder?: boolean | null;
	memberId: string;
	shopId: string;
	createdAt: string;
	orderItems?: {
		_id: string;
		productId: string;
		itemQuantity: number;
		itemPrice: number;
		currency?: string;
		itemName?: string;
		itemImage?: string;
	}[];
	productData?: { _id: string; productName: string; productImages: string[]; productStatus: string }[];
}
