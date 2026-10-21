import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useCallback, useEffect, useState } from 'react';
import { NextPage } from 'next';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import { Alert, Button, Stack, Typography } from '@mui/material';
import axios from 'axios';
import { imageUrl } from '../../uploads';
import { Messages, REACT_APP_API_URL } from '../../config';
import { getJwtToken, updateStorage, updateUserInfo } from '../../auth';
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
	const token = getJwtToken();
	const user = useReactiveVar(userVar);
	const isShop = user.memberType === MemberType.SHOP;
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [updateData, setUpdateData] = useState<MemberUpdate>(initialValues);

	/** APOLLO REQUESTS **/
	const [updateMember, { loading: updating }] = useMutation(UPDATE_MEMBER);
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
			memberImage: user.memberImage,
		}));
	}, [
		user._id,
		user.memberNick,
		user.memberPhone,
		user.memberAddress,
		user.memberImage,
		user.memberFullName,
		user.memberDesc,
		user.shopName,
		isShop,
	]);

	useEffect(() => {
		const member = memberData?.getMember;
		if (!member || member._id !== user._id) return;
		setEmail(member.memberEmail ?? '');
		setUpdateData((prev) => ({ ...prev, shopName: member.shopName ?? '' }));
		if (user.shopName !== (member.shopName ?? '')) {
			userVar({ ...userVar(), shopName: member.shopName ?? '' });
		}
	}, [memberData, user._id, user.shopName]);

	/** HANDLERS **/
	const uploadImage = async (e: any) => {
		try {
			const image = e.target.files?.[0];
			if (!image) return;
			if (!['image/jpeg', 'image/jpg', 'image/png'].includes(image.type) || image.size > 15000000)
				throw new Error('Choose a JPG or PNG image under 15 MB.');

			const formData = new FormData();
			formData.append(
				'operations',
				JSON.stringify({
					query: `mutation ImageUploader($file: Upload!, $target: String!) {
						imageUploader(file: $file, target: $target) 
				  }`,
					variables: {
						file: null,
						target: 'member',
					},
				}),
			);
			formData.append(
				'map',
				JSON.stringify({
					'0': ['variables.file'],
				}),
			);
			formData.append('0', image);

			const response = await axios.post(`${process.env.REACT_APP_API_GRAPHQL_URL}`, formData, {
				headers: {
					'Content-Type': 'multipart/form-data',
					'apollo-require-preflight': true,
					Authorization: `Bearer ${token}`,
				},
			});

			if (response.data.errors?.length) throw new Error(response.data.errors[0].message);
			const responseImage = response.data.data?.imageUploader;
			if (!responseImage) throw new Error('Image upload failed. Please try again.');

			updateData.memberImage = responseImage;
			setUpdateData({ ...updateData });

			return `${REACT_APP_API_URL}/${responseImage}`;
		} catch (err) {
			void sweetErrorHandling(err);
		}
	};

	const updateProductHandler = useCallback(async () => {
		try {
			if (!user._id) throw new Error(Messages.error2);

			const input: MemberUpdate = { ...updateData, _id: user._id };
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

			const result = await updateMember({
				variables: {
					input,
				},
			});

			// @ts-ignore
			const jwtToken = result.data.updateMember?.accessToken;
			await updateStorage({ jwtToken });
			updateUserInfo(result.data.updateMember?.accessToken);
			setPassword('');
			await refetch();

			await sweetMixinSuccessAlert('information updated successfully.');
		} catch (err: any) {
			sweetErrorHandling(err).then();
		}
	}, [updateData, user._id, isShop, email, password, memberData, refetch, updateMember, user.shopName]);

	const doDisabledCheck = () =>
		loading ||
		updating ||
		!!error ||
		user.memberStatus !== 'ACTIVE' ||
		!updateData.memberNick?.trim() ||
		!updateData.memberPhone?.trim() ||
		(isShop &&
			(!!updateData.shopName || !!user.shopName) &&
			(!updateData.shopName?.trim() || updateData.shopName.trim().length > 100));

	return (
		<div id="my-profile-page">
			<Stack className="main-title-box">
				<Stack className="right-box">
					<Typography className="main-title">{t("My Profile")}</Typography>
					<Typography className="sub-title">{t("We are glad to see you again!")}</Typography>
				</Stack>
			</Stack>
			{error && <Alert severity="error">{translateMessage(error.message)}</Alert>}
			<Stack className="top-box">
				{isShop && (
					<Typography className="shop-info-title" variant="h6">{t("Shop Information")}{' '}</Typography>
				)}
				<Stack className="photo-box">
					<Typography className="title">{t("Photo")}</Typography>
					<Stack className="image-big-box">
						<Stack className="image-box">
							<img src={imageUrl(updateData.memberImage)} alt="" />
						</Stack>
						<Stack className="upload-big-box">
							<input
								type="file"
								hidden
								id="hidden-input"
								onChange={uploadImage}
								accept="image/jpg, image/jpeg, image/png"
							/>
							<label htmlFor="hidden-input" className="labeler">
								<Typography>{t("Upload Profile Image")}</Typography>
							</label>
							<Typography className="upload-text">{t("A photo must be in JPG, JPEG or PNG format!")}</Typography>
						</Stack>
					</Stack>
				</Stack>
				<Stack className="small-input-box">
					<Stack className="input-box">
						<Typography className="title">{t("Username")}</Typography>
						<input
							type="text"
							placeholder={t("Your username")}
							aria-label={t("Username")}
							readOnly={isShop}
							value={updateData.memberNick}
							onChange={({ target: { value } }) => setUpdateData({ ...updateData, memberNick: value })}
						/>
					</Stack>
					{isShop && (
						<>
							<Stack className="input-box">
								<Typography className="title">{t("Shop Name")}</Typography>
								<input
									type="text"
									aria-label={t("Shop Name")}
									placeholder={t("Your public shop name")}
									value={updateData.shopName ?? ''}
									maxLength={100}
									required
									onChange={({ target: { value } }) => setUpdateData({ ...updateData, shopName: value })}
								/>
								<Typography className="shop-name-help">{t("Public business name. Your login username stays the same.")}{' '}</Typography>
							</Stack>
						</>
					)}
					<Stack className="input-box">
						<Typography className="title">{t("Phone")}</Typography>
						<input
							type="text"
							placeholder={t("Your Phone")}
							value={updateData.memberPhone}
							onChange={({ target: { value } }) => setUpdateData({ ...updateData, memberPhone: value })}
						/>
					</Stack>
				</Stack>
				<Stack className="small-input-box">
					<Stack className="input-box">
						<Typography className="title">{t("Private email (password recovery)")}</Typography>
						<input
							type="email"
							aria-label={t("Private email")}
							value={email}
							maxLength={254}
							onChange={(e) => setEmail(e.target.value)}
							disabled={loading}
						/>
					</Stack>
					<Stack className="input-box">
						<Typography className="title">{t("Full name")}</Typography>
						<input
							aria-label={t("Full name")}
							value={updateData.memberFullName ?? ''}
							onChange={(e) => setUpdateData({ ...updateData, memberFullName: e.target.value })}
						/>
					</Stack>
					<Stack className="input-box">
						<Typography className="title">{t("New password (optional)")}</Typography>
						<input
							type="password"
							aria-label={t("New password")}
							autoComplete="new-password"
							placeholder={t("Leave blank to keep current password")}
							value={password}
							maxLength={12}
							onChange={(e) => setPassword(e.target.value)}
						/>
					</Stack>
				</Stack>
				<Stack className="address-box">
					<Typography className="title">{t("About me / shop")}</Typography>
					<input
						aria-label={t("About me")}
						value={updateData.memberDesc ?? ''}
						onChange={(e) => setUpdateData({ ...updateData, memberDesc: e.target.value })}
					/>
				</Stack>
				<Stack className="address-box">
					<Typography className="title">{t("Address")}</Typography>
					<input
						type="text"
						placeholder={t("Your address")}
						value={updateData.memberAddress}
						onChange={({ target: { value } }) => setUpdateData({ ...updateData, memberAddress: value })}
					/>
				</Stack>
				<Stack className="about-me-box">
					<Button className="update-button" onClick={updateProductHandler} disabled={doDisabledCheck()}>
						<Typography>{t("Update Profile")}</Typography>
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
		</div>
	);
};

MyProfile.defaultProps = {
	initialValues: {
		_id: '',
		memberImage: '',
		memberNick: '',
		memberPhone: '',
		memberAddress: '',
	},
};

export default MyProfile;
