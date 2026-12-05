import React from 'react';
import { Dialog, IconButton } from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useTranslation } from 'next-i18next';
import AuthForm from './AuthForm';

export default function AuthDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
	const { t } = useTranslation('common');
	return (
		<Dialog
			open={open}
			onClose={onClose}
			maxWidth="md"
			fullWidth
			className={'auth-dialog'}
			aria-labelledby="auth-title"
			PaperProps={{ className: 'auth-dialog-paper' }}
		>
			<IconButton className={'auth-close'} aria-label={t('Close authentication')} onClick={onClose}>
				<CloseRoundedIcon />
			</IconButton>
			<AuthForm onComplete={onClose} />
		</Dialog>
	);
}
