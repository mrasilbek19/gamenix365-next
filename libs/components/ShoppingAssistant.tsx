import { useTranslation } from 'next-i18next';
import React, { useState } from 'react';
import { Button, Dialog, IconButton, Stack, TextField, Typography } from '@mui/material';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';

const ShoppingAssistant = () => {
	const { t } = useTranslation('common');
	const [open, setOpen] = useState<boolean>(false);
	const [messageInput, setMessageInput] = useState<string>('');

	return (
		<>
			<IconButton
				className={'shopping-assistant-button'}
				aria-label={t('Open AI shopping assistant')}
				aria-haspopup={'dialog'}
				aria-expanded={open}
				onClick={() => setOpen(true)}
			>
				<SmartToyOutlinedIcon />
			</IconButton>
			<Dialog
				open={open}
				onClose={() => setOpen(false)}
				disablePortal
				className={'shopping-assistant'}
				PaperProps={{ className: 'assistant-panel' }}
				aria-labelledby={'assistant-title'}
				aria-describedby={'assistant-status'}
			>
				<Stack className={'assistant-header'}>
					<Typography id={'assistant-title'}>{t('Gamenix365 AI Assistant')}</Typography>
					<IconButton aria-label={t('Close AI shopping assistant')} onClick={() => setOpen(false)}>
						<CloseIcon />
					</IconButton>
				</Stack>
				<Stack className={'assistant-messages'} role={'log'} aria-label={t('Assistant messages')}>
					<SmartToyOutlinedIcon className={'assistant-icon'} />
					<Typography className={'assistant-status'} id={'assistant-status'}>
						{t('Not connected')}{' '}
					</Typography>
					<Typography>
						{t(
							'AI recommendations are not available yet. Once connected, this assistant will help you find gaming equipment from Gamenix365 based on your budget and needs.',
						)}{' '}
					</Typography>
				</Stack>
				<Stack className={'assistant-compose'}>
					<TextField
						label={t('Your budget and needs')}
						placeholder={t('e.g. A gaming mouse under ₩50,000')}
						multiline
						maxRows={3}
						fullWidth
						value={messageInput}
						onChange={(e) => setMessageInput(e.target.value)}
						inputProps={{ 'aria-describedby': 'assistant-send-status' }}
					/>
					<Button variant={'contained'} endIcon={<SendIcon />} disabled>
						{t('Send')}{' '}
					</Button>
					<Typography id={'assistant-send-status'}>
						{t('Messages cannot be sent until the assistant is connected.')}{' '}
					</Typography>
				</Stack>
			</Dialog>
		</>
	);
};

export default ShoppingAssistant;
