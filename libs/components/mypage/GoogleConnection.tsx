import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { GET_AUTHENTICATION_OPTIONS, GET_GOOGLE_CONNECTED } from '../../../apollo/user/query';
import { LINK_GOOGLE_ACCOUNT } from '../../../apollo/user/mutation';
import { getSessionRevision } from '../../auth';
import AuthField from '../account/AuthField';
import GoogleLogin from '../account/GoogleLogin';
import { authMessage } from '../account/authMessages';

export default function GoogleConnection() {
	const { t } = useTranslation('common');
	const { data: options } = useQuery(GET_AUTHENTICATION_OPTIONS, { context: { handleErrorsLocally: true } });
	const enabled = Boolean(options?.authenticationOptions?.googleEnabled && process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
	const { data, refetch } = useQuery(GET_GOOGLE_CONNECTED, {
		skip: !enabled,
		fetchPolicy: 'no-cache',
		context: { handleErrorsLocally: true },
	});
	const [link] = useMutation(LINK_GOOGLE_ACCOUNT, { context: { handleErrorsLocally: true } });
	const [open, setOpen] = useState(false);
	const [credential, setCredential] = useState('');
	const [password, setPassword] = useState('');
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');

	if (!enabled || !data) return null;

	return (
		<Stack component="section" className="profile-google-connection" spacing={2}>
			<Typography component="h2" variant="h6">
				{t('Google sign-in')}
			</Typography>
			{data.googleConnected ? (
				<Alert severity="success">{t('Google is connected to your account.')}</Alert>
			) : open ? (
				<>
					<Typography>
						{t('Choose the Google account you want to connect, then confirm with your current password.')}
					</Typography>
					{message && <Alert severity="error">{t(message)}</Alert>}
					{credential ? (
						<form
							className="auth-form"
							onSubmit={async (event) => {
								event.preventDefault();
								if (busy) return;
								const revision = getSessionRevision();
								setBusy(true);
								setMessage('');
								try {
									const result = await link({
										variables: { input: { idToken: credential, memberPassword: password } },
									});
									if (revision !== getSessionRevision()) return;
									if (!result.data?.linkGoogleAccount) throw new Error();
									setOpen(false);
									setCredential('');
									await refetch();
								} catch (error) {
									setMessage(authMessage(error, 'Unable to connect Google. Please try again.'));
								} finally {
									setPassword('');
									setBusy(false);
								}
							}}
						>
							<AuthField
								label={t('Current password')}
								type="password"
								autoComplete="current-password"
								required
								disabled={busy}
								inputProps={{ minLength: 5, maxLength: 12 }}
								value={password}
								onChange={(event) => setPassword(event.target.value)}
							/>
							<Button className="auth-submit" type="submit" disabled={busy} aria-busy={busy}>
								{t('Confirm Google connection')}
							</Button>
						</form>
					) : (
						<GoogleLogin disabled={busy} onBusyChange={setBusy} onCredential={async (token) => setCredential(token)} />
					)}
					<Button
						disabled={busy}
						onClick={() => {
							setOpen(false);
							setCredential('');
							setPassword('');
							setMessage('');
						}}
					>
						{t('Cancel')}
					</Button>
				</>
			) : (
				<Button variant="outlined" onClick={() => setOpen(true)}>
					{t('Connect Google')}
				</Button>
			)}
		</Stack>
	);
}
