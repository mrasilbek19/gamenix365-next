import React, { useRef, useState } from 'react';
import { useQuery } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import {
	Alert,
	Button,
	Checkbox,
	CircularProgress,
	Divider,
	FormControlLabel,
	IconButton,
	InputAdornment,
	Tab,
	Tabs,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { GET_AUTHENTICATION_OPTIONS } from '../../../apollo/user/query';
import { logIn, loginWithGoogle, signUp } from '../../auth';
import PasswordRecovery from './PasswordRecovery';
import GoogleLogin from './GoogleLogin';
import AuthField from './AuthField';
import { acceptPoliciesMessage, authMessage } from './authMessages';

export default function AuthForm({ onComplete }: { onComplete: () => void | Promise<void> }) {
	const { t } = useTranslation('common');
	const {
		data,
		loading: optionsLoading,
		error: optionsError,
		refetch,
	} = useQuery(GET_AUTHENTICATION_OPTIONS, {
		context: { handleErrorsLocally: true },
		notifyOnNetworkStatusChange: true,
	});
	const options = data?.authenticationOptions;
	const registrationEnabled = options?.registrationEnabled === true;
	const policies = Boolean(options?.termsUrl && options?.privacyUrl);
	const google = Boolean(options?.googleEnabled && process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim());
	const [input, setInput] = useState({ nick: '', phone: '', email: '', shopName: '', password: '', confirm: '' });
	const [loginView, setLoginView] = useState(true);
	const [shop, setShop] = useState(false);
	const [accepted, setAccepted] = useState(false);
	const [googleCredential, setGoogleCredential] = useState('');
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirm, setShowConfirm] = useState(false);
	const [recoveryOpen, setRecoveryOpen] = useState(false);
	const [touched, setTouched] = useState<Partial<Record<keyof typeof input, boolean>>>({});
	const form = useRef<HTMLFormElement>(null);

	const validation = {
		nick: input.nick.trim().length < 3 || input.nick.trim().length > 12 ? 'Username must contain 3–12 characters.' : '',
		phone:
			!loginView && (!/^\+?\d[\d ()-]{5,23}$/.test(input.phone.trim()) || input.phone.replace(/\D/g, '').length < 6)
				? 'Enter a valid phone number.'
				: '',
		shopName: !loginView && shop && !input.shopName.trim() ? 'Required field' : '',
		email:
			!loginView && input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())
				? 'Enter a valid email address.'
				: '',
		password:
			input.password.length < 5 || input.password.length > 12 || !input.password.trim()
				? 'Use 5–12 characters for your password.'
				: '',
		confirm: !loginView && (!input.confirm || input.confirm !== input.password) ? 'Passwords do not match.' : '',
	};
	const valid = !Object.values(validation).some(Boolean);
	const field = (name: keyof typeof input) => ({
		value: input[name],
		disabled: busy,
		onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
			setInput((prev) => ({ ...prev, [name]: event.target.value }));
			setMessage('');
		},
		onBlur: () => setTouched((prev) => ({ ...prev, [name]: true })),
		error: Boolean(touched[name] && validation[name]),
		helperText: touched[name] && validation[name] ? t(validation[name]) : undefined,
	});
	const changeView = (nextLoginView: boolean) => {
		if (nextLoginView === loginView) return;
		setLoginView(nextLoginView);
		setTouched({});
		setInput((prev) => ({ ...prev, password: '', confirm: '' }));
		setShowPassword(false);
		setShowConfirm(false);
		setGoogleCredential('');
		setAccepted(false);
		setMessage('');
	};

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (busy || (!loginView && !registrationEnabled)) return;
		setMessage('');
		if (!valid) {
			setTouched({ nick: true, phone: true, shopName: true, email: true, password: true, confirm: true });
			requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus());
			return;
		}
		if (!loginView && policies && !accepted) {
			setMessage(acceptPoliciesMessage);
			return;
		}
		setBusy(true);
		try {
			if (loginView) await logIn(input.nick, input.password);
			else
				await signUp(
					input.nick,
					input.password,
					input.phone,
					shop ? 'SHOP' : 'USER',
					shop ? input.shopName : undefined,
					input.email,
					accepted,
				);
			await onComplete();
		} catch (error) {
			setMessage(
				authMessage(
					error,
					loginView ? 'Unable to sign in. Please try again.' : 'Unable to create your account. Please try again.',
				),
			);
		} finally {
			setBusy(false);
		}
	};

	const completeGoogle = async (credential: string) => {
		setMessage('');
		try {
			await loginWithGoogle(credential, accepted);
			setGoogleCredential('');
			await onComplete();
		} catch (error) {
			const text = authMessage(error, 'Google sign-in failed. Please try again.');
			if (policies && text === acceptPoliciesMessage) {
				setGoogleCredential(credential);
				return;
			}
			setGoogleCredential('');
			setMessage(text);
		}
	};

	const passwordAdornment = (visible: boolean, toggle: () => void) => (
		<InputAdornment position="end">
			<IconButton
				type="button"
				disabled={busy}
				aria-label={t(visible ? 'Hide password' : 'Show password')}
				onClick={toggle}
			>
				{visible ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
			</IconButton>
		</InputAdornment>
	);

	const googleAvailable = google && (loginView || (registrationEnabled && !shop));

	return (
		<>
			<PasswordRecovery
				open={recoveryOpen}
				onClose={() => setRecoveryOpen(false)}
				onComplete={() => setRecoveryOpen(false)}
			/>
			<section className="auth-shell" aria-labelledby="auth-title">
				<div className="auth-form-panel">
					<div className="auth-panel-content">
						<Tabs
							className="auth-tabs"
							aria-label={t('Login/Signup')}
							value={loginView ? 'login' : 'signup'}
							onChange={(_, value) => changeView(value === 'login')}
							variant="fullWidth"
						>
							<Tab id="auth-login-tab" aria-controls="auth-panel" value="login" label={t('Log in')} disabled={busy} />
							<Tab
								id="auth-signup-tab"
								aria-controls="auth-panel"
								value="signup"
								label={t('Sign up')}
								disabled={busy}
							/>
						</Tabs>
						<div
							id="auth-panel"
							className="auth-panel"
							role="tabpanel"
							aria-labelledby={loginView ? 'auth-login-tab' : 'auth-signup-tab'}
						>
							<div className="auth-heading" key={String(loginView)}>
								<h1 id="auth-title">{t(loginView ? 'Welcome back' : 'Create your account')}</h1>
								<p>
									{t(
										loginView
											? 'Sign in to explore gaming gear and manage your orders.'
											: 'Join Gamenix365 and build your next setup.',
									)}
								</p>
							</div>
							{message && <Alert severity="error">{t(message)}</Alert>}
							{googleCredential ? (
								<div className="auth-form">
									<Typography>{t('Review the policies to create your Google account.')}</Typography>
									<PolicyAcceptance
										accepted={accepted}
										onChange={setAccepted}
										disabled={busy}
										termsUrl={options.termsUrl}
										privacyUrl={options.privacyUrl}
									/>
									<Button
										className="auth-submit"
										disabled={!accepted || busy}
										onClick={async () => {
											setBusy(true);
											try {
												await completeGoogle(googleCredential);
											} finally {
												setBusy(false);
											}
										}}
									>
										{t('Create account')}
									</Button>
									<Button onClick={() => setGoogleCredential('')} disabled={busy}>
										{t('Cancel')}
									</Button>
								</div>
							) : (
								<form
									ref={form}
									className={loginView ? 'auth-form' : 'auth-form auth-signup'}
									onSubmit={submit}
									noValidate
								>
									{!loginView && (
										<>
											<ToggleButtonGroup
												exclusive
												fullWidth
												value={shop ? 'SHOP' : 'USER'}
												disabled={busy}
												aria-label={t('Account type')}
												onChange={(_, value) => {
													if (value) setShop(value === 'SHOP');
												}}
											>
												<ToggleButton value="USER">{t('User')}</ToggleButton>
												<ToggleButton value="SHOP">{t('Shop')}</ToggleButton>
											</ToggleButtonGroup>
											{!registrationEnabled &&
												(optionsLoading ? (
													<Typography className="auth-shop-note" role="status">
														{t('Checking registration availability…')}
													</Typography>
												) : optionsError ? (
													<Alert
														severity="warning"
														action={
															<Button color="inherit" size="small" onClick={() => void refetch().catch(() => {})}>
																{t('Retry')}
															</Button>
														}
													>
														{t('Could not check registration availability.')}
													</Alert>
												) : (
													<Alert severity="info">{t('Registration is temporarily unavailable.')}</Alert>
												))}
										</>
									)}
									<AuthField
										required
										label={t('Username')}
										autoComplete="username"
										inputProps={{ autoCapitalize: 'none', maxLength: 12 }}
										{...field('nick')}
										InputProps={{
											startAdornment: (
												<InputAdornment position="start">
													<PersonOutlineRoundedIcon />
												</InputAdornment>
											),
										}}
									/>
									{!loginView && (
										<>
											<AuthField
												required
												label={t('Phone')}
												type="tel"
												autoComplete="tel"
												inputProps={{ maxLength: 24 }}
												{...field('phone')}
											/>
											{shop && (
												<AuthField
													required
													label={t('Shop Name')}
													inputProps={{ maxLength: 100 }}
													{...field('shopName')}
												/>
											)}
											<AuthField
												className={shop ? undefined : 'auth-wide-field'}
												label={t('Email (optional, for password recovery)')}
												type="email"
												autoComplete="email"
												inputProps={{ maxLength: 254 }}
												{...field('email')}
											/>
										</>
									)}
									<AuthField
										required
										label={t('Password')}
										type={showPassword ? 'text' : 'password'}
										autoComplete={loginView ? 'current-password' : 'new-password'}
										inputProps={{ maxLength: 12 }}
										{...field('password')}
										InputProps={{
											startAdornment: (
												<InputAdornment position="start">
													<LockOutlinedIcon />
												</InputAdornment>
											),
											endAdornment: passwordAdornment(showPassword, () => setShowPassword(!showPassword)),
										}}
									/>
									{loginView && options?.passwordRecoveryEnabled && (
										<Button className="auth-forgot" type="button" disabled={busy} onClick={() => setRecoveryOpen(true)}>
											{t('Forgot Password?')}
										</Button>
									)}
									{!loginView && (
										<>
											<AuthField
												required
												label={t('Confirm password')}
												type={showConfirm ? 'text' : 'password'}
												autoComplete="new-password"
												inputProps={{ maxLength: 12 }}
												{...field('confirm')}
												InputProps={{
													endAdornment: passwordAdornment(showConfirm, () => setShowConfirm(!showConfirm)),
												}}
											/>
											{shop && (
												<Typography className="auth-shop-note">
													{t('An administrator reviews each shop. You can add your shop photo after signing up.')}
												</Typography>
											)}
											{policies && (
												<PolicyAcceptance
													accepted={accepted}
													onChange={setAccepted}
													disabled={busy}
													termsUrl={options.termsUrl}
													privacyUrl={options.privacyUrl}
												/>
											)}
										</>
									)}
									<Button
										className="auth-submit"
										type="submit"
										variant="contained"
										disabled={busy || (!loginView && (!registrationEnabled || !valid || (policies && !accepted)))}
										aria-busy={busy}
										startIcon={busy ? <CircularProgress color="inherit" size={16} /> : undefined}
										endIcon={!busy && <ArrowForwardRoundedIcon />}
									>
										{t(busy ? 'Please wait...' : loginView ? 'Log in' : 'Create account')}
									</Button>
								</form>
							)}
							{googleAvailable && (
								<div className="auth-social" hidden={Boolean(googleCredential)}>
									<Divider>{t('OR CONTINUE WITH')}</Divider>
									<GoogleLogin disabled={busy} onBusyChange={setBusy} onCredential={completeGoogle} />
								</div>
							)}
							{loginView && !optionsLoading && !googleAvailable && (
								<div className="auth-social">
									<Divider>{t('OR CONTINUE WITH')}</Divider>
									<Button className="auth-google-unavailable" variant="outlined" disabled>
										{t('Continue with Google')}
									</Button>
								</div>
							)}
							<div className="auth-switch-footer">
								<span>{t(loginView ? 'New to Gamenix365?' : 'Already have an account?')}</span>
								<Button disabled={busy} onClick={() => changeView(!loginView)}>
									{t(loginView ? 'Sign up' : 'Log in')}
								</Button>
							</div>
						</div>
					</div>
				</div>
				<aside className="auth-visual">
					<div className="auth-visual-copy">
						<h2>
							<span>{t('PLAY.')}</span>
							<span>{t('UPGRADE.')}</span>
							<span>{t('DOMINATE.')}</span>
						</h2>
						<p>{t('Discover premium gaming gear, explore independent shops, and build your ultimate gaming setup.')}</p>
					</div>
				</aside>
			</section>
		</>
	);
}

function PolicyAcceptance({
	accepted,
	onChange,
	disabled,
	termsUrl,
	privacyUrl,
}: {
	accepted: boolean;
	onChange: (value: boolean) => void;
	disabled: boolean;
	termsUrl: string;
	privacyUrl: string;
}) {
	const { t } = useTranslation('common');
	return (
		<div className="auth-policies">
			<FormControlLabel
				control={
					<Checkbox checked={accepted} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
				}
				label={t('I accept the Terms of Service and Privacy Policy.')}
			/>
			<div className="auth-policy-links">
				<a href={termsUrl} target="_blank" rel="noreferrer">
					{t('Terms of Service')}
				</a>
				<a href={privacyUrl} target="_blank" rel="noreferrer">
					{t('Privacy Policy')}
				</a>
			</div>
		</div>
	);
}
