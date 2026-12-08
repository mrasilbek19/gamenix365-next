import { gql } from '@apollo/client';

export const GET_ORDER_CENTER = gql`
	query GetOrderCenter($input: ManagedOrdersInquiry!, $manage: Boolean!) {
		getOrderCenter(input: $input, manage: $manage) {
			total
			list {
				_id
				orderNumber
				orderStatus
				lifecycleStatus
				paymentStatus
				fulfillmentStatus
				orderDeliveryType
				estimatedDeliveryAt
				deliveredAt
				createdAt
				currency
				orderTotal
				shopId
				shopName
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
		}
	}
`;

export const GET_MANAGED_ORDER_CENTER = gql`
	query GetManagedOrderCenter($input: ManagedOrdersInquiry!) {
		getOrderCenter(input: $input, manage: true) {
			total
			list {
				_id
				orderNumber
				orderStatus
				lifecycleStatus
				paymentStatus
				fulfillmentStatus
				createdAt
				orderTotal
				currency
				customerName
				shopName
			}
		}
	}
`;

export const GET_ORDER_DETAILS = gql`
	query GetOrderDetails($orderId: String!, $manage: Boolean!) {
		getOrderDetails(orderId: $orderId, manage: $manage) {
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
