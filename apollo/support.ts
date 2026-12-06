import { gql } from '@apollo/client';

export const GET_PUBLIC_SUPPORT = gql`
	query GetPublicSupport($input: SupportListInput!) {
		getPublicSupport(input: $input) {
			total
			list {
				_id
				title
				content
				createdAt
			}
		}
	}
`;

export const GET_SUPPORT_BY_ADMIN = gql`
	query GetSupportByAdmin($input: SupportListInput!) {
		getSupportByAdmin(input: $input) {
			total
			list {
				_id
				title
				content
				published
				reply
				createdAt
			}
		}
	}
`;

export const GET_MY_SUPPORT_INQUIRIES = gql`
	query GetMySupportInquiries($input: SupportPageInput!) {
		getMySupportInquiries(input: $input) {
			total
			list {
				_id
				title
				content
				reply
				createdAt
			}
		}
	}
`;

export const SAVE_SUPPORT_CONTENT = gql`
	mutation SaveSupportContent($input: SupportContentInput!) {
		saveSupportContent(input: $input) {
			_id
		}
	}
`;

export const CREATE_SUPPORT_INQUIRY = gql`
	mutation CreateSupportInquiry($input: SupportInquiryInput!) {
		createSupportInquiry(input: $input) {
			_id
		}
	}
`;

export const REPLY_SUPPORT_INQUIRY = gql`
	mutation ReplySupportInquiry($input: SupportReplyInput!) {
		replySupportInquiry(input: $input) {
			_id
		}
	}
`;
