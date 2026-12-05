export enum OrderStatus {
	PLACED = 'PLACED',
	CONFIRMED = 'CONFIRMED',
	COMPLETED = 'COMPLETED',
	CANCELLED = 'CANCELLED',
	PAUSE = 'PAUSE',
	PROCESS = 'PROCESS',
	FINISHED = 'FINISHED',
}
export enum OrderDeliveryType {
	PICKUP = 'PICKUP',
	DELIVERY = 'DELIVERY',
}

export enum FulfillmentStatus {
	UNFULFILLED = 'UNFULFILLED',
	PREPARING = 'PREPARING',
	PACKED = 'PACKED',
	SHIPPED = 'SHIPPED',
	OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
	DELIVERED = 'DELIVERED',
	READY_FOR_PICKUP = 'READY_FOR_PICKUP',
	PICKED_UP = 'PICKED_UP',
	DELIVERY_FAILED = 'DELIVERY_FAILED',
	CANCELLED = 'CANCELLED',
}

export type OrderPaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export const fulfillmentLabels: Record<FulfillmentStatus, string> = {
	UNFULFILLED: 'Unfulfilled',
	PREPARING: 'Preparing order',
	PACKED: 'Order packed',
	SHIPPED: 'Shipped',
	OUT_FOR_DELIVERY: 'Out for delivery',
	DELIVERED: 'Delivered',
	READY_FOR_PICKUP: 'Ready for pickup',
	PICKED_UP: 'Picked up',
	DELIVERY_FAILED: 'Delivery failed',
	CANCELLED: 'Order cancelled',
};

export const orderLabels: Record<OrderStatus, string> = {
	PLACED: 'Order placed',
	CONFIRMED: 'Order confirmed',
	COMPLETED: 'Completed',
	CANCELLED: 'Order cancelled',
	PAUSE: 'Awaiting Confirmation',
	PROCESS: 'In Progress',
	FINISHED: 'Completed',
};

export const paymentLabels: Record<OrderPaymentStatus, string> = {
	UNPAID: 'Awaiting Payment',
	PENDING: 'Payment pending',
	PAID: 'Payment received',
	FAILED: 'Payment failed',
	REFUNDED: 'Refund completed',
};

export const orderEventLabels: Record<string, string> = {
	...fulfillmentLabels,
	PLACED: 'Order placed',
	PAYMENT_RECEIVED: 'Payment received',
	CONFIRMED: 'Order confirmed',
	COMPLETED: 'Completed',
	REFUND_COMPLETED: 'Refund completed',
};
