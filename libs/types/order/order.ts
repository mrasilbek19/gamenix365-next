import { OrderDeliveryType, OrderStatus } from '../../enums/order.enum';
export interface OrderInput {
	orderDeliveryType: OrderDeliveryType;
	orderAddress?: string;
	orderItems: { productId: string; itemQuantity: number }[];
}
export interface Order {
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
	orderItems?: { _id: string; productId: string; itemQuantity: number; itemPrice: number; currency?: string }[];
	productData?: { _id: string; productName: string; productImages: string[] }[];
}
