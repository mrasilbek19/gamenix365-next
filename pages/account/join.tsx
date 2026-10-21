import { useTranslation } from 'next-i18next';
import React, { useCallback, useState } from 'react';
import { NextPage } from 'next';
import useDeviceDetect from '../../libs/hooks/useDeviceDetect';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import { Box, Button, Stack, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { useRouter } from 'next/router';
import { logIn, signUp } from '../../libs/auth';
import { sweetMixinErrorAlert } from '../../libs/sweetAlert';
import PasswordRecovery from '../../libs/components/account/PasswordRecovery';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const Join: NextPage = () => {
	const { t } = useTranslation('common');
	const router = useRouter();
	const device = useDeviceDetect();
	const [input, setInput] = useState({ nick: '', shopName: '', password: '', phone: '', email: '', type: 'USER' });
	const [busy, setBusy] = useState(false);
	const [recoveryOpen, setRecoveryOpen] = useState(false);
	const [loginView, setLoginView] = useState<boolean>(true);

	/** HANDLERS **/
	const viewChangeHandler = (state: boolean) => {
		setLoginView(state);
	};

	const handleInput = useCallback((name: any, value: any) => {
		setInput((prev) => {
			return { ...prev, [name]: value };
		});
	}, []);

	const doLogin = useCallback(async () => {
		if (busy) return;
		setBusy(true);
		try {
			await logIn(input.nick, input.password);
			const referrer = router.query.referrer;
			await router.push(
				typeof referrer === 'string' && referrer.startsWith('/') && !referrer.startsWith('//') ? referrer : '/',
			);
		} catch (err: any) {
			await sweetMixinErrorAlert(err.message);
		} finally {
			setBusy(false);
		}
	}, [input, busy, router]);

	const doSignUp = useCallback(async () => {
		if (busy) return;
		setBusy(true);
		try {
			if (input.nick.trim().length < 3 || input.nick.trim().length > 12)
				throw new Error('Username must contain 3–12 characters.');
			if (input.password.length < 5 || input.password.length > 12 || !input.password.trim())
				throw new Error('Password must contain 5–12 characters.');
			if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))
				throw new Error('Enter a valid email address.');
			if (input.type === 'SHOP' && (!input.shopName.trim() || input.shopName.trim().length > 100)) {
				throw new Error('Shop Name must contain 1–100 characters.');
			}
			await signUp(
				input.nick,
				input.password,
				input.phone,
				input.type,
				input.type === 'SHOP' ? input.shopName : undefined,
				input.email,
			);
			const referrer = router.query.referrer;
			await router.push(
				typeof referrer === 'string' && referrer.startsWith('/') && !referrer.startsWith('//') ? referrer : '/',
			);
		} catch (err: any) {
			await sweetMixinErrorAlert(err.message);
		} finally {
			setBusy(false);
		}
	}, [input, busy, router]);

	return (
		<Stack className={'join-page'}>
			<PasswordRecovery
				open={recoveryOpen}
				onClose={() => setRecoveryOpen(false)}
				onComplete={() => {
					setRecoveryOpen(false);
					setLoginView(true);
					handleInput('password', '');
				}}
			/>
			<Stack className={'container'}>
				<Stack className={'main'}>
					<Stack className={'left'}>
						{/* @ts-ignore */}
						<Box className={'logo'}>
							<span>GAMENIX365</span>
						</Box>
						<Box className={'info'}>
							<span>{loginView ? t("login") : t("signup")}</span>
							<p>{loginView ? t("Welcome back to your gaming community.") : t("Create your Gamenix365 account.")}</p>
						</Box>
						<Box className={'input-wrap'}>
							<div className={'input-box'}>
								<span>{loginView || input.type === 'SHOP' ? t("Username") : t("Nickname")}</span>
								<input
									type="text"
									placeholder={loginView || input.type === 'SHOP' ? t("Enter Username") : t("Enter Nickname")}
									aria-label={loginView || input.type === 'SHOP' ? t("Username") : t("Nickname")}
									onChange={(e) => handleInput('nick', e.target.value)}
									required={true}
									onKeyDown={(event) => {
										if (event.key == 'Enter' && loginView) doLogin();
										if (event.key == 'Enter' && !loginView) doSignUp();
									}}
								/>
							</div>
							{!loginView && input.type === 'SHOP' && (
								<div className={'input-box'}>
									<span>{t("Shop Name")}</span>
									<input
										type="text"
										aria-label={t("Shop Name")}
										placeholder={t("Enter your public shop name")}
										value={input.shopName}
										onChange={(e) => handleInput('shopName', e.target.value)}
										maxLength={100}
										required={true}
										onKeyDown={(event) => {
											if (event.key === 'Enter') doSignUp();
										}}
									/>
								</div>
							)}
							<div className={'input-box'}>
								<span>{t("Password (5–12 characters)")}</span>
								<input
									type="password"
									autoComplete={loginView ? 'current-password' : 'new-password'}
									placeholder={t("Enter Password")}
									value={input.password}
									onChange={(e) => handleInput('password', e.target.value)}
									required={true}
									onKeyDown={(event) => {
										if (event.key == 'Enter' && loginView) doLogin();
										if (event.key == 'Enter' && !loginView) doSignUp();
									}}
								/>
							</div>
							{!loginView && (
								<div className={'input-box'}>
									<span>{t("Phone")}</span>
									<input
										type="text"
										placeholder={t("Enter Phone")}
										onChange={(e) => handleInput('phone', e.target.value)}
										required={true}
										onKeyDown={(event) => {
											if (event.key == 'Enter') doSignUp();
										}}
									/>
								</div>
							)}
							{!loginView && (
								<div className="input-box">
									<span>{t("Email (optional, for password recovery)")}</span>
									<input
										type="email"
										aria-label={t("Email")}
										autoComplete="email"
										value={input.email}
										onChange={(e) => handleInput('email', e.target.value)}
									/>
								</div>
							)}
						</Box>
						<Box className={'register'}>
							{!loginView && (
								<div className={'type-option'}>
									<span className={'text'}>{t("Register as")}</span>
									<ToggleButtonGroup
										value={input.type}
										exclusive
										fullWidth
										aria-label={t("Account type")}
										onChange={(_, value) => {
											if (value) handleInput('type', value);
										}}
									>
										<ToggleButton value="USER">{t("User")}</ToggleButton>
										<ToggleButton value="SHOP">{t("Shop")}</ToggleButton>
									</ToggleButtonGroup>
								</div>
							)}

							{!loginView && input.type === 'SHOP' && (
								<p>{t("Your shop will be reviewed by an administrator before you can sell or organize events.")}</p>
							)}
							{loginView && (
								<div className={'remember-info'}>
									<Button size="small" onClick={() => setRecoveryOpen(true)}>{t("Lost your password?")}{' '}</Button>
								</div>
							)}

							{loginView ? (
								<Button
									variant="contained"
									endIcon={<img src="/img/icons/rightup.svg" alt="" />}
									disabled={busy || input.nick == '' || input.password == ''}
									onClick={doLogin}
								>
									{busy ? t("Logging in...") : t("LOGIN")}
								</Button>
							) : (
								<Button
									variant="contained"
									disabled={
										busy ||
										input.nick == '' ||
										input.password == '' ||
										input.phone == '' ||
										input.type == '' ||
										(input.type === 'SHOP' && !input.shopName.trim())
									}
									onClick={doSignUp}
									endIcon={<img src="/img/icons/rightup.svg" alt="" />}
								>
									{busy ? t("Creating account...") : t("SIGNUP")}
								</Button>
							)}
						</Box>
						<Box className={'ask-info'}>
							{loginView ? (
								<p>{t("Not registered yet?")}{' '}<b
										onClick={() => {
											viewChangeHandler(false);
										}}
									>
										{busy ? t("Creating account...") : t("SIGNUP")}
									</b>
								</p>
							) : (
								<p>{t("Have account?")}{' '}<b onClick={() => viewChangeHandler(true)}>{' '}{t("LOGIN")}</b>
								</p>
							)}
						</Box>
					</Stack>
					<Stack className={'right'}></Stack>
				</Stack>
			</Stack>
		</Stack>
	);
};

export default withLayoutBasic(Join);
