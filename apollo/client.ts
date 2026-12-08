import { useMemo } from 'react';
import {
	ApolloClient,
	HttpLink,
	InMemoryCache,
	Observable,
	from,
	NormalizedCacheObject,
} from '@apollo/client';
import createUploadLink from 'apollo-upload-client/public/createUploadLink.js';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { getJwtToken, getSessionRevision, getValidAccessToken, refreshAccessToken } from '../libs/auth';
import { sweetErrorAlert } from '../libs/sweetAlert';
let apolloClient: ApolloClient<NormalizedCacheObject>;

function createIsomorphicLink() {
	const uri = process.env.REACT_APP_API_GRAPHQL_URL;
	if (typeof window === 'undefined') return new HttpLink({ uri });

	const authLink = setContext(async (_, { anonymousAuth, skipAuthRefresh, headers = {} }) => {
		const revision = getSessionRevision();
		let token = anonymousAuth ? '' : getJwtToken();
		if (token && !skipAuthRefresh) {
			token = await getValidAccessToken();
			if (revision !== getSessionRevision() || !token) throw new Error('Session expired');
		}
		const { Authorization, authorization, ...nextHeaders } = headers;
		if (token) nextHeaders.Authorization = `Bearer ${token}`;
		return { headers: nextHeaders, accessToken: token, revision };
	});

	const errorLink = onError(({ graphQLErrors, networkError, operation, forward }) => {
		const { accessToken, revision, handleErrorsLocally, skipAuthRefresh } = operation.getContext();
		const unauthorized = graphQLErrors?.some(({ extensions }) => extensions?.code === 'UNAUTHENTICATED');
		if (unauthorized && accessToken && !skipAuthRefresh && revision === getSessionRevision()) {
			return new Observable((observer) => {
				let active = true;
				let subscription: { unsubscribe(): void } | undefined;
				void refreshAccessToken(accessToken).then((token) => {
					if (!active) return;
					if (token && revision === getSessionRevision()) subscription = forward(operation).subscribe(observer);
					else observer.error(new Error(graphQLErrors?.[0]?.message ?? 'Session expired'));
				});
				return () => {
					active = false;
					subscription?.unsubscribe();
				};
			});
		}
		if (!handleErrorsLocally && !unauthorized && !networkError) {
			graphQLErrors?.forEach(({ message }) => {
				if (!message.includes('input')) sweetErrorAlert(message);
			});
		}
	});

	// @ts-ignore
	const link = new createUploadLink({ uri, credentials: 'include' });
	return from([errorLink, authLink, link]);
}

function createApolloClient() {
	return new ApolloClient({
		ssrMode: typeof window === 'undefined',
		link: createIsomorphicLink(),
		cache: new InMemoryCache(),
		resolvers: {},
	});
}

export function initializeApollo(initialState = null) {
	const _apolloClient = apolloClient ?? createApolloClient();
	if (initialState) _apolloClient.cache.restore(initialState);
	if (typeof window === 'undefined') return _apolloClient;
	if (!apolloClient) apolloClient = _apolloClient;

	return _apolloClient;
}

export function useApollo(initialState: any) {
	return useMemo(() => initializeApollo(initialState), [initialState]);
}
