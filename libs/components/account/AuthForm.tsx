import React, { useState } from 'react';
import { useTranslation } from 'next-i18next';
import { Alert, Button, IconButton, InputAdornment, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import { logIn, signUp } from '../../auth';
import { translateMessage } from '../../i18n';
import PasswordRecovery from './PasswordRecovery';
import GoogleLogin from './GoogleLogin';

export default function AuthForm({ onComplete }: { onComplete: () => void | Promise<void> }) {
	const { t } = useTranslation('common');
	const [input, setInput] = useState({ nick: '', shopName: '', password: '', phone: '', email: '', type: 'USER' });
	const [loginView, setLoginView] = useState(true);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [recoveryOpen, setRecoveryOpen] = useState(false);

	const handleInput = (name: keyof typeof input, value: string) => {
		setInput((prev) => ({ ...prev, [name]: value }));
	};

	const changeView = (login: boolean) => {
		setLoginView(login);
		setMessage('');
		setShowPassword(false);
	};

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (busy) return;
		setBusy(true);
		setMessage('');
		try {
			if (loginView) await logIn(input.nick, input.password);
			else {
				if (input.nick.trim().length < 3 || input.nick.trim().length > 12)
					throw new Error('Username must contain 3–12 characters.');
				if (input.password.length < 5 || input.password.length > 12 || !input.password.trim())
					throw new Error('Password must contain 5–12 characters.');
				if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))
					throw new Error('Enter a valid email address.');
				if (input.type === 'SHOP' && (!input.shopName.trim() || input.shopName.trim().length > 100))
					throw new Error('Shop Name must contain 1–100 characters.');
				await signUp(input.nick, input.password, input.phone, input.type,
					input.type === 'SHOP' ? input.shopName : undefined, input.email);
			}
			await onComplete();
		} catch (err: any) {
			setMessage(err.message || 'Unable to continue. Please try again.');
		} finally {
			setBusy(false);
		}
	};

	return (
		<>
			<PasswordRecovery open={recoveryOpen} onClose={() => setRecoveryOpen(false)} onComplete={() => {
				setRecoveryOpen(false);
				changeView(true);
				handleInput('password', '');
			}} />
			<section className={'auth-shell'}>
				<aside className={'auth-visual'}>
					<div className={'auth-brand'}><SportsEsportsOutlinedIcon /> GAMENIX<span>365</span></div>
					<div className={'auth-visual-copy'}>
						<span className={'auth-eyebrow'}>{t('YOUR NEXT LEVEL STARTS HERE')}</span>
						<h2>{t('Your setup. Your community.')}</h2>
						<p>{t('Great equipment. Independent shops. One gaming community.')}</p>
					</div>
				</aside>
				<div className={'auth-form-panel'}>
					<div className={'auth-mode-switch'} aria-label={t('Login/Signup')}>
						<Button className={loginView ? 'selected' : ''} aria-pressed={loginView} disabled={busy} onClick={() => changeView(true)}>{t('Log in')}</Button>
						<Button className={!loginView ? 'selected' : ''} aria-pressed={!loginView} disabled={busy} onClick={() => changeView(false)}>{t('Sign up')}</Button>
					</div>
					<Stack className={'auth-heading'} spacing={1}>
						<Typography component="h2" id="auth-title">{t(loginView ? 'Welcome back' : 'Join the community')}</Typography>
						<Typography>{t(loginView ? 'Welcome back to your gaming community.' : 'Create your Gamenix365 account.')}</Typography>
					</Stack>
					<form className={'auth-form'} onSubmit={submit}>
						{message && <Alert severity="error">{translateMessage(message)}</Alert>}
						{!loginView && (
							<Stack spacing={1}>
								<Typography className={'auth-field-label'}>{t('Register as')}</Typography>
								<ToggleButtonGroup exclusive fullWidth value={input.type} disabled={busy} aria-label={t('Account type')}
									onChange={(_, value) => { if (value) handleInput('type', value); }}>
									<ToggleButton value="USER">{t('User')}</ToggleButton>
									<ToggleButton value="SHOP">{t('Shop')}</ToggleButton>
								</ToggleButtonGroup>
							</Stack>
						)}
						<div className={!loginView ? 'auth-field-grid' : ''}>
							<TextField fullWidth required autoFocus label={t('Username')} autoComplete="username" value={input.nick} disabled={busy}
								onChange={(event) => handleInput('nick', event.target.value)} inputProps={!loginView ? { minLength: 3, maxLength: 12 } : {}} />
							{!loginView && <TextField fullWidth required label={t('Phone')} type="tel" autoComplete="tel" value={input.phone} disabled={busy}
								onChange={(event) => handleInput('phone', event.target.value)} />}
						</div>
						{!loginView && input.type === 'SHOP' && <TextField fullWidth required label={t('Shop Name')} value={input.shopName} disabled={busy}
							inputProps={{ maxLength: 100 }} onChange={(event) => handleInput('shopName', event.target.value)} />}
						{!loginView && <TextField fullWidth type="email" label={t('Email (optional, for password recovery)')} autoComplete="email" value={input.email} disabled={busy}
							onChange={(event) => handleInput('email', event.target.value)} />}
						<TextField fullWidth required label={t('Password')} type={showPassword ? 'text' : 'password'} value={input.password} disabled={busy}
							autoComplete={loginView ? 'current-password' : 'new-password'} onChange={(event) => handleInput('password', event.target.value)}
							helperText={!loginView ? t('Use 5–12 characters for your password.') : undefined}
							inputProps={!loginView ? { minLength: 5, maxLength: 12 } : {}}
							InputProps={{ endAdornment: <InputAdornment position="end"><IconButton type="button" edge="end" disabled={busy}
								aria-label={t(showPassword ? 'Hide password' : 'Show password')} onClick={() => setShowPassword(!showPassword)}>
								{showPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
							</IconButton></InputAdornment> }} />
						{loginView && <Button className={'auth-forgot'} type="button" disabled={busy} onClick={() => setRecoveryOpen(true)}>{t('Forgot Password?')}</Button>}
						{!loginView && input.type === 'SHOP' && <Alert severity="info">{t('Your shop will be reviewed by an administrator before you can sell or organize events.')}</Alert>}
						<Button className={'auth-submit'} type="submit" variant="contained" fullWidth endIcon={<ArrowForwardRoundedIcon />}
							disabled={busy || !input.nick.trim() || !input.password || (!loginView && (!input.phone.trim() || (input.type === 'SHOP' && !input.shopName.trim())))}>
							{t(busy ? 'Please wait...' : loginView ? 'Log in' : 'Create account')}
						</Button>
					</form>
					<GoogleLogin disabled={busy} onBusyChange={setBusy} onComplete={onComplete} />
					<div className={'auth-switch-footer'}>
						<Typography component="span">{t(loginView ? 'Not registered yet?' : 'Have account?')}</Typography>
						<Button disabled={busy} onClick={() => changeView(!loginView)}>{t(loginView ? 'Sign up' : 'Log in')}</Button>
					</div>
				</div>
			</section>
		</>
	);
}
