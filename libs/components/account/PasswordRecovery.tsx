import { translateMessage } from '../../i18n';
import { useTranslation } from 'next-i18next';
import React, { useEffect, useState } from 'react';
import { useMutation } from '@apollo/client';
import {
	Alert,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import { REQUEST_PASSWORD_RESET, VERIFY_PASSWORD_RESET_CODE, RESET_PASSWORD } from '../../../apollo/user/mutation';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { sweetMixinSuccessAlert } from '../../sweetAlert';

// Petora's request → code → reset interaction, using Gamenix's existing inputs.
export default function PasswordRecovery({
	open,
	onClose,
	onComplete,
}: {
	open: boolean;
	onClose: () => void;
	onComplete: () => void;
}) {
	const { t } = useTranslation('common');
	const [step, setStep] = useState(0);
	const [nick, setNick] = useState('');
	const [email, setEmail] = useState('');
	const [code, setCode] = useState('');
	const [resetToken, setResetToken] = useState('');
	const [password, setPassword] = useState('');
	const [confirm, setConfirm] = useState('');
	const [message, setMessage] = useState('');
	const [cooldown, setCooldown] = useState(0);
	const [request, { loading: requesting }] = useMutation(REQUEST_PASSWORD_RESET, {
		context: { handleErrorsLocally: true },
	});
	const [verify, { loading: verifying }] = useMutation(VERIFY_PASSWORD_RESET_CODE, {
		context: { handleErrorsLocally: true },
	});
	const [reset, { loading: resetting }] = useMutation(RESET_PASSWORD, { context: { handleErrorsLocally: true } });
	const busy = requesting || verifying || resetting;
	useEffect(() => {
		if (!open) {
			setStep(0);
			setCode('');
			setResetToken('');
			setPassword('');
			setConfirm('');
			setMessage('');
		}
	}, [open]);
	useEffect(() => {
		if (!cooldown) return;
		const timer = window.setTimeout(() => setCooldown(cooldown - 1), 1000);
		return () => window.clearTimeout(timer);
	}, [cooldown]);
	const sendCode = async () => {
		await request({ variables: { input: { memberNick: nick.trim(), memberEmail: email.trim().toLowerCase() } } });
		setCode('');
		setCooldown(60);
		setStep(1);
	};
	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (busy) return;
		setMessage('');
		try {
			if (step === 0) await sendCode();
			else if (step === 1) {
				const { data } = await verify({ variables: { input: { memberNick: nick.trim(), code } } });
				if (!data?.verifyPasswordResetCode) throw new Error('Request a new code and try again.');
				setResetToken(data.verifyPasswordResetCode);
				setStep(2);
			} else {
				if (password !== confirm) throw new Error('Passwords do not match.');
				if (password.length < 5 || password.length > 12 || !password.trim())
					throw new Error('Use 5–12 characters for your password.');
				const { data } = await reset({ variables: { input: { resetToken, memberPassword: password } } });
				if (!data?.resetPassword) throw new Error('Reset expired. Request a new code.');
				setResetToken('');
				onComplete();
				await sweetMixinSuccessAlert('Password updated. Log in with your new password.');
			}
		} catch (err: any) {
			setMessage(err.message || 'Unable to continue. Please try again.');
		}
	};
	return (
		<Dialog
			className="auth-recovery"
			open={open}
			onClose={busy ? undefined : onClose}
			fullWidth
			maxWidth="xs"
			aria-labelledby="recovery-title"
		>
			<IconButton className="auth-close" aria-label={t('Close password recovery')} disabled={busy} onClick={onClose}>
				<CloseRoundedIcon />
			</IconButton>
			<form onSubmit={submit}>
				<DialogTitle id="recovery-title">
					{t(['Recover password', 'Enter your code', 'Set a new password'][step])}
				</DialogTitle>
				<DialogContent>
					<Stack spacing={2} sx={{ pt: 1 }}>
						<Typography variant="body2">
							{step === 0
								? t('Use your username and the email saved in your profile.')
								: step === 1
								? t('If the account and email match, a six-digit code has been sent. Check your spam folder too.')
								: t('Choose a password with 5–12 characters.')}
						</Typography>
						{translateMessage(message) && <Alert severity="error">{translateMessage(message)}</Alert>}
						{step === 0 && (
							<>
								<TextField
									autoFocus
									required
									label={t('Username')}
									value={nick}
									inputProps={{ minLength: 3, maxLength: 12 }}
									onChange={(e) => setNick(e.target.value)}
									disabled={busy}
								/>
								<TextField
									required
									type="email"
									label={t('Account email')}
									value={email}
									autoComplete="email"
									onChange={(e) => setEmail(e.target.value)}
									disabled={busy}
								/>
							</>
						)}
						{step === 1 && (
							<>
								<TextField
									autoFocus
									required
									label={t('Six-digit code')}
									value={code}
									autoComplete="one-time-code"
									inputProps={{ inputMode: 'numeric', pattern: '[0-9]{6}', maxLength: 6 }}
									onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
									disabled={busy}
								/>
								<Button
									disabled={busy || cooldown > 0}
									onClick={async () => {
										setMessage('');
										try {
											await sendCode();
										} catch (err: any) {
											setMessage(err.message);
										}
									}}
								>
									{cooldown ? t('Resend in {{count}} seconds', { count: cooldown }) : t('Resend code')}
								</Button>
							</>
						)}
						{step === 2 && (
							<>
								<TextField
									autoFocus
									required
									type="password"
									label={t('New password')}
									autoComplete="new-password"
									value={password}
									inputProps={{ minLength: 5, maxLength: 12 }}
									onChange={(e) => setPassword(e.target.value)}
									disabled={busy}
								/>
								<TextField
									required
									type="password"
									label={t('Confirm password')}
									autoComplete="new-password"
									value={confirm}
									onChange={(e) => setConfirm(e.target.value)}
									disabled={busy}
								/>
							</>
						)}
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button
						disabled={busy}
						onClick={
							step
								? () => {
										setStep(0);
										setResetToken('');
										setMessage('');
								  }
								: onClose
						}
					>
						{step ? t('Start over') : t('Cancel')}
					</Button>
					<Button variant="contained" type="submit" disabled={busy || (step === 1 && code.length !== 6)}>
						{busy ? t('Please wait...') : t(['Send code', 'Verify code', 'Update password'][step])}
					</Button>
				</DialogActions>
			</form>
		</Dialog>
	);
}
