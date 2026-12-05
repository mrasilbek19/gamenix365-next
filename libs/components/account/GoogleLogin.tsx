import React, { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { Alert, Button, Divider, Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { loginWithGoogle } from '../../auth';
import { translateMessage } from '../../i18n';

interface GoogleIdentity {
	accounts: {
		id: {
			initialize: (options: {
				client_id: string;
				callback: (response: { credential?: string }) => void;
				ux_mode: string;
				auto_select: boolean;
			}) => void;
			renderButton: (
				element: HTMLElement,
				options: { theme: string; size: string; text: string; shape: string; width: number; locale: string },
			) => void;
		};
	};
}

export default function GoogleLogin({
	disabled,
	onBusyChange,
	onComplete,
}: {
	disabled: boolean;
	onBusyChange: (busy: boolean) => void;
	onComplete: () => void | Promise<void>;
}) {
	const { t, i18n } = useTranslation('common');
	const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
	const container = useRef<HTMLDivElement>(null);
	const pending = useRef(false);
	const callbacks = useRef({ disabled, onBusyChange, onComplete });
	callbacks.current = { disabled, onBusyChange, onComplete };
	const [ready, setReady] = useState(false);
	const [message, setMessage] = useState('');

	useEffect(() => {
		const google = (window as Window & { google?: GoogleIdentity }).google;
		if (!ready || !clientId || !google || !container.current) return;
		let disposed = false;
		google.accounts.id.initialize({
			client_id: clientId,
			ux_mode: 'popup',
			auto_select: false,
			callback: async ({ credential }) => {
				if (disposed || pending.current || callbacks.current.disabled) return;
				if (!credential) {
					setMessage('Google did not return a credential. Please try again.');
					return;
				}
				pending.current = true;
				callbacks.current.onBusyChange(true);
				setMessage('');
				try {
					await loginWithGoogle(credential);
					if (!disposed) await callbacks.current.onComplete();
				} catch (err: any) {
					if (!disposed) setMessage(err.message || 'Google sign-in failed. Please try again.');
				} finally {
					pending.current = false;
					if (!disposed) callbacks.current.onBusyChange(false);
				}
			},
		});
		let renderedWidth = 0;
		const render = () => {
			if (!container.current) return;
			const width = Math.min(400, Math.floor(container.current.clientWidth));
			if (!width || width === renderedWidth) return;
			renderedWidth = width;
			container.current.replaceChildren();
			google.accounts.id.renderButton(container.current, {
				theme: 'outline',
				size: 'large',
				text: 'continue_with',
				shape: 'rectangular',
				width,
				locale: i18n.language === 'kr' ? 'ko' : i18n.language,
			});
		};
		render();
		const observer = new ResizeObserver(render);
		observer.observe(container.current);
		return () => {
			disposed = true;
			observer.disconnect();
		};
	}, [ready, clientId, i18n.language]);

	return (
		<div className={'auth-google'}>
			<Divider>{t('or continue with')}</Divider>
			{clientId ? (
				<>
					<Script
						src="https://accounts.google.com/gsi/client"
						strategy="afterInteractive"
						onReady={() => setReady(true)}
						onError={() => setMessage('Google sign-in could not load. Please check your connection.')}
					/>
					<div
						className={'auth-google-button'}
						ref={container}
						aria-disabled={disabled}
						style={{ pointerEvents: disabled ? 'none' : undefined }}
					/>
					{!ready && !message && <Typography role="status">{t('Loading Google sign-in...')}</Typography>}
				</>
			) : (
				<>
					<Button fullWidth variant="outlined" disabled>
						{t('Continue with Google')}
					</Button>
					<Typography variant="caption">{t('Google sign-in is not configured yet.')}</Typography>
				</>
			)}
			{message && <Alert severity="error">{translateMessage(message)}</Alert>}
		</div>
	);
}
