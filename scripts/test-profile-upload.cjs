// Offline multipart and profile interaction checks. Run: yarn node scripts/test-profile-upload.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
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

process.env.REACT_APP_API_URL = 'http://localhost:3007';
process.env.REACT_APP_API_GRAPHQL_URL = 'http://localhost:3007/graphql';
const { userVar } = require('../apollo/store.ts');
const owner = {
	_id: 'owner-id',
	memberType: 'USER',
	memberStatus: 'ACTIVE',
	memberNick: 'player',
	memberPhone: '01012345678',
	memberAddress: 'Original address',
	memberImage: 'uploads/member/old.png',
	memberFullName: '',
	memberDesc: '',
	shopName: '',
};
userVar(owner);

let states = [],
	refs = [],
	stateCursor,
	refCursor,
	effectCursor,
	effects = [],
	effectDeps = [];
const hooks = {
	...React,
	useState(initial) {
		const index = stateCursor++;
		if (!(index in states)) states[index] = initial;
		return [
			states[index],
			(value) => {
				states[index] = typeof value === 'function' ? value(states[index]) : value;
			},
		];
	},
	useRef(initial) {
		const index = refCursor++;
		return refs[index] ?? (refs[index] = { current: initial });
	},
	useEffect(callback, deps) {
		const index = effectCursor++;
		if (!effectDeps[index] || deps.some((value, position) => value !== effectDeps[index][position])) {
			effectDeps[index] = deps;
			effects.push(callback);
		}
	},
	useCallback: (callback) => callback,
};
const requests = [],
	saves = [],
	errors = [],
	adoptedTokens = [];
let savedMember = { ...owner, memberEmail: '' };
let queryMember = { ...savedMember };
let pendingRequest,
	pendingSave,
	deferSave = false,
	saveFailure;
const tokens = new Map();
const originalLoad = Module._load;
Module._load = function (request, parent, ...args) {
	const filename = parent?.filename;
	if (filename === path.join(root, 'libs/uploads.ts')) {
		if (request === './auth') return { getJwtToken: () => 'current-token' };
		if (request === 'axios')
			return {
				post: (...args) => {
					requests.push(args);
					return new Promise((resolve, reject) => {
						pendingRequest = { resolve, reject };
					});
				},
			};
	}
	if (filename === path.join(root, 'libs/components/mypage/MyProfile.tsx')) {
		if (request === 'react') return hooks;
		if (request === '@mui/material')
			return { Alert: 'Alert', Button: 'Button', Stack: 'Stack', Typography: 'Typography' };
		if (request === 'next-i18next') return { useTranslation: () => ({ t: (key) => key }) };
		if (request === '../../i18n') return { translateMessage: (value) => value };
		if (request.includes('useDeviceDetect')) return { __esModule: true, default: () => 'desktop' };
		if (request === '../../auth')
			return {
				updateStorage: ({ jwtToken }) => adoptedTokens.push(jwtToken),
				updateUserInfo: (token) => userVar({ ...userVar(), ...tokens.get(token) }),
			};
		if (request === '../../sweetAlert')
			return {
				sweetErrorHandling: async (error) => {
					errors.push(error.message);
				},
				sweetMixinSuccessAlert: async () => {},
			};
		if (request === '@apollo/client')
			return {
				useReactiveVar: (variable) => variable(),
				useQuery: () => ({
					data: { getMember: queryMember },
					loading: false,
					refetch: async () => {
						queryMember = { ...savedMember };
					},
				}),
				useMutation: () => [
					async (options) => {
						saves.push(options.variables.input);
						if (saveFailure) throw new Error(saveFailure);
						if (deferSave)
							await new Promise((resolve) => {
								pendingSave = resolve;
							});
						savedMember = { ...savedMember, ...options.variables.input };
						queryMember = { ...queryMember, ...options.variables.input };
						const accessToken = `updated-token-${saves.length}`;
						tokens.set(accessToken, { ...savedMember });
						return { data: { updateMember: { ...savedMember, accessToken } } };
					},
					{ loading: false },
				],
			};
	}
	return originalLoad.call(this, request, parent, ...args);
};

