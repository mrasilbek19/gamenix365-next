// Offline shop-name checks. Run with: yarn node scripts/test-shop-name.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const root = path.resolve(__dirname, '..');

for (const ext of ['.ts', '.tsx']) {
	require.extensions[ext] = (module, file) =>
		module._compile(
			ts.transpileModule(fs.readFileSync(file, 'utf8'), {
				compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
			}).outputText,
			file,
		);
}

const { userVar } = require('../apollo/store.ts');
const { LOGIN, REVOKE_SESSIONS, SIGN_UP } = require('../apollo/user/mutation.ts');
const requests = [];
let reviewAuthor;
const storage = new Map();
let reloads = 0;
const token = (claims) =>
	`${Buffer.from('{}').toString('base64url')}.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.test`;
const originalLoad = Module._load;

Module._load = function (request, parent, ...args) {
	if (parent?.filename === path.join(root, 'libs/auth/index.ts')) {
		if (request === '../../apollo/client') {
			return {
				initializeApollo: () => ({
					mutate: async (options) => {
						requests.push(options);
						if (options.mutation === REVOKE_SESSIONS) return { data: { revokeSessions: true } };
						assert([LOGIN, SIGN_UP].includes(options.mutation));
						const input = options.variables.input;
						const operation = options.mutation === SIGN_UP ? 'signup' : 'login';
						const claims = { _id: 'shop-owner', memberType: input.memberType ?? 'SHOP', memberNick: input.memberNick };
						if (input.shopName !== undefined) claims.shopName = input.shopName;
						return {
							data: {
								[operation]: {
									accessToken: token(claims),
								},
							},
						};
					},
				}),
			};
		}
		if (request === '../cart') return { clearCart() {}, restoreCart() {} };
		if (request === '../sweetAlert') return { sweetMixinErrorAlert: async () => {} };
	}
	if (request === 'animate.css') return {};
	if (request === '@apollo/client' && parent?.filename === path.join(root, 'libs/components/product/Reviews.tsx')) {
		return {
			...originalLoad.call(this, request, parent, ...args),
			useMutation: () => [async () => {}, { loading: false }],
			useQuery: () => ({
				data: {
					getReviews: {
						list: [
							{
								_id: 'review-id',
								memberId: reviewAuthor._id,
								reviewRating: 5,
								reviewMessage: 'Great setup',
								createdAt: '2026-01-01T00:00:00Z',
								memberData: reviewAuthor,
							},
						],
					},
				},
			}),
		};
	}
	if (request === 'next/router') return { useRouter: () => ({ push() {} }) };
	return originalLoad.call(this, request, parent, ...args);
};

global.window = {
	localStorage: {
		getItem: (key) => storage.get(key) ?? null,
		setItem: (key, value) => storage.set(key, value),
		removeItem: (key) => storage.delete(key),
	},
	location: { reload: () => reloads++ },
};
global.localStorage = window.localStorage;
const auth = require('../libs/auth/index.ts');

