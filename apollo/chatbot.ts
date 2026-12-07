import { gql } from '@apollo/client';

export const ASK_CHATBOT = gql`
	mutation AskChatbot($messages: [ChatbotMessageInput!]!) {
		askChatbot(messages: $messages) {
			reply
			products {
				id
				name
				price
			}
		}
	}
`;
