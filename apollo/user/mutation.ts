import { gql } from '@apollo/client';

export const PREPARE_KAKAOPAY_CHECKOUT = gql`
	mutation PrepareKakaoPayCheckout($orderId: String!) {
		prepareKakaoPayCheckout(orderId: $orderId) {
			orderId paymentId nextRedirectPcUrl nextRedirectMobileUrl
		}
	}
`;

export const APPROVE_KAKAOPAY_PAYMENT = gql`
	mutation ApproveKakaoPayPayment($orderId: String!, $state: String!, $pgToken: String!) {
		approveKakaoPayPayment(orderId: $orderId, state: $state, pgToken: $pgToken) {
			orderId provider paymentId status verifiedSuccess paidAt paymentMethod cancellationPending preparationRetryable preparationError
			order {
				_id memberId shopId orderStatus orderTotal orderSubtotal currency
				orderDelivery orderDeliveryType orderAddress createdAt
			}
		}
	}
`;

export const VERIFY_KAKAOPAY_PAYMENT = gql`
	mutation VerifyKakaoPayPayment($orderId: String!) {
		verifyKakaoPayPayment(orderId: $orderId) {
			orderId provider paymentId status verifiedSuccess paidAt paymentMethod cancellationPending preparationRetryable preparationError
			order {
				_id memberId shopId orderStatus orderTotal orderSubtotal currency
				orderDelivery orderDeliveryType orderAddress createdAt
			}
		}
	}
`;

export const CANCEL_KAKAOPAY_PAYMENT = gql`
	mutation CancelKakaoPayPayment($orderId: String!) {
		cancelKakaoPayPayment(orderId: $orderId) {
			orderId provider paymentId status verifiedSuccess paidAt paymentMethod cancellationPending preparationRetryable preparationError
			order {
				_id memberId shopId orderStatus orderTotal orderSubtotal currency
				orderDelivery orderDeliveryType orderAddress createdAt
			}
		}
	}
`;

/**************************
 *         MEMBER         *
 *************************/

export const SIGN_UP = gql`
	mutation Signup($input: MemberInput!) {
		signup(input: $input) {
			_id
			memberType
			memberStatus
			memberAuthType
			memberPhone
			memberNick
			shopName
			memberFullName
			memberImage
			memberAddress
			memberDesc
			memberWarnings
			memberBlocks
			memberProducts
			memberRank
			memberArticles
			memberPoints
			memberLikes
			memberViews
			deletedAt
			createdAt
			updatedAt
			accessToken
		}
	}
`;

export const LOGIN = gql`
	mutation Login($input: LoginInput!) {
		login(input: $input) {
			_id
			memberType
			memberStatus
			memberAuthType
			memberPhone
			memberNick
			shopName
			memberFullName
			memberImage
			memberAddress
			memberDesc
			memberWarnings
			memberBlocks
			memberProducts
			memberRank
			memberPoints
			memberLikes
			memberViews
			deletedAt
			createdAt
			updatedAt
			accessToken
		}
	}
`;

export const LOGIN_WITH_GOOGLE = gql`
	mutation LoginAndSignupWithGoogle($input: GoogleLoginInput!) {
		loginAndSignupWithGoogle(input: $input) {
			_id
			memberType
			memberStatus
			memberAuthType
			memberPhone
			memberNick
			memberImage
			accessToken
		}
	}
`;

export const UPDATE_MEMBER = gql`
	mutation UpdateMember($input: MemberUpdate!) {
		updateMember(input: $input) {
			_id
			memberType
			memberStatus
			memberAuthType
			memberPhone
			memberNick
			shopName
			memberFullName
			memberImage
			memberAddress
			memberDesc
			memberProducts
			memberRank
			memberArticles
			memberPoints
			memberLikes
			memberViews
			memberWarnings
			memberBlocks
			deletedAt
			createdAt
			updatedAt
			accessToken
		}
	}
`;

