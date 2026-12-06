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
	effectDeps = [],
	effectCleanups = [];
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
			effects.push(() => {
				effectCleanups[index]?.();
				effectCleanups[index] = callback();
			});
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
const oldUrl = 'http://localhost:3007/uploads/member/old.png';
const savedUrl = 'http://localhost:3007/uploads/member/new.png';
const first = new File(['first fixture'], 'first.jpg', { type: 'image/jpeg' });
const latest = new File(['latest fixture'], 'latest.png', { type: 'image/png' });
const invalid = new File(['invalid fixture'], 'invalid.gif', { type: 'image/gif' });
const tick = () => new Promise((resolve) => setImmediate(resolve));

function select(tree, file) {
	const currentTarget = { files: [file], value: file.name };
	fileInput(tree).props.onChange({ currentTarget });
	assert.equal(currentTarget.value, '', 'same file can be selected again');
	return render();
}

function remount() {
	effectCleanups.forEach((cleanup) => cleanup?.());
	states = [];
	refs = [];
	effects = [];
	effectDeps = [];
	effectCleanups = [];
	render();
	return render();
}

function finishUpload(path) {
	pendingRequest.resolve({ data: { data: { imagesUploader: [path] } } });
}

async function main() {
	let tree = remount();
	assert.equal(preview(tree), oldUrl);
	tree = select(tree, first);
	const firstPreview = preview(tree);
	assert.match(firstPreview, /^blob:/);
	assert.equal(await (await fetch(firstPreview)).text(), 'first fixture');
	tree = select(tree, invalid);
	assert.equal(preview(tree), firstPreview);
	assert.match(errors.at(-1), /JPG or PNG/);

	tree = select(tree, latest);
	const latestPreview = preview(tree);
	assert.equal(await (await fetch(latestPreview)).text(), 'latest fixture');
	await assert.rejects(fetch(firstPreview), 'replacing a photo revokes the old URL');
	assert.equal(requests.length, 0);
	assert.equal(saves.length, 0);
	assert.equal(userVar().memberImage, owner.memberImage);
	assert.equal(savedMember.memberImage, owner.memberImage);
	find(tree, (node) => node.type === 'input' && node.props.placeholder === 'Your address').props.onChange({
		target: { value: 'Edited address' },
	});

	const save = saveButton(render()).props.onClick;
	deferSave = true;
	const saving = save();
	await save();
	assert.equal(requests.length, 1);
	const [url, form, options] = requests[0];
	assert.equal(url, 'http://localhost:3007/graphql');
	const operations = JSON.parse(form.get('operations'));
	assert.match(operations.query, /imagesUploader\(files: \$files, target: \$target\)/);
	assert.deepEqual(operations.variables, { files: [null], target: 'member' });
	assert.deepEqual(JSON.parse(form.get('map')), { 0: ['variables.files.0'] });
	assert.equal(form.get('0').name, 'latest.png');
	assert.equal(options.headers.Authorization, 'Bearer current-token');
	assert.equal(options.headers['apollo-require-preflight'], 'true');
	assert.equal(options.headers['Content-Type'], undefined, 'browser must generate multipart boundary');
	assert.equal(fileInput(render()).props.disabled, true);
	assert.equal(saveButton(render()).props.disabled, true);
	assert.equal(saves.length, 0, 'member update waits for the upload path');

	finishUpload('uploads/member/new.png');
	await tick();
	assert.equal(saves.length, 1);
	assert.equal(saves[0].memberImage, 'uploads/member/new.png');
	assert.equal(saves[0].memberAddress, 'Edited address');
	assert.equal(userVar().memberImage, owner.memberImage);
	assert.deepEqual(adoptedTokens, []);
	pendingSave();
	await saving;
	deferSave = false;
	assert.equal(userVar().memberImage, 'uploads/member/new.png');
	assert.equal(preview(render()), savedUrl);
	await assert.rejects(fetch(latestPreview), 'saving revokes the preview URL');

	userVar({ ...tokens.get(adoptedTokens.at(-1)) });
	tree = remount();
	assert.equal(preview(tree), savedUrl);
	tree = select(tree, first);
	const discardedPreview = preview(tree);
	assert.match(discardedPreview, /^blob:/);
	assert.equal(preview(remount()), savedUrl);
	await assert.rejects(fetch(discardedPreview), 'leaving the page revokes the preview URL');
	assert.equal(requests.length, 1);
	assert.equal(saves.length, 1);

	tree = select(render(), latest);
	const retryPreview = preview(tree);
	const failedUpload = saveButton(tree).props.onClick();
	pendingRequest.resolve({ data: { errors: [{ message: 'Upload rejected' }] } });
	await failedUpload;
	assert.equal(saves.length, 1);
	assert.equal(preview(render()), retryPreview);
	assert.equal(userVar().memberImage, 'uploads/member/new.png');
	assert.equal(errors.at(-1), 'Upload rejected');

	saveFailure = 'Profile save rejected';
	const failedSave = saveButton(render()).props.onClick();
	finishUpload('uploads/member/unsaved.png');
	await failedSave;
	assert.equal(preview(render()), retryPreview);
	assert.equal(savedMember.memberImage, 'uploads/member/new.png');
	assert.equal(userVar().memberImage, 'uploads/member/new.png');
	assert.equal(errors.at(-1), 'Profile save rejected');

	saveFailure = undefined;
	const retry = saveButton(render()).props.onClick();
	finishUpload('uploads/member/retry.png');
	await retry;
	assert.equal(preview(render()), 'http://localhost:3007/uploads/member/retry.png');

	const savesBeforeOwnerChange = saves.length;
	const lateUpload = saveButton(select(render(), latest)).props.onClick();
	userVar({ ...owner, _id: 'different-owner' });
	finishUpload('uploads/member/previous-owner.png');
	await lateUpload;
	assert.equal(saves.length, savesBeforeOwnerChange);

	userVar({ ...savedMember });
	deferSave = true;
	const lateSave = saveButton(select(remount(), latest)).props.onClick();
	finishUpload('uploads/member/late-save.png');
	await tick();
	const tokenCount = adoptedTokens.length;
	userVar({ ...owner, _id: 'different-owner' });
	pendingSave();
	await lateSave;
	assert.equal(userVar()._id, 'different-owner');
	assert.equal(adoptedTokens.length, tokenCount);

	queryMember = { ...savedMember, memberType: 'SHOP', shopName: 'Original Shop' };
	savedMember = { ...queryMember };
	userVar({ ...savedMember });
	deferSave = false;
	tree = remount();
	find(tree, (node) => node.type === 'input' && node.props['aria-label'] === 'Shop Name').props.onChange({
		target: { value: 'Edited Shop' },
	});
	const shopSave = saveButton(select(render(), first)).props.onClick();
	finishUpload('uploads/member/shop.png');
	await shopSave;
	assert.equal(savedMember.shopName, 'Edited Shop');
	assert.equal(savedMember.memberImage, 'uploads/member/shop.png');
	assert.equal(saves.at(-1).memberNick, undefined);

	const previousRequestCount = requests.length;
	await assert.rejects(uploadImages([invalid], 'member'), /JPG or PNG/);
	assert.equal(requests.length, previousRequestCount);
	const missingPath = uploadImages([latest], 'member');
	pendingRequest.resolve({ data: { data: { imagesUploader: [] } } });
	await assert.rejects(missingPath, /Image upload failed/);
	console.log('PASS local photo previews, save-only multipart, profile fields, retry, cleanup and owner isolation');
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
