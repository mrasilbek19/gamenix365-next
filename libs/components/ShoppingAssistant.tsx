import React, { useState } from 'react';
import { Button, Dialog, IconButton, Stack, TextField, Typography } from '@mui/material';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';

const ShoppingAssistant = () => {
	const [open, setOpen] = useState<boolean>(false);
	const [messageInput, setMessageInput] = useState<string>('');

	return (
		<>
			<IconButton
				className={'shopping-assistant-button'}
				aria-label={'Open AI shopping assistant'}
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
					<Typography id={'assistant-title'}>Gamenix365 AI Assistant</Typography>
					<IconButton aria-label={'Close AI shopping assistant'} onClick={() => setOpen(false)}>
						<CloseIcon />
					</IconButton>
				</Stack>
				<Stack className={'assistant-messages'} role={'log'} aria-label={'Assistant messages'}>
					<SmartToyOutlinedIcon className={'assistant-icon'} />
					<Typography className={'assistant-status'} id={'assistant-status'}>
						Not connected
					</Typography>
					<Typography>
						AI recommendations are not available yet. Once connected, this assistant will help you find gaming equipment
						from Gamenix365 based on your budget and needs.
					</Typography>
				</Stack>
				<Stack className={'assistant-compose'}>
					<TextField
						label={'Your budget and needs'}
						placeholder={'e.g. A gaming mouse under $60'}
						multiline
						maxRows={3}
						fullWidth
						value={messageInput}
						onChange={(e) => setMessageInput(e.target.value)}
						inputProps={{ 'aria-describedby': 'assistant-send-status' }}
					/>
					<Button variant={'contained'} endIcon={<SendIcon />} disabled>
						Send
					</Button>
					<Typography id={'assistant-send-status'}>
						Messages cannot be sent until the assistant is connected.
					</Typography>
				</Stack>
			</Dialog>
		</>
	);
};

export default ShoppingAssistant;