export const LIKE_TARGET_MEMBER = gql`
	mutation LikeTargetMember($input: String!) {
		likeTargetMember(memberId: $input) {
			_id
			memberType
			memberStatus
			memberAuthType
			memberPhone
			memberNick
			shopName
			memberFullName
			memberImage
			memberAddress
			memberDesc
			memberWarnings
			memberBlocks
			memberProducts
			memberRank
			memberPoints
			memberLikes
			memberViews
			deletedAt
			createdAt
			updatedAt
			accessToken
		}
	}
`;

/**************************
 *        PRODUCT        *
 *************************/

export const CREATE_PRODUCT = gql`
	mutation CreateProduct($input: ProductInput!) {
		createProduct(input: $input) {
			_id
			productType
			productStatus
			productName
			productPrice
			currency
			productLeftCount
			productViews
			productLikes
			productComments
			productRank
			productImages
			productDesc
			memberId
			soldAt
			deletedAt
			createdAt
			updatedAt
		}
	}
`;

export const UPDATE_PRODUCT = gql`
	mutation UpdateProduct($input: ProductUpdate!) {
		updateProduct(input: $input) {
			_id
			productType
			productStatus
			productName
			productPrice
			currency
			productLeftCount
			productViews
			productLikes
			productComments
			productRank
			productImages
			productDesc
			memberId
			soldAt
			deletedAt
			createdAt
			updatedAt
		}
	}
`;

export const LIKE_TARGET_PRODUCT = gql`
	mutation LikeTargetProduct($input: String!) {
		likeTargetProduct(productId: $input) {
			_id
			productType
			productStatus
			productName
			productPrice
			currency
			productLeftCount
			productViews
			productLikes
			productComments
			productRank
			productImages
			productDesc
			memberId
			soldAt
			deletedAt
			createdAt
			updatedAt
		}
	}
`;

/**************************
 *      BOARD-ARTICLE     *
 *************************/

export const CREATE_BOARD_ARTICLE = gql`
	mutation CreateBoardArticle($input: BoardArticleInput!) {
		createBoardArticle(input: $input) {
			_id
			articleCategory
			articleStatus
			articleTitle
			articleContent
			articleImage
			articleViews
			articleLikes
			memberId
			createdAt
			updatedAt
		}
	}
`;

export const UPDATE_BOARD_ARTICLE = gql`
	mutation UpdateBoardArticle($input: BoardArticleUpdate!) {
		updateBoardArticle(input: $input) {
			_id
			articleCategory
			articleStatus
			articleTitle
			articleContent
			articleImage
			articleViews
			articleLikes
			memberId
			createdAt
			updatedAt
		}
	}
`;

export const LIKE_TARGET_BOARD_ARTICLE = gql`
	mutation LikeTargetBoardArticle($input: String!) {
		likeTargetBoardArticle(articleId: $input) {
			_id
			articleCategory
			articleStatus
			articleTitle
			articleContent
			articleImage
			articleViews
			articleLikes
			memberId
			createdAt
			updatedAt
		}
	}
`;

/**************************
 *         COMMENT        *
 *************************/

export const CREATE_COMMENT = gql`
	mutation CreateComment($input: CommentInput!) {
		createComment(input: $input) {
			_id
			commentStatus
			commentGroup
			commentContent
			commentRefId
			memberId
			createdAt
			updatedAt
		}
	}
`;

export const UPDATE_COMMENT = gql`
	mutation UpdateComment($input: CommentUpdate!) {
		updateComment(input: $input) {
			_id
			commentStatus
			commentGroup
			commentContent
			commentRefId
			memberId
			createdAt
			updatedAt
		}
	}
`;

/**************************
 *         FOLLOW        *
 *************************/

export const SUBSCRIBE = gql`
	mutation Subscribe($input: String!) {
		subscribe(input: $input) {
			_id
			followingId
			followerId
			createdAt
			updatedAt
		}
	}
`;

export const UNSUBSCRIBE = gql`
	mutation Unsubscribe($input: String!) {
		unsubscribe(input: $input) {
			_id
			followingId
			followerId
			createdAt
			updatedAt
		}
	}
`;

/**************************
 *         ORDER          *
 *************************/
export const CREATE_ORDER = gql`
	mutation CreateOrder($input: OrderInput!) {
		createOrder(input: $input) {
			_id
			orderTotal
			orderSubtotal
			currency
			orderDelivery
			orderDeliveryType
			orderAddress
			orderStatus
			memberId
			shopId
			createdAt
		}
	}
`;