async function main() {
	await auth.signUp('alexgame123', 'secret123', '01012345678', 'SHOP', '  Alex Gaming Store  ');
	assert.equal(requests.at(-1).mutation, SIGN_UP);
	assert.deepEqual(requests.at(-1).variables.input, {
		memberNick: 'alexgame123',
		memberPassword: 'secret123',
		memberPhone: '01012345678',
		memberType: 'SHOP',
		shopName: 'Alex Gaming Store',
	});
	assert.equal(userVar().memberNick, 'alexgame123');
	assert.equal(userVar().shopName, 'Alex Gaming Store');
	assert.equal(auth.getJwtToken(), storage.get('accessToken'));

	await auth.signUp('player123', 'secret123', '01012345679', 'USER', 'Ignored business name');
	assert.deepEqual(requests.at(-1).variables.input, {
		memberNick: 'player123',
		memberPassword: 'secret123',
		memberPhone: '01012345679',
		memberType: 'USER',
	});
	assert.equal(userVar().shopName, '');

	await auth.signUp('oldshop123', 'secret123', '01012345680', 'SHOP');
	assert.equal(Object.hasOwn(requests.at(-1).variables.input, 'shopName'), false);
	assert.equal(userVar().memberNick, 'oldshop123');
	assert.equal(userVar().shopName, '');

	await auth.logIn('alexgame123', 'secret123');
	assert.equal(requests.at(-1).mutation, LOGIN);
	assert.deepEqual(requests.at(-1).variables.input, { memberNick: 'alexgame123', memberPassword: 'secret123' });
	assert.equal(userVar().memberNick, 'alexgame123');
	assert.equal(userVar().shopName, '');

	auth.updateUserInfo(
		token({
			_id: 'shop-owner',
			memberType: 'SHOP',
			memberNick: 'alexgame123',
			shopName: 'Renamed Gaming Store',
			memberEmail: 'private@example.com',
			memberEmailVerified: true,
		}),
	);
	assert.equal(userVar().memberNick, 'alexgame123');
	assert.equal(userVar().shopName, 'Renamed Gaming Store');
	assert.equal(Object.hasOwn(userVar(), 'memberEmail'), false);
	assert.equal(Object.hasOwn(userVar(), 'memberEmailVerified'), false);
	await auth.logOut();
	assert.equal(requests.at(-1).mutation, REVOKE_SESSIONS);
	assert.equal(userVar().shopName, '');
	assert.equal(userVar().memberNick, '');
	assert.equal(storage.has('accessToken'), false);
	assert.equal(reloads, 1);
	console.log(
		'PASS SHOP/USER signup payloads, nickname-only login, legacy JWTs, renamed shop claims and private email omission',
	);

	delete global.window;
	delete global.localStorage;
	const ShopCard = require('../libs/components/common/ShopCard.tsx').default;
	const ProductCard = require('../libs/components/product/ProductCard.tsx').default;
	const CommunityCard = require('../libs/components/common/CommunityCard.tsx').default;
	const Reviews = require('../libs/components/product/Reviews.tsx').default;
	const { ReviewGroup } = require('../libs/enums/review.enum.ts');
	const shop = {
		_id: '507f1f77bcf86cd799439011',
		memberType: 'SHOP',
		memberNick: 'private-login',
		shopName: 'Alex Gaming Store',
		memberFullName: 'Legacy Business',
		memberProducts: 1,
	};
	const product = {
		_id: '507f1f77bcf86cd799439012',
		memberId: shop._id,
		productName: 'Keyboard',
		productPrice: 25,
		productLeftCount: 3,
		productStatus: 'PROCESS',
		productType: 'KEYBOARD',
		productImages: ['uploads/product/test.png'],
	};
	const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
	const renderShop = (member) => render(ShopCard, { shop: member, likeMemberHandler() {} });
	const renderProduct = (member) =>
		render(ProductCard, {
			product: { ...product, memberData: member },
			productPage: true,
			likeProductHandler() {},
		});
	for (const renderCard of [renderShop, renderProduct]) {
		let html = renderCard(shop);
		assert(html.includes('Alex Gaming Store'));
		assert(!html.includes('private-login'));
		assert(!html.includes('Legacy Business'));
		html = renderCard({ ...shop, shopName: undefined });
		assert(html.includes('Legacy Business'));
		assert(!html.includes('private-login'));
		html = renderCard({ ...shop, shopName: undefined, memberFullName: undefined });
		assert(html.includes('private-login'));
	}
	assert(renderShop(shop).includes(`/shop/detail?shopId=${shop._id}`));
	assert(renderProduct(shop).includes(`/product/detail?id=${product._id}`));
	assert(!renderProduct({ ...shop, memberType: 'USER' }).includes('Alex Gaming Store'));
	assert(!renderProduct({ ...shop, memberType: 'USER' }).includes('private-login'));

	const article = { _id: 'article-id', articleTitle: 'Setup guide', articleCategory: 'FREE', createdAt: new Date() };
	const renderAuthors = [
		(member) => render(CommunityCard, { boardArticle: { ...article, memberData: member }, likeArticleHandler() {} }),
		...[ReviewGroup.PRODUCT, ReviewGroup.SHOP].map((group) => (member) => {
			reviewAuthor = member;
			return render(Reviews, { targetId: product._id, group });
		}),
	];
	for (const renderAuthor of renderAuthors) {
		const shopHtml = renderAuthor(shop);
		assert(shopHtml.includes('Alex Gaming Store'));
		assert(!shopHtml.includes('private-login'));
		const legacyHtml = renderAuthor({ ...shop, shopName: undefined });
		assert(legacyHtml.includes('private-login'));
		const userHtml = renderAuthor({ ...shop, memberType: 'USER', shopName: 'Rogue Business' });
		assert(userHtml.includes('private-login'));
		assert(!userHtml.includes('Rogue Business'));
	}
	console.log('PASS public shop/product cards, legacy names, actual detail links and SHOP-only community/review names');
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => {
		Module._load = originalLoad;
	});
