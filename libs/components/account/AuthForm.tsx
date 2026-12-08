import React, { useRef, useState } from 'react';
import Link from 'next/link';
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
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { GET_AUTHENTICATION_OPTIONS } from '../../../apollo/user/query';
import { logIn, loginWithGoogle, signUp } from '../../auth';
import PasswordRecovery from './PasswordRecovery';
import GoogleLogin from './GoogleLogin';
import AuthField from './AuthField';
import { acceptPoliciesMessage, authMessage } from './authMessages';

export default function AuthForm({
	onComplete,
	page = false,
}: {
	onComplete: () => void | Promise<void>;
	page?: boolean;
}) {
	const { t } = useTranslation('common');
	const { data, loading: optionsLoading } = useQuery(GET_AUTHENTICATION_OPTIONS, {
		context: { handleErrorsLocally: true },
	});
	const options = data?.authenticationOptions;
	const policies = Boolean(options?.termsUrl && options?.privacyUrl);
	const google = Boolean(options?.googleEnabled && process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
	const [input, setInput] = useState({ nick: '', phone: '', email: '', shopName: '', password: '', confirm: '' });
	const [loginView, setLoginView] = useState(true);
	const [shop, setShop] = useState(false);
	const [accepted, setAccepted] = useState(false);
	const [googleCredential, setGoogleCredential] = useState('');
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const [showPassword, setShowPassword] = useState(false);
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
	const changeView = () => {
		setLoginView(!loginView);
		setTouched({});
		setInput((prev) => ({ ...prev, password: '', confirm: '' }));
		setShowPassword(false);
		setGoogleCredential('');
		setAccepted(false);
		setMessage('');
	};

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (busy) return;
		setMessage('');
		if (Object.values(validation).some(Boolean)) {
			setTouched({ nick: true, phone: true, shopName: true, email: true, password: true, confirm: true });
			requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus());
			return;
		}
		if (!loginView && !accepted) {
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

	return (
		<>
			<PasswordRecovery
				open={recoveryOpen}
				onClose={() => setRecoveryOpen(false)}
				onComplete={() => setRecoveryOpen(false)}
			/>
			<section className="auth-shell" aria-labelledby="auth-title">
				<aside className="auth-visual">
					<Link href="/" className="auth-brand" aria-label="Gamenix365">
						GAMENIX<span>365</span>
					</Link>
					<div className="auth-photo" />
					<div className="auth-visual-copy">
						<h2>{t('Build your next setup.')}</h2>
						<p>{t('Shop gaming gear from independent sellers.')}</p>
					</div>
				</aside>
				<div className="auth-form-panel">
					<div className="auth-panel-content">
						<Link href="/" className="auth-brand auth-mobile-brand" aria-label="Gamenix365">
							GAMENIX<span>365</span>
						</Link>
						<div className="auth-heading">
							<Typography component={page ? 'h1' : 'h2'} id="auth-title">
								{t(loginView ? 'Sign in to Gamenix365' : 'Create your account')}
							</Typography>
							<Typography>
								{t(loginView ? 'Manage your orders and saved gear.' : 'Shop gaming gear and track your orders.')}
							</Typography>
						</div>
						{message && <Alert severity="error">{t(message)}</Alert>}
						{google && (loginView || !shop) && !googleCredential && (
							<>
								<GoogleLogin disabled={busy} onBusyChange={setBusy} onCredential={completeGoogle} />
								<Divider>{t('or use your username')}</Divider>
							</>
						)}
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
							<form ref={form} className="auth-form" onSubmit={submit} noValidate>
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
											<ToggleButton value="USER">{t('Shopper')}</ToggleButton>
											<ToggleButton value="SHOP">{t('Shop')}</ToggleButton>
										</ToggleButtonGroup>
										{!policies && !optionsLoading && (
											<Alert severity="info">{t('Registration is temporarily unavailable.')}</Alert>
										)}
									</>
								)}
								<AuthField
									required
									label={t('Username')}
									autoComplete="username"
									inputProps={{ autoCapitalize: 'none', maxLength: 12 }}
									{...field('nick')}
								/>
								{!loginView && (
									<>
										{shop && (
											<AuthField
												required
												label={t('Shop Name')}
												inputProps={{ maxLength: 100 }}
												{...field('shopName')}
											/>
										)}
										<AuthField
											required
											label={t('Phone')}
											type="tel"
											autoComplete="tel"
											inputProps={{ maxLength: 24 }}
											{...field('phone')}
										/>
										<AuthField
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
										endAdornment: (
											<InputAdornment position="end">
												<IconButton
													type="button"
													disabled={busy}
													aria-label={t(showPassword ? 'Hide password' : 'Show password')}
													onClick={() => setShowPassword(!showPassword)}
												>
													{showPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
												</IconButton>
											</InputAdornment>
										),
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
											type={showPassword ? 'text' : 'password'}
											autoComplete="new-password"
											inputProps={{ maxLength: 12 }}
											{...field('confirm')}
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
									disabled={busy || (!loginView && !policies)}
									aria-busy={busy}
									startIcon={busy ? <CircularProgress color="inherit" size={16} /> : undefined}
								>
									{t(busy ? 'Please wait...' : loginView ? 'Log in' : 'Create account')}
								</Button>
							</form>
						)}
						<div className="auth-switch-footer">
							<span>{t(loginView ? 'Not registered yet?' : 'Already have an account?')}</span>
							<Button disabled={busy} onClick={changeView}>
								{t(loginView ? 'Sign up' : 'Log in')}
							</Button>
						</div>
					</div>
				</div>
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