const MyProfile = require('../libs/components/mypage/MyProfile.tsx').default;
const { uploadImages } = require('../libs/uploads.ts');
function render() {
	stateCursor = refCursor = effectCursor = 0;
	const tree = MyProfile({ initialValues: MyProfile.defaultProps.initialValues });
	const scheduled = effects;
	effects = [];
	scheduled.forEach((callback) => callback());
	return tree;
}
function find(tree, predicate) {
	if (!tree || typeof tree !== 'object') return;
	if (predicate(tree)) return tree;
	for (const child of React.Children.toArray(tree.props?.children)) {
		const match = find(child, predicate);
		if (match) return match;
	}
}
const fileInput = (tree) => find(tree, (node) => node.type === 'input' && node.props.type === 'file');
const saveButton = (tree) => find(tree, (node) => node.type === 'Button');
const preview = (tree) => find(tree, (node) => node.type === 'img').props.src;
const file = new File(['png fixture'], 'profile.png', { type: 'image/png' });
const selection = () => ({ files: [file], value: 'C:\\fakepath\\profile.png' });

async function main() {
	render();
	let tree = render();
	const firstInput = selection();
	const staleSave = saveButton(tree).props.onClick;
	const uploading = fileInput(tree).props.onChange({ currentTarget: firstInput });
	assert.equal(requests.length, 1);
	const [url, form, options] = requests[0];
	assert.equal(url, 'http://localhost:3007/graphql');
	const operations = JSON.parse(form.get('operations'));
	assert.match(operations.query, /imagesUploader\(files: \$files, target: \$target\)/);
	assert.deepEqual(operations.variables, { files: [null], target: 'member' });
	assert.deepEqual(JSON.parse(form.get('map')), { 0: ['variables.files.0'] });
	assert.equal(form.get('0').name, 'profile.png');
	assert.equal(options.headers.Authorization, 'Bearer current-token');
	assert.equal(options.headers['apollo-require-preflight'], 'true');
	assert.equal(options.headers['Content-Type'], undefined, 'browser must generate multipart boundary');
	await staleSave();
	tree = render();
	assert.equal(fileInput(tree).props.disabled, true);
	assert.equal(saveButton(tree).props.disabled, true);
	await saveButton(tree).props.onClick();
	assert.equal(saves.length, 0, 'saving waits until upload resolves');
	find(tree, (node) => node.type === 'input' && node.props.placeholder === 'Your address').props.onChange({
		target: { value: 'Edited while uploading' },
	});
	find(tree, (node) => node.type === 'input' && node.props['aria-label'] === 'Private email').props.onChange({
		target: { value: 'draft@example.test' },
	});
	pendingRequest.resolve({ data: { data: { imagesUploader: ['uploads/member/new.png'] } } });
	await uploading;
	assert.equal(firstInput.value, '', 'same file can be selected again');
	tree = render();
	assert.equal(fileInput(tree).props.disabled, false);
	assert.equal(preview(tree), 'http://localhost:3007/uploads/member/new.png');
	assert.equal(saves.length, 1, 'upload persists the photo without clicking Update Profile');
	assert.deepEqual(saves[0], { _id: owner._id, memberImage: 'uploads/member/new.png' });
	assert.equal(userVar().memberImage, 'uploads/member/new.png', 'shared avatar is updated');
	assert.equal(savedMember.memberAddress, owner.memberAddress, 'photo save does not submit other draft fields');
	render();
	tree = render();
	assert.equal(
		find(tree, (node) => node.type === 'input' && node.props.placeholder === 'Your address').props.value,
		'Edited while uploading',
		'JWT refresh preserves other unsaved edits',
	);
	assert.equal(
		find(tree, (node) => node.type === 'input' && node.props['aria-label'] === 'Private email').props.value,
		'draft@example.test',
		'photo cache updates preserve the email draft',
	);
	await saveButton(tree).props.onClick();
	assert.equal(saves.length, 2);
	assert.equal(saves[1].memberImage, 'uploads/member/new.png');
	assert.equal(saves[1].memberAddress, 'Edited while uploading');
	assert.equal(saves[1].memberEmail, 'draft@example.test');
	assert.deepEqual(adoptedTokens, ['updated-token-1', 'updated-token-2']);

	// Remount as when leaving/returning, then restore the stored session as on refresh.
	states = [];
	refs = [];
	effects = [];
	effectDeps = [];
	userVar({ ...tokens.get(adoptedTokens.at(-1)) });
	render();
	assert.equal(
		preview(render()),
		'http://localhost:3007/uploads/member/new.png',
		'saved photo survives remount/refresh',
	);

	const retryInput = selection();
	const failedUpload = fileInput(render()).props.onChange({ currentTarget: retryInput });
	pendingRequest.resolve({ data: { errors: [{ message: 'Upload rejected' }] } });
	await failedUpload;
	assert.equal(retryInput.value, '');
	assert.equal(fileInput(render()).props.disabled, false);
	assert.equal(preview(render()), 'http://localhost:3007/uploads/member/new.png');
	assert.deepEqual(errors, ['Upload rejected']);
	const retried = fileInput(render()).props.onChange({ currentTarget: retryInput });
	pendingRequest.resolve({ data: { data: { imagesUploader: ['uploads/member/retry.png'] } } });
	await retried;
	assert.equal(preview(render()), 'http://localhost:3007/uploads/member/retry.png');
	assert.equal(savedMember.memberImage, 'uploads/member/retry.png');
	states = [];
	refs = [];
	effects = [];
	effectDeps = [];
	queryMember = { ...savedMember };
	userVar({ ...tokens.get(adoptedTokens.at(-1)) });
	render();
	assert.equal(
		preview(render()),
		'http://localhost:3007/uploads/member/retry.png',
		'photo survives refresh without Update Profile',
	);

	// SHOP photo saves must also preserve a public-name draft and other profile edits.
	savedMember = { ...savedMember, memberType: 'SHOP', shopName: 'Original Shop' };
	queryMember = { ...savedMember };
	userVar({ ...savedMember });
	states = [];
	refs = [];
	effects = [];
	effectDeps = [];
	render();
	tree = render();
	find(tree, (node) => node.type === 'input' && node.props['aria-label'] === 'Shop Name').props.onChange({
		target: { value: 'Unsaved Shop Name' },
	});
	const shopUpload = fileInput(render()).props.onChange({ currentTarget: selection() });
	pendingRequest.resolve({ data: { data: { imagesUploader: ['uploads/member/shop.png'] } } });
	await shopUpload;
	render();
	tree = render();
	assert.equal(savedMember.shopName, 'Original Shop');
	assert.equal(
		find(tree, (node) => node.type === 'input' && node.props['aria-label'] === 'Shop Name').props.value,
		'Unsaved Shop Name',
		'photo save and background query preserve the shop-name draft',
	);
	assert.equal(userVar().memberImage, 'uploads/member/shop.png');

	saveFailure = 'Profile save rejected';
	const rejectedSave = fileInput(render()).props.onChange({ currentTarget: selection() });
	pendingRequest.resolve({ data: { data: { imagesUploader: ['uploads/member/unsaved.png'] } } });
	await rejectedSave;
	assert.equal(preview(render()), 'http://localhost:3007/uploads/member/shop.png', 'failed save keeps the saved photo');
	assert.equal(savedMember.memberImage, 'uploads/member/shop.png');
	assert.equal(errors.at(-1), 'Profile save rejected');
	assert.equal(fileInput(render()).props.disabled, false);
	saveFailure = undefined;

	const previousRequestCount = requests.length;
	await assert.rejects(uploadImages([new File(['bad'], 'bad.gif', { type: 'image/gif' })], 'member'), /JPG or PNG/);
	assert.equal(requests.length, previousRequestCount);
	const missingPath = uploadImages([file], 'member');
	pendingRequest.resolve({ data: { data: { imagesUploader: [] } } });
	await assert.rejects(missingPath, /Image upload failed/);

	const savesBeforeOwnerChange = saves.length;
	const otherOwner = fileInput(render()).props.onChange({ currentTarget: selection() });
	userVar({ ...owner, _id: 'different-owner' });
	pendingRequest.resolve({ data: { data: { imagesUploader: ['uploads/member/previous-owner.png'] } } });
	await otherOwner;
	assert.equal(states[2].memberImage, 'uploads/member/shop.png', 'late uploads do not affect another owner');
	assert.equal(saves.length, savesBeforeOwnerChange, 'late upload does not save to another owner');

	userVar({ ...savedMember });
	render();
	render();
	deferSave = true;
	const savingPhoto = fileInput(render()).props.onChange({ currentTarget: selection() });
	pendingRequest.resolve({ data: { data: { imagesUploader: ['uploads/member/late-save.png'] } } });
	await new Promise((resolve) => setImmediate(resolve));
	assert.equal(typeof pendingSave, 'function');
	assert.equal(fileInput(render()).props.disabled, true, 'upload stays busy through persistence');
	const tokenCount = adoptedTokens.length;
	userVar({ ...owner, _id: 'different-owner' });
	pendingSave();
	await savingPhoto;
	assert.equal(userVar()._id, 'different-owner', 'late photo save does not restore the old session');
	assert.equal(adoptedTokens.length, tokenCount);
	console.log(
		'PASS profile multipart, automatic photo persistence, refresh/remount, draft preservation, failures/retries and owner isolation',
	);
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
