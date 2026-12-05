import { gql } from '@apollo/client';

const ORDER_CENTER_FIELDS = gql`
	fragment OrderCenterFields on Order {
		_id
		orderNumber
		orderStatus
		lifecycleStatus
		paymentStatus
		fulfillmentStatus
		createdAt
		currency
		orderTotal
		orderSubtotal
		orderDelivery
		orderDeliveryType
		memberId
		shopId
		shopName
		shopPhone
		customerName
		canCancel
		canPay
		canConfirmOrder
		canConfirmReceipt
		refundPending
		orderItems {
			_id
			productId
			itemName
			itemImage
			itemQuantity
			itemPrice
			currency
		}
		productData {
			_id
			productName
			productImages
			productStatus
		}
	}
`;

export const GET_ORDER_CENTER = gql`
	query GetOrderCenter($input: ManagedOrdersInquiry!, $manage: Boolean!) {
		getOrderCenter(input: $input, manage: $manage) {
			total
			list {
				...OrderCenterFields
			}
		}
	}
	${ORDER_CENTER_FIELDS}
`;

export const GET_ORDER_DETAILS = gql`
	query GetOrderDetails($orderId: String!, $manage: Boolean!) {
		getOrderDetails(orderId: $orderId, manage: $manage) {
			...OrderCenterFields
			recipientName
			recipientPhone
			orderAddress
			deliveryInstructions
			carrierName
			trackingNumber
			trackingUrl
			estimatedDeliveryAt
			paidAt
			shippedAt
			deliveredAt
			cancelledAt
			completedAt
			paymentReference
			paymentMethod
			fulfillmentActions
			history {
				type
				at
				actorId
				actorRole
			}
		}
	}
	${ORDER_CENTER_FIELDS}
`;

export const UPDATE_FULFILLMENT = gql`
	mutation UpdateFulfillment($input: FulfillmentUpdate!) {
		updateFulfillment(input: $input) {
			_id
		}
	}
`;

export const CANCEL_ORDER = gql`
	mutation CancelOrder($orderId: String!, $manage: Boolean!) {
		cancelOrder(orderId: $orderId, manage: $manage) {
			_id
		}
	}
`;

export const CONFIRM_RECEIPT = gql`
	mutation ConfirmReceipt($orderId: String!) {
		confirmReceipt(orderId: $orderId) {
			_id
		}
	}
`;