export const UPDATE_ORDER = gql`
	mutation UpdateOrder($input: OrderUpdate!) {
		updateOrder(input: $input) {
			_id
			orderTotal
			orderSubtotal
			currency
			orderDelivery
			orderDeliveryType
			orderAddress
			orderStatus
			memberId
			shopId
			createdAt
		}
	}
`;

export const CREATE_EVENT = gql`
	mutation CreateEvent($input: EventInput!) {
		createEvent(input: $input) {
			_id
			eventType
			eventStatus
			eventTitle
			eventDesc
			eventGame
			eventImage
			eventDate
			eventMaxParticipants
			eventOrganizer
			eventStart
			eventEnd
			eventPrize
			deletedAt
		}
	}
`;

export const UPDATE_EVENT = gql`
	mutation UpdateEvent($input: EventUpdate!) {
		updateEvent(input: $input) {
			_id
			eventType
			eventStatus
			eventTitle
			eventDesc
			eventGame
			eventImage
			eventDate
			eventMaxParticipants
			eventOrganizer
			eventStart
			eventEnd
			eventPrize
			deletedAt
		}
	}
`;

export const FINISH_EVENT = gql`
	mutation FinishEvent($input: String!) {
		finishEvent(eventId: $input) {
			_id
			eventType
			eventStatus
			eventTitle
			eventDesc
			eventGame
			eventImage
			eventDate
			eventMaxParticipants
			eventOrganizer
			eventStart
			eventEnd
			eventPrize
			deletedAt
		}
	}
`;

export const REMOVE_EVENT = gql`
	mutation RemoveEvent($input: String!) {
		removeEvent(eventId: $input) {
			_id
			eventType
			eventStatus
			eventTitle
			eventDesc
			eventGame
			eventImage
			eventDate
			eventMaxParticipants
			eventOrganizer
			eventStart
			eventEnd
			eventPrize
			deletedAt
		}
	}
`;

export const CANCEL_EVENT_REGISTRATION = gql`
	mutation CancelEventRegistration($input: String!) {
		cancelEventRegistration(eventId: $input) {
			_id
			eventId
			memberId
			participantStatus
		}
	}
`;

export const REGISTER_EVENT = gql`
	mutation RegisterEvent($input: EventParticipantInput!) {
		registerEvent(input: $input) {
			_id
			eventId
			memberId
			participantStatus
		}
	}
`;

export const UPDATE_EVENT_PARTICIPANT = gql`
	mutation UpdateEventParticipant($input: EventParticipantUpdate!) {
		updateEventParticipant(input: $input) {
			_id
			eventId
			memberId
			participantStatus
		}
	}
`;

/** PASSWORD RECOVERY **/
export const REQUEST_PASSWORD_RESET = gql`
	mutation RequestPasswordReset($input: PasswordResetRequestInput!) {
		requestPasswordReset(input: $input)
	}
`;
export const VERIFY_PASSWORD_RESET_CODE = gql`
	mutation VerifyPasswordResetCode($input: PasswordResetVerifyInput!) {
		verifyPasswordResetCode(input: $input)
	}
`;
export const RESET_PASSWORD = gql`
	mutation ResetPassword($input: PasswordResetInput!) {
		resetPassword(input: $input)
	}
`;

export const UPDATE_NOTIFICATION = gql`
	mutation UpdateNotification($input: NotificationUpdate!) {
		updateNotification(input: $input) {
			_id
			notificationStatus
		}
	}
`;
export const MARK_ALL_NOTIFICATIONS_READ = gql`
	mutation MarkAllNotificationsRead {
		markAllNotificationsRead
	}
`;

export const CREATE_NEW_REVIEW = gql`
	mutation CreateNewReview($input: ReviewInput!) {
		createNewReview(input: $input) {
			_id
			reviewRating
			reviewMessage
		}
	}
`;
export const UPDATE_REVIEW = gql`
	mutation UpdateReview($input: ReviewUpdate!) {
		updateReview(input: $input) {
			_id
			reviewRating
			reviewMessage
		}
	}
`;
