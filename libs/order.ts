import { ApolloClient } from '@apollo/client';
import { userVar } from '../apollo/store';
import { GET_MEMBER } from '../apollo/user/query';

export async function refreshOrderPoints(client: ApolloClient<object>, memberId: string) {
	if (userVar()._id !== memberId) return;
	try {
		const { data } = await client.query({
			query: GET_MEMBER,
			variables: { input: memberId },
			fetchPolicy: 'no-cache',
			context: { handleErrorsLocally: true },
		});
		const member = data?.getMember;
		const current = userVar();
		if (current._id === memberId && member?._id === memberId && typeof member.memberPoints === 'number')
			userVar({ ...current, memberPoints: member.memberPoints });
	} catch {
		// A failed profile refresh must not obscure the saved order result.
	}
}
