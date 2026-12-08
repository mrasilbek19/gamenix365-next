import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NextPage } from 'next';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { imageUrl, uploadImages } from '../../uploads';
import { Messages } from '../../config';
import GoogleConnection from './GoogleConnection';
import { adoptLogin, getSessionRevision, getValidAccessToken, updateUserInfo, withSessionLock } from '../../auth';
import { useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { userVar } from '../../../apollo/store';
import { MemberUpdate } from '../../types/member/member.update';
import { UPDATE_MEMBER } from '../../../apollo/user/mutation';
import { GET_MEMBER } from '../../../apollo/user/query';
import { MemberType } from '../../enums/member.enum';
import { sweetErrorHandling, sweetMixinSuccessAlert } from '../../sweetAlert';

const MyProfile: NextPage = ({ initialValues, ...props }: any) => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const user = useReactiveVar(userVar);
	const isShop = user.memberType === MemberType.SHOP;
	const pendingShop = isShop && user.memberStatus === 'PENDING';
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [updateData, setUpdateData] = useState<MemberUpdate>(initialValues);
	const [selectedImage, setSelectedImage] = useState<{ file: File; preview: string } | null>(null);
	const [saving, setSaving] = useState(false);
	const saveBusyRef = useRef(false);

	/** APOLLO REQUESTS **/
	const [updateMember] = useMutation(UPDATE_MEMBER);
	const {
		data: memberData,
		loading,
		error,
		refetch,
	} = useQuery(GET_MEMBER, {
		variables: { input: user._id },
		skip: !user._id,
		fetchPolicy: 'network-only',
	});

	/** LIFECYCLES **/
	useEffect(() => {
		setUpdateData((prev) => ({
			...prev,
			memberNick: user.memberNick,
			...(isShop ? { shopName: user.shopName ?? '' } : {}),
			memberFullName: user.memberFullName,
			memberDesc: user.memberDesc,
			memberPhone: user.memberPhone,
			memberAddress: user.memberAddress,
		}));
	}, [
		user._id,
		user.memberNick,
		user.memberPhone,
		user.memberAddress,
		user.memberFullName,
		user.memberDesc,
		user.shopName,
		isShop,
	]);

	useEffect(() => {
		return () => {
			if (selectedImage) URL.revokeObjectURL(selectedImage.preview);
		};
	}, [selectedImage]);

	useEffect(() => {
		const member = memberData?.getMember;
		if (!member || member._id !== user._id) return;
		setEmail(member.memberEmail ?? '');
		if (user.shopName !== (member.shopName ?? '')) {
			userVar({ ...userVar(), shopName: member.shopName ?? '' });
		}
	}, [
		memberData?.getMember?._id,
		memberData?.getMember?.memberEmail,
		memberData?.getMember?.shopName,
		user._id,
		user.shopName,
	]);

	/** HANDLERS **/
	const selectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
		const input = e.currentTarget;
		const file = input.files?.[0];
		input.value = '';
		if (!file || saveBusyRef.current) return;
		if (!['image/jpg', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 15000000) {
			sweetErrorHandling(new Error('Images must be JPG or PNG and no larger than 15 MB')).then();
			return;
		}
		setSelectedImage({ file, preview: URL.createObjectURL(file) });
	};

	const updateProductHandler = useCallback(async () => {
		if (saveBusyRef.current) return;
		saveBusyRef.current = true;
		setSaving(true);
		try {
			const ownerId = user._id;
			if (!ownerId) throw new Error(Messages.error2);

			const input: MemberUpdate = { _id: ownerId };
			if (!pendingShop) {
				Object.assign(input, updateData, { _id: ownerId });
				if (user.memberAuthType === 'GOOGLE' && !input.memberPhone?.trim()) delete input.memberPhone;
				if (!input.memberFullName?.trim()) delete input.memberFullName;
				else if (input.memberFullName.trim().length < 3 || input.memberFullName.trim().length > 100)
					throw new Error('Full name must contain 3–100 characters.');
				const normalizedEmail = email.trim().toLowerCase();
				if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail))
					throw new Error('Enter a valid email address.');
				if (normalizedEmail !== (memberData?.getMember?.memberEmail ?? '')) input.memberEmail = normalizedEmail || null;
				if (password) {
					if (password.length < 5 || password.length > 12 || !password.trim())
						throw new Error('Use 5–12 characters for your password.');
					input.memberPassword = password;
				}
				if (isShop) {
					if (input.shopName === '' && !user.shopName) {
						delete input.shopName;
					} else if (!input.shopName?.trim() || input.shopName.trim().length > 100) {
						throw new Error('Shop Name must contain 1–100 characters.');
					} else {
						input.shopName = input.shopName.trim();
					}
					delete input.memberNick;
				} else {
					delete input.shopName;
				}
			}
			if (selectedImage) {
				const [memberImage] = await uploadImages([selectedImage.file], 'member');
				input.memberImage = memberImage;
			}
			if (userVar()._id !== ownerId) return;

			const revision = getSessionRevision();
			const save = async () => {
				if (revision !== getSessionRevision()) return false;
				const result = await updateMember({
					variables: { input },
					context: { skipAuthRefresh: Boolean(input.memberPassword) },
					fetchPolicy: 'no-cache',
				});
				if (revision !== getSessionRevision()) return false;
				const token = result.data?.updateMember?.accessToken;
				if (!token) throw new Error(Messages.error1);
				if (input.memberPassword) adoptLogin(token);
				else updateUserInfo(token);
				return true;
			};
			if (input.memberPassword && !(await getValidAccessToken())) throw new Error(Messages.error2);
			if (!(await (input.memberPassword ? withSessionLock(save) : save()))) return;
			setSelectedImage(null);
			setPassword('');
			await refetch();

			await sweetMixinSuccessAlert('information updated successfully.');
		} catch (err: any) {
			sweetErrorHandling(err).then();
		} finally {
			saveBusyRef.current = false;
			setSaving(false);
		}
	}, [
		updateData,
		user._id,
		user.memberAuthType,
		isShop,
		pendingShop,
		email,
		password,
		memberData,
		refetch,
		updateMember,
		user.shopName,
		selectedImage,
	]);

	const doDisabledCheck = () =>
		pendingShop
			? saving || !selectedImage
			: loading ||
			  saving ||
			  !!error ||
			  user.memberStatus !== 'ACTIVE' ||
			  !updateData.memberNick?.trim() ||
			  (user.memberAuthType !== 'GOOGLE' && !updateData.memberPhone?.trim()) ||
			  (isShop &&
					(!!updateData.shopName || !!user.shopName) &&
					(!updateData.shopName?.trim() || updateData.shopName.trim().length > 100));

	return (
		<div id="my-profile-page">
			<Stack className="main-title-box">
				<Stack className="right-box">
					<Typography className="main-title">{t('My Profile')}</Typography>
					<Typography className="sub-title">{t('We are glad to see you again!')}</Typography>
				</Stack>
			</Stack>
			{error && <Alert severity="error">{translateMessage(error.message)}</Alert>}
			{user.memberAuthType === 'GOOGLE' && !user.memberPhone && (
				<Alert severity="info">
					{t('Add a phone number in your profile if you want to save it for future orders.')}
				</Alert>
			)}
			<Stack className="top-box">
				{isShop && (
					<Typography className="shop-info-title" variant="h6">
						{t('Shop Information')}{' '}
					</Typography>
				)}
				<Stack className="photo-box">
					<Typography className="title">{t('Photo')}</Typography>
					<Stack className="image-big-box">
						<Stack className="image-box">
							<img src={selectedImage?.preview ?? imageUrl(user.memberImage)} alt="" />
						</Stack>
						<Stack className="upload-big-box">
							<input
								type="file"
								hidden
								id="hidden-input"
								onChange={selectImage}
								disabled={saving || (!pendingShop && user.memberStatus !== 'ACTIVE')}
								accept="image/jpg, image/jpeg, image/png"
							/>
							<label htmlFor="hidden-input" className="labeler">
								<Typography>{t(saving && selectedImage ? 'Uploading...' : 'Upload Profile Image')}</Typography>
							</label>
							<Typography className="upload-text">{t('A photo must be in JPG, JPEG or PNG format!')}</Typography>
						</Stack>
					</Stack>
				</Stack>
				{!pendingShop && (
					<>
						<Stack className="small-input-box">
							<Stack className="input-box">
								<Typography className="title">{t('Username')}</Typography>
								<input
									type="text"
									placeholder={t('Your username')}
									aria-label={t('Username')}
									readOnly={isShop}
									value={updateData.memberNick}
									onChange={({ target: { value } }) => setUpdateData({ ...updateData, memberNick: value })}
								/>
							</Stack>
							{isShop && (
								<>
									<Stack className="input-box">
										<Typography className="title">{t('Shop Name')}</Typography>
										<input
											type="text"
											aria-label={t('Shop Name')}
											placeholder={t('Your public shop name')}
											value={updateData.shopName ?? ''}
											maxLength={100}
											required
											onChange={({ target: { value } }) => setUpdateData({ ...updateData, shopName: value })}
										/>
										<Typography className="shop-name-help">
											{t('Public business name. Your login username stays the same.')}{' '}
										</Typography>
									</Stack>
								</>
							)}
							<Stack className="input-box">
								<Typography className="title">{t('Phone')}</Typography>
								<input
									type="text"
									placeholder={t('Your Phone')}
									value={updateData.memberPhone}
									onChange={({ target: { value } }) => setUpdateData({ ...updateData, memberPhone: value })}
								/>
							</Stack>
						</Stack>
						<Stack className="small-input-box">
							<Stack className="input-box">
								<Typography className="title">{t('Private email (password recovery)')}</Typography>
								<input
									type="email"
									aria-label={t('Private email')}
									value={email}
									maxLength={254}
									onChange={(e) => setEmail(e.target.value)}
									disabled={loading}
								/>
							</Stack>
							<Stack className="input-box">
								<Typography className="title">{t('Full name')}</Typography>
								<input
									aria-label={t('Full name')}
									value={updateData.memberFullName ?? ''}
									onChange={(e) => setUpdateData({ ...updateData, memberFullName: e.target.value })}
								/>
							</Stack>
							<Stack className="input-box">
								<Typography className="title">{t('New password (optional)')}</Typography>
								<input
									type="password"
									aria-label={t('New password')}
									autoComplete="new-password"
									placeholder={t('Leave blank to keep current password')}
									value={password}
									maxLength={12}
									onChange={(e) => setPassword(e.target.value)}
								/>
							</Stack>
						</Stack>
						<Stack className="address-box">
							<Typography className="title">{t('About me / shop')}</Typography>
							<input
								aria-label={t('About me')}
								value={updateData.memberDesc ?? ''}
								onChange={(e) => setUpdateData({ ...updateData, memberDesc: e.target.value })}
							/>
						</Stack>
						<Stack className="address-box">
							<Typography className="title">{t('Address')}</Typography>
							<input
								type="text"
								placeholder={t('Your address')}
								value={updateData.memberAddress}
								onChange={({ target: { value } }) => setUpdateData({ ...updateData, memberAddress: value })}
							/>
						</Stack>
					</>
				)}
				<Stack className="about-me-box">
					<Button className="update-button" onClick={updateProductHandler} disabled={doDisabledCheck()}>
						<Typography>{t(pendingShop ? 'Save shop photo' : 'Update Profile')}</Typography>
						<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 13 13" fill="none">
							<g clipPath="url(#clip0_7065_6985)">
								<path
									d="M12.6389 0H4.69446C4.49486 0 4.33334 0.161518 4.33334 0.361122C4.33334 0.560727 4.49486 0.722245 4.69446 0.722245H11.7672L0.105803 12.3836C-0.0352676 12.5247 -0.0352676 12.7532 0.105803 12.8942C0.176321 12.9647 0.268743 13 0.361131 13C0.453519 13 0.545907 12.9647 0.616459 12.8942L12.2778 1.23287V8.30558C12.2778 8.50518 12.4393 8.6667 12.6389 8.6667C12.8385 8.6667 13 8.50518 13 8.30558V0.361122C13 0.161518 12.8385 0 12.6389 0Z"
									fill="white"
								/>
							</g>
							<defs>
								<clipPath id="clip0_7065_6985">
									<rect width="13" height="13" fill="white" />
								</clipPath>
							</defs>
						</svg>
					</Button>
				</Stack>
			</Stack>
			{user.memberStatus === 'ACTIVE' && <GoogleConnection key={user._id} />}
		</div>
	);
};

MyProfile.defaultProps = {
	initialValues: {
		_id: '',
		memberNick: '',
		memberPhone: '',
		memberAddress: '',
	},
};

export default MyProfile;
