import React, { useCallback, useEffect, useState } from 'react';
import { NextPage } from 'next';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import { Alert, Button, Stack, Typography } from '@mui/material';
import axios from 'axios';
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
	const device = useDeviceDetect();
	const token = getJwtToken();
	const user = useReactiveVar(userVar);
	const isShop = user.memberType === MemberType.SHOP;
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
		skip: !isShop || !user._id,
		fetchPolicy: 'network-only',
	});

	/** LIFECYCLES **/
	useEffect(() => {
		setUpdateData((prev) => ({
			...prev,
			memberNick: user.memberNick,
			...(isShop ? { shopName: user.shopName ?? '' } : {}),
			memberPhone: user.memberPhone,
			memberAddress: user.memberAddress,
			memberImage: user.memberImage,
		}));
	}, [user]);

	useEffect(() => {
		const member = memberData?.getMember;
		if (!isShop || !member || member._id !== user._id) return;
		setUpdateData((prev) => ({ ...prev, shopName: member.shopName ?? '' }));
		if (user.shopName !== (member.shopName ?? '')) {
			userVar({ ...userVar(), shopName: member.shopName ?? '' });
		}
	}, [memberData]);

	/** HANDLERS **/
	const uploadImage = async (e: any) => {
		try {
			const image = e.target.files[0];
			console.log('+image:', image);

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

			const responseImage = response.data.data.imageUploader;
			console.log('+responseImage: ', responseImage);
			updateData.memberImage = responseImage;
			setUpdateData({ ...updateData });

			return `${REACT_APP_API_URL}/${responseImage}`;
		} catch (err) {
			console.log('Error, uploadImage:', err);
		}
	};

	const updateProductHandler = useCallback(async () => {
		try {
			if (!user._id) throw new Error(Messages.error2);

			const input = { ...updateData, _id: user._id };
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
			if (isShop) await refetch();

			await sweetMixinSuccessAlert('information updated successfully.');
		} catch (err: any) {
			sweetErrorHandling(err).then();
		}
	}, [updateData, user._id, isShop]);

	const doDisabledCheck = () => {
		if (isShop) {
			if (loading || updating || error) return true;
			if (updateData.shopName === '' && !user.shopName) return false;
			return !updateData.shopName?.trim() || updateData.shopName.trim().length > 100;
		}
		if (
			updateData.memberNick === '' ||
			updateData.memberPhone === '' ||
			updateData.memberAddress === '' ||
			updateData.memberImage === ''
		) {
			return true;
		}
	};

	console.log('+updateData', updateData);

	return (
		<div id="my-profile-page">
			<Stack className="main-title-box">
				<Stack className="right-box">
					<Typography className="main-title">My Profile</Typography>
					<Typography className="sub-title">We are glad to see you again!</Typography>
				</Stack>
			</Stack>
			{isShop && error && <Alert severity="error">{error.message}</Alert>}
			<Stack className="top-box">
				{isShop && (
					<Typography className="shop-info-title" variant="h6">
						Shop Information
					</Typography>
				)}
				<Stack className="photo-box">
					<Typography className="title">Photo</Typography>
					<Stack className="image-big-box">
						<Stack className="image-box">
							<img
								src={
									updateData?.memberImage
										? `${REACT_APP_API_URL}/${updateData?.memberImage}`
										: `/img/profile/defaultUser.svg`
								}
								alt=""
							/>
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
								<Typography>Upload Profile Image</Typography>
							</label>
							<Typography className="upload-text">A photo must be in JPG, JPEG or PNG format!</Typography>
						</Stack>
					</Stack>
				</Stack>
				<Stack className="small-input-box">
					<Stack className="input-box">
						<Typography className="title">Username</Typography>
						<input
							type="text"
							placeholder="Your username"
							aria-label="Username"
							readOnly={isShop}
							value={updateData.memberNick}
							onChange={({ target: { value } }) => setUpdateData({ ...updateData, memberNick: value })}
						/>
					</Stack>
					{isShop && (
						<>
							<Stack className="input-box">
								<Typography className="title">Shop Name</Typography>
								<input
									type="text"
									aria-label="Shop Name"
									placeholder="Your public shop name"
									value={updateData.shopName ?? ''}
									maxLength={100}
									required
									onChange={({ target: { value } }) => setUpdateData({ ...updateData, shopName: value })}
								/>
								<Typography className="shop-name-help">
									Public business name. Your login username stays the same.
								</Typography>
							</Stack>
							<Stack className="input-box">
								<Typography className="title">Email</Typography>
								<input
									type="email"
									aria-label="Email"
									value={memberData?.getMember?._id === user._id ? memberData.getMember.memberEmail ?? '' : ''}
									placeholder={loading ? 'Loading...' : 'Not provided'}
									readOnly
								/>
							</Stack>
						</>
					)}
					<Stack className="input-box">
						<Typography className="title">Phone</Typography>
						<input
							type="text"
							placeholder="Your Phone"
							value={updateData.memberPhone}
							onChange={({ target: { value } }) => setUpdateData({ ...updateData, memberPhone: value })}
						/>
					</Stack>
				</Stack>
				<Stack className="address-box">
					<Typography className="title">Address</Typography>
					<input
						type="text"
						placeholder="Your address"
						value={updateData.memberAddress}
						onChange={({ target: { value } }) => setUpdateData({ ...updateData, memberAddress: value })}
					/>
				</Stack>
				<Stack className="about-me-box">
					<Button className="update-button" onClick={updateProductHandler} disabled={doDisabledCheck()}>
						<Typography>Update Profile</Typography>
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
