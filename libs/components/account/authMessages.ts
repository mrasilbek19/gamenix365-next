export const acceptPoliciesMessage = 'Accept the Terms of Service and Privacy Policy to create an account.';

const publicMessages: Record<string, string> = {
	'No member with that member nick!': 'Check your username and password.',
	'Wrong password, try again!': 'Check your username and password.',
	'You have been blocked!': 'This account is suspended. Contact customer support.',
	'Use Continue with Google to sign in to this account.': 'Use Continue with Google to sign in to this account.',
	'Already used member email': 'This email is already in use.',
	'Already used member nick or phone': 'This username or phone number is already in use.',
	'This username is already in use.': 'This username is already in use.',
	'This phone number is already in use.': 'This phone number is already in use.',
	'Invalid or expired Google credential.': 'Your Google sign-in expired or could not be verified. Try again.',
	'This account cannot use Google sign-in.': 'Google sign-in is unavailable for this account.',
	'Google sign-in is not configured.': 'Google sign-in is currently unavailable.',
	'This Google account is already linked to an account.': 'This Google account is already linked to an account.',
	'Sign in with your password, then connect Google in My Profile.':
		'Sign in with your password, then connect Google in My Profile.',
	'Registration is temporarily unavailable.': 'Registration is temporarily unavailable.',
	[acceptPoliciesMessage]: acceptPoliciesMessage,
	'Password recovery is unavailable.': 'Password recovery is unavailable.',
	'The verification code is wrong or has expired!': 'The verification code is wrong or has expired!',
	'Your reset session has expired, please start again!': 'Your reset session has expired, please start again!',
	'Authentication is unavailable from this website.': 'Authentication is unavailable from this website.',
	'Enter a valid phone number.': 'Enter a valid phone number.',
	'Check the registration fields and try again.': 'Check the registration fields and try again.',
	'Invalid input. Check the submitted fields.': 'Invalid input. Check the submitted fields.',
	'Passwords do not match.': 'Passwords do not match.',
	'Use 5–12 characters for your password.': 'Use 5–12 characters for your password.',
};

export function authMessage(error: unknown, fallback = 'Unable to continue. Please try again.'): string {
	const result = error as
		| {
				graphQLErrors?: Array<{ message?: string; extensions?: { code?: string } }>;
				networkError?: unknown;
				message?: string;
		  }
		| undefined;
	const graphQLError = result?.graphQLErrors?.[0];
	const message = graphQLError?.message ?? result?.message ?? '';
	if (Object.prototype.hasOwnProperty.call(publicMessages, message)) return publicMessages[message];
	if (graphQLError?.extensions?.code === 'BAD_USER_INPUT') return 'Invalid input. Check the submitted fields.';
	if (result?.networkError) return 'Could not reach the sign-in service. Please try again.';
	return fallback;
}
