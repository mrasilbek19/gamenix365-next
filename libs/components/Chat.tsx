import { useTranslation } from 'next-i18next';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Avatar, Box, Dialog, IconButton, Stack } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import Badge from '@mui/material/Badge';
import CloseIcon from '@mui/icons-material/Close';
import ScrollableFeed from 'react-scrollable-feed';
import { RippleBadge } from '../../scss/MaterialTheme/styled';
import { useReactiveVar } from '@apollo/client';
import { socketVar, userVar } from '../../apollo/store';
import { Member } from '../types/member/member';
import { Messages, REACT_APP_API_URL } from '../config';
import { sweetErrorAlert } from '../sweetAlert';

const NewMessage = (type: any) => {
	const { t } = useTranslation('common');
	if (type === 'right') {
		return (
			<Box
				component={'div'}
				flexDirection={'row'}
				style={{ display: 'flex' }}
				alignItems={'flex-end'}
				justifyContent={'flex-end'}
				sx={{ m: '10px 0px' }}
			>
				<div className={'msg_right'}></div>
			</Box>
		);
	} else {
		return (
			<Box flexDirection={'row'} style={{ display: 'flex' }} sx={{ m: '10px 0px' }} component={'div'}>
				<Avatar alt={t('Member')} src={'/img/profile/defaultUser.svg'} />
				<div className={'msg_left'}></div>
			</Box>
		);
	}
};

interface MessagePayload {
	event: string;
	text: string;
	memberData: Member;
}

interface InfoPayload {
	event: string;
	totalClients: number;
	memberData: Member;
	action: string;
}

interface ChatProps {
	open: boolean;
	onClose: () => void;
}

const Chat = ({ open, onClose }: ChatProps) => {
	const { t } = useTranslation('common');
	const chatContentRef = useRef<HTMLDivElement>(null);
	const [messagesList, setMessagesList] = useState<MessagePayload[]>([]);
	const [onlineUsers, setOnlineUsers] = useState<number>(0);
	const [messageInput, setMessageInput] = useState<string>('');
	const user = useReactiveVar(userVar);
	const socket = useReactiveVar(socketVar);

	/** LIFECYCLES **/
	useEffect(() => {
		if (!socket) return;
		const receive = (msg: MessageEvent) => {
			try {
				const data = JSON.parse(msg.data);
				if (data.event === 'info') setOnlineUsers(data.totalClients);
				if (data.event === 'getMessages') setMessagesList(data.list);
				if (data.event === 'message') setMessagesList((list) => [...list, data]);
			} catch {
				/* Ignore frames outside the public chat protocol. */
			}
		};
		socket.addEventListener('message', receive);
		return () => socket.removeEventListener('message', receive);
	}, [socket]);

	/** HANDLERS **/
	const getInputMessageHandler = useCallback(
		(e: any) => {
			const text = e.target.value;
			setMessageInput(text);
		},
		[messageInput],
	);

	const getKeyHandler = (e: any) => {
		try {
			if (e.key == 'Enter') {
				onClickHandler();
			}
		} catch (err: any) {
			console.log(err);
		}
	};

	const onClickHandler = () => {
		if (!messageInput) sweetErrorAlert(Messages.error4);
		else if (!socket || socket.readyState !== WebSocket.OPEN)
			sweetErrorAlert('Chat is reconnecting. Please try again.');
		else {
			socket.send(JSON.stringify({ event: 'message', data: messageInput }));
			setMessageInput('');
		}
	};

	return (
		<Dialog
			open={open}
			onClose={onClose}
			disablePortal
			className={'chatting'}
			PaperProps={{ className: 'chat-frame' }}
			aria-labelledby={'public-chat-title'}
		>
			<Box className={'chat-top'} component={'div'}>
				<div id={'public-chat-title'}>{t("Public Open Chatting")}</div>
				<RippleBadge style={{ margin: '-18px 0 0 21px' }} badgeContent={onlineUsers} />
				<IconButton className={'close-chat'} aria-label={t("Close public chat")} onClick={onClose}>
					<CloseIcon />
				</IconButton>
			</Box>
			<Box className={'chat-content'} id="chat-content" ref={chatContentRef} component={'div'}>
				<ScrollableFeed>
					<Stack className={'chat-main'}>
						<Box flexDirection={'row'} style={{ display: 'flex' }} sx={{ m: '10px 0px' }} component={'div'}>
							<div className={'welcome'}>{t("Public chat — messages are visible to everyone.")}</div>
						</Box>
						{messagesList.map((ele: MessagePayload) => {
							const { text, memberData } = ele;
							const memberImage = memberData?.memberImage
								? `${REACT_APP_API_URL}/${memberData.memberImage}`
								: '/img/profile/defaultUser.svg';

							return memberData?._id === user?._id ? (
								<Box
									component={'div'}
									flexDirection={'row'}
									style={{ display: 'flex' }}
									alignItems={'flex-end'}
									justifyContent={'flex-end'}
									sx={{ m: '10px 0px' }}
								>
									<div className={'msg-right'}>{text}</div>
								</Box>
							) : (
								<Box flexDirection={'row'} style={{ display: 'flex' }} sx={{ m: '10px 0px' }} component={'div'}>
									<Avatar alt={t('Member')} src={memberImage} />
									<div className={'msg-left'}>{text}</div>
								</Box>
							);
						})}
					</Stack>
				</ScrollableFeed>
			</Box>
			<Box className={'chat-bott'} component={'div'}>
				<input
					type={'text'}
					name={'message'}
					className={'msg-input'}
					placeholder={t("Type message")}
					aria-label={t("Public chat message")}
					value={messageInput}
					onChange={getInputMessageHandler}
					onKeyDown={getKeyHandler}
				/>
				<button className={'send-msg-btn'} aria-label={t("Send public message")} onClick={onClickHandler}>
					<SendIcon style={{ color: '#202124' }} />
				</button>
			</Box>
		</Dialog>
	);
};

export default Chat;
